'use client';
import React, { useState, useEffect, useCallback } from 'react';
import {
  FaPlusCircle, FaSearch, FaTrash, FaTimes, FaSpinner,
  FaChevronDown, FaChevronUp, FaCheck, FaBookOpen,
} from 'react-icons/fa';
import { quizService } from '@/services/quizService';
import { contentService } from '@/services/contentService';

const QUESTION_TYPES = [
  { value: 'multiple_choice', label: 'Pilihan Ganda' },
  { value: 'true_false',      label: 'Benar / Salah' },
  { value: 'essay',           label: 'Esai' },
];

// ══════════════════════════════════════════════════════════════════
// Komponen: Satu opsi jawaban dalam pertanyaan
// ══════════════════════════════════════════════════════════════════
function OptionRow({ option, onMarkCorrect }) {
  return (
    <div className={`flex items-center gap-3 px-3 py-2 rounded-lg border text-sm
      ${option.is_correct ? 'border-green-300 bg-green-50' : 'border-gray-100 bg-gray-50'}`}>
      <button
        type="button"
        onClick={() => onMarkCorrect(option.id)}
        title={option.is_correct ? 'Jawaban benar' : 'Tandai sebagai benar'}
        className={`w-5 h-5 rounded-full border-2 flex items-center justify-center flex-shrink-0 transition-colors
          ${option.is_correct
            ? 'bg-green-500 border-green-500 text-white'
            : 'border-gray-300 hover:border-green-400'}`}>
        {option.is_correct && <FaCheck className="text-[10px]" />}
      </button>
      <span className={`flex-1 ${option.is_correct ? 'text-green-800 font-medium' : 'text-gray-700'}`}>
        {option.option_text}
      </span>
    </div>
  );
}

// ══════════════════════════════════════════════════════════════════
// Komponen: Satu pertanyaan dalam quiz detail
// ══════════════════════════════════════════════════════════════════
function QuestionCard({ question, quizId, onRefresh, onToast }) {
  const [expanded, setExpanded] = useState(true);
  const [optText, setOptText]   = useState('');
  const [addingOpt, setAddingOpt] = useState(false);
  const [deleting, setDeleting]   = useState(false);

  const handleAddOption = async (e) => {
    e.preventDefault();
    if (!optText.trim()) return;
    setAddingOpt(true);
    try {
      await quizService.addOption(question.id, { option_text: optText.trim(), is_correct: false });
      setOptText('');
      onRefresh();
    } catch {
      onToast('Gagal menambah opsi');
    } finally {
      setAddingOpt(false);
    }
  };

  const handleMarkCorrect = async (optionId) => {
    try {
      // Set opsi ini benar, nonaktifkan yang lain
      const updates = question.options.map((o) =>
        quizService.updateOption(o.id, { option_text: o.option_text, is_correct: o.id === optionId })
      );
      await Promise.all(updates);
      onRefresh();
    } catch {
      onToast('Gagal memperbarui jawaban benar');
    }
  };

  const handleDeleteQuestion = async () => {
    if (!window.confirm('Hapus pertanyaan ini beserta semua opsinya?')) return;
    setDeleting(true);
    try {
      await quizService.deleteQuestion(question.id);
      onToast('Pertanyaan dihapus');
      onRefresh();
    } catch {
      onToast('Gagal menghapus pertanyaan');
    } finally {
      setDeleting(false);
    }
  };

  const typeLabel = QUESTION_TYPES.find((t) => t.value === question.question_type)?.label || question.question_type;

  return (
    <div className="border border-gray-200 rounded-xl overflow-hidden">
      {/* Header pertanyaan */}
      <div className="flex items-start gap-3 px-4 py-3 bg-gray-50">
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-0.5">
            <span className="text-xs bg-primary text-white px-2 py-0.5 rounded-full">{typeLabel}</span>
            <span className="text-xs text-gray-400">Skor: {question.score}</span>
          </div>
          <p className="text-sm text-gray-800 font-medium">{question.question}</p>
        </div>
        <div className="flex items-center gap-2 flex-shrink-0">
          <button
            onClick={() => setExpanded((v) => !v)}
            className="p-1.5 text-gray-400 hover:text-gray-600">
            {expanded ? <FaChevronUp className="text-xs" /> : <FaChevronDown className="text-xs" />}
          </button>
          <button
            onClick={handleDeleteQuestion}
            disabled={deleting}
            className="p-1.5 text-red-400 hover:text-red-600">
            {deleting ? <FaSpinner className="animate-spin text-xs" /> : <FaTrash className="text-xs" />}
          </button>
        </div>
      </div>

      {/* Opsi jawaban */}
      {expanded && (
        <div className="px-4 py-3 flex flex-col gap-2">
          {question.options?.length > 0 ? (
            <div className="flex flex-col gap-1.5">
              {question.options.map((opt) => (
                <OptionRow key={opt.id} option={opt} onMarkCorrect={handleMarkCorrect} />
              ))}
            </div>
          ) : (
            <p className="text-xs text-gray-400 italic">Belum ada opsi jawaban.</p>
          )}

          {/* Form tambah opsi (bukan untuk essay) */}
          {question.question_type !== 'essay' && (
            <form onSubmit={handleAddOption} className="flex gap-2 mt-2">
              <input
                value={optText}
                onChange={(e) => setOptText(e.target.value)}
                placeholder="Teks opsi jawaban..."
                className="flex-1 border border-gray-200 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary" />
              <button type="submit" disabled={addingOpt || !optText.trim()}
                className="px-3 py-1.5 bg-primary text-white rounded-lg text-sm hover:bg-primary-dark disabled:opacity-50 flex items-center gap-1">
                {addingOpt ? <FaSpinner className="animate-spin text-xs" /> : '+ Tambah Opsi'}
              </button>
            </form>
          )}
          {question.question_type !== 'essay' && question.options?.length > 0 && (
            <p className="text-xs text-gray-400">
              Klik lingkaran di kiri untuk menandai jawaban yang benar
            </p>
          )}
        </div>
      )}
    </div>
  );
}

// ══════════════════════════════════════════════════════════════════
// Komponen: Panel Detail Quiz (slide-in dari kanan)
// ══════════════════════════════════════════════════════════════════
function QuizDetailPanel({ quizId, onClose, onToast }) {
  const [quiz, setQuiz]         = useState(null);
  const [loading, setLoading]   = useState(true);

  // Form tambah pertanyaan
  const [qForm, setQForm] = useState({ question: '', question_type: 'multiple_choice', score: 10 });
  const [addingQ, setAddingQ]   = useState(false);

  // Edit info quiz
  const [editTitle, setEditTitle]     = useState('');
  const [editPass, setEditPass]       = useState(70);
  const [savingInfo, setSavingInfo]   = useState(false);

  const fetchDetail = useCallback(async () => {
    setLoading(true);
    try {
      const res = await quizService.adminDetail(quizId);
      setQuiz(res.data);
      setEditTitle(res.data.title || '');
      setEditPass(res.data.passing_score || 70);
    } catch {
      onToast('Gagal memuat detail quiz');
    } finally {
      setLoading(false);
    }
  }, [quizId]);

  useEffect(() => { fetchDetail(); }, [fetchDetail]);

  const handleSaveInfo = async () => {
    setSavingInfo(true);
    try {
      await quizService.updateQuiz(quizId, { title: editTitle, passing_score: Number(editPass) });
      onToast('Info quiz diperbarui');
      fetchDetail();
    } catch {
      onToast('Gagal memperbarui info quiz');
    } finally {
      setSavingInfo(false);
    }
  };

  const handleAddQuestion = async (e) => {
    e.preventDefault();
    if (!qForm.question.trim()) return;
    setAddingQ(true);
    try {
      await quizService.addQuestion(quizId, { ...qForm, score: Number(qForm.score) });
      setQForm({ question: '', question_type: 'multiple_choice', score: 10 });
      onToast('Pertanyaan ditambahkan');
      fetchDetail();
    } catch {
      onToast('Gagal menambah pertanyaan');
    } finally {
      setAddingQ(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex">
      {/* Overlay */}
      <div className="flex-1 bg-black/30" onClick={onClose} />

      {/* Panel */}
      <div className="bg-white w-full max-w-2xl h-full flex flex-col shadow-2xl overflow-hidden">
        {/* Header panel */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 bg-primary text-white">
          <div>
            <h2 className="font-semibold">Kelola Quiz</h2>
            {quiz && <p className="text-xs text-white/70 mt-0.5">{quiz.content?.title}</p>}
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-white/10">
            <FaTimes />
          </button>
        </div>

        {loading ? (
          <div className="flex-1 flex items-center justify-center">
            <FaSpinner className="animate-spin text-2xl text-gray-300" />
          </div>
        ) : !quiz ? (
          <div className="flex-1 flex items-center justify-center text-gray-400">Gagal memuat</div>
        ) : (
          <div className="flex-1 overflow-y-auto px-6 py-4 flex flex-col gap-6">

            {/* ── Bagian 1: Info Quiz ── */}
            <section>
              <h3 className="text-sm font-semibold text-gray-700 mb-3">Info Quiz</h3>
              <div className="grid grid-cols-2 gap-3">
                <div className="flex flex-col gap-1">
                  <label className="text-xs text-gray-500">Judul Quiz</label>
                  <input value={editTitle} onChange={(e) => setEditTitle(e.target.value)}
                    placeholder="Judul quiz..."
                    className="border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary" />
                </div>
                <div className="flex flex-col gap-1">
                  <label className="text-xs text-gray-500">Nilai Minimum Lulus</label>
                  <input type="number" min={0} max={100} value={editPass}
                    onChange={(e) => setEditPass(e.target.value)}
                    className="border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary" />
                </div>
              </div>
              <button onClick={handleSaveInfo} disabled={savingInfo}
                className="mt-3 px-4 py-2 text-sm bg-primary text-white rounded-lg hover:bg-primary-dark disabled:opacity-50 flex items-center gap-2">
                {savingInfo && <FaSpinner className="animate-spin text-xs" />}
                Simpan Info Quiz
              </button>
            </section>

            {/* ── Bagian 2: Daftar Pertanyaan ── */}
            <section>
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-semibold text-gray-700">
                  Pertanyaan ({quiz.questions?.length || 0})
                </h3>
              </div>

              {quiz.questions?.length > 0 ? (
                <div className="flex flex-col gap-3">
                  {quiz.questions.map((q, idx) => (
                    <div key={q.id}>
                      <p className="text-xs text-gray-400 mb-1">Soal #{idx + 1}</p>
                      <QuestionCard
                        question={q}
                        quizId={quizId}
                        onRefresh={fetchDetail}
                        onToast={onToast}
                      />
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 text-gray-400 border border-dashed border-gray-200 rounded-xl">
                  <FaBookOpen className="text-3xl mx-auto mb-2 opacity-40" />
                  <p className="text-sm">Belum ada pertanyaan</p>
                  <p className="text-xs">Tambah pertanyaan di bawah</p>
                </div>
              )}
            </section>

            {/* ── Bagian 3: Tambah Pertanyaan Baru ── */}
            <section className="border-t border-gray-100 pt-4">
              <h3 className="text-sm font-semibold text-gray-700 mb-3">Tambah Pertanyaan</h3>
              <form onSubmit={handleAddQuestion} className="flex flex-col gap-3">
                <textarea
                  value={qForm.question}
                  onChange={(e) => setQForm((f) => ({ ...f, question: e.target.value }))}
                  placeholder="Tulis pertanyaan di sini..."
                  rows={3}
                  className="border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary resize-none" />
                <div className="grid grid-cols-2 gap-3">
                  <div className="flex flex-col gap-1">
                    <label className="text-xs text-gray-500">Tipe Soal</label>
                    <select
                      value={qForm.question_type}
                      onChange={(e) => setQForm((f) => ({ ...f, question_type: e.target.value }))}
                      className="border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none">
                      {QUESTION_TYPES.map((t) => (
                        <option key={t.value} value={t.value}>{t.label}</option>
                      ))}
                    </select>
                  </div>
                  <div className="flex flex-col gap-1">
                    <label className="text-xs text-gray-500">Poin Soal</label>
                    <input
                      type="number" min={1} value={qForm.score}
                      onChange={(e) => setQForm((f) => ({ ...f, score: e.target.value }))}
                      className="border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none" />
                  </div>
                </div>
                <button type="submit" disabled={addingQ || !qForm.question.trim()}
                  className="px-4 py-2 text-sm bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 flex items-center gap-2 self-start">
                  {addingQ ? <FaSpinner className="animate-spin text-xs" /> : <FaPlusCircle className="text-xs" />}
                  Tambah Pertanyaan
                </button>
              </form>
            </section>

          </div>
        )}
      </div>
    </div>
  );
}

// ══════════════════════════════════════════════════════════════════
// Komponen: Modal Buat Quiz Baru
// ══════════════════════════════════════════════════════════════════
function CreateQuizModal({ isOpen, onClose, onCreated, onToast }) {
  const [contents, setContents] = useState([]);
  const [form, setForm] = useState({ content_id: '', title: '', passing_score: 70 });
  const [loading, setLoading]   = useState(false);
  const [loadingContents, setLoadingContents] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setForm({ content_id: '', title: '', passing_score: 70 });
    setLoadingContents(true);
    // Ambil semua konten, filter yang belum punya quiz
    contentService.adminList()
      .then((res) => {
        const noQuiz = (res.data || []).filter((c) => !c.quiz);
        setContents(noQuiz);
      })
      .catch(() => {})
      .finally(() => setLoadingContents(false));
  }, [isOpen]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.content_id) return;
    setLoading(true);
    try {
      await quizService.createQuiz({
        content_id:    Number(form.content_id),
        title:         form.title || undefined,
        passing_score: Number(form.passing_score),
      });
      onToast('Quiz berhasil dibuat! Tambahkan pertanyaan sekarang.');
      onCreated();
      onClose();
    } catch (err) {
      onToast(err.response?.data?.message || 'Gagal membuat quiz');
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-md">
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
          <h2 className="text-lg font-semibold text-gray-800">Buat Quiz Baru</h2>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-500">
            <FaTimes />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="px-6 py-4 flex flex-col gap-4">
          <div className="flex flex-col gap-1">
            <label className="text-sm text-gray-600">
              Materi yang Diakhiri Quiz <span className="text-red-500">*</span>
            </label>
            {loadingContents ? (
              <div className="text-sm text-gray-400 flex items-center gap-2">
                <FaSpinner className="animate-spin" /> Memuat daftar materi...
              </div>
            ) : contents.length === 0 ? (
              <p className="text-sm text-gray-400 bg-gray-50 p-3 rounded-lg">
                Semua materi sudah memiliki quiz, atau belum ada materi yang dibuat.
              </p>
            ) : (
              <select value={form.content_id}
                onChange={(e) => setForm((f) => ({ ...f, content_id: e.target.value }))}
                required
                className="border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary">
                <option value="">Pilih materi...</option>
                {contents.map((c) => (
                  <option key={c.id} value={c.id}>
                    [{c.education_level} {c.grade}] {c.title}
                  </option>
                ))}
              </select>
            )}
          </div>

          <div className="flex flex-col gap-1">
            <label className="text-sm text-gray-600">Judul Quiz (opsional)</label>
            <input value={form.title}
              onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
              placeholder="Contoh: Latihan Soal Bab 1"
              className="border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary" />
          </div>

          <div className="flex flex-col gap-1">
            <label className="text-sm text-gray-600">Nilai Minimum Lulus</label>
            <input type="number" min={0} max={100} value={form.passing_score}
              onChange={(e) => setForm((f) => ({ ...f, passing_score: e.target.value }))}
              className="border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary" />
            <span className="text-xs text-gray-400">Siswa perlu mendapat minimal {form.passing_score} poin untuk lulus</span>
          </div>
        </form>

        <div className="px-6 py-4 border-t border-gray-100 flex justify-end gap-3">
          <button onClick={onClose}
            className="px-4 py-2 text-sm text-gray-600 border border-gray-200 rounded-lg hover:bg-gray-50">
            Batal
          </button>
          <button onClick={handleSubmit} disabled={loading || !form.content_id}
            className="px-5 py-2 text-sm bg-primary text-white rounded-lg hover:bg-primary-dark disabled:opacity-50 flex items-center gap-2">
            {loading && <FaSpinner className="animate-spin text-xs" />}
            Buat Quiz
          </button>
        </div>
      </div>
    </div>
  );
}

// ══════════════════════════════════════════════════════════════════
// Halaman Utama: Manajemen Quiz
// ══════════════════════════════════════════════════════════════════
export default function QuizPage() {
  const [quizzes, setQuizzes]       = useState([]);
  const [loading, setLoading]       = useState(true);
  const [search, setSearch]         = useState('');
  const [createOpen, setCreateOpen] = useState(false);
  const [detailId, setDetailId]     = useState(null); // quizId yang sedang dikelola
  const [deleteId, setDeleteId]     = useState(null);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [toast, setToast]           = useState('');

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3500);
  };

  const fetchQuizzes = useCallback(async () => {
    setLoading(true);
    try {
      const res = await quizService.adminList();
      setQuizzes(res.data || []);
    } catch {
      setQuizzes([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchQuizzes(); }, [fetchQuizzes]);

  const handleDelete = async () => {
    if (!deleteId) return;
    setDeleteLoading(true);
    try {
      await quizService.deleteQuiz(deleteId);
      showToast('Quiz dihapus');
      fetchQuizzes();
    } catch {
      showToast('Gagal menghapus quiz');
    } finally {
      setDeleteLoading(false);
      setDeleteId(null);
    }
  };

  const filtered = quizzes.filter((q) =>
    !search ||
    q.title?.toLowerCase().includes(search.toLowerCase()) ||
    q.content?.title?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="flex flex-col gap-6">

      {/* Toast */}
      {toast && (
        <div className="fixed top-6 right-6 z-[60] bg-green-600 text-white px-5 py-3 rounded-xl shadow-lg text-sm">
          {toast}
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center justify-between">
        <button
          onClick={() => setCreateOpen(true)}
          className="flex items-center gap-2 px-4 py-2.5 bg-primary text-white rounded-xl hover:bg-primary-dark text-sm font-medium">
          <FaPlusCircle /> Buat Quiz
        </button>

        <div className="flex items-center gap-2 border border-gray-200 rounded-lg px-3 py-2">
          <FaSearch className="text-gray-400 text-sm" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari judul quiz / materi..."
            className="text-sm focus:outline-none w-52"
          />
        </div>
      </div>

      {/* Info alur */}
      <div className="bg-blue-50 border border-blue-100 rounded-xl px-4 py-3 text-sm text-blue-700 flex items-start gap-2">
        <FaBookOpen className="mt-0.5 flex-shrink-0" />
        <span>
          Alur belajar: Siswa membuka materi → membaca/menonton → mengerjakan quiz di akhir.
          Satu materi hanya bisa memiliki <strong>satu quiz</strong>.
          Klik <strong>Kelola</strong> untuk menambah pertanyaan dan opsi jawaban.
        </span>
      </div>

      {/* Tabel */}
      <div className="overflow-x-auto rounded-xl border border-gray-200 shadow-sm">
        <table className="w-full text-sm text-left">
          <thead className="bg-primary text-white uppercase text-xs">
            <tr>
              <th className="px-4 py-3">Materi Terhubung</th>
              <th className="px-4 py-3">Judul Quiz</th>
              <th className="px-4 py-3">Nilai Lulus</th>
              <th className="px-4 py-3">Jumlah Soal</th>
              <th className="px-4 py-3">Aksi</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={5} className="py-16 text-center text-gray-400">
                <FaSpinner className="animate-spin text-2xl mx-auto mb-2" /><br />Memuat data...
              </td></tr>
            ) : filtered.length === 0 ? (
              <tr><td colSpan={5} className="py-16 text-center text-gray-400">
                {search ? `Tidak ada quiz yang cocok dengan "${search}"` : 'Belum ada quiz. Klik "Buat Quiz" untuk memulai.'}
              </td></tr>
            ) : filtered.map((quiz) => (
              <tr key={quiz.id} className="border-t border-gray-100 hover:bg-gray-50">
                <td className="px-4 py-3">
                  <div>
                    <p className="font-medium text-gray-800">{quiz.content?.title || '-'}</p>
                    <p className="text-xs text-gray-400">{quiz.content?.education_level} Kelas {quiz.content?.grade}</p>
                  </div>
                </td>
                <td className="px-4 py-3 text-gray-600">{quiz.title || <span className="italic text-gray-400">Tanpa judul</span>}</td>
                <td className="px-4 py-3">
                  <span className="bg-primary/10 text-primary px-2 py-0.5 rounded-full text-xs font-medium">
                    ≥ {quiz.passing_score}
                  </span>
                </td>
                <td className="px-4 py-3 text-gray-600">
                  {quiz.questions?.length ?? '-'} soal
                </td>
                <td className="px-4 py-3">
                  <div className="flex gap-2">
                    <button
                      onClick={() => setDetailId(quiz.id)}
                      className="px-3 py-1.5 bg-primary text-white rounded-lg text-xs hover:bg-primary-dark">
                      Kelola
                    </button>
                    <button
                      onClick={() => setDeleteId(quiz.id)}
                      className="px-3 py-1.5 bg-red-500 text-white rounded-lg text-xs hover:bg-red-600 flex items-center gap-1">
                      <FaTrash /> Hapus
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {!loading && (
        <p className="text-xs text-gray-400">
          Menampilkan {filtered.length} dari {quizzes.length} quiz
        </p>
      )}

      {/* Modal Buat Quiz */}
      <CreateQuizModal
        isOpen={createOpen}
        onClose={() => setCreateOpen(false)}
        onCreated={fetchQuizzes}
        onToast={showToast}
      />

      {/* Panel Detail / Kelola Quiz */}
      {detailId && (
        <QuizDetailPanel
          quizId={detailId}
          onClose={() => { setDetailId(null); fetchQuizzes(); }}
          onToast={showToast}
        />
      )}

      {/* Dialog Konfirmasi Hapus Quiz */}
      {deleteId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
          <div className="bg-white rounded-2xl shadow-xl p-6 w-80">
            <h3 className="font-semibold text-gray-800 mb-2">Hapus Quiz?</h3>
            <p className="text-sm text-gray-500 mb-6">
              Semua pertanyaan, opsi jawaban, dan data pengerjaan siswa akan ikut terhapus.
            </p>
            <div className="flex gap-3 justify-end">
              <button onClick={() => setDeleteId(null)}
                className="px-4 py-2 text-sm text-gray-600 border border-gray-200 rounded-lg hover:bg-gray-50">
                Batal
              </button>
              <button onClick={handleDelete} disabled={deleteLoading}
                className="px-4 py-2 text-sm bg-red-500 text-white rounded-lg hover:bg-red-600 disabled:opacity-50 flex items-center gap-2">
                {deleteLoading && <FaSpinner className="animate-spin text-xs" />}
                Hapus
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
