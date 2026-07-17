'use client';
import { useState, useEffect, useMemo } from 'react';
import { 
  FaStar, FaSearch, FaFilter, FaTrashAlt, FaBookOpen, 
  FaRegCalendarAlt, FaUserGraduate, FaChartLine, FaCheckCircle 
} from 'react-icons/fa';
import api from '../../../services/api';

export default function AdminReviewsPage() {
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // Filter & Search States
  const [search, setSearch] = useState('');
  const [ratingFilter, setRatingFilter] = useState('all');
  const [subjectFilter, setSubjectFilter] = useState('all');

  // Fetch data ulasan dari API backend
  useEffect(() => {
    const fetchReviews = async () => {
      setLoading(true);
      try {
        // Sesuaikan dengan endpoint backend Anda, misal mengambil semua data interaksi tipe 'like' / rating
        const response = await api.get('/admin/interactions?type=like');
        setReviews(response.data.data || []);
      } catch (error) {
        console.error("Gagal mengambil data ulasan:", error);
        // Fallback data dummy untuk keperluan visual jika API belum siap
        setReviews(getMockReviews());
      } finally {
        setLoading(false);
      }
    };

    fetchReviews();
  }, []);

  // Menghitung statistik berdasarkan seluruh ulasan secara dinamis
  const stats = useMemo(() => {
    if (!reviews.length) return { total: 0, average: 0, fiveStar: 0, activeCourses: 0 };
    
    const total = reviews.length;
    const sum = reviews.reduce((acc, item) => acc + (item.rating || 0), 0);
    const average = (sum / total).toFixed(1);
    const fiveStar = reviews.filter(r => r.rating === 5).length;
    const activeCourses = new Set(reviews.map(r => r.content?.title)).size;

    return { total, average, fiveStar, activeCourses };
  }, [reviews]);

  // Mendapatkan daftar mata pelajaran unik untuk dropdown filter
  const uniqueSubjects = useMemo(() => {
    const subjects = reviews.map(r => r.content?.subject?.name).filter(Boolean);
    return ['all', ...Array.from(new Set(subjects))];
  }, [reviews]);

  // Logika Filter Data Tabel
  const filteredReviews = useMemo(() => {
    return reviews.filter((rev) => {
      const matchSearch = 
        rev.user?.name?.toLowerCase().includes(search.toLowerCase()) ||
        rev.content?.title?.toLowerCase().includes(search.toLowerCase());
      
      const matchRating = ratingFilter === 'all' || rev.rating === Number(ratingFilter);
      const matchSubject = subjectFilter === 'all' || rev.content?.subject?.name === subjectFilter;

      return matchSearch && matchRating && matchSubject;
    });
  }, [reviews, search, ratingFilter, subjectFilter]);

  // Aksi Menghapus Ulasan (Opsional untuk moderasi admin)
  const handleDeleteReview = async (id) => {
    if (!window.confirm('Apakah Anda yakin ingin menghapus ulasan ini?')) return;
    try {
      await api.delete(`/admin/interactions/${id}`);
      setReviews(reviews.filter(r => r.id !== id));
      alert('Ulasan berhasil dihapus.');
    } catch (error) {
      alert('Gagal menghapus ulasan.');
    }
  };

  return (
    <div className="min-h-screen bg-gray-50/50 p-6 sm:p-8">
      <div className="max-w-7xl mx-auto space-y-8">
        
        {/* ── HEADER ─────────────────────────────────────────────── */}
        <div>
          <h1 className="text-2xl font-bold text-gray-900 tracking-tight">Manajemen Ulasan & Rating</h1>
          <p className="text-sm text-gray-500 mt-1">
            Pantau umpan balik, tingkat kepuasan siswa, dan performa materi pembelajaran.
          </p>
        </div>

        {/* ── KARTU STATISTIK RINGKAS ────────────────────────────── */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white border border-gray-100 p-5 rounded-2xl shadow-sm flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center text-xl font-bold">
              <FaUserGraduate className="text-lg" />
            </div>
            <div>
              <p className="text-xs font-medium text-gray-400 uppercase">Total Ulasan</p>
              <h3 className="text-2xl font-bold text-gray-800 mt-0.5">{stats.total}</h3>
            </div>
          </div>

          <div className="bg-white border border-gray-100 p-5 rounded-2xl shadow-sm flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-amber-50 text-amber-500 flex items-center justify-center text-xl font-bold">
              <FaStar />
            </div>
            <div>
              <p className="text-xs font-medium text-gray-400 uppercase">Rata-rata Rating</p>
              <h3 className="text-2xl font-bold text-gray-800 mt-0.5">{stats.average} <span className="text-xs text-gray-400 font-normal">/ 5.0</span></h3>
            </div>
          </div>

          <div className="bg-white border border-gray-100 p-5 rounded-2xl shadow-sm flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center text-xl font-bold">
              <FaCheckCircle className="text-lg" />
            </div>
            <div>
              <p className="text-xs font-medium text-gray-400 uppercase">Rating 5 Bintang</p>
              <h3 className="text-2xl font-bold text-gray-800 mt-0.5">{stats.fiveStar} ulasan</h3>
            </div>
          </div>

          <div className="bg-white border border-gray-100 p-5 rounded-2xl shadow-sm flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center text-xl font-bold">
              <FaChartLine className="text-lg" />
            </div>
            <div>
              <p className="text-xs font-medium text-gray-400 uppercase">Materi Dinilai</p>
              <h3 className="text-2xl font-bold text-gray-800 mt-0.5">{stats.activeCourses} Materi</h3>
            </div>
          </div>
        </div>

        {/* ── KONTROL FILTER & PENCARIAN ──────────────────────────── */}
        <div className="bg-white border border-gray-100 p-4 rounded-2xl shadow-sm flex flex-col md:flex-row gap-4 items-center justify-between">
          {/* Input Cari */}
          <div className="w-full md:w-96 flex items-center gap-2 bg-gray-50 border border-gray-200/80 rounded-xl px-3 py-2">
            <FaSearch className="text-gray-400 text-sm flex-shrink-0" />
            <input 
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nama siswa atau judul materi..."
              className="w-full bg-transparent text-sm text-gray-700 placeholder-gray-400 focus:outline-none"
            />
          </div>

          {/* Opsi Group Dropdown */}
          <div className="w-full md:w-auto flex flex-wrap sm:flex-nowrap gap-3 items-center">
            {/* Filter Rating */}
            <div className="w-full sm:w-40 flex items-center gap-1.5 bg-gray-50 border border-gray-200/80 rounded-xl px-3 py-2">
              <FaStar className="text-amber-400 text-xs" />
              <select 
                value={ratingFilter}
                onChange={(e) => setRatingFilter(e.target.value)}
                className="w-full bg-transparent text-xs font-medium text-gray-600 focus:outline-none cursor-pointer"
              >
                <option value="all">Semua Bintang</option>
                <option value="5">5 Bintang</option>
                <option value="4">4 Bintang</option>
                <option value="3">3 Bintang</option>
                <option value="2">2 Bintang</option>
                <option value="1">1 Bintang</option>
              </select>
            </div>

            {/* Filter Mata Pelajaran */}
            <div className="w-full sm:w-44 flex items-center gap-1.5 bg-gray-50 border border-gray-200/80 rounded-xl px-3 py-2">
              <FaFilter className="text-gray-400 text-xs" />
              <select 
                value={subjectFilter}
                onChange={(e) => setSubjectFilter(e.target.value)}
                className="w-full bg-transparent text-xs font-medium text-gray-600 focus:outline-none cursor-pointer capitalize"
              >
                {uniqueSubjects.map((subject) => (
                  <option key={subject} value={subject}>
                    {subject === 'all' ? 'Semua Pelajaran' : subject}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* ── TABEL DATA ULASAN & RATING ─────────────────────────── */}
        <div className="bg-white border border-gray-100 rounded-2xl shadow-sm overflow-hidden">
          {loading ? (
            <div className="p-20 text-center text-sm text-gray-400 animate-pulse">
              Memuat data ulasan siswa...
            </div>
          ) : filteredReviews.length === 0 ? (
            <div className="p-16 text-center space-y-3">
              <div className="w-12 h-12 bg-gray-50 rounded-full flex items-center justify-center mx-auto text-gray-300 text-xl">
                <FaBookOpen />
              </div>
              <p className="text-sm text-gray-400 max-w-xs mx-auto">
                Tidak ada ulasan materi yang cocok dengan kriteria pencarian atau filter Anda.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-gray-50/70 border-b border-gray-100 text-[11px] font-bold uppercase tracking-wider text-gray-400">
                    <th className="py-4 px-6">Siswa</th>
                    <th className="py-4 px-6">Materi Belajar</th>
                    <th className="py-4 px-6 text-center">Rating</th>
                    <th className="py-4 px-6">Tanggal Penilaian</th>
                    <th className="py-4 px-6 text-center">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50 text-sm">
                  {filteredReviews.map((rev) => (
                    <tr key={rev.id} className="hover:bg-gray-50/40 transition-colors">
                      {/* Kolom Siswa */}
                      <td className="py-4 px-6">
                        <div>
                          <p className="font-semibold text-gray-800">{rev.user?.name || 'Siswa Anonim'}</p>
                          <p className="text-xs text-gray-400 mt-0.5">{rev.user?.email || 'Tidak ada email'}</p>
                        </div>
                      </td>
                      
                      {/* Kolom Judul Materi */}
                      <td className="py-4 px-6 max-w-xs">
                        <div>
                          <p className="font-medium text-gray-800 truncate">{rev.content?.title || 'Materi Terhapus'}</p>
                          <span className="inline-block mt-1 text-[10px] font-semibold px-2 py-0.5 rounded-md bg-gray-100 text-gray-500 capitalize">
                            {rev.content?.subject?.name || 'Umum'}
                          </span>
                        </div>
                      </td>

                      {/* Kolom Bintang Rating */}
                      <td className="py-4 px-6 text-center">
                        <div className="flex items-center justify-center gap-0.5">
                          {[1, 2, 3, 4, 5].map((star) => (
                            <FaStar 
                              key={star} 
                              className={`text-xs ${star <= (rev.rating || 0) ? 'text-amber-400' : 'text-gray-200'}`} 
                            />
                          ))}
                        </div>
                      </td>

                      {/* Kolom Tanggal */}
                      <td className="py-4 px-6 text-gray-500 text-xs whitespace-nowrap">
                        <div className="flex items-center gap-1.5">
                          <FaRegCalendarAlt className="text-gray-300" />
                          {rev.created_at ? new Date(rev.created_at).toLocaleDateString('id-ID', {
                            day: 'numeric', month: 'short', year: 'numeric'
                          }) : '-'}
                        </div>
                      </td>

                      {/* Kolom Tombol Hapus Modifikasi */}
                      <td className="py-4 px-6 text-center">
                        <button 
                          onClick={() => handleDeleteReview(rev.id)}
                          className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-xl transition-colors inline-flex items-center justify-center"
                          title="Hapus Ulasan"
                        >
                          <FaTrashAlt className="text-xs" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

      </div>
    </div>
  );
}

// Helper Mock Data jika API backend belum terintegrasi penuh
function getMockReviews() {
  return [
    {
      id: 1,
      rating: 5,
      created_at: '2026-06-28T04:23:00Z',
      user: { name: 'Budi Setiawan', email: 'budi@siswa.id' },
      content: { title: 'Aljabar Linear dan Penerapan Vektor', subject: { name: 'Matematika' } }
    },
    {
      id: 2,
      rating: 4,
      created_at: '2026-07-01T08:12:00Z',
      user: { name: 'Siti Aminah', email: 'siti@siswa.id' },
      content: { title: 'Hukum Newton dan Dinamika Gerak', subject: { name: 'Fisika' } }
    },
    {
      id: 3,
      rating: 5,
      created_at: '2026-07-02T11:45:00Z',
      user: { name: 'Rian Hidayat', email: 'rian@siswa.id' },
      content: { title: 'Struktur Atom dan Tabel Periodik', subject: { name: 'Kimia' } }
    },
    {
      id: 4,
      rating: 3,
      created_at: '2026-07-03T01:30:00Z',
      user: { name: 'Amalia Putri', email: 'amalia@siswa.id' },
      content: { title: 'Persamaan Kuadrat Sederhana', subject: { name: 'Matematika' } }
    },
  ];
}