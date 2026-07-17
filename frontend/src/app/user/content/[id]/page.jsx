'use client';
import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import {
  FaRobot, FaUsers, FaChartLine, FaBookOpen, FaSearch,
  FaTimes, FaRedo, FaChevronRight, FaStar, FaPlay, FaQuestionCircle,
} from 'react-icons/fa';
import { ContentCardSm, ContentCardMd, ContentCardLg, ALGO_BADGE } from '../../../../components/molecules/contentCard';
import { useRecommendations } from '../../../../hooks/useRecommendation';
import api from '../../../../services/api';

function getUser() {
  try { return JSON.parse(localStorage.getItem('user') || 'null'); } catch { return null; }
}

function SkeletonSm() {
  return (
    <div className="flex-shrink-0 w-52 rounded-2xl border border-gray-100 animate-pulse">
      <div className="h-28 bg-gray-200 rounded-t-2xl" />
      <div className="p-3 space-y-2">
        <div className="h-3 bg-gray-200 rounded w-3/4" />
        <div className="h-3 bg-gray-200 rounded w-1/2" />
      </div>
    </div>
  );
}

function SkeletonMd() {
  return (
    <div className="rounded-2xl border border-gray-100 animate-pulse">
      <div className="h-40 bg-gray-200 rounded-t-2xl" />
      <div className="p-4 space-y-2">
        <div className="h-4 bg-gray-200 rounded w-3/4" />
        <div className="h-3 bg-gray-200 rounded w-1/2" />
        <div className="h-8 bg-gray-200 rounded-xl mt-3" />
      </div>
    </div>
  );
}

function AlgoHeader({ icon: Icon, iconBg, title, subtitle, badge, count, onRefresh, loading }) {
  return (
    <div className="flex items-center justify-between mb-4">
      <div className="flex items-center gap-3">
        <div className={`w-10 h-10 rounded-xl ${iconBg} flex items-center justify-center`}>
          <Icon className="text-white" />
        </div>
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-base font-bold text-gray-800">{title}</h2>
            {badge && (
              <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${ALGO_BADGE[badge]?.cls}`}>
                {ALGO_BADGE[badge]?.label}
              </span>
            )}
          </div>
          <p className="text-xs text-gray-400">{subtitle}</p>
        </div>
      </div>
      <div className="flex items-center gap-3">
        {count != null && !loading && (
          <span className="text-xs font-semibold text-gray-500 bg-gray-100 px-2.5 py-1 rounded-full">
            {count} materi
          </span>
        )}
        {onRefresh && (
          <button onClick={onRefresh} disabled={loading}
            className="p-2 text-gray-400 hover:text-primary hover:bg-primary/5 rounded-lg transition-colors disabled:opacity-40">
            <FaRedo className={`text-xs ${loading ? 'animate-spin' : ''}`} />
          </button>
        )}
      </div>
    </div>
  );
}

export default function RecommendationsPage() {
  const router = useRouter();
  const user = getUser();

  const [allContents, setAllContents] = useState([]);
  const [interactions, setInteractions] = useState([]);
  const [preferences, setPreferences] = useState({});
  const [progressMap, setProgressMap] = useState({});

  const [backendHybrid, setBackendHybrid] = useState([]);
  const [backendCollab, setBackendCollab] = useState([]);
  const [backendRule, setBackendRule] = useState([]);

  const [loading, setLoading] = useState(true);
  const [reloading, setReloading] = useState({ hybrid: false, collab: false, rule: false });

  const [search, setSearch] = useState('');
  const [activeFilter, setActiveFilter] = useState('all');
  const [selectedCourse, setSelectedCourse] = useState(null);

  useEffect(() => { if (!user) router.replace('/login'); }, [user]);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [contentsRes, interRes, prefRes, hybridRes, collabRes, ruleRes] =
        await Promise.allSettled([
          api.get('/contents').then(r => r.data.data || []),
          api.get('/interactions/me').then(r => r.data.data || []),
          api.get('/analytics/subject-preference').then(r => r.data.data || []),
          api.get('/recommendations/hybrid?limit=15').then(r => r.data.data || []),
          api.get('/recommendations/collaborative?limit=15').then(r => r.data.data || []),
          api.get('/recommendations/questionnaire').then(r => r.data.data || []).catch(() => []),
        ]);

      if (contentsRes.status === 'fulfilled') setAllContents(contentsRes.value);
      if (interRes.status === 'fulfilled') {
        setInteractions(interRes.value);
        const pm = {};
        for (const i of interRes.value) {
          const cid = Number(i.content_id);
          if (i.interaction_type === 'complete') pm[cid] = 'completed';
          else if (!pm[cid]) pm[cid] = 'in_progress';
        }
        setProgressMap(pm);
      }
      if (prefRes.status === 'fulfilled') {
        const subjects = prefRes.value;
        const top = [...subjects].sort((a, b) => b.score - a.score)[0];
        setPreferences({ favorite_subject: top?.subject_name });
      }
      if (hybridRes.status === 'fulfilled') setBackendHybrid(hybridRes.value);
      if (collabRes.status === 'fulfilled') setBackendCollab(collabRes.value);
      if (ruleRes.status === 'fulfilled') setBackendRule(ruleRes.value);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { if (user) fetchData(); }, [user?.id]);

  const refreshSection = async (section) => {
    setReloading((r) => ({ ...r, [section]: true }));
    try {
      if (section === 'hybrid') {
        const r = await api.get('/recommendations/hybrid?limit=15');
        setBackendHybrid(r.data.data || []);
      } else if (section === 'collab') {
        const r = await api.get('/recommendations/collaborative?limit=15');
        setBackendCollab(r.data.data || []);
      } else if (section === 'rule') {
        const r = await api.get('/recommendations/questionnaire');
        setBackendRule(r.data.data || []);
      }
    } catch {}
    setReloading((r) => ({ ...r, [section]: false }));
  };

  const { ruleBasedRecs, collaborativeRecs, hybridRecs } = useRecommendations({
    contents: allContents, interactions, currentUser: user,
    userPreferences: preferences, limit: 15,
  });

  const hybridItems = backendHybrid.length ? backendHybrid : hybridRecs;
  const collabItems = backendCollab.length ? backendCollab : collaborativeRecs;
  const ruleItems = backendRule.length ? backendRule : ruleBasedRecs;

  const contentMap = new Map(allContents.map((c) => [Number(c.id), c]));

  function hydrate(items, algo) {
    return items
      .map((i) => {
        const cid = Number(i.id || i.content_id);
        const c = contentMap.get(cid);
        return c ? { ...c, content_id: cid, score: i.score, _algo: algo } : null;
      })
      .filter(Boolean);
  }

  const hybridHydrated = hydrate(hybridItems, 'hybrid');
  const collabHydrated = hydrate(collabItems, 'collaborative');
  const ruleHydrated = hydrate(ruleItems, 'rule-based');

  const applyFilter = (items) => items.filter((c) => {
    const matchSearch = !search ||
      c.title?.toLowerCase().includes(search.toLowerCase()) ||
      c.subject?.name?.toLowerCase().includes(search.toLowerCase()) ||
      c.description?.toLowerCase().includes(search.toLowerCase());
    const matchType = activeFilter === 'all' || c.content_type === activeFilter;
    return matchSearch && matchType;
  });

  const hybridFiltered = applyFilter(hybridHydrated);
  const collabFiltered = applyFilter(collabHydrated);
  const ruleFiltered = applyFilter(ruleHydrated);

  const hybridDisplayed = search ? hybridFiltered : hybridFiltered.slice(0, 5);
  const ruleDisplayed = search ? ruleFiltered : ruleFiltered.slice(0, 5);
  const collabDisplayed = search ? collabFiltered : collabFiltered.slice(0, 5);

  if (!user) return null;

  return (
    <div className="min-h-screen bg-gray-50 pb-20">
      {/* ── HEADER ─────────────────────────────────────────────── */}
      <div className="bg-gradient-to-br from-primary-dark to-primary px-6 py-8">
        <div className="max-w-5xl mx-auto">
          <p className="text-white/70 text-sm mb-1">Sistem Rekomendasi Pintar</p>
          <h1 className="text-2xl font-bold text-white mb-1">Rekomendasi Belajar</h1>
          <p className="text-white/60 text-sm">
            {user.education_level} Kelas {user.grade} · Menampilkan Top 5 (Cari materi untuk melihat semua)
          </p>

          <div className="mt-5 flex flex-col sm:flex-row gap-3">
            <div className="flex-1 flex items-center gap-2 bg-white/15 border border-white/20 rounded-xl px-4 py-2.5">
              <FaSearch className="text-white/50 text-sm flex-shrink-0" />
              <input value={search} onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari materi atau mata pelajaran (cth: Matematika)..." 
                className="flex-1 bg-transparent text-white placeholder-white/40 text-sm focus:outline-none" />
              {search && <button onClick={() => setSearch('')}><FaTimes className="text-white/50 text-sm" /></button>}
            </div>
            <div className="flex gap-2">
              {['all', 'video', 'article', 'pdf'].map((t) => (
                <button key={t} onClick={() => setActiveFilter(t)}
                  className={`px-3 py-2 rounded-xl text-xs font-medium transition-colors flex-shrink-0
                    ${activeFilter === t ? 'bg-white text-primary' : 'bg-white/15 text-white hover:bg-white/25'}`}>
                  {t === 'all' ? 'Semua' : t === 'video' ? 'Video' : t === 'article' ? 'Artikel' : 'PDF'}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-4 py-8 flex flex-col gap-10">

        <section>
          <AlgoHeader icon={FaRobot} iconBg="bg-gradient-to-br from-violet-500 to-purple-600"
            title="Top Picks Untukmu" subtitle="Kombinasi cerdas multi-algoritma berdasarkan minat belajar Anda"
            badge="hybrid" count={hybridDisplayed.length}
            onRefresh={() => refreshSection('hybrid')} loading={reloading.hybrid} />

          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {[0, 1, 2].map((i) => <SkeletonMd key={i} />)}
            </div>
          ) : hybridDisplayed.length === 0 ? (
            <EmptyState message="Materi tidak ditemukan. Coba ganti kata kunci pencarian Anda." />
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-5">
                {hybridDisplayed.slice(0, 3).map((c, i) => (
                  <div 
                    key={c.id} 
                    onClickCapture={(e) => { 
                      e.preventDefault(); 
                      e.stopPropagation(); 
                      setSelectedCourse(c); 
                    }} 
                    className="cursor-pointer"
                  >
                    <ContentCardLg content={c} algo="hybrid" rank={i + 1} />
                  </div>
                ))}
              </div>
              {hybridDisplayed.length > 3 && (
                <div className="flex gap-3 overflow-x-auto pb-2" style={{ scrollbarWidth: 'none' }}>
                  {hybridDisplayed.slice(3).map((c) => (
                    <div 
                      key={c.id} 
                      onClickCapture={(e) => { 
                        e.preventDefault(); 
                        e.stopPropagation(); 
                        setSelectedCourse(c); 
                      }} 
                      className="cursor-pointer"
                    >
                      <ContentCardSm content={c} algo="hybrid" progress={progressMap[Number(c.id)]} />
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </section>

        <section>
          <AlgoHeader icon={FaChartLine} iconBg="bg-gradient-to-br from-orange-500 to-amber-400"
            title="Sesuai Tingkat Kelasmu" subtitle="Penyaringan kaku berdasarkan jenjang pendidikan resmi pengguna"
            badge="rule-based" count={ruleDisplayed.length}
            onRefresh={() => refreshSection('rule')} loading={reloading.rule} />

          {loading ? (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {[0, 1, 2, 3].map((i) => <SkeletonMd key={i} />)}
            </div>
          ) : ruleDisplayed.length === 0 ? (
            <EmptyState message="Materi berdasar jenjang tidak ditemukan." />
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
              {ruleDisplayed.map((c) => (
                <div 
                  key={c.id} 
                  onClickCapture={(e) => { 
                    e.preventDefault(); 
                    e.stopPropagation(); 
                    setSelectedCourse(c); 
                  }} 
                  className="cursor-pointer"
                >
                  <ContentCardMd content={c} algo="rule-based" progress={progressMap[Number(c.id)]} />
                </div>
              ))}
            </div>
          )}
        </section>

        <section>
          <AlgoHeader icon={FaUsers} iconBg="bg-gradient-to-br from-blue-500 to-cyan-500"
            title="Populer Di Kalangan Siswa Lain"
            subtitle="Dihasilkan dari kemiripan ulasan dan pola belajar Anda dengan siswa sekelas"
            badge="collaborative" count={collabDisplayed.length}
            onRefresh={() => refreshSection('collab')} loading={reloading.collab} />

          {loading ? (
            <div className="flex gap-3 overflow-x-auto pb-2">
              {[0, 1, 2, 3].map((i) => <SkeletonSm key={i} />)}
            </div>
          ) : collabDisplayed.length === 0 ? (
            <EmptyState message="Berikan rating ulasan pada materi agar sistem collaborative memproses preferensi Anda." />
          ) : (
            <div className="flex gap-3 overflow-x-auto pb-2" style={{ scrollbarWidth: 'none' }}>
              {collabDisplayed.map((c) => (
                <div 
                  key={c.id} 
                  onClickCapture={(e) => { 
                    e.preventDefault(); 
                    e.stopPropagation(); 
                    setSelectedCourse(c); 
                  }} 
                  className="cursor-pointer"
                >
                  <ContentCardSm content={c} algo="collaborative" progress={progressMap[Number(c.id)]} />
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {selectedCourse && (
        <CourseDetailModal
          course={selectedCourse}
          onClose={() => setSelectedCourse(null)}
          onRefreshData={fetchData}
        />
      )}
    </div>
  );
}

function EmptyState({ message }) {
  return (
    <div className="flex items-center gap-4 px-5 py-7 bg-white border border-dashed border-gray-200 rounded-2xl">
      <div className="w-10 h-10 rounded-xl bg-gray-50 flex items-center justify-center flex-shrink-0">
        <FaBookOpen className="text-gray-300 text-lg" />
      </div>
      <p className="text-sm text-gray-400 flex-1">{message}</p>
    </div>
  );
}

function CourseDetailModal({ course, onClose, onRefreshData }) {
  const router = useRouter();
  const [rating, setRating] = useState(5);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const attachedQuiz = course.Quiz || course.quiz;

  // 1. Aksi Mulai Belajar (Baru pindah ke rute detail materi di sini)
  const handleStartLearning = async () => {
    try {
      await api.post(`/contents/${course.id}/toggle`, { type: 'view' }).catch(() => {});
      router.push(`/content/${course.id}`); 
      onClose(); 
    } catch (err) {
      console.error(err);
    }
  };

  // 2. Aksi Mengerjakan Kuis
  const handleStartQuiz = () => {
    if (!attachedQuiz || !attachedQuiz.id) {
      alert("Maaf, kuis untuk materi ini belum tersedia.");
      return;
    }
    router.push(`/user/quiz/${attachedQuiz.id}`);
  };

  // 3. Aksi Mengirimkan Ulasan/Rating
  const handleSubmitReview = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      await api.post(`/interactions`, {
        content_id: Number(course.id),
        interaction_type: 'like',
        rating: Number(rating)
      });
      
      alert('Terima kasih! Rating berhasil dikirim untuk meningkatkan rekomendasi belajar Anda.');
      onRefreshData();
      onClose();
    } catch (err) {
      console.error(err);
      alert('Gagal mengirim ulasan rating. Silakan coba lagi nanti.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in">
      <div className="bg-white w-full max-w-md rounded-3xl overflow-hidden shadow-2xl relative max-h-[90vh] overflow-y-auto">
        
        <button onClick={onClose} className="absolute top-4 right-4 z-10 w-8 h-8 flex items-center justify-center bg-black/40 text-white rounded-full hover:bg-black/60 transition-colors">
          <FaTimes />
        </button>

        <div className="w-full h-48 bg-gray-200 relative">
          <img
            src={course.thumbnail_url || 'https://via.placeholder.com/400x200?text=Materi+Pembelajaran'}
            alt={course.title}
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent flex items-end p-5">
            <span className="bg-primary text-white text-[10px] font-bold px-2 py-1 rounded uppercase tracking-wide">
              {course.content_type || 'Materi'}
            </span>
          </div>
        </div>

        <div className="p-6">
          <h2 className="text-xl font-bold text-gray-800 mb-2 leading-tight">{course.title}</h2>
          
          <div className="flex flex-wrap gap-2 text-xs font-medium text-gray-500 mb-4">
            <span className="bg-gray-100 px-2.5 py-1 rounded-full">{course.subject?.name || 'Umum'}</span>
            <span className="bg-gray-100 px-2.5 py-1 rounded-full">{course.difficulty || 'Menengah'}</span>
            <span className="bg-gray-100 px-2.5 py-1 rounded-full">{course.estimated_minutes || 0} Menit</span>
          </div>
          
          <p className="text-sm text-gray-600 mb-6 line-clamp-3">
            {course.description || 'Tidak ada deskripsi rinci untuk materi ini.'}
          </p>

          <div className="flex flex-col gap-3 mb-6">
            <button
              onClick={handleStartLearning}
              className="w-full py-3 bg-primary hover:bg-primary-dark text-white rounded-xl font-semibold flex justify-center items-center gap-2 transition-colors"
            >
              <FaPlay className="text-xs" /> Mulai Belajar
            </button>
            
            <button
              onClick={handleStartQuiz}
              className={`w-full py-3 rounded-xl font-semibold flex justify-center items-center gap-2 transition-colors ${
                attachedQuiz
                  ? 'bg-white border border-gray-200 hover:bg-gray-50 text-gray-700'
                  : 'bg-gray-100 text-gray-400 cursor-not-allowed'
              }`}
            >
              <FaQuestionCircle className={attachedQuiz ? 'text-primary' : 'text-gray-300'} />
              {attachedQuiz ? 'Kerjakan Quiz' : 'Quiz Belum Tersedia'}
            </button>
          </div>

          <hr className="mb-5 border-gray-100" />

          <div>
            <h3 className="text-sm font-bold text-gray-800 mb-2 flex items-center gap-2">
              <FaStar className="text-amber-400" /> Berikan Penilaian Materi
            </h3>
            <p className="text-[11px] text-gray-400 mb-3">
              Rating Anda membantu sistem AI mengenali materi kesukaan Anda dan siswa lainnya.
            </p>
            
            <form onSubmit={handleSubmitReview} className="flex flex-col gap-3">
              <div className="flex gap-3 justify-center py-2.5 bg-gray-50 rounded-xl">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    type="button"
                    key={star}
                    onClick={() => setRating(star)}
                    className={`text-3xl transition-transform active:scale-95 ${rating >= star ? 'text-amber-400' : 'text-gray-200'}`}
                  >
                    ★
                  </button>
                ))}
              </div>
              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-2 bg-gray-800 hover:bg-black text-white text-xs font-semibold rounded-xl transition-colors disabled:opacity-50"
              >
                {isSubmitting ? 'Mengirim Rating...' : `Kirim ${rating} Bintang`}
              </button>
            </form>
          </div>

        </div>
      </div>
    </div>
  );
}