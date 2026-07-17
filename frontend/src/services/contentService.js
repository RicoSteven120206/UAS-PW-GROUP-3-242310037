import api from './api';

// Semua endpoint di bawah /api/contents
export const contentService = {

  // Daftar semua materi (admin view, tidak difilter jenjang)
  adminList: async (params = {}) => {
    const { data } = await api.get('/contents/admin/list', { params });
    return data; // { success, total, data }
  },

  // Daftar publik (bisa difilter)
  publicList: async (params = {}) => {
    const { data } = await api.get('/contents', { params });
    return data;
  },

  // Buat materi baru
  create: async (payload) => {
    const { data } = await api.post('/contents/admin', payload);
    return data; // { success, data: content }
  },

  // Update materi
  update: async (id, payload) => {
    const { data } = await api.put(`/contents/admin/${id}`, payload);
    return data;
  },

  // Hapus materi (cascade ke quiz + interaksi)
  remove: async (id) => {
    const { data } = await api.delete(`/contents/admin/${id}`);
    return data;
  },

  // Trigger retrain ML
  retrain: async () => {
    const { data } = await api.post('/contents/admin/system/retrain');
    return data;
  },
};
