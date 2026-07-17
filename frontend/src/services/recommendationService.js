import api from './api';

export const recommendationService = {
  /** Hybrid adaptif — rekomendasi utama halaman katalog */
  getHybrid: (params = {}) =>
    api.get('/recommendations/hybrid', { params }).then(r => r.data),

  /** Collaborative — pelajar serupa */
  getCollaborative: (limit = 10) =>
    api.get('/recommendations/collaborative', { params: { limit } }).then(r => r.data),

  /** Quiz-progress — materi yang perlu diperkuat */
  getQuizProgress: (limit = 8) =>
    api.get('/recommendations/quiz-progress', { params: { limit } }).then(r => r.data),

  /** Cache rekomendasi terakhir (cepat, tidak hit ML) */
  getMyCached: () =>
    api.get('/recommendations/me').then(r => r.data),

  /** Catat interaksi saat user buka materi → memicu content-based */
  trackView: (contentId, interaction_type = 'view') =>
    api.get(`/recommendations/content-based/${contentId}`, { params: { interaction_type } })
      .then(r => r.data).catch(() => null), // non-fatal
};
