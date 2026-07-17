'use client';
/**
 * useRecommendations.js
 * ══════════════════════
 * Hook React yang menjalankan KETIGA algoritma rekomendasi
 * di client-side menggunakan useMemo.
 *
 * Keuntungan:
 *   - Hasil muncul INSTAN (tidak ada network round-trip)
 *   - useMemo memastikan algoritma tidak re-run jika data tidak berubah
 *   - Berjalan paralel dengan fetch backend (fallback cepat)
 *
 * Data yang dibutuhkan (di-fetch oleh parent component):
 *   contents:          semua materi (dari GET /api/contents)
 *   interactions:      interaksi user (dari GET /api/interactions/me)
 *   currentUser:       { id, education_level, grade, role }
 *   currentContentId:  konten yang sedang dibuka (untuk content-based)
 *   userPreferences:   { favorite_subject, preferred_content_type, difficulty }
 *                      (dari MongoDB quiz_results / analytics)
 *
 * Return:
 *   ruleBasedRecs       - Array<content>
 *   contentBasedRecs    - Array<content>
 *   collaborativeRecs   - Array<content>
 *   hybridRecs          - Array<content> (gabungan weighted)
 */

import { useMemo } from 'react';
import { recommendRuleBased }     from '../services/ruleBased';
import { recommendContentBased }  from '../services/contentBased';
import { recommendCollaborative } from '../services/collaborative';
import { normalize }              from '../utils/utils';

// ─── Bobot hybrid adaptif berdasarkan jumlah interaksi ──────────
function adaptiveWeights(nInteractions) {
  if (nInteractions === 0)     return { rule: 1.0, content: 0.0, collab: 0.0 };
  if (nInteractions < 5)       return { rule: 0.6, content: 0.3, collab: 0.1 };
  if (nInteractions < 20)      return { rule: 0.3, content: 0.4, collab: 0.3 };
  return                              { rule: 0.1, content: 0.3, collab: 0.6 };
}

/**
 * @param {Object} params
 *   contents            {Array}   - semua materi dari API
 *   interactions        {Array}   - interaksi user dari API
 *   currentUser         {Object}  - user yang login
 *   currentContentId    {number}  - id konten yang sedang dibuka (opsional)
 *   userPreferences     {Object}  - preferensi dari kuisioner (opsional)
 *   interactionType     {string}  - tipe interaksi konten saat ini
 *   limit               {number}  - jumlah rekomendasi per strategi
 */
export function useRecommendations({
  contents          = [],
  interactions      = [],
  currentUser       = null,
  currentContentId  = null,
  userPreferences   = {},
  interactionType   = 'view',
  limit             = 10,
} = {}) {

  // ── 1. Rule-Based ──────────────────────────────────────────────
  // Re-run hanya jika contents atau user/preferences berubah
  const ruleBasedRecs = useMemo(() => {
    if (!contents.length || !currentUser) return [];
    return recommendRuleBased(contents, {
      education_level:        currentUser.education_level,
      grade:                  currentUser.grade,
      preferred_content_type: userPreferences.preferred_content_type || null,
      difficulty:             userPreferences.difficulty             || null,
      favorite_subject:       userPreferences.favorite_subject       || null,
      limit,
    });
  }, [
    contents,
    currentUser?.education_level,
    currentUser?.grade,
    userPreferences?.preferred_content_type,
    userPreferences?.difficulty,
    userPreferences?.favorite_subject,
    limit,
  ]);

  // ── 2. Content-Based ──────────────────────────────────────────
  // Re-run hanya jika konten yang dibuka berubah
  const contentBasedRecs = useMemo(() => {
    if (!contents.length || !currentContentId) return [];

    // Exclude konten yang sudah diinteraksi user
    const excludeIds = new Set(
      interactions.map((i) => Number(i.content_id))
    );

    return recommendContentBased(
      contents,
      currentContentId,
      interactionType,
      excludeIds,
      limit
    );
  }, [
    contents,
    currentContentId,
    interactionType,
    interactions,
    limit,
  ]);

  // ── 3. Collaborative ─────────────────────────────────────────
  // Re-run hanya jika data interaksi berubah
  const collaborativeRecs = useMemo(() => {
    if (!contents.length || !currentUser || !interactions.length) return [];
    return recommendCollaborative(
      interactions,
      Number(currentUser.id),
      contents,
      {
        limit,
        educationLevel: currentUser.education_level,
        grade:          currentUser.grade,
      }
    );
  }, [
    contents,
    interactions,
    currentUser?.id,
    currentUser?.education_level,
    currentUser?.grade,
    limit,
  ]);

  // ── 4. Hybrid (gabungan adaptif) ─────────────────────────────
  // Re-run hanya jika salah satu dari tiga berubah
  const hybridRecs = useMemo(() => {
    const nInter  = interactions.filter((i) => Number(i.user_id) === Number(currentUser?.id)).length;
    const weights = adaptiveWeights(nInter);

    const scoreMap = new Map();

    const addItems = (items, w) => {
      if (!items.length || w === 0) return;
      const maxS = Math.max(...items.map((i) => i.score), 0.0001);
      for (const item of items) {
        const cid   = Number(item.content_id || item.id);
        const norm  = item.score / maxS;
        scoreMap.set(cid, (scoreMap.get(cid) || 0) + norm * w);
      }
    };

    addItems(ruleBasedRecs,    weights.rule);
    addItems(contentBasedRecs, weights.content);
    addItems(collaborativeRecs,weights.collab);

    const merged = [...scoreMap.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, limit)
      .map(([cid, score]) => ({ content_id: cid, score }));

    return normalize(merged);
  }, [ruleBasedRecs, contentBasedRecs, collaborativeRecs, interactions, currentUser?.id, limit]);

  return {
    ruleBasedRecs,
    contentBasedRecs,
    collaborativeRecs,
    hybridRecs,
    // Meta untuk debugging / UI label
    meta: {
      n_contents:     contents.length,
      n_interactions: interactions.length,
      has_rule:       ruleBasedRecs.length > 0,
      has_content:    contentBasedRecs.length > 0,
      has_collab:     collaborativeRecs.length > 0,
    },
  };
}
