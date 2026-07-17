/**
 * Collaborative Filtering — client-side
 * ══════════════════════════════════════
 * Versi ringan untuk browser: co-occurrence counting.
 *
 * Algoritma:
 *   1. Dari interaksi user (dikirim dari API), tahu konten mana yang disukai
 *   2. Hitung "overlap score" untuk setiap konten lain:
 *      = berapa banyak pasangan (user A suka X DAN suka Y) ada di data
 *   3. Konten dengan overlap tertinggi dengan konten yang sudah disukai user
 *      adalah rekomendasi terbaik
 *
 * Data yang dibutuhkan:
 *   - interactions: seluruh interaksi (bisa di-fetch dari /api/interactions/summary)
 *     atau pakai data cached
 *
 * CATATAN: Model CF penuh (item-item similarity) ada di backend.
 * Versi ini untuk client-side preview / offline.
 */

import { normalize } from '../utils/utils';

const WEIGHTS = { view: 1, like: 2, bookmark: 2.5, complete: 5, quiz: 3 };

/**
 * @param {Array}  interactions  - [{user_id, content_id, interaction_type}]
 * @param {number} currentUserId
 * @param {Array}  allContents   - semua materi (untuk filter edu_level)
 * @param {Object} opts          { limit, educationLevel, grade }
 * @returns {Array<{content_id, score}>}
 */
export function recommendCollaborative(interactions, currentUserId, allContents = [], opts = {}) {
  const { limit = 10, educationLevel = null, grade = null } = opts;

  if (!interactions.length) return popularFallback(interactions, new Set(), allContents, educationLevel, grade, limit);

  // ── Bangun user-item matrix ────────────────────────────────────
  const userItems = {}; // userId → { contentId: weight }
  for (const inter of interactions) {
    const uid = Number(inter.user_id);
    const cid = Number(inter.content_id);
    const w   = WEIGHTS[inter.interaction_type] || 1;
    if (!userItems[uid]) userItems[uid] = {};
    userItems[uid][cid] = (userItems[uid][cid] || 0) + w;
  }

  const currentUserItems = userItems[currentUserId] || {};
  const interacted       = new Set(Object.keys(currentUserItems).map(Number));

  if (!Object.keys(currentUserItems).length) {
    return popularFallback(interactions, interacted, allContents, educationLevel, grade, limit);
  }

  // ── Hitung co-occurrence score ─────────────────────────────────
  // Untuk setiap konten yang belum diinteraksi user,
  // hitung berapa "kredit" dari user-user lain yang mirip
  const candidateScores = {};

  for (const [uid, items] of Object.entries(userItems)) {
    if (Number(uid) === currentUserId) continue;

    // Kemiripan antar user: jumlah konten yang sama-sama diinteraksi
    const commonItems = Object.keys(items).filter((cid) => currentUserItems[cid]);
    if (!commonItems.length) continue;

    // Bobot kemiripan = rata-rata bobot dari konten bersama
    const userSimilarity = commonItems.reduce((s, cid) => {
      return s + Math.min(currentUserItems[cid] || 0, items[cid] || 0);
    }, 0) / commonItems.length;

    if (userSimilarity === 0) continue;

    // Konten yang disukai user mirip tapi belum diinteraksi user kita
    for (const [cid, w] of Object.entries(items)) {
      if (!interacted.has(Number(cid))) {
        const cidNum = Number(cid);
        candidateScores[cidNum] = (candidateScores[cidNum] || 0) + userSimilarity * w;
      }
    }
  }

  if (!Object.keys(candidateScores).length) {
    return popularFallback(interactions, interacted, allContents, educationLevel, grade, limit);
  }

  // ── Filter berdasarkan education_level + grade (opsional) ──────
  const contentMeta = {};
  for (const c of allContents) contentMeta[Number(c.id)] = c;

  const items = Object.entries(candidateScores)
    .filter(([cid]) => {
      const meta = contentMeta[Number(cid)];
      if (!meta) return true; // biarkan jika tidak ada metadata
      if (educationLevel && meta.education_level !== educationLevel) return false;
      if (grade && Number(meta.grade) !== Number(grade)) return false;
      return true;
    })
    .map(([cid, score]) => ({ content_id: Number(cid), score }))
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);

  return normalize(items);
}

/** Fallback: item paling populer (berdasarkan total bobot interaksi) */
function popularFallback(interactions, excludeIds, allContents, educationLevel, grade, limit) {
  const popMap = {};
  for (const inter of interactions) {
    const cid = Number(inter.content_id);
    if (excludeIds.has(cid)) continue;
    popMap[cid] = (popMap[cid] || 0) + (WEIGHTS[inter.interaction_type] || 1);
  }

  const contentMeta = {};
  for (const c of allContents) contentMeta[Number(c.id)] = c;

  const items = Object.entries(popMap)
    .filter(([cid]) => {
      const meta = contentMeta[Number(cid)];
      if (!meta) return true;
      if (educationLevel && meta.education_level !== educationLevel) return false;
      if (grade && Number(meta.grade) !== Number(grade)) return false;
      return true;
    })
    .map(([cid, score]) => ({ content_id: Number(cid), score }))
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);

  return normalize(items);
}
