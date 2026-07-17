'use client';
import React, { useState, useEffect } from 'react';
import { subjectService } from '../../../services/subjectService'; // Pastikan path import ini sesuai dengan folder project kamu

const Category = () => {
  const [subjects, setSubjects] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  
  // State untuk Modal (Tambah & Edit)
  const [showModal, setShowModal] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [editId, setEditId] = useState(null);
  
  const [formData, setFormData] = useState({
    name: '',
    description: ''
  });

  // Fetch Data Mata Pelajaran dari API
  const fetchSubjects = async () => {
    try {
      const data = await subjectService.getAll();
      setSubjects(data || []); 
    } catch (error) {
      console.error("Gagal mengambil data mata pelajaran:", error);
    }
  };

  useEffect(() => {
    fetchSubjects();
  }, []);

  // Handler Hapus Mata Pelajaran
  const handleDelete = async (id, name) => {
    if (window.confirm(`Menghapus "${name}" juga akan menghapus semua materi dan quiz di dalamnya secara permanen. Lanjutkan?`)) {
      try {
        await subjectService.delete(id);
        alert('Mata pelajaran berhasil dihapus!');
        fetchSubjects(); // Refresh tabel
      } catch (error) {
        console.error("Gagal menghapus kategori:", error);
        alert('Gagal menghapus mata pelajaran.');
      }
    }
  };

  // Handler Buka Modal Tambah
  const handleOpenAdd = () => {
    setIsEditMode(false);
    setFormData({ name: '', description: '' });
    setShowModal(true);
  };

  // Handler Buka Modal Edit
  const handleOpenEdit = (subject) => {
    setIsEditMode(true);
    setEditId(subject.id);
    setFormData({ name: subject.name, description: subject.description });
    setShowModal(true);
  };

  // Handler Submit Form (Untuk Tambah maupun Edit)
  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (isEditMode) {
        await subjectService.update(editId, formData);
        alert('Mata pelajaran berhasil diperbarui!');
      } else {
        await subjectService.create(formData);
        alert('Mata pelajaran baru berhasil ditambahkan!');
      }
      setShowModal(false);
      fetchSubjects(); // Refresh tabel setelah simpan
    } catch (error) {
      console.error("Gagal menyimpan kategori:", error);
      alert('Gagal menyimpan data mata pelajaran.');
    }
  };

  // Filter pencarian berdasarkan input teks di search bar
  const filteredSubjects = subjects.filter(sub => 
    sub.name?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="p-8 bg-gray-50 min-h-screen font-sans text-gray-800 w-full">
      {/* Header & Actions */}
      <h1 className="text-2xl font-semibold mb-6 text-gray-800">Manajemen Kategori (Mata Pelajaran)</h1>
      
      <div className="flex justify-between items-center mb-6">
        <button 
          className="bg-[#1e3a3a] hover:bg-[#152929] text-white px-4 py-2 rounded-md text-sm flex items-center gap-2 transition duration-200 shadow-sm"
          onClick={handleOpenAdd}
        >
          <span className="text-lg leading-none">+</span> Tambah Kategori
        </button>
        
        <div className="relative">
          <input 
            type="text" 
            placeholder="🔍 Cari mata pelajaran..." 
            className="w-72 px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#1e3a3a] text-sm"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
      </div>

      {/* Tabel Data */}
      <div className="bg-white rounded-lg shadow-sm overflow-hidden border border-gray-200">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-[#1e3a3a] text-white text-xs uppercase tracking-wider">
              <th className="py-4 px-6 font-medium w-16">NO</th>
              <th className="py-4 px-6 font-medium w-1/4">MATA PELAJARAN</th>
              <th className="py-4 px-6 font-medium w-1/3">DESKRIPSI</th>
              <th className="py-4 px-6 font-medium w-32">ISI KONTEN</th>
              <th className="py-4 px-6 font-medium w-48">AKSI</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {filteredSubjects.length > 0 ? (
              filteredSubjects.map((subject, index) => {
                
                // MENGAMBIL ARRAY MATERI (Kebal dari huruf besar/kecil object Sequelize)
                const materiList = subject.Contents || subject.contents || [];
                const totalMateri = materiList.length;

                // MENGHITUNG TOTAL QUIZ DARI SELURUH MATERI
                const totalQuiz = materiList.reduce((acc, content) => {
                  const qData = content.Quizzes || content.quizzes || content.Quiz || content.quiz;
                  if (Array.isArray(qData)) return acc + qData.length;
                  if (qData) return acc + 1;
                  return acc;
                }, 0);

                return (
                  <tr key={subject.id} className="hover:bg-gray-50 transition-colors">
                    <td className="py-4 px-6 text-sm text-gray-600">{index + 1}</td>
                    <td className="py-4 px-6 text-sm font-semibold text-gray-800">{subject.name}</td>
                    <td className="py-4 px-6 text-sm text-gray-500">{subject.description || '-'}</td>
                    
                    {/* Kolom Indikator Isi Konten (Materi / Quiz) */}
                    <td className="py-4 px-6">
                      <div className="flex flex-col gap-2 items-start">
                        <span className="bg-blue-50 text-blue-700 border border-blue-200 text-[11px] px-2.5 py-0.5 rounded-full font-semibold whitespace-nowrap">
                          Materi: {totalMateri}
                        </span>
                        <span className="bg-purple-50 text-purple-700 border border-purple-200 text-[11px] px-2.5 py-0.5 rounded-full font-semibold whitespace-nowrap">
                          Quiz: {totalQuiz}
                        </span>
                      </div>
                    </td>

                    {/* Tombol Aksi (Edit & Hapus) */}
                    <td className="py-4 px-6">
                      <div className="flex gap-2">
                        <button 
                          className="bg-amber-400 hover:bg-amber-500 text-black px-3 py-1.5 rounded text-xs font-medium flex items-center gap-1.5 transition"
                          onClick={() => handleOpenEdit(subject)}
                        >
                          <span>📝</span> Edit
                        </button>
                        <button 
                          className="bg-red-500 hover:bg-red-600 text-white px-3 py-1.5 rounded text-xs font-medium flex items-center gap-1.5 transition"
                          onClick={() => handleDelete(subject.id, subject.name)}
                        >
                          <span>🗑️</span> Hapus
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            ) : (
              <tr>
                <td colSpan="5" className="py-10 text-center text-gray-500 text-sm">
                  Tidak ada data mata pelajaran.
                </td>
              </tr>
            )}
          </tbody>
        </table>
        
        {/* Footer Tabel */}
        <div className="py-3 px-6 bg-gray-50 border-t border-gray-100 text-xs text-gray-500">
          Menampilkan {filteredSubjects.length} kategori
        </div>
      </div>

      {/* Modal Form Tambah / Edit */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex justify-center items-center z-50">
          <div className="bg-white w-[450px] p-6 rounded-lg shadow-xl">
            <h2 className="text-xl font-semibold mb-5 text-gray-800">
              {isEditMode ? 'Edit Mata Pelajaran' : 'Tambah Mata Pelajaran'}
            </h2>
            
            <form onSubmit={handleSubmit}>
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Nama Mata Pelajaran
                </label>
                <input 
                  type="text" 
                  required 
                  value={formData.name}
                  onChange={(e) => setFormData({...formData, name: e.target.value})}
                  placeholder="Contoh: Matematika Lanjut"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#1e3a3a] text-sm"
                />
              </div>
              
              <div className="mb-6">
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Deskripsi (Opsional)
                </label>
                <textarea 
                  rows="3"
                  value={formData.description}
                  onChange={(e) => setFormData({...formData, description: e.target.value})}
                  placeholder="Masukkan deskripsi singkat..."
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#1e3a3a] text-sm"
                ></textarea>
              </div>
              
              <div className="flex justify-end gap-3">
                <button 
                  type="button" 
                  className="bg-gray-200 hover:bg-gray-300 text-gray-800 px-4 py-2 rounded-md text-sm font-medium transition"
                  onClick={() => setShowModal(false)}
                >
                  Batal
                </button>
                <button 
                  type="submit" 
                  className="bg-[#1e3a3a] hover:bg-[#152929] text-white px-4 py-2 rounded-md text-sm font-medium transition"
                >
                  {isEditMode ? 'Simpan Perubahan' : 'Tambah Kategori'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Category;