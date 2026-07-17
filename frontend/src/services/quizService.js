import api from './api';

// Semua endpoint di bawah /api/quiz
export const quizService = {

  // ── Quiz ──────────────────────────────────────────────
  adminList: async () => {
    const { data } = await api.get('/quiz/admin/list');
    return data; // { success, data: [quizzes with content] }
  },

  // Detail quiz lengkap (pertanyaan + opsi)
  adminDetail: async (quizId) => {
    const { data } = await api.get(`/quiz/admin/${quizId}`);
    return data; // { success, data: quiz }
  },

  // Statistik quiz
  stats: async (quizId) => {
    const { data } = await api.get(`/quiz/admin/${quizId}/stats`);
    return data;
  },

  // Buat quiz baru (terhubung ke content_id)
  createQuiz: async (payload) => {
    // payload: { content_id, title, passing_score }
    const { data } = await api.post('/quiz/admin', payload);
    return data; // { success, data: quiz }
  },

  updateQuiz: async (quizId, payload) => {
    // payload: { title, passing_score }
    const { data } = await api.put(`/quiz/admin/${quizId}`, payload);
    return data;
  },

  deleteQuiz: async (quizId) => {
    const { data } = await api.delete(`/quiz/admin/${quizId}`);
    return data;
  },

  // ── Pertanyaan ─────────────────────────────────────────
  addQuestion: async (quizId, payload) => {
    // payload: { question, question_type, score }
    const { data } = await api.post(`/quiz/admin/${quizId}/questions`, payload);
    return data; // { success, data: question }
  },

  updateQuestion: async (questionId, payload) => {
    const { data } = await api.put(`/quiz/admin/question/${questionId}`, payload);
    return data;
  },

  deleteQuestion: async (questionId) => {
    const { data } = await api.delete(`/quiz/admin/question/${questionId}`);
    return data;
  },

  // ── Opsi jawaban ───────────────────────────────────────
  addOption: async (questionId, payload) => {
    // payload: { option_text, is_correct }
    const { data } = await api.post(`/quiz/admin/question/${questionId}/options`, payload);
    return data; // { success, data: option }
  },

  updateOption: async (optionId, payload) => {
    const { data } = await api.put(`/quiz/admin/option/${optionId}`, payload);
    return data;
  },
};
