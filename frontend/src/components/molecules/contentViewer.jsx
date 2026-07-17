'use client';
import { useState } from 'react';
import {
  FaVideo, FaFilePdf, FaFileAlt, FaExternalLinkAlt,
  FaExpand, FaCompress, FaDownload, FaTimes,
} from 'react-icons/fa';
import { TYPE_CFG } from './contentCard';

// ── Helper: ekstrak YouTube ID dari berbagai format URL ──────────
function getYouTubeId(url = '') {
  const patterns = [
    /youtube\.com\/watch\?(?:.*&)?v=([^&#]+)/,
    /youtu\.be\/([^?#]+)/,
    /youtube\.com\/embed\/([^?#]+)/,
    /youtube\.com\/shorts\/([^?#]+)/,
  ];
  for (const p of patterns) {
    const m = url.match(p);
    if (m) return m[1];
  }
  return null;
}

// ── Helper: deteksi tipe URL konten ──────────────────────────────
function detectUrlType(url = '') {
  if (!url) return 'none';
  const ytId = getYouTubeId(url);
  if (ytId) return 'youtube';
  if (/drive\.google\.com/.test(url)) return 'gdrive';
  if (/\.(mp4|webm|mkv|avi|mov)(\?|$)/i.test(url)) return 'video_direct';
  if (/\.pdf(\?|$)/i.test(url) || /application\/pdf/.test(url)) return 'pdf';
  return 'link';
}

// ──────────────────────────────────────────────────────────────────
// PLAYER: YouTube
// ──────────────────────────────────────────────────────────────────
function YouTubePlayer({ url, title }) {
  const ytId = getYouTubeId(url);
  return (
    <div className="w-full aspect-video bg-black rounded-xl overflow-hidden">
      <iframe
        src={`https://www.youtube.com/embed/${ytId}?autoplay=0&rel=0&modestbranding=1`}
        title={title}
        className="w-full h-full"
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
        allowFullScreen
      />
    </div>
  );
}

// ──────────────────────────────────────────────────────────────────
// PLAYER: Video langsung (mp4, webm, dll)
// ──────────────────────────────────────────────────────────────────
function DirectVideoPlayer({ url, title }) {
  return (
    <div className="w-full bg-black rounded-xl overflow-hidden">
      <video
        src={url}
        controls
        className="w-full max-h-[500px]"
        title={title}
        controlsList="nodownload"
      >
        <p className="text-white text-sm p-4">Browser tidak mendukung video ini.</p>
      </video>
    </div>
  );
}

// ──────────────────────────────────────────────────────────────────
// VIEWER: PDF embed
// ──────────────────────────────────────────────────────────────────
function PDFViewer({ url, title }) {
  const [isFullscreen, setIsFullscreen] = useState(false);
  const isGDrive = /drive\.google\.com/.test(url);
  const embedUrl = isGDrive
    ? url.replace('/view', '/preview')
    : url;

  return (
    <div className={`w-full bg-gray-100 rounded-xl overflow-hidden ${isFullscreen ? 'fixed inset-4 z-50' : ''}`}>
      {/* Toolbar */}
      <div className="flex items-center justify-between px-4 py-2 bg-gray-800 text-white">
        <div className="flex items-center gap-2">
          <FaFilePdf className="text-orange-400" />
          <span className="text-sm font-medium truncate max-w-xs">{title}</span>
        </div>
        <div className="flex gap-2">
          <a href={url} target="_blank" rel="noreferrer"
            className="p-1.5 hover:bg-white/10 rounded-lg" title="Buka di tab baru">
            <FaExternalLinkAlt className="text-xs" />
          </a>
          <button onClick={() => setIsFullscreen((v) => !v)}
            className="p-1.5 hover:bg-white/10 rounded-lg" title={isFullscreen ? 'Kecilkan' : 'Perbesar'}>
            {isFullscreen ? <FaCompress className="text-xs" /> : <FaExpand className="text-xs" />}
          </button>
          {isFullscreen && (
            <button onClick={() => setIsFullscreen(false)} className="p-1.5 hover:bg-white/10 rounded-lg">
              <FaTimes className="text-xs" />
            </button>
          )}
        </div>
      </div>
      <iframe
        src={embedUrl}
        title={title}
        className={`w-full border-none ${isFullscreen ? 'h-[calc(100%-44px)]' : 'h-[500px]'}`}
      />
    </div>
  );
}

// ──────────────────────────────────────────────────────────────────
// VIEWER: Google Drive embed (dokumen, presentasi, dll)
// ──────────────────────────────────────────────────────────────────
function GDriveViewer({ url, title }) {
  const driveId = url.match(/\/d\/([^/]+)/)?.[1];
  const embedUrl = driveId
    ? `https://drive.google.com/file/d/${driveId}/preview`
    : url;

  return (
    <div className="w-full bg-gray-100 rounded-xl overflow-hidden">
      <div className="flex items-center gap-2 px-4 py-2 bg-gray-700 text-white">
        <FaFileAlt className="text-blue-400" />
        <span className="text-sm font-medium truncate">{title}</span>
        <a href={url} target="_blank" rel="noreferrer"
          className="ml-auto p-1.5 hover:bg-white/10 rounded-lg">
          <FaExternalLinkAlt className="text-xs" />
        </a>
      </div>
      <iframe src={embedUrl} title={title} className="w-full h-[500px] border-none" allowFullScreen />
    </div>
  );
}

// ──────────────────────────────────────────────────────────────────
// VIEWER: Artikel / link eksternal
// ──────────────────────────────────────────────────────────────────
function ArticleViewer({ url, content }) {
  const tc = TYPE_CFG[content.content_type] || TYPE_CFG.article;
  const Icon = tc.icon;

  return (
    <div className="w-full rounded-xl border border-gray-200 overflow-hidden bg-white">
      {/* Banner */}
      <div className={`h-32 bg-gradient-to-br ${tc.gradient} flex items-center justify-center`}>
        <Icon className="text-white/50 text-6xl" />
      </div>

      {/* Deskripsi konten */}
      <div className="p-5">
        <h3 className="text-lg font-bold text-gray-800 mb-2">{content.title}</h3>
        {content.description && (
          <p className="text-sm text-gray-500 leading-relaxed mb-4">{content.description}</p>
        )}
        <div className="flex items-center gap-3 mb-5 flex-wrap text-xs text-gray-400">
          {content.subject?.name && <span>📚 {content.subject.name}</span>}
          {content.estimated_minutes && <span>⏱ {content.estimated_minutes} menit</span>}
          {content.education_level && <span>🎓 {content.education_level} Kelas {content.grade}</span>}
        </div>

        {/* Tombol buka URL */}
        {url && (
          <a
            href={url}
            target="_blank"
            rel="noreferrer"
            className="flex items-center justify-center gap-2 w-full py-3 bg-primary text-white font-semibold rounded-xl hover:bg-primary-dark transition-colors"
          >
            <FaExternalLinkAlt className="text-sm" /> Buka Materi
          </a>
        )}
      </div>
    </div>
  );
}

// ──────────────────────────────────────────────────────────────────
// KOMPONEN UTAMA: ContentViewer
// Otomatis deteksi tipe URL dan render viewer yang sesuai
// ──────────────────────────────────────────────────────────────────
export default function ContentViewer({ content }) {
  const url     = content?.content_url || '';
  const urlType = detectUrlType(url);

  if (!content) return null;

  if (urlType === 'youtube')      return <YouTubePlayer url={url} title={content.title} />;
  if (urlType === 'video_direct') return <DirectVideoPlayer url={url} title={content.title} />;
  if (urlType === 'pdf')          return <PDFViewer url={url} title={content.title} />;
  if (urlType === 'gdrive')       return <GDriveViewer url={url} title={content.title} />;

  // Artikel, link lain, atau tidak ada URL
  return <ArticleViewer url={url} content={content} />;
}
