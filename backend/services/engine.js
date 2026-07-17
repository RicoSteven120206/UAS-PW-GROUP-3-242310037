"use strict";
/**
 * Recommendation Engine
 * ══════════════════════
 * Singleton yang:
 *   1. Load data dari MySQL (Sequelize)
 *   2. Latih ContentBasedModel + CollaborativeModel
 *   3. Sajikan rekomendasi via method publik
 *   4. Dukung retrain (misalnya dipanggil admin setelah tambah materi)
 *
 * Rule-based tidak butuh training — murni filter + skoring deterministik.
 */

const ContentBasedModel = require("./contentBased");
const CollaborativeModel = require("./collaborative");
const ruleBased = require("./ruleBased");

// Import model Sequelize (sesuaikan path dengan struktur project)
const { Content, Subject, UserInteraction, UserQuizAttempt, Quiz } = require("../models/mysqlModel");

class RecommendationEngine {
  constructor() {
    this.contentModel = new ContentBasedModel();
    this.collab       = new CollaborativeModel();
    this.contents     = [];    // raw contents dari DB (di-cache)
    this.trainedAt    = null;
    this._training    = false;
  }

  // ── Data Loaders ──────────────────────────────────────────────────

  async _loadContents() {
    const rows = await Content.findAll({
      include: [{ model: Subject, as: "subject", attributes: ["id", "name"] }],
    });
    return rows.map((r) => r.toJSON());
  }

  async _loadInteractions() {
    const rows = await UserInteraction.findAll({
      attributes: ["user_id", "content_id", "interaction_type", "rating"],
    });
    return rows.map((r) => r.toJSON());
  }

  async _loadQuizAttempts() {
    // Join quiz_attempts → quizzes untuk dapat content_id
    const rows = await UserQuizAttempt.findAll({
      where:   { completed_at: { [require("sequelize").Op.ne]: null } },
      include: [{ model: Quiz, as: "quiz", attributes: ["content_id"] }],
      attributes: ["user_id", "score", "status"],
    });
    return rows.map((r) => ({
      user_id:    r.user_id,
      content_id: r.quiz?.content_id,
      score:      r.score,
      status:     r.status,
    })).filter((r) => r.content_id);
  }

  // ── Training ──────────────────────────────────────────────────────

  async train() {
    if (this._training) {
      console.log("[Engine] Training sedang berjalan, skip.");
      return { status: "already_training" };
    }
    this._training = true;
    console.log("[Engine] Mulai training...");

    try {
      const [contents, interactions, quizAttempts] = await Promise.all([
        this._loadContents(),
        this._loadInteractions(),
        this._loadQuizAttempts(),
      ]);

      this.contents = contents;
      this.contentModel.fit(contents);
      this.collab.fit(interactions, quizAttempts, contents);

      this.trainedAt = new Date().toISOString();
      console.log(`[Engine] Training selesai — ${contents.length} konten, ${interactions.length} interaksi`);

      return {
        status:        "ok",
        n_contents:    contents.length,
        n_interactions:interactions.length,
        n_quiz:        quizAttempts.length,
        trained_at:    this.trainedAt,
      };
    } finally {
      this._training = false;
    }
  }

  /** Pastikan engine sudah dilatih sebelum dipakai */
  async ensureReady() {
    if (!this.contentModel.ready || !this.collab.ready) {
      await this.train();
    }
  }

  // ── Inference ─────────────────────────────────────────────────────

  /** Rule-based: dari data kuisioner */
  async recommendRuleBased(params) {
    await this.ensureReady();
    return ruleBased.recommend(this.contents, params);
  }

  /** Content-based: dari seed content_id */
  async recommendContentBased(contentId, interactionType = "view", userId = null, limit = 10) {
    await this.ensureReady();

    let excludeIds = new Set();
    if (userId) {
      // Exclude konten yang sudah pernah diinteraksi user ini
      const userInters = await UserInteraction.findAll({
        where:      { user_id: userId },
        attributes: ["content_id"],
      });
      excludeIds = new Set(userInters.map((i) => Number(i.content_id)));
    }

    return this.contentModel.recommend(contentId, interactionType, excludeIds, limit);
  }

  /** Collaborative: dari riwayat interaksi user */
  async recommendCollaborative(userId, opts = {}) {
    await this.ensureReady();
    return this.collab.recommend(Number(userId), opts);
  }

  /** Hybrid: gabungkan ketiga strategi dengan bobot adaptif */
  async recommendHybrid(userId, params = {}) {
    await this.ensureReady();

    const { education_level, grade, preferred_content_type, favorite_subject, difficulty, limit = 12 } = params;

    // Hitung jumlah interaksi user untuk bobot adaptif
    const nInter = await UserInteraction.count({ where: { user_id: userId } });

    // Bobot adaptif: makin banyak interaksi → collab makin dominan
    let wRule, wContent, wCollab;
    if (nInter === 0)      { wRule = 1.0; wContent = 0.0; wCollab = 0.0; }
    else if (nInter < 5)   { wRule = 0.6; wContent = 0.3; wCollab = 0.1; }
    else if (nInter < 20)  { wRule = 0.3; wContent = 0.4; wCollab = 0.3; }
    else                    { wRule = 0.1; wContent = 0.3; wCollab = 0.6; }

    // Jalankan paralel
    const [ruleItems, collabResult] = await Promise.all([
      education_level && grade
        ? this.recommendRuleBased({ education_level, grade, preferred_content_type, difficulty, favorite_subject, limit: limit * 2 })
        : Promise.resolve([]),
      this.recommendCollaborative(userId, { limit: limit * 2, educationLevel: education_level, grade }),
    ]);

    // Content-based dari konten terakhir yang diinteraksi (jika ada)
    let contentItems = [];
    if (nInter > 0) {
      const lastInter = await UserInteraction.findOne({
        where:    { user_id: userId },
        order:    [["created_at", "DESC"]],
        attributes: ["content_id"],
      });
      if (lastInter) {
        contentItems = await this.recommendContentBased(
          lastInter.content_id, "view", userId, limit * 2
        );
      }
    }

    const collabItems = collabResult.items;

    // Normalize dan gabung dengan bobot
    const scoreMap = new Map();

    const addItems = (items, weight) => {
      if (!items.length || weight === 0) return;
      const maxS = Math.max(...items.map((i) => i.score), 1);
      for (const item of items) {
        const norm = item.score / maxS;
        const cid  = item.content_id;
        scoreMap.set(cid, (scoreMap.get(cid) || 0) + norm * weight);
      }
    };

    addItems(ruleItems,    wRule);
    addItems(contentItems, wContent);
    addItems(collabItems,  wCollab);

    const merged = [...scoreMap.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, limit)
      .map(([cid, score]) => ({ content_id: Number(cid), score: Math.round(score * 10000) / 10000 }));

    return {
      items:   merged,
      weights: { rule: wRule, content: wContent, collaborative: wCollab, n_interactions: nInter },
    };
  }
}

// Singleton global
const engine = new RecommendationEngine();

// Auto-train saat server start (tidak crash jika DB belum siap)
engine.train().catch((err) => {
  console.warn("[Engine] Training startup gagal (akan retry saat request pertama):", err.message);
});

module.exports = engine;
