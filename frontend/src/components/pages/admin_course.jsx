'use client';
import React, { useState, useEffect, useCallback } from 'react';
import {
  FaPlusCircle, FaSearch, FaEdit, FaTrash, FaTimes, FaSpinner,
} from 'react-icons/fa';
import { contentService } from '@/services/contentService';
import { subjectService }  from '@/services/subjectService';
import { uploadService }   from '@/services/uploadService';
import FileUploadField     from '@/components/FileUploadField';

const CONTENT_TYPES = ['video', 'article', 'pdf'];
const EDU_LEVELS    = ['SD', 'SMP', 'SMA'];
const DIFFICULTIES  = ['easy', 'medium', 'hard'];
const LABEL_MAP = { video:'Video', article:'Artikel', pdf:'PDF', easy:'Mudah', medium:'Sedang', hard:'Sulit' };

// PENTING: Tambahkan standard MIME Types agar browser (seperti Safari/Mac) tidak men-disable pilihan file PDF/Word
const ACCEPT_MAP = {
  video:   '.mp4,.mkv,.avi,.mov,.webm,video/mp4,video/webm,video/*',
  article: '.doc,.docx,.pdf,.txt,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain',
  pdf:     '.pdf,application/pdf',
};

const HINT_MAP = {
  video:   'MP4, MKV, AVI, MOV, WEBM — maks 500 MB',
  article: 'DOC, DOCX, PDF, TXT — maks 50 MB',
  pdf:     'PDF — maks 50 MB',
};
const EMPTY_FORM = {
  subject_id:'', title:'', description:'', content_type:'video',
  thumbnail_url:'', content_url:'', education_level:'SMP',
  grade:7, difficulty:'easy', estimated_minutes:15,
};

function TypeBadge({ type }) {
  const c = { video:'bg-blue-100 text-blue-700', article:'bg-green-100 text-green-700', pdf:'bg-orange-100 text-orange-700' };
  return <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${c[type]||'bg-gray-100 text-gray-600'}`}>{LABEL_MAP[type]||type}</span>;
}
function DiffBadge({ diff }) {
  const c = { easy:'bg-teal-100 text-teal-700', medium:'bg-yellow-100 text-yellow-700', hard:'bg-red-100 text-red-700' };
  return <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${c[diff]||''}`}>{LABEL_MAP[diff]||diff}</span>;
}

function ContentModal({ isOpen, onClose, onSaved, editData, subjects }) {
  const [form, setForm]       = useState(EMPTY_FORM);
  const [loading, setLoading] = useState(false);
  const [error, setError]     = useState('');
  const isEdit = Boolean(editData);

  useEffect(() => {
    setForm(editData ? {
      subject_id:editData.subject_id||'', title:editData.title||'',
      description:editData.description||'', content_type:editData.content_type||'video',
      thumbnail_url:editData.thumbnail_url||'', content_url:editData.content_url||'',
      education_level:editData.education_level||'SMP', grade:editData.grade||7,
      difficulty:editData.difficulty||'easy', estimated_minutes:editData.estimated_minutes||15,
    } : EMPTY_FORM);
    setError('');
  }, [editData, isOpen]);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.content_url) { setError('File atau URL konten wajib diisi'); return; }
    setLoading(true); setError('');
    try {
      const payload = { ...form, grade: Number(form.grade), estimated_minutes: Number(form.estimated_minutes) };
      if (isEdit) await contentService.update(editData.id, payload);
      else        await contentService.create(payload);
      onSaved(); onClose();
    } catch (err) {
      setError(err.response?.data?.message || 'Terjadi kesalahan');
    } finally { setLoading(false); }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-2xl max-h-[93vh] flex flex-col">
        <div className="flex items-center justify-between px-6 py-4 border-b">
          <h2 className="text-lg font-semibold text-gray-800">{isEdit ? 'Edit Materi' : 'Tambah Materi Baru'}</h2>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-500"><FaTimes /></button>
        </div>
        <div className="overflow-y-auto px-6 py-4 flex flex-col gap-4">
          {error && <div className="p-3 bg-red-50 border border-red-200 text-red-600 text-sm rounded-lg">{error}</div>}
          <div className="grid grid-cols-2 gap-4">
            <div className="flex flex-col gap-1">
              <label className="text-sm text-gray-600">Mata Pelajaran <span className="text-red-500">*</span></label>
              <select value={form.subject_id} onChange={set('subject_id')} required
                className="border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary">
                <option value="">Pilih mata pelajaran</option>
                {subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-sm text-gray-600">Judul <span className="text-red-500">*</span></label>
              <input value={form.title} onChange={set('title')} required placeholder="Contoh: Aljabar Linear Dasar"
                className="border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary" />
            </div>
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-sm text-gray-600">Deskripsi</label>
            <textarea value={form.description} onChange={set('description')} rows={2}
              placeholder="Deskripsi singkat materi..."
              className="border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary resize-none" />
          </div>
          <div className="grid grid-cols-3 gap-4">
            <div className="flex flex-col gap-1">
              <label className="text-sm text-gray-600">Tipe Konten <span className="text-red-500">*</span></label>
              <select value={form.content_type} onChange={set('content_type')} required
                className="border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary">
                {CONTENT_TYPES.map((t) => <option key={t} value={t}>{LABEL_MAP[t]}</option>)}
              </select>
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-sm text-gray-600">Kesulitan <span className="text-red-500">*</span></label>
              <select value={form.difficulty} onChange={set('difficulty')} required
                className="border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary">
                {DIFFICULTIES.map((d) => <option key={d} value={d}>{LABEL_MAP[d]}</option>)}
              </select>
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-sm text-gray-600">Estimasi (menit)</label>
              <input type="number" min={1} value={form.estimated_minutes} onChange={set('estimated_minutes')}
                className="border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="flex flex-col gap-1">
              <label className="text-sm text-gray-600">Jenjang <span className="text-red-500">*</span></label>
              <select value={form.education_level} onChange={set('education_level')} required
                className="border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary">
                {EDU_LEVELS.map((l) => <option key={l} value={l}>{l}</option>)}
              </select>
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-sm text-gray-600">Kelas <span className="text-red-500">*</span></label>
              <input type="number" min={1} max={12} value={form.grade} onChange={set('grade')} required
                className="border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary" />
            </div>
          </div>
          <FileUploadField
            label={`Konten ${LABEL_MAP[form.content_type]}`}
            accept={ACCEPT_MAP[form.content_type]}
            value={form.content_url}
            onUploaded={(url) => setForm((f) => ({ ...f, content_url: url }))}
            uploadFn={(file, prog) => uploadService.uploadContent(file, prog)}
            hint={HINT_MAP[form.content_type]}
            showPreview={true}
            required
          />
          <FileUploadField
            label="Thumbnail (Gambar Sampul)"
            accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
            value={form.thumbnail_url}
            onUploaded={(url) => setForm((f) => ({ ...f, thumbnail_url: url }))}
            uploadFn={(file, prog) => uploadService.uploadThumbnail(file, prog)}
            hint="JPG, PNG, WEBP — maks 10 MB"
            showPreview={true}
          />
        </div>
        <div className="px-6 py-4 border-t flex justify-end gap-3">
          <button onClick={onClose} type="button"
            className="px-4 py-2 text-sm text-gray-600 border border-gray-200 rounded-lg hover:bg-gray-50">Batal</button>
          <button onClick={handleSubmit} disabled={loading}
            className="px-5 py-2 text-sm bg-primary text-white rounded-lg hover:bg-primary-dark disabled:opacity-50 flex items-center gap-2">
            {loading && <FaSpinner className="animate-spin text-xs" />}
            {isEdit ? 'Simpan Perubahan' : 'Tambah Materi'}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function KursusPage() {
  const [contents, setContents]       = useState([]);
  const [subjects, setSubjects]       = useState([]);
  const [loading, setLoading]         = useState(true);
  const [search, setSearch]           = useState('');
  const [filterType, setFilterType]   = useState('');
  const [filterLevel, setFilterLevel] = useState('');
  const [modalOpen, setModalOpen]     = useState(false);
  const [editData, setEditData]       = useState(null);
  const [deleteId, setDeleteId]       = useState(null);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [toast, setToast]             = useState('');

  const showToast = (msg) => { setToast(msg); setTimeout(() => setToast(''), 3000); };

  const fetchContents = useCallback(async () => {
    setLoading(true);
    try {
      const res = await contentService.adminList({ content_type:filterType||undefined, education_level:filterLevel||undefined });
      setContents(res.data || []);
    } catch { setContents([]); } finally { setLoading(false); }
  }, [filterType, filterLevel]);

  useEffect(() => { 
    fetchContents(); 
  }, [fetchContents]);
  useEffect(() => { 
    subjectService.getAll().then(setSubjects).catch(() => {}); 
  }, []);

  const handleDelete = async () => {
    if (!deleteId) return;
    setDeleteLoading(true);
    try { await contentService.remove(deleteId); showToast('Materi berhasil dihapus'); fetchContents(); }
    catch { showToast('Gagal menghapus materi'); }
    finally { setDeleteLoading(false); setDeleteId(null); }
  };

  const filtered = contents.filter((c) =>
    !search || c.title.toLowerCase().includes(search.toLowerCase()) ||
    c.subject?.name?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="flex flex-col gap-6">
      {toast && <div className="fixed top-6 right-6 z-50 bg-green-600 text-white px-5 py-3 rounded-xl shadow-lg text-sm">{toast}</div>}
      <h1 className='text-3xl'>Manajemen Kursus</h1>
      <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center justify-between">
        <button onClick={() => { setEditData(null); setModalOpen(true); }}
          className="flex items-center gap-2 px-4 py-2.5 bg-primary text-white rounded-xl hover:bg-primary-dark text-sm font-medium">
          <FaPlusCircle /> Tambah Materi
        </button>
        <div className="flex flex-col sm:flex-row gap-2 w-full sm:w-auto">
          <select value={filterType} onChange={(e) => setFilterType(e.target.value)}
            className="border border-gray-200 rounded-lg px-3 py-2 text-sm">
            <option value="">Semua tipe</option>
            {CONTENT_TYPES.map((t) => <option key={t} value={t}>{LABEL_MAP[t]}</option>)}
          </select>
          <select value={filterLevel} onChange={(e) => setFilterLevel(e.target.value)}
            className="border border-gray-200 rounded-lg px-3 py-2 text-sm">
            <option value="">Semua jenjang</option>
            {EDU_LEVELS.map((l) => <option key={l} value={l}>{l}</option>)}
          </select>
          <div className="flex items-center gap-2 border border-gray-200 rounded-lg px-3 py-2">
            <FaSearch className="text-gray-400 text-sm" />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Cari judul / mapel..."
              className="text-sm focus:outline-none w-48" />
          </div>
        </div>
      </div>
      <div className="overflow-x-auto rounded-xl border border-gray-200 shadow-sm">
        <table className="w-full text-sm text-left">
          <thead className="bg-primary text-white uppercase text-xs">
            <tr>
              <th className="px-4 py-3">Judul</th><th className="px-4 py-3">Mapel</th>
              <th className="px-4 py-3">Tipe</th><th className="px-4 py-3">Jenjang</th>
              <th className="px-4 py-3">Kesulitan</th><th className="px-4 py-3">Konten</th>
              <th className="px-4 py-3">Quiz</th><th className="px-4 py-3">Aksi</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={8} className="py-16 text-center text-gray-400">
                <FaSpinner className="animate-spin text-2xl mx-auto mb-2" /><br />Memuat data...
              </td></tr>
            ) : filtered.length === 0 ? (
              <tr><td colSpan={8} className="py-16 text-center text-gray-400">
                Belum ada materi{search && ` yang cocok dengan "${search}"`}
              </td></tr>
            ) : filtered.map((item) => (
              <tr key={item.id} className="border-t border-gray-100 hover:bg-gray-50">
                <td className="px-4 py-3 max-w-xs">
                  <div className="flex items-center gap-2">
                    {item.thumbnail_url && <img src={item.thumbnail_url} alt="" className="w-10 h-10 rounded-lg object-cover flex-shrink-0 border" />}
                    <div>
                      <p className="font-medium text-gray-800 line-clamp-1">{item.title}</p>
                      {item.description && <p className="text-xs text-gray-400 line-clamp-1">{item.description}</p>}
                    </div>
                  </div>
                </td>
                <td className="px-4 py-3 text-gray-600">{item.subject?.name||'-'}</td>
                <td className="px-4 py-3"><TypeBadge type={item.content_type} /></td>
                <td className="px-4 py-3 text-gray-600">{item.education_level} / {item.grade}</td>
                <td className="px-4 py-3"><DiffBadge diff={item.difficulty} /></td>
                <td className="px-4 py-3">
                  {item.content_url
                    ? <a href={item.content_url} target="_blank" rel="noreferrer" className="text-xs bg-blue-50 text-blue-600 px-2 py-0.5 rounded-full hover:underline">Lihat</a>
                    : <span className="text-xs text-gray-400 italic">Belum ada</span>}
                </td>
                <td className="px-4 py-3">
                  {item.quiz
                    ? <span className="text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded-full">Ada</span>
                    : <span className="text-xs bg-gray-100 text-gray-500 px-2 py-0.5 rounded-full">Belum</span>}
                </td>
                <td className="px-4 py-3">
                  <div className="flex gap-2">
                    <button onClick={() => { setEditData(item); setModalOpen(true); }}
                      className="flex items-center gap-1 px-3 py-1.5 bg-yellow-400 text-yellow-900 rounded-lg text-xs hover:bg-yellow-500">
                      <FaEdit /> Edit
                    </button>
                    <button onClick={() => setDeleteId(item.id)}
                      className="flex items-center gap-1 px-3 py-1.5 bg-red-500 text-white rounded-lg text-xs hover:bg-red-600">
                      <FaTrash /> Hapus
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!loading && <p className="text-xs text-gray-400">Menampilkan {filtered.length} dari {contents.length} materi</p>}
      <ContentModal isOpen={modalOpen} onClose={() => { setModalOpen(false); setEditData(null); }}
        onSaved={() => { fetchContents(); showToast(editData ? 'Materi diperbarui' : 'Materi berhasil ditambahkan'); }}
        editData={editData} subjects={subjects} />
      {deleteId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
          <div className="bg-white rounded-2xl shadow-xl p-6 w-80">
            <h3 className="font-semibold text-gray-800 mb-2">Hapus Materi?</h3>
            <p className="text-sm text-gray-500 mb-6">Quiz dan semua data terkait akan ikut terhapus.</p>
            <div className="flex gap-3 justify-end">
              <button onClick={() => setDeleteId(null)} className="px-4 py-2 text-sm text-gray-600 border border-gray-200 rounded-lg hover:bg-gray-50">Batal</button>
              <button onClick={handleDelete} disabled={deleteLoading} className="px-4 py-2 text-sm bg-red-500 text-white rounded-lg hover:bg-red-600 disabled:opacity-50 flex items-center gap-2">
                {deleteLoading && <FaSpinner className="animate-spin text-xs" />} Hapus
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}