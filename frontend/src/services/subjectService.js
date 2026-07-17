// frontend: src/service/api/subjectService.js
import api from './api';

export const subjectService = {
  // Mengambil semua mata pelajaran
  getAll: async () => {
    const { data } = await api.get('/subjects');
    return data.data; 
  },

  // Mengambil detail 1 mata pelajaran beserta isi content/quiz-nya nanti
  getById: async (id) => {
    const { data } = await api.get(`/subjects/${id}`);
    return data.data;
  },

  // Menambahkan mata pelajaran baru
  create: async (payload) => {
    // payload = { name: 'Matematika', description: '...' }
    const { data } = await api.post('/subjects', payload);
    return data.data;
  },

  // Mengupdate mata pelajaran
  update: async (id, payload) => {
    const { data } = await api.put(`/subjects/${id}`, payload);
    return data.data;
  },

  // Menghapus mata pelajaran
  delete: async (id) => {
    const { data } = await api.delete(`/subjects/${id}`);
    return data;
  }
};