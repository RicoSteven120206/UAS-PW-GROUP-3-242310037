import api from './api';

export const catalogService = {
  /** Daftar materi publik — difilter otomatis sesuai jenjang+kelas user */
  browse: (params = {}) =>
    api.get('/contents', { params }).then(r => r.data),

  /** Detail materi */
  detail: (id) =>
    api.get(`/contents/${id}`).then(r => r.data),

  /** Riwayat interaksi user */
  myHistory: () =>
    api.get('/interactions/me').then(r => r.data),
};
