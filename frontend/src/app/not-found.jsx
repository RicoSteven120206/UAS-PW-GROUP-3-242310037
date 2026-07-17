'use client';
import Link from 'next/link';
import { FaExclamationTriangle, FaHome } from 'react-icons/fa';

export default function NotFound() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
      <div className="text-center max-w-md">
        <div className="w-16 h-16 rounded-2xl bg-red-50 flex items-center justify-center mx-auto mb-5">
          <FaExclamationTriangle className="text-red-400 text-2xl" />
        </div>
        <h1 className="text-4xl font-bold text-gray-800 mb-2">404</h1>
        <p className="text-gray-500 mb-1">Halaman yang kamu cari tidak ditemukan</p>
        <p className="text-sm text-gray-400 mb-6">
          URL mungkin salah ketik, atau halaman sudah dipindahkan
        </p>
        <Link
          href="/"
          className="inline-flex items-center gap-2 px-5 py-2.5 bg-primary text-white rounded-xl hover:bg-primary-dark transition-colors text-sm font-medium"
        >
          <FaHome className="text-xs" />
          Kembali ke Beranda
        </Link>
      </div>
    </div>
  );
}