/**
 * uploadService.js
 *
 * Setelah api.js diperbaiki (interceptor FormData),
 * kita tidak perlu trik apapun di sini.
 * FormData dikirim → interceptor hapus Content-Type → browser set boundary.
 */
import api from './api';

/** Format ukuran file ke string manusiawi */
export function formatFileSize(bytes) {
  if (!bytes) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
}

/** Deteksi kategori file dari ekstensi/mime */
export function detectFileCategory(file) {
  if (!file || !file.name) return { icon: 'file', label: 'File', color: 'text-gray-600' };
  const ext  = file.name.split('.').pop().toLowerCase();
  const mime = file.type || '';

  if (mime.startsWith('video/') || ['mp4','mkv','avi','mov','webm'].includes(ext))
    return { icon: 'video', label: 'Video', color: 'text-blue-600' };
  if (mime === 'application/pdf' || ext === 'pdf')
    return { icon: 'pdf', label: 'PDF', color: 'text-red-600' };
  if (['doc','docx'].includes(ext) || mime.includes('word'))
    return { icon: 'word', label: 'Word', color: 'text-blue-800' };
  if (['ppt','pptx'].includes(ext) || mime.includes('presentation'))
    return { icon: 'ppt', label: 'PowerPoint', color: 'text-orange-600' };
  if (mime.startsWith('image/') || ['jpg','jpeg','png','webp','gif'].includes(ext))
    return { icon: 'image', label: 'Gambar', color: 'text-green-600' };

  return { icon: 'file', label: 'File', color: 'text-gray-600' };
}

export const uploadService = {
  async uploadContent(file, onProgress) {
    const formData = new FormData();
    formData.append('file', file);

    // ✅ Tidak perlu set headers apapun — api.js interceptor yang handle
    const { data } = await api.post('/upload/content', formData, {
      onUploadProgress: (e) => {
        if (onProgress && e.total) {
          onProgress(Math.round((e.loaded * 100) / e.total));
        }
      },
    });
    return data; // { success, url, filename, original_name, size, mimetype }
  },

  async uploadThumbnail(file, onProgress) {
    const formData = new FormData();
    formData.append('file', file);

    const { data } = await api.post('/upload/thumbnail', formData, {
      onUploadProgress: (e) => {
        if (onProgress && e.total) {
          onProgress(Math.round((e.loaded * 100) / e.total));
        }
      },
    });
    return data;
  },

  async deleteContent(filename) {
    if (!filename) return;
    const { data } = await api.delete(`/upload/content/${filename}`);
    return data;
  },

  async deleteThumbnail(filename) {
    if (!filename) return;
    const { data } = await api.delete(`/upload/thumbnail/${filename}`);
    return data;
  },
};
