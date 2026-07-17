/**
 * Rule-Based Filtering — client-side
 * ════════════════════════════════════
 * Logika sama persis dengan backend, tapi data contents sudah ada
 * di browser (dari API fetch sebelumnya). Dipakai via useMemo.
 *
 * Keuntungan client-side:
 * - Hasil muncul INSTAN saat user ganti filter (tidak ada network round-trip)
 * - Backend tetap jadi sumber utama, ini sebagai fallback / preview cepat
 */

import { normalize } from '../utils/utils';

const IDEAL_DURATION = { video: 15, article: 10, pdf: 20 };

/**
 * @param {Array}  contents  - semua materi yang sudah di-fetch dari API
 * @param {Object} params
 *   education_level, grade, preferred_content_type,
 *   difficulty, favorite_subject, limit
 * @returns {Array<{content_id, score, ...contentData}>}
 */
export function recommendRuleBased(contents, params) {
  const {
    education_level,
    grade,
    preferred_content_type = null,
    difficulty             = null,
    favorite_subject       = null,
    limit                  = 10,
  } = params;

  if (!education_level || grade == null || !contents.length) return [];

  // ── Filter keras: education_level + grade ──────────────────────
  const filtered = contents.filter(
    (c) => c.education_level === education_level && Number(c.grade) === Number(grade)
  );
  if (!filtered.length) return [];

  // ── Skoring lunak ──────────────────────────────────────────────
  const favSubjectLower = favorite_subject?.trim().toLowerCase();
  const idealDur = IDEAL_DURATION[preferred_content_type] || 15;

  const scored = filtered.map((c) => {
    let score = 0;

    if (preferred_content_type && c.content_type === preferred_content_type) score += 0.40;
    if (difficulty && c.difficulty === difficulty)                             score += 0.25;

    const subjectName = (c.subject?.name || "").trim().toLowerCase();
    if (favSubjectLower && subjectName === favSubjectLower)                    score += 0.25;

    if (c.estimated_minutes) {
      const dev = Math.abs(Number(c.estimated_minutes) - idealDur);
      score += Math.max(0, 1 - dev / (idealDur || 15)) * 0.10;
    }

    return { ...c, content_id: Number(c.id), score };
  });

  const sorted = scored.sort((a, b) => b.score - a.score).slice(0, limit);
  return normalize(sorted);
}
