import api from './api'; 

const UserInteractionService = {
  // ── UNTUK ADMIN ──

  // Path: GET /api/interactions/admin?interaction_type=...
  async getAdminInteractions(interactionType = '') {
    const response = await api.get('/interactions/admin', {
      params: {
        interaction_type: interactionType
      }
    });
    return response.data; // Mengembalikan object respons dari backend (misal: { success: true, data: [...] })
  },

  // Path: DELETE /api/interactions/admin/:id
  async deleteAdminInteraction(id) {
    const response = await api.delete(`/interactions/admin/${id}`);
    return response.data;
  },

  // ── UNTUK USER / SISWA BIASA ──

  // Path: POST /api/interactions
  async recordInteraction(data) {
    const response = await api.post('/interactions', data);
    return response.data;
  },

  // Path: GET /api/interactions/me
  async getMyHistory() {
    const response = await api.get('/interactions/me');
    return response.data;
  }
};

export default UserInteractionService;