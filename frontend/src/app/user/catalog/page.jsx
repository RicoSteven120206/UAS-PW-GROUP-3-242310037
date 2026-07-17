'use client';
/**
 * Katalog User — menggunakan useRecommendations (useMemo)
 *
 * Dua sumber rekomendasi berjalan PARALEL:
 *   1. Backend API  → /api/recommendations/hybrid, collaborative, dll
 *                     (akurat, hasil model terlatih penuh)
 *   2. Client-side  → useRecommendations (useMemo) dengan data yang sudah di-fetch
 *                     (instan, tidak perlu request tambahan)
 *
 * Strategi render:
 *   - Saat fetch belum selesai → tampilkan client-side recs (instant dari useMemo)
 *   - Saat fetch selesai → update dengan hasil backend (lebih akurat)
 */

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { FaVideo, FaFilePdf, FaFileAlt, FaSearch, FaClock, FaGraduationCap,
         FaRobot, FaUsers, FaChartLine, FaBookOpen, FaPlay, FaCheckCircle,
         FaTimes, FaChevronRight } from 'react-icons/fa';
import { useRecommendations } from '../../../hooks/useRecommendation';
import api from '../../../services/authService';

// ── Konstanta ──────────────────────────────────────────────────
const TYPE_CFG = {
  video:   { icon: FaVideo,   label: 'Video',   gradient: 'from-blue-600 to-blue-400'   },
  article: { icon: FaFileAlt, label: 'Artikel', gradient: 'from-green-600 to-green-400' },
  pdf:     { icon: FaFilePdf, label: 'PDF',     gradient: 'from-orange-600 to-orange-400' },
};
const DIFF_CFG = {
  easy:   { label: 'Mudah',  cls: 'bg-teal-50 text-teal-700'   },
  medium: { label: 'Sedang', cls: 'bg-yellow-50 text-yellow-700'},
  hard:   { label: 'Sulit',  cls: 'bg-red-50 text-red-700'     },
};

function getUser() {
  try { return JSON.parse(localStorage.getItem('user') || 'null'); }
  catch { return null; }
}

// ── Content Card ───────────────────────────────────────────────
function ContentCard({ content, onView }) {
  const tc   = TYPE_CFG[content.content_type] || TYPE_CFG.article;
  const dc   = DIFF_CFG[content.difficulty]   || DIFF_CFG.easy;
  const Icon = tc.icon;

  return (
    <button
      onClick={() => onView(content)}
      className="flex-shrink-0 w-52 rounded-2xl overflow-hidden border border-gray-100
                 hover:border-primary/30 hover:shadow-md transition-all bg-white text-left group"
    >
      <div className="relative h-28 overflow-hidden bg-gray-100">
        {content.thumbnail_url ? (
          <img src={content.thumbnail_url} alt={content.title}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
        ) : (
          <div className={`w-full h-full bg-gradient-to-br ${tc.gradient} flex items-center justify-center`}>
            <Icon className="text-white/70 text-3xl" />
          </div>
        )}
        <div className="absolute top-2 left-2 bg-white/90 rounded-full px-2 py-0.5 flex items-center gap-1">
          <Icon className="text-[10px] text-gray-600" />
          <span className="text-[10px] font-medium text-gray-600">{tc.label}</span>
        </div>
        {content.score != null && (
          <div className="absolute top-2 right-2 bg-primary text-white rounded-full px-1.5 py-0.5 text-[10px] font-semibold">
            {Math.round((content.score || 0) * 100)}%
          </div>
        )}
      </div>
      <div className="p-3">
        <p className="text-sm font-medium text-gray-800 line-clamp-2 leading-snug mb-1.5">{content.title}</p>
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="text-xs text-gray-400">{content.subject?.name || '-'}</span>
          <span className="text-gray-200">·</span>
          <span className={`text-xs px-1.5 py-0.5 rounded-full font-medium ${dc.cls}`}>{dc.label}</span>
        </div>
        {content.estimated_minutes && (
          <div className="flex items-center gap-1 mt-1 text-gray-400">
            <FaClock className="text-[10px]" />
            <span className="text-[10px]">{content.estimated_minutes} menit</span>
          </div>
        )}
      </div>
    </button>
  );
}

// ── Skeleton ───────────────────────────────────────────────────
function Skeleton() {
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

// ── Baris rekomendasi horizontal scroll ───────────────────────
function RecoRow({ title, subtitle, icon: RowIcon, bgColor, items, loading, onView, emptyMsg, badge }) {
  return (
    <section className="flex flex-col gap-3">
      <div className="flex items-center gap-2">
        <div className={`w-8 h-8 rounded-xl ${bgColor} flex items-center justify-center`}>
          <RowIcon className="text-white text-sm" />
        </div>
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-base font-semibold text-gray-800">{title}</h2>
            {badge && <span className="text-xs bg-primary/10 text-primary px-2 py-0.5 rounded-full font-medium">{badge}</span>}
          </div>
          {subtitle && <p className="text-xs text-gray-400">{subtitle}</p>}
        </div>
      </div>
      <div className="flex gap-3 overflow-x-auto pb-2" style={{ scrollbarWidth: 'none' }}>
        {loading
          ? Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} />)
          : items.length === 0
          ? <p className="text-sm text-gray-400 py-4 px-2 italic">{emptyMsg}</p>
          : items.map((item, i) => (
              <ContentCard key={item.id || item.content_id || i} content={item} onView={onView} />
            ))}
      </div>
    </section>
  );
}

// ══════════════════════════════════════════════════════════════════
// HALAMAN UTAMA
// ══════════════════════════════════════════════════════════════════
export default function UserCatalogPage() {
  const router = useRouter();
  const user   = getUser();

  // ── Raw data (di-fetch dari backend) ──
  const [allContents,   setAllContents]   = useState([]);
  const [interactions,  setInteractions]  = useState([]);
  const [preferences,   setPreferences]   = useState({});

  // ── Hasil rekomendasi dari backend (lebih akurat, datang belakangan) ──
  const [backendHybrid,   setBackendHybrid]   = useState([]);
  const [backendCollab,   setBackendCollab]   = useState([]);

  // ── State UI ──
  const [loadingData,   setLoadingData]   = useState(true);
  const [loadingRec,    setLoadingRec]    = useState(true);
  const [search,        setSearch]        = useState('');
  const [activeContent, setActiveContent] = useState(null);

  // Redirect ke login jika belum ada sesi
  useEffect(() => { if (!user) router.replace('/login'); }, [user]);

  // ── Fetch data paralel saat mount ─────────────────────────────
  useEffect(() => {
    if (!user) return;

    const fetchAll = async () => {
      setLoadingData(true);
      try {
        // Fetch contents + interactions secara paralel
        const [contentsRes, interRes, prefRes] = await Promise.allSettled([
          api.get('/contents').then(r => r.data.data || []),
          api.get('/interactions/me').then(r => r.data.data || []),
          api.get('/analytics/subject-preference').then(r => r.data.data || []),
        ]);

        if (contentsRes.status === 'fulfilled') setAllContents(contentsRes.value);
        if (interRes.status   === 'fulfilled') setInteractions(interRes.value);
        if (prefRes.status    === 'fulfilled') {
          const subjects = prefRes.value;
          const top = subjects.sort((a, b) => b.score - a.score)[0];
          setPreferences({ favorite_subject: top?.subject_name });
        }
      } finally {
        setLoadingData(false);
      }

      // Fetch backend recommendations (lebih presisi, berjalan setelah data ada)
      setLoadingRec(true);
      Promise.allSettled([
        api.get('/recommendations/hybrid').then(r => r.data.data || []),
        api.get('/recommendations/collaborative').then(r => r.data.data || []),
      ]).then(([hybridRes, collabRes]) => {
        if (hybridRes.status  === 'fulfilled') setBackendHybrid(hybridRes.value);
        if (collabRes.status  === 'fulfilled') setBackendCollab(collabRes.value);
        setLoadingRec(false);
      });
    };

    fetchAll();
  }, [user?.id]);

  // ── useMemo — tiga algoritma berjalan di client ────────────────
  const {
    ruleBasedRecs,
    contentBasedRecs,
    collaborativeRecs,
    hybridRecs,
    meta,
  } = useRecommendations({
    contents:         allContents,
    interactions,
    currentUser:      user,
    currentContentId: activeContent?.id || null,
    userPreferences:  preferences,
    interactionType:  'view',
    limit:            12,
  });

  // ── Gabungkan: backend (presisi) override client-side bila sudah ada ──
  const hybridToShow  = backendHybrid.length  ? backendHybrid  : hybridRecs;
  const collabToShow  = backendCollab.length  ? backendCollab  : collaborativeRecs;

  // ── Hydrate: tempel data lengkap dari allContents ──────────────
  const hydrateFromCache = useCallback((items) => {
    const map = new Map(allContents.map((c) => [Number(c.id), c]));
    return items
      .map((i) => {
        const cid = Number(i.id || i.content_id);
        const content = map.get(cid);
        return content ? { ...content, score: i.score } : null;
      })
      .filter(Boolean);
  }, [allContents]);

  const handleViewContent = useCallback((content) => {
    setActiveContent(content);
    // Catat view (non-blocking)
    api.get(`/recommendations/content-based/${content.id}?interaction_type=view`).catch(() => {});
  }, []);

  const filteredBrowse = allContents.filter((c) =>
    !search ||
    c.title?.toLowerCase().includes(search.toLowerCase()) ||
    c.subject?.name?.toLowerCase().includes(search.toLowerCase())
  );

  if (!user) return null;

  return (
    <div className="min-h-screen bg-gray-50">

      {/* ── HERO ─────────────────────────────────────────────────── */}
      <div className="bg-gradient-to-br from-primary-dark via-primary to-primary-light px-6 pt-8 pb-16">
        <div className="max-w-5xl mx-auto">
          <div className="flex items-start justify-between mb-5">
            <div>
              <p className="text-white/70 text-sm mb-1">Selamat datang kembali 👋</p>
              <h1 className="text-2xl font-bold text-white">{user.name}</h1>
              <div className="flex items-center gap-2 mt-2 flex-wrap">
                <span className="bg-white/20 text-white text-xs px-3 py-1 rounded-full flex items-center gap-1">
                  <FaGraduationCap className="text-xs" /> {user.education_level} Kelas {user.grade}
                </span>
                <span className="bg-white/20 text-white text-xs px-3 py-1 rounded-full flex items-center gap-1">
                  <FaRobot className="text-xs" /> 3 algoritma aktif
                </span>
              </div>
            </div>
            <div className="w-11 h-11 rounded-full bg-white/20 flex items-center justify-center">
              <span className="text-white text-lg font-bold">{user.name?.charAt(0)?.toUpperCase()}</span>
            </div>
          </div>
          <div className="flex items-center gap-2 bg-white/15 backdrop-blur rounded-xl px-4 py-3 border border-white/20">
            <FaSearch className="text-white/60 text-sm flex-shrink-0" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari materi..."
              className="flex-1 bg-transparent text-white placeholder-white/50 text-sm focus:outline-none"
            />
            {search && <button onClick={() => setSearch('')} className="text-white/60"><FaTimes className="text-sm" /></button>}
          </div>
        </div>
      </div>

      {/* ── KONTEN ────────────────────────────────────────────────── */}
      <div className="max-w-5xl mx-auto px-4 -mt-8 pb-12 flex flex-col gap-8">

        {/* Stat cards */}
        <div className="grid grid-cols-3 gap-3">
          {[
            { label: 'Rule-based', value: ruleBasedRecs.length,    icon: FaChartLine, grad: 'from-purple-500 to-purple-400' },
            { label: 'Collaborative', value: collabToShow.length,  icon: FaUsers,     grad: 'from-blue-500 to-blue-400'   },
            { label: 'Hybrid (AI)', value: hybridToShow.length,    icon: FaRobot,     grad: 'from-green-500 to-green-400' },
          ].map((s) => (
            <div key={s.label} className="bg-white rounded-2xl p-3 shadow-sm border border-gray-100">
              <div className={`w-8 h-8 rounded-xl bg-gradient-to-br ${s.grad} flex items-center justify-center mb-2`}>
                <s.icon className="text-white text-sm" />
              </div>
              <p className="text-2xl font-bold text-gray-800">{loadingData ? '—' : s.value}</p>
              <p className="text-xs text-gray-400">{s.label}</p>
            </div>
          ))}
        </div>

        {/* Baris 1: Hybrid */}
        <RecoRow
          title="Rekomendasi Untukmu"
          subtitle={loadingRec ? 'Mengambil dari server...' : 'Gabungan ketiga algoritma ML'}
          icon={FaRobot} bgColor="bg-gradient-to-br from-purple-500 to-purple-400"
          items={hydrateFromCache(hybridToShow)}
          loading={loadingData}
          onView={handleViewContent}
          emptyMsg="Belum ada rekomendasi. Coba isi kuisioner terlebih dahulu."
          badge={loadingRec ? 'client-side' : 'server'}
        />

        {/* Baris 2: Rule-based (dari useMemo — INSTAN) */}
        <RecoRow
          title="Sesuai Kelasmu"
          subtitle="Rule-based: filter jenjang + kelas + preferensi (useMemo, instan)"
          icon={FaChartLine} bgColor="bg-gradient-to-br from-orange-500 to-orange-400"
          items={hydrateFromCache(ruleBasedRecs)}
          loading={loadingData}
          onView={handleViewContent}
          emptyMsg="Tidak ada materi sesuai kelasmu."
          badge="rule-based"
        />

        {/* Baris 3: Collaborative */}
        <RecoRow
          title="Pelajar Sepertimu Belajar Ini"
          subtitle="Collaborative filtering: berdasarkan kesamaan pola belajar"
          icon={FaUsers} bgColor="bg-gradient-to-br from-blue-500 to-blue-400"
          items={hydrateFromCache(collabToShow)}
          loading={loadingData}
          onView={handleViewContent}
          emptyMsg="Selesaikan beberapa materi untuk aktifkan rekomendasi ini."
          badge="collaborative"
        />

        {/* Baris 4: Content-based (muncul hanya jika ada konten aktif) */}
        {activeContent && contentBasedRecs.length > 0 && (
          <RecoRow
            title={`Mirip dengan: ${activeContent.title}`}
            subtitle="Content-based: kemiripan teks + fitur konten (useMemo)"
            icon={FaBookOpen} bgColor="bg-gradient-to-br from-teal-500 to-teal-400"
            items={hydrateFromCache(contentBasedRecs)}
            loading={false}
            onView={handleViewContent}
            emptyMsg=""
            badge="content-based"
          />
        )}

        {/* Browse semua materi */}
        <section>
          <div className="flex items-center gap-2 mb-4">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-gray-500 to-gray-400 flex items-center justify-center">
              <FaBookOpen className="text-white text-sm" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-gray-800">Semua Materi</h2>
              <p className="text-xs text-gray-400">{user.education_level} Kelas {user.grade}</p>
            </div>
          </div>

          {loadingData ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
              {Array.from({ length: 8 }).map((_, i) => (
                <div key={i} className="rounded-2xl border border-gray-100 animate-pulse">
                  <div className="h-40 bg-gray-200 rounded-t-2xl" />
                  <div className="p-4 space-y-2"><div className="h-3 bg-gray-200 rounded w-3/4" /><div className="h-3 bg-gray-200 rounded w-1/2" /></div>
                </div>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
              {filteredBrowse.map((item) => (
                <button key={item.id} onClick={() => handleViewContent(item)}
                  className="rounded-2xl overflow-hidden border border-gray-100 hover:border-primary/30 hover:shadow-md transition-all bg-white text-left group">
                  <div className="relative h-36 overflow-hidden bg-gray-100">
                    {item.thumbnail_url ? (
                      <img src={item.thumbnail_url} alt={item.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform" />
                    ) : (
                      <div className={`w-full h-full bg-gradient-to-br ${TYPE_CFG[item.content_type]?.gradient || 'from-gray-500 to-gray-400'} flex items-center justify-center`}>
                        {TYPE_CFG[item.content_type] && React.createElement(TYPE_CFG[item.content_type].icon, { className: 'text-white/60 text-4xl' })}
                      </div>
                    )}
                    {activeContent?.id === item.id && (
                      <div className="absolute inset-0 bg-primary/20 flex items-center justify-center">
                        <FaPlay className="text-white text-xl" />
                      </div>
                    )}
                  </div>
                  <div className="p-3">
                    <p className="text-sm font-medium text-gray-800 line-clamp-2 mb-1">{item.title}</p>
                    <p className="text-xs text-gray-400">{item.subject?.name || '-'}</p>
                  </div>
                </button>
              ))}
            </div>
          )}
          {!loadingData && filteredBrowse.length === 0 && (
            <p className="text-center text-sm text-gray-400 py-8">
              {search ? `Tidak ada materi yang cocok dengan "${search}"` : 'Belum ada materi.'}
            </p>
          )}
        </section>
      </div>

      {/* ── Modal Detail Konten ──────────────────────────────────── */}
      {activeContent && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 p-4"
          onClick={() => setActiveContent(null)}>
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[80vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}>
            <div className="relative h-48 overflow-hidden rounded-t-2xl bg-gray-100">
              {activeContent.thumbnail_url ? (
                <img src={activeContent.thumbnail_url} alt={activeContent.title} className="w-full h-full object-cover" />
              ) : (
                <div className={`w-full h-full bg-gradient-to-br ${TYPE_CFG[activeContent.content_type]?.gradient || 'from-gray-500 to-gray-400'} flex items-center justify-center`}>
                  {TYPE_CFG[activeContent.content_type] && React.createElement(TYPE_CFG[activeContent.content_type].icon, { className: 'text-white/60 text-6xl' })}
                </div>
              )}
              <button onClick={() => setActiveContent(null)}
                className="absolute top-3 right-3 w-8 h-8 bg-black/40 rounded-full flex items-center justify-center text-white">
                <FaTimes className="text-sm" />
              </button>
            </div>
            <div className="p-5">
              <h2 className="text-lg font-bold text-gray-800 mb-2">{activeContent.title}</h2>
              <div className="flex flex-wrap gap-2 mb-3">
                <span className="text-xs bg-primary/10 text-primary px-2 py-0.5 rounded-full">{TYPE_CFG[activeContent.content_type]?.label}</span>
                <span className={`text-xs px-2 py-0.5 rounded-full ${DIFF_CFG[activeContent.difficulty]?.cls}`}>{DIFF_CFG[activeContent.difficulty]?.label}</span>
                <span className="text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full">{activeContent.education_level} Kelas {activeContent.grade}</span>
              </div>
              {activeContent.description && <p className="text-sm text-gray-500 mb-4">{activeContent.description}</p>}
              {activeContent.content_url && (
                <a href={activeContent.content_url} target="_blank" rel="noreferrer"
                  className="flex items-center justify-center gap-2 w-full py-3 bg-primary text-white rounded-xl hover:bg-primary-dark font-medium">
                  <FaPlay className="text-sm" /> Mulai Belajar
                  {activeContent.quiz && <span className="text-xs bg-white/20 px-2 py-0.5 rounded-full">+ Quiz</span>}
                </a>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
