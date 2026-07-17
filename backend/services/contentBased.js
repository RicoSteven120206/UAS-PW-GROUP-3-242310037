"use strict";
const { tokenize, calcTF, calcIDF, calcTFIDF, cosine } = require("../utils/utilsFiltering");

const INTERACTION_BOOST = { view: 1.00, like: 1.15, bookmark: 1.25, quiz: 1.20, complete: 1.35 };
const TOP_K_SIMILAR     = 50; // simpan top-50 per item (hemat memori vs full N×N)

class ContentBasedModel {
  constructor() {
    this.simMap  = new Map(); // Map<contentId, Array<{content_id, score}>>
    this.idSet   = new Set();
    this.ready   = false;
  }

  /** Latih model dari data contents */
  fit(contents) {
    if (!contents || !contents.length) { this.ready = false; return; }

    // ── Build corpus ──────────────────────────────────────────────
    // subject_name diulang 3× agar topik mendapat bobot lebih besar
    const tokenizedDocs = contents.map((c) => {
      const subjectName = c.subject?.name || c.subject_name || "";
      const text = [
        c.title        || "",
        c.description  || "",
        subjectName,
        subjectName,
        subjectName,
      ].join(" ");
      return tokenize(text);
    });

    // ── IDF dari seluruh corpus ───────────────────────────────────
    const idf = calcIDF(tokenizedDocs);

    // ── Bangun vektor TF-IDF + fitur kategorikal per konten ───────
    const vectors = contents.map((c, i) => {
      const tf  = calcTF(tokenizedDocs[i]);
      const vec = calcTFIDF(tf, idf);

      // Fitur subjek (one-hot, bobot 0.25)
      vec[`__subj_${c.subject_id}`] = 0.25;

      // Fitur kategorikal (one-hot, bobot 0.15)
      vec[`__type_${c.content_type}`] = 0.15;
      vec[`__diff_${c.difficulty}`]   = 0.10;
      vec[`__edu_${c.education_level}`] = 0.10;

      // Fitur numerik (normalized, bobot 0.10)
      const gradeNorm = Number(c.grade) / 12;
      const durNorm   = Math.log1p(Number(c.estimated_minutes || 0)) / Math.log1p(300);
      vec[`__grade_norm`] = gradeNorm * 0.05;
      vec[`__dur_norm`]   = durNorm   * 0.05;

      return vec;
    });

    // ── Hitung kemiripan — simpan hanya top-K per konten ─────────
    this.simMap.clear();
    this.idSet.clear();

    for (let i = 0; i < contents.length; i++) {
      const cId = Number(contents[i].id);
      this.idSet.add(cId);

      const sims = [];
      for (let j = 0; j < contents.length; j++) {
        if (i === j) continue;
        const sim = cosine(vectors[i], vectors[j]);
        if (sim > 0) {
          sims.push({ content_id: Number(contents[j].id), score: sim });
        }
      }

      // Simpan hanya top-K (hemat memori)
      const topK = sims.sort((a, b) => b.score - a.score).slice(0, TOP_K_SIMILAR);
      this.simMap.set(cId, topK);
    }

    this.ready = true;
    console.log(`[ContentBased] Selesai fit: ${contents.length} konten`);
  }

  /**
   * Rekomendasikan konten mirip dengan seed_content_id
   * @param {number} contentId     - seed
   * @param {string} interactionType - view|like|bookmark|quiz|complete
   * @param {Set<number>} excludeIds  - id yang sudah diinteraksi user (di-skip)
   * @param {number} limit
   * @returns {Array<{content_id, score}>}
   */
  recommend(contentId, interactionType = "view", excludeIds = new Set(), limit = 10) {
    if (!this.ready) return [];

    const similar = this.simMap.get(Number(contentId));
    if (!similar) return [];

    const boost = INTERACTION_BOOST[interactionType] || 1.0;

    return similar
      .filter((item) => !excludeIds.has(item.content_id) && item.content_id !== contentId)
      .slice(0, limit)
      .map((item) => ({
        content_id: item.content_id,
        score: Math.round(item.score * boost * 10000) / 10000,
      }));
  }
}

module.exports = ContentBasedModel;
