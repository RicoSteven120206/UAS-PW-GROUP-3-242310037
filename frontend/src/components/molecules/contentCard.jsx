'use client';
import { useRouter } from 'next/navigation';
import {
  FaVideo, FaFilePdf, FaFileAlt, FaClock, FaPlay,
  FaCheckCircle, FaBookOpen, FaChartBar,
} from 'react-icons/fa';

// ── Konfigurasi per tipe konten ──────────────────────────────────
export const TYPE_CFG = {
  video:   { icon: FaVideo,   label: 'Video',   gradient: 'from-blue-600 to-indigo-500',  badge: 'bg-blue-100 text-blue-700'   },
  article: { icon: FaFileAlt, label: 'Artikel', gradient: 'from-emerald-600 to-teal-500', badge: 'bg-emerald-100 text-emerald-700'},
  pdf:     { icon: FaFilePdf, label: 'PDF',     gradient: 'from-orange-500 to-amber-400', badge: 'bg-orange-100 text-orange-700'},
};

export const DIFF_CFG = {
  easy:   { label: 'Mudah',  cls: 'bg-teal-50 text-teal-700 border-teal-100'    },
  medium: { label: 'Sedang', cls: 'bg-yellow-50 text-yellow-700 border-yellow-100'},
  hard:   { label: 'Sulit',  cls: 'bg-red-50 text-red-700 border-red-100'        },
};

// Badge sumber algoritma
export const ALGO_BADGE = {
  'rule-based':    { label: 'Rule-Based',    cls: 'bg-purple-100 text-purple-700' },
  'content-based': { label: 'Konten Mirip',  cls: 'bg-blue-100 text-blue-700'    },
  'collaborative': { label: 'Kolaboratif',   cls: 'bg-green-100 text-green-700'  },
  'hybrid':        { label: 'AI Hybrid',     cls: 'bg-gradient-to-r from-purple-100 to-blue-100 text-purple-700' },
};

// ────────────────────────────────────────────────────────────────
// Versi KECIL — untuk horizontal scroll row
// ────────────────────────────────────────────────────────────────
export function ContentCardSm({ content, algo, progress = 'not_started' }) {
  const router  = useRouter();
  const tc      = TYPE_CFG[content.content_type] || TYPE_CFG.article;
  const dc      = DIFF_CFG[content.difficulty]   || DIFF_CFG.easy;
  const Icon    = tc.icon;
  const algoBadge = algo ? ALGO_BADGE[algo] : null;

  return (
    <button
      onClick={() => router.push(`/user/content/${content.id}`)}
      className="flex-shrink-0 w-52 rounded-2xl overflow-hidden border border-gray-100
                 hover:border-primary/40 hover:shadow-lg transition-all duration-200
                 bg-white text-left group focus:outline-none focus:ring-2 focus:ring-primary/30"
    >
      {/* Thumbnail */}
      <div className="relative h-28 overflow-hidden">
        {content.thumbnail_url ? (
          <img src={content.thumbnail_url} alt={content.title}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
        ) : (
          <div className={`w-full h-full bg-gradient-to-br ${tc.gradient} flex items-center justify-center`}>
            <Icon className="text-white/60 text-4xl" />
          </div>
        )}

        {/* Play overlay on hover */}
        <div className="absolute inset-0 bg-black/0 group-hover:bg-black/25 transition-colors flex items-center justify-center">
          <div className="w-9 h-9 rounded-full bg-white/0 group-hover:bg-white/90 transition-all flex items-center justify-center scale-0 group-hover:scale-100">
            <FaPlay className="text-primary text-xs ml-0.5" />
          </div>
        </div>

        {/* Algo badge */}
        {algoBadge && (
          <div className={`absolute top-2 left-2 text-[10px] font-semibold px-1.5 py-0.5 rounded-full ${algoBadge.cls}`}>
            {algoBadge.label}
          </div>
        )}

        {/* Progress */}
        {progress === 'completed' && (
          <div className="absolute top-2 right-2 w-5 h-5 bg-green-500 rounded-full flex items-center justify-center">
            <FaCheckCircle className="text-white text-[9px]" />
          </div>
        )}

        {/* Score badge */}
        {content.score != null && (
          <div className="absolute bottom-2 right-2 bg-black/60 text-white rounded-full px-1.5 py-0.5 text-[9px] font-bold">
            {Math.round((content.score || 0) * 100)}%
          </div>
        )}
      </div>

      {/* Info */}
      <div className="p-3">
        <p className="text-sm font-semibold text-gray-800 line-clamp-2 leading-snug mb-2 min-h-[2.5rem]">
          {content.title}
        </p>
        <div className="flex items-center gap-1.5 flex-wrap mb-1.5">
          <span className={`inline-flex items-center gap-1 text-[10px] font-medium px-1.5 py-0.5 rounded-full ${tc.badge}`}>
            <Icon className="text-[9px]" /> {tc.label}
          </span>
          <span className={`text-[10px] font-medium px-1.5 py-0.5 rounded-full border ${dc.cls}`}>
            {dc.label}
          </span>
        </div>
        <p className="text-[11px] text-gray-400 truncate">{content.subject?.name || '-'}</p>
        {content.estimated_minutes && (
          <div className="flex items-center gap-1 mt-1 text-gray-300">
            <FaClock className="text-[9px]" />
            <span className="text-[10px]">{content.estimated_minutes} mnt</span>
          </div>
        )}
      </div>
    </button>
  );
}

// ────────────────────────────────────────────────────────────────
// Versi SEDANG — untuk grid 2-4 kolom
// ────────────────────────────────────────────────────────────────
export function ContentCardMd({ content, algo, progress = 'not_started' }) {
  const router  = useRouter();
  const tc      = TYPE_CFG[content.content_type] || TYPE_CFG.article;
  const dc      = DIFF_CFG[content.difficulty]   || DIFF_CFG.easy;
  const Icon    = tc.icon;
  const algoBadge = algo ? ALGO_BADGE[algo] : null;

  return (
    <button
      onClick={() => router.push(`/user/content/${content.id}`)}
      className="w-full rounded-2xl overflow-hidden border border-gray-100
                 hover:border-primary/40 hover:shadow-lg transition-all duration-200
                 bg-white text-left group flex flex-col focus:outline-none focus:ring-2 focus:ring-primary/30"
    >
      {/* Thumbnail */}
      <div className="relative h-40 overflow-hidden flex-shrink-0">
        {content.thumbnail_url ? (
          <img src={content.thumbnail_url} alt={content.title}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
        ) : (
          <div className={`w-full h-full bg-gradient-to-br ${tc.gradient} flex flex-col items-center justify-center gap-2`}>
            <Icon className="text-white/60 text-5xl" />
            <span className="text-white/70 text-xs font-medium">{tc.label}</span>
          </div>
        )}

        <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors flex items-center justify-center">
          <div className="w-11 h-11 rounded-full bg-white/0 group-hover:bg-white/90 transition-all flex items-center justify-center scale-0 group-hover:scale-100">
            <FaPlay className="text-primary text-sm ml-0.5" />
          </div>
        </div>

        {/* Top badges */}
        <div className="absolute top-2 left-2 flex gap-1">
          {algoBadge && (
            <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${algoBadge.cls}`}>
              {algoBadge.label}
            </span>
          )}
        </div>

        {content.score != null && (
          <div className="absolute top-2 right-2 bg-black/60 text-white rounded-full px-2 py-0.5 text-[10px] font-bold flex items-center gap-1">
            <FaChartBar className="text-[8px]" />
            {Math.round((content.score || 0) * 100)}%
          </div>
        )}

        {/* Progress bar di bawah thumbnail */}
        {progress === 'in_progress' && (
          <div className="absolute bottom-0 left-0 right-0 h-1 bg-gray-300">
            <div className="h-full bg-primary w-1/2" />
          </div>
        )}
        {progress === 'completed' && (
          <div className="absolute bottom-2 right-2 w-6 h-6 bg-green-500 rounded-full flex items-center justify-center">
            <FaCheckCircle className="text-white text-xs" />
          </div>
        )}
      </div>

      {/* Info */}
      <div className="p-4 flex flex-col flex-1">
        <div className="flex gap-1.5 flex-wrap mb-2">
          <span className={`inline-flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-full ${tc.badge}`}>
            <Icon className="text-[10px]" /> {tc.label}
          </span>
          <span className={`text-xs font-medium px-2 py-0.5 rounded-full border ${dc.cls}`}>
            {dc.label}
          </span>
        </div>

        <h3 className="text-sm font-semibold text-gray-800 line-clamp-2 leading-snug flex-1 mb-3">
          {content.title}
        </h3>

        <div className="flex items-center justify-between mt-auto">
          <div>
            <p className="text-xs text-gray-500 font-medium">{content.subject?.name || '-'}</p>
            {content.estimated_minutes && (
              <p className="text-xs text-gray-400 flex items-center gap-1 mt-0.5">
                <FaClock className="text-[9px]" /> {content.estimated_minutes} menit
              </p>
            )}
          </div>
          <span className="text-xs bg-primary text-white px-3 py-1.5 rounded-xl font-medium group-hover:bg-primary-dark transition-colors">
            Pelajari
          </span>
        </div>
      </div>
    </button>
  );
}

// ────────────────────────────────────────────────────────────────
// Versi BESAR — hero card untuk top recommendation
// ────────────────────────────────────────────────────────────────
export function ContentCardLg({ content, algo, rank }) {
  const router  = useRouter();
  const tc      = TYPE_CFG[content.content_type] || TYPE_CFG.article;
  const dc      = DIFF_CFG[content.difficulty]   || DIFF_CFG.easy;
  const Icon    = tc.icon;
  const algoBadge = algo ? ALGO_BADGE[algo] : null;

  return (
    <button
      onClick={() => router.push(`/user/content/${content.id}`)}
      className="w-full rounded-3xl overflow-hidden border border-gray-100
                 hover:shadow-xl transition-all duration-300 bg-white text-left group
                 focus:outline-none focus:ring-2 focus:ring-primary/30 relative"
    >
      {/* Rank number */}
      {rank && (
        <div className="absolute top-4 left-4 z-10 w-8 h-8 bg-white/90 rounded-full flex items-center justify-center">
          <span className="text-sm font-black text-primary">{rank}</span>
        </div>
      )}

      {/* Thumbnail besar */}
      <div className="relative h-52 overflow-hidden">
        {content.thumbnail_url ? (
          <img src={content.thumbnail_url} alt={content.title}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
        ) : (
          <div className={`w-full h-full bg-gradient-to-br ${tc.gradient} flex flex-col items-center justify-center gap-3`}>
            <Icon className="text-white/50 text-7xl" />
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />

        {/* Info overlay di bawah thumbnail */}
        <div className="absolute bottom-0 left-0 right-0 p-4">
          <div className="flex items-center gap-2 mb-1">
            {algoBadge && (
              <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${algoBadge.cls}`}>
                {algoBadge.label}
              </span>
            )}
            {content.score != null && (
              <span className="text-xs bg-white/90 text-gray-700 font-bold px-2 py-0.5 rounded-full">
                {Math.round((content.score || 0) * 100)}% cocok
              </span>
            )}
          </div>
          <h3 className="text-white font-bold text-lg leading-snug drop-shadow-sm line-clamp-2">
            {content.title}
          </h3>
        </div>

        {/* Play button center */}
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="w-14 h-14 rounded-full bg-white/0 group-hover:bg-white/90 transition-all flex items-center justify-center scale-0 group-hover:scale-100 duration-200">
            <FaPlay className="text-primary text-lg ml-1" />
          </div>
        </div>
      </div>

      {/* Info bawah */}
      <div className="p-4">
        <div className="flex items-center gap-2 flex-wrap mb-2">
          <span className={`inline-flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-full ${tc.badge}`}>
            <Icon className="text-[10px]" /> {tc.label}
          </span>
          <span className={`text-xs font-medium px-2 py-0.5 rounded-full border ${dc.cls}`}>
            {dc.label}
          </span>
          <span className="text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full">
            {content.education_level} Kls {content.grade}
          </span>
        </div>
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-gray-700">{content.subject?.name || '-'}</p>
            {content.estimated_minutes && (
              <p className="text-xs text-gray-400 mt-0.5 flex items-center gap-1">
                <FaClock className="text-[9px]" /> {content.estimated_minutes} menit
              </p>
            )}
          </div>
          <span className="bg-primary text-white text-sm font-semibold px-4 py-2 rounded-xl group-hover:bg-primary-dark transition-colors flex items-center gap-2">
            <FaPlay className="text-xs" /> Mulai
          </span>
        </div>
      </div>
    </button>
  );
}
