"use strict";
/**
 * RULE-BASED FILTERING
 * ═════════════════════
 * Dipakai: saat user mengisi kuisioner atau sebagai baseline.
 *
 * ATURAN:
 *   1. Filter KERAS  — education_level + grade wajib cocok (0 toleransi)
 *   2. Skoring LUNAK — semakin banyak preferensi cocok, skor naik
 *
 * Bobot skoring:
 *   content_type  = 0.40  (tipe konten favorit dari skor soal tertinggi)
 *   difficulty    = 0.25  (tingkat kesulitan pilihan user)
 *   subject       = 0.25  (mata pelajaran favorit)
 *   duration_fit  = 0.10  (estimasi durasi mendekati ideal)
 *
 * Total skor maksimum = 1.0 (semua kriteria terpenuhi)
 */

const IDEAL_DURATION = { video: 15, article: 10, pdf: 20 }; // menit ideal per tipe

/**
 * @param {Array} contents   - semua materi dari DB
 * @param {Object} params
 *   education_level         - 'SD' | 'SMP' | 'SMA'
 *   grade                   - number
 *   preferred_content_type  - 'video' | 'article' | 'pdf'
 *   difficulty              - 'easy' | 'medium' | 'hard'
 *   favorite_subject        - string (nama mapel)
 *   limit                   - jumlah rekomendasi
 * @returns {Array<{content_id, score}>}
 */
function recommend(contents, params) {
  const {
    education_level,
    grade,
    preferred_content_type = null,
    difficulty             = null,
    favorite_subject       = null,
    limit                  = 10,
  } = params;

  if (!education_level || grade == null) return [];

  // ── Langkah 1: Filter keras ───────────────────────────────────
  const filtered = contents.filter(
    (c) => c.education_level === education_level && Number(c.grade) === Number(grade)
  );
  if (!filtered.length) return [];

  // ── Langkah 2: Skoring lunak ──────────────────────────────────
  const favSubjectLower = favorite_subject?.trim().toLowerCase();
  const idealDur        = IDEAL_DURATION[preferred_content_type] || 15;

  const scored = filtered.map((c) => {
    let score = 0;

    // Tipe konten favorit (+0.40)
    if (preferred_content_type && c.content_type === preferred_content_type) {
      score += 0.40;
    }

    // Tingkat kesulitan (+0.25)
    if (difficulty && c.difficulty === difficulty) {
      score += 0.25;
    }

    // Mata pelajaran favorit (+0.25) — perbandingan case-insensitive
    const subjectName = (c.subject?.name || c.subject_name || "").trim().toLowerCase();
    if (favSubjectLower && subjectName === favSubjectLower) {
      score += 0.25;
    }

    // Kesesuaian durasi (+0.10) — semakin dekat ke ideal, skor makin tinggi
    if (c.estimated_minutes) {
      const dev = Math.abs(Number(c.estimated_minutes) - idealDur);
      const durScore = Math.max(0, 1 - dev / (idealDur || 15));
      score += durScore * 0.10;
    }

    return { content_id: Number(c.id), score: Math.round(score * 10000) / 10000 };
  });

  return scored
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);
}

/**
 * Tentukan preferred_content_type dari skor soal
 * scores: { video: 85, article: 60, pdf: 72 }
 */
function derivePreferredType(scores = {}) {
  const entries = Object.entries(scores).map(([k, v]) => [k, Number(v) || 0]);
  if (!entries.length) return "video";
  return entries.sort((a, b) => b[1] - a[1])[0][0];
}

module.exports = { recommend, derivePreferredType };
