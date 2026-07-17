"use strict";
const { cosine } = require("../utils/utilsFiltering");

const BASE_WEIGHTS = { view: 1.0, like: 2.0, bookmark: 2.5, complete: 5.0, quiz: 3.0 };

class CollaborativeModel {
  constructor(weights = {}) {
    this.weights = { ...BASE_WEIGHTS, ...weights };

    // State setelah training
    this.userItemMatrix = new Map(); // Map<userId, Map<itemId, weight>>
    this.itemSimMatrix  = new Map(); // Map<itemId, Array<{item_id, sim}>>
    this.popularity     = [];        // [{content_id, score}] untuk cold start
    this.contentMeta    = new Map(); // Map<contentId, {education_level, grade}>
    this.ready          = false;
  }

  /**
   * Latih model dari interactions + quiz attempts
   * @param {Array} interactions   - [{user_id, content_id, interaction_type, rating}]
   * @param {Array} quizAttempts   - [{user_id, content_id, score, status}]
   * @param {Array} contents       - untuk metadata edu_level & grade
   */
  fit(interactions, quizAttempts = [], contents = []) {
    // ── Simpan metadata konten ─────────────────────────────────────
    this.contentMeta.clear();
    for (const c of contents) {
      this.contentMeta.set(Number(c.id), {
        education_level: c.education_level,
        grade:           Number(c.grade),
      });
    }

    // ── Bangun User-Item matrix ────────────────────────────────────
    this.userItemMatrix.clear();

    // 1. Bobot dasar dari interaksi
    for (const inter of interactions) {
      const uid = Number(inter.user_id);
      const cid = Number(inter.content_id);
      let w = this.weights[inter.interaction_type] || 1.0;
      if (inter.rating) w += Number(inter.rating) * 0.3;

      if (!this.userItemMatrix.has(uid)) this.userItemMatrix.set(uid, new Map());
      const userMap = this.userItemMatrix.get(uid);
      userMap.set(cid, (userMap.get(cid) || 0) + w);
    }

    // 2. Bonus dari skor quiz
    for (const attempt of quizAttempts) {
      const uid  = Number(attempt.user_id);
      const cid  = Number(attempt.content_id);
      const bonus = attempt.status === "pass"
        ? 2.0 + (Number(attempt.score) / 100) * 1.5
        : 0.5;

      if (!this.userItemMatrix.has(uid)) this.userItemMatrix.set(uid, new Map());
      const userMap = this.userItemMatrix.get(uid);
      userMap.set(cid, (userMap.get(cid) || 0) + bonus);
    }

    // ── Hitung popularitas global untuk cold start ─────────────────
    const popMap = new Map();
    for (const userMap of this.userItemMatrix.values()) {
      for (const [cid, w] of userMap.entries()) {
        popMap.set(cid, (popMap.get(cid) || 0) + w);
      }
    }
    const maxPop = Math.max(...popMap.values(), 1);
    this.popularity = [...popMap.entries()]
      .sort((a, b) => b[1] - a[1])
      .map(([cid, w]) => ({ content_id: cid, score: Math.round((w / maxPop) * 10000) / 10000 }));

    // ── Bangun Item-User matrix (transpose) ────────────────────────
    const itemUserMap = new Map(); // Map<itemId, Map<userId, weight>>
    for (const [uid, userMap] of this.userItemMatrix.entries()) {
      for (const [cid, w] of userMap.entries()) {
        if (!itemUserMap.has(cid)) itemUserMap.set(cid, new Map());
        itemUserMap.get(cid).set(uid, w);
      }
    }

    // ── Hitung item-item cosine similarity ─────────────────────────
    // Simpan top-50 per item (sparse)
    this.itemSimMatrix.clear();
    const itemIds = [...itemUserMap.keys()];

    for (let i = 0; i < itemIds.length; i++) {
      const idA  = itemIds[i];
      const vecA = Object.fromEntries(itemUserMap.get(idA));
      const sims = [];

      for (let j = 0; j < itemIds.length; j++) {
        if (i === j) continue;
        const idB  = itemIds[j];
        const vecB = Object.fromEntries(itemUserMap.get(idB));
        const sim  = cosine(vecA, vecB);
        if (sim > 0) sims.push({ item_id: idB, sim });
      }

      this.itemSimMatrix.set(
        idA,
        sims.sort((a, b) => b.sim - a.sim).slice(0, 50)
      );
    }

    this.ready = true;
    console.log(
      `[Collaborative] Selesai fit: ${this.userItemMatrix.size} user, ${itemUserMap.size} item`
    );
  }

  /**
   * Rekomendasikan untuk user tertentu
   * @param {number} userId
   * @param {Object} opts  { limit, educationLevel, grade, favoriteSubject }
   * @returns {{ items: Array<{content_id,score}>, fallback: boolean }}
   */
  recommend(userId, opts = {}) {
    const { limit = 10, educationLevel = null, grade = null } = opts;

    if (!this.ready) return { items: [], fallback: true };

    const userMap = this.userItemMatrix.get(Number(userId));

    // ── Cold start: user belum punya riwayat ──────────────────────
    if (!userMap || !userMap.size) {
      const pop = this._popularFiltered(new Set(), educationLevel, grade, limit);
      return { items: pop, fallback: true };
    }

    const interacted = new Set(userMap.keys());

    // ── Prediksi skor per item belum diinteraksi ──────────────────
    const scoreMap = new Map();
    const totalSimMap = new Map();

    for (const [interactedId, userWeight] of userMap.entries()) {
      const sims = this.itemSimMatrix.get(interactedId) || [];
      for (const { item_id, sim } of sims) {
        if (interacted.has(item_id)) continue;
        scoreMap.set(item_id, (scoreMap.get(item_id) || 0) + sim * userWeight);
        totalSimMap.set(item_id, (totalSimMap.get(item_id) || 0) + Math.abs(sim));
      }
    }

    // Normalisasi skor
    const candidates = [];
    for (const [cid, rawScore] of scoreMap.entries()) {
      const totalSim = totalSimMap.get(cid) || 1;
      const meta = this.contentMeta.get(cid);
      if (educationLevel && meta?.education_level !== educationLevel) continue;
      if (grade        && meta?.grade !== Number(grade)) continue;
      candidates.push({ content_id: cid, score: rawScore / totalSim });
    }

    if (!candidates.length) {
      const pop = this._popularFiltered(interacted, educationLevel, grade, limit);
      return { items: pop, fallback: true };
    }

    const top = candidates
      .sort((a, b) => b.score - a.score)
      .slice(0, limit)
      .map((i) => ({ content_id: i.content_id, score: Math.round(i.score * 10000) / 10000 }));

    return { items: top, fallback: false };
  }

  /** Fallback: item populer yang belum diinteraksi user (filter jenjang opsional) */
  _popularFiltered(excludeIds, educationLevel, grade, limit) {
    return this.popularity
      .filter((p) => {
        if (excludeIds.has(p.content_id)) return false;
        const meta = this.contentMeta.get(p.content_id);
        if (educationLevel && meta?.education_level !== educationLevel) return false;
        if (grade && meta?.grade !== Number(grade)) return false;
        return true;
      })
      .slice(0, limit);
  }
}

module.exports = CollaborativeModel;
