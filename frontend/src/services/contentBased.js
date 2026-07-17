/**
 * Content-Based Filtering — client-side (Jaccard similarity)
 * ════════════════════════════════════════════════════════════
 * Versi browser-friendly dari content-based filtering.
 * Pakai Jaccard keyword overlap + categorical matching
 * (BUKAN full TF-IDF — terlalu berat untuk thread utama browser).
 *
 * Cukup akurat untuk preview / offline mode.
 * Hasil presisi lebih tinggi tetap dari endpoint backend.
 */

import { tokenize, jaccardSimilarity, normalize } from '../utils/utils';

const INTERACTION_BOOST = { view: 1.0, like: 1.15, bookmark: 1.25, quiz: 1.20, complete: 1.35 };

/**
 * Bangun "fingerprint" konten: teks tokenized + fitur kategorikal
 */
function buildFingerprint(content) {
  const subjectName = content.subject?.name || '';
  const text = [
    content.title        || '',
    content.description  || '',
    subjectName, subjectName, subjectName, // bobot mapel 3×
  ].join(' ');
  return tokenize(text);
}

/**
 * Hitung similarity antara dua konten
 * = Jaccard teks (60%) + kecocokan fitur kategorikal (40%)
 */
function similarity(contentA, contentB) {
  const tokA = buildFingerprint(contentA);
  const tokB = buildFingerprint(contentB);
  const textSim = jaccardSimilarity(tokA, tokB);

  // Fitur kategorikal — tiap kecocokan menambah skor
  let catScore = 0;
  if (contentA.subject_id === contentB.subject_id)       catScore += 0.25;
  if (contentA.content_type === contentB.content_type)   catScore += 0.08;
  if (contentA.difficulty === contentB.difficulty)        catScore += 0.05;
  if (contentA.education_level === contentB.education_level && contentA.grade === contentB.grade) catScore += 0.12;

  return textSim * 0.60 + catScore * 0.40;
}

/**
 * @param {Array}  contents        - semua materi (dari API fetch)
 * @param {number} seedContentId   - konten yang sedang dibuka user
 * @param {string} interactionType - view|like|bookmark|complete|quiz
 * @param {Set}    [excludeIds]    - content_id yang sudah diinteraksi user
 * @param {number} [limit]
 * @returns {Array<{content_id, score, ...contentData}>}
 */
export function recommendContentBased(contents, seedContentId, interactionType = 'view', excludeIds = new Set(), limit = 10) {
  if (!contents.length || !seedContentId) return [];

  const seed = contents.find((c) => Number(c.id) === Number(seedContentId));
  if (!seed) return [];

  const boost = INTERACTION_BOOST[interactionType] || 1.0;

  const scored = contents
    .filter((c) => Number(c.id) !== Number(seedContentId) && !excludeIds.has(Number(c.id)))
    .map((c) => ({
      ...c,
      content_id: Number(c.id),
      score:      similarity(seed, c) * boost,
    }))
    .filter((c) => c.score > 0);

  const top = scored.sort((a, b) => b.score - a.score).slice(0, limit);
  return normalize(top);
}
