'use client';
import React, { useState, useEffect, useRef } from 'react';
import {
  FaCloudUploadAlt, FaCheckCircle, FaTimesCircle, FaSpinner,
  FaLink, FaVideo, FaFilePdf, FaFileWord, FaFilePowerpoint,
  FaImage, FaFile, FaExternalLinkAlt, FaYoutube,
} from 'react-icons/fa';
import { formatFileSize, detectFileCategory } from '../services/uploadService';

// ══════════════════════════════════════════════════════════════════
// Helper: deteksi & parse URL
// ══════════════════════════════════════════════════════════════════
function parseYouTubeId(url) {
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

function parseDriveId(url) {
  const m = url.match(/drive\.google\.com\/file\/d\/([^/]+)/);
  return m ? m[1] : null;
}

function isImageUrl(url) {
  return /\.(jpg|jpeg|png|webp|gif|bmp|svg)(\?.*)?$/i.test(url);
}

function analyzeUrl(url) {
  if (!url) return null;
  const ytId = parseYouTubeId(url);
  if (ytId) return { type: 'youtube', embedUrl: `https://www.youtube.com/embed/${ytId}?rel=0`, label: 'YouTube Video', icon: 'youtube' };
  
  const driveId = parseDriveId(url);
  if (driveId) return { type: 'gdrive', embedUrl: `https://drive.google.com/file/d/${driveId}/preview`, label: 'Google Drive', icon: 'file' };
  
  if (isImageUrl(url)) return { type: 'image', embedUrl: url, label: 'Gambar', icon: 'image' };
  
  return { type: 'url', embedUrl: null, label: 'URL Eksternal', icon: 'link' };
}

// ══════════════════════════════════════════════════════════════════
// Sub-komponen: Ikon file
// ══════════════════════════════════════════════════════════════════
function FileIcon({ category, className = 'text-2xl' }) {
  const icons = {
    video:   <FaVideo            className={`${className} text-blue-500`}  />,
    pdf:     <FaFilePdf          className={`${className} text-red-500`}   />,
    word:    <FaFileWord         className={`${className} text-blue-700`}  />,
    ppt:     <FaFilePowerpoint   className={`${className} text-orange-500`}/>,
    image:   <FaImage            className={`${className} text-green-500`} />,
    youtube: <FaYoutube          className={`${className} text-red-600`}   />,
    link:    <FaLink             className={`${className} text-gray-500`}  />,
    file:    <FaFile             className={`${className} text-gray-400`}  />,
  };
  return icons[category] || icons.file;
}

// ══════════════════════════════════════════════════════════════════
// Sub-komponen: Preview URL
// ══════════════════════════════════════════════════════════════════
function UrlPreview({ url }) {
  const meta = analyzeUrl(url);
  if (!meta) return null;

  if (meta.type === 'youtube' || meta.type === 'gdrive') {
    return (
      <div className="mt-2 rounded-xl overflow-hidden border border-gray-200 bg-black aspect-video">
        <iframe
          src={meta.embedUrl}
          className="w-full h-full"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
          title="preview"
        />
      </div>
    );
  }

  if (meta.type === 'image') {
    return (
      <div className="mt-2 rounded-xl overflow-hidden border border-gray-200">
        <img src={url} alt="preview" className="w-full max-h-48 object-cover" />
      </div>
    );
  }

  return (
    <div className="mt-2 flex items-center gap-2 px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-sm">
      <FaExternalLinkAlt className="text-gray-400 flex-shrink-0" />
      <span className="truncate text-gray-600 flex-1">{url}</span>
      <a href={url} target="_blank" rel="noreferrer"
        className="text-primary text-xs hover:underline flex-shrink-0">
        Buka
      </a>
    </div>
  );
}

// ══════════════════════════════════════════════════════════════════
// Komponen Utama: FileUploadField
// ══════════════════════════════════════════════════════════════════
export default function FileUploadField({
  label,
  accept,
  value,
  onUploaded,
  uploadFn,
  hint,
  showPreview = true,
  required = false,
}) {
  const inputRef = useRef(null);

  const [mode, setMode] = useState('file');
  const [progress, setProgress]     = useState(0);
  const [uploading, setUploading]   = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [dragging, setDragging]     = useState(false);
  const [fileInfo, setFileInfo]     = useState(null);

  const [urlInput, setUrlInput]     = useState('');
  const [urlError, setUrlError]     = useState('');

  useEffect(() => {
    if (!value) { setFileInfo(null); setUrlInput(''); return; }

    const isExternal = /^https?:\/\//i.test(value);
    const isLocal    = value.startsWith('/uploads/') || value.startsWith('http://localhost');

    if (isExternal && !isLocal) {
      setMode('url');
      setUrlInput(value);
    } else {
      setMode('file');
      const name = value.split('/').pop() || 'file';
      setFileInfo({ name, size: null, category: detectFileCategory({ name, type: '' }).icon });
    }
  }, [value]);

  const handleUrlConfirm = () => {
    const trimmed = urlInput.trim();
    if (!trimmed) { setUrlError('URL tidak boleh kosong'); return; }
    try { new URL(trimmed); } catch {
      setUrlError('Format URL tidak valid. Pastikan dimulai dengan https://');
      return;
    }
    setUrlError('');
    onUploaded(trimmed);
  };

  const handleUrlClear = () => {
    setUrlInput('');
    setUrlError('');
    onUploaded('');
  };

  const doUpload = async (file) => {
    if (!file) return;
    setUploadError('');
    setUploading(true);
    setProgress(0);
    
    const cat = detectFileCategory(file);
    setFileInfo({ name: file.name, size: file.size, category: cat.icon });
    
    try {
      const result = await uploadFn(file, setProgress);
      // Pastikan kita menangkap URL dari berbagai kemungkinan struktur response backend
      const finalUrl = result.url || result.data?.url || result;
      onUploaded(finalUrl);
    } catch (err) {
      const msg = err.response?.data?.message || 'Upload gagal. Coba lagi.';
      setUploadError(msg);
      setFileInfo(null);
      onUploaded('');
      // PENTING: Kosongkan input agar user bisa memilih file yang sama lagi setelah error
      if (inputRef.current) inputRef.current.value = '';
    } finally {
      setUploading(false);
    }
  };

  const handleFileChange = (e) => doUpload(e.target.files?.[0]);

  const handleDrop = (e) => {
    e.preventDefault();
    setDragging(false);
    
    const file = e.dataTransfer.files?.[0];
    if (!file) return;
    
    // Opsional: Validasi manual file extension jika di-drop (karena atribut accept tidak berlaku di drop)
    doUpload(file);
  };

  const handleRemoveFile = () => {
    setFileInfo(null);
    setUploadError('');
    setProgress(0);
    onUploaded('');
    if (inputRef.current) inputRef.current.value = '';
  };

  const hasValue = Boolean(value);

  return (
    <div className="flex flex-col gap-2">
      <label className="text-sm text-gray-600">
        {label} {required && <span className="text-red-500">*</span>}
      </label>

      <div className="flex rounded-lg border border-gray-200 overflow-hidden w-fit">
        <button
          type="button"
          onClick={() => { setMode('file'); if (mode === 'url') { setUrlInput(''); onUploaded(''); } }}
          className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium transition-colors
            ${mode === 'file' ? 'bg-primary text-white' : 'text-gray-500 hover:bg-gray-50'}`}>
          <FaCloudUploadAlt /> Upload File
        </button>
        <button
          type="button"
          onClick={() => { setMode('url'); if (mode === 'file') { handleRemoveFile(); } }}
          className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium transition-colors
            ${mode === 'url' ? 'bg-primary text-white' : 'text-gray-500 hover:bg-gray-50'}`}>
          <FaLink /> Dari URL
        </button>
      </div>

      {mode === 'file' && (
        <div
          onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
          onDragLeave={() => setDragging(false)}
          onDrop={handleDrop}
          className={`relative border-2 border-dashed rounded-xl transition-colors
            ${dragging   ? 'border-primary bg-primary/5'   : ''}
            ${hasValue && fileInfo ? 'border-green-300 bg-green-50' : !uploading ? 'border-gray-200 hover:border-primary/40' : ''}
            ${uploading  ? 'border-blue-300 bg-blue-50' : ''}
          `}
        >
          {uploading && (
            <div className="p-4 flex flex-col items-center gap-2">
              <FaSpinner className="animate-spin text-2xl text-primary" />
              <p className="text-sm text-gray-600">Mengunggah... {progress}%</p>
              <div className="w-full bg-gray-200 rounded-full h-1.5 mt-1">
                <div className="bg-primary h-1.5 rounded-full transition-all duration-200"
                  style={{ width: `${progress}%` }} />
              </div>
            </div>
          )}

          {!uploading && hasValue && fileInfo && (
            <div className="p-3 flex items-center gap-3">
              <FileIcon category={fileInfo.category} />
              <div className="flex-1 min-w-0">
                <p className="text-sm text-gray-800 font-medium truncate">{fileInfo.name}</p>
                <div className="flex items-center gap-2 mt-0.5">
                  <FaCheckCircle className="text-green-500 text-xs" />
                  <span className="text-xs text-green-600">Berhasil diunggah</span>
                  {fileInfo.size && (
                    <span className="text-xs text-gray-400">{formatFileSize(fileInfo.size)}</span>
                  )}
                </div>
              </div>
              <div className="flex gap-2 flex-shrink-0">
                <button type="button" onClick={() => inputRef.current?.click()}
                  className="text-xs px-2 py-1 border border-primary text-primary rounded-lg hover:bg-primary hover:text-white">
                  Ganti
                </button>
                <button type="button" onClick={handleRemoveFile}
                  className="text-xs px-2 py-1 border border-red-300 text-red-500 rounded-lg hover:bg-red-50">
                  <FaTimesCircle />
                </button>
              </div>
            </div>
          )}

          {!uploading && !hasValue && (
            <button type="button" onClick={() => inputRef.current?.click()}
              className="w-full p-5 flex flex-col items-center gap-2 cursor-pointer">
              <FaCloudUploadAlt className="text-3xl text-gray-300" />
              <p className="text-sm text-gray-500">Klik untuk pilih file, atau drag & drop</p>
              {hint && <p className="text-xs text-gray-400">{hint}</p>}
            </button>
          )}

          <input ref={inputRef} type="file" accept={accept}
            onChange={handleFileChange} className="hidden" />
        </div>
      )}

      {mode === 'url' && (
        <div className="flex flex-col gap-2">
          <div className="flex gap-2">
            <div className="flex-1 flex items-center gap-2 border border-gray-200 rounded-xl px-3 py-2.5 focus-within:ring-2 focus-within:ring-primary">
              <FaLink className="text-gray-400 flex-shrink-0 text-sm" />
              <input
                type="url"
                value={urlInput}
                onChange={(e) => { setUrlInput(e.target.value); setUrlError(''); }}
                onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), handleUrlConfirm())}
                placeholder="https://youtube.com/watch?v=... atau URL lainnya"
                className="flex-1 text-sm focus:outline-none bg-transparent"
              />
              {urlInput && (
                <button type="button" onClick={handleUrlClear}
                  className="text-gray-300 hover:text-gray-500 flex-shrink-0">
                  <FaTimesCircle className="text-sm" />
                </button>
              )}
            </div>
            <button
              type="button"
              onClick={handleUrlConfirm}
              disabled={!urlInput.trim()}
              className="px-4 py-2 bg-primary text-white text-sm rounded-xl hover:bg-primary-dark disabled:opacity-40 flex-shrink-0">
              Pakai URL
            </button>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {[
              { label: 'YouTube', example: 'https://youtube.com/watch?v=dQw4w9WgXcQ' },
              { label: 'Google Drive', example: 'https://drive.google.com/file/d/ID/view' },
              { label: 'URL Langsung', example: 'https://example.com/video.mp4' },
            ].map((s) => (
              <button key={s.label} type="button"
                onClick={() => { setUrlInput(s.example); setUrlError(''); }}
                className="text-xs px-2 py-0.5 bg-gray-100 text-gray-500 rounded-full hover:bg-gray-200">
                Contoh {s.label}
              </button>
            ))}
          </div>

          {urlError && (
            <p className="text-xs text-red-500 flex items-center gap-1">
              <FaTimesCircle /> {urlError}
            </p>
          )}

          {hasValue && !urlError && (
            <div className="flex items-center gap-2 text-xs text-green-600">
              <FaCheckCircle />
              <span className="truncate">URL disimpan: {value}</span>
            </div>
          )}

          {showPreview && hasValue && <UrlPreview url={value} />}
        </div>
      )}

      {uploadError && mode === 'file' && (
        <p className="text-xs text-red-500 flex items-center gap-1">
          <FaTimesCircle /> {uploadError}
        </p>
      )}
    </div>
  );
}