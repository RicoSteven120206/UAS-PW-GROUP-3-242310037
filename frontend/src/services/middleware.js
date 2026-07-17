/**
 * middleware.js — WAJIB di root project (sejajar dengan folder app/)
 * ─────────────────────────────────────────────────────────────────
 * Next.js Middleware berjalan di EDGE/SERVER sebelum halaman dirender.
 * Ini lapisan pertama proteksi: mencegah halaman ter-render sama sekali
 * (tidak ada "flash" konten sebelum redirect, beda dengan cek di client).
 *
 * CATATAN PENTING:
 * Middleware TIDAK bisa membaca localStorage (itu hanya ada di browser).
 * Maka token harus JUGA disimpan sebagai COOKIE saat login.
 * Lihat services/authService.js yang sudah diperbarui di bawah.
 */
import { NextResponse } from 'next/server';

// ── Daftar path yang PERLU login ──────────────────────────────────
// Tambahkan prefix path lain di sini jika ada halaman baru yang wajib login
const PROTECTED_PATHS = ['/admin', '/user'];

// ── Daftar path publik (tidak boleh diakses kalau SUDAH login) ────
const AUTH_PATHS = ['/login', '/register'];

export function middleware(request) {
  const { pathname } = request.nextUrl;
  const token = request.cookies.get('token')?.value;

  const isProtected = PROTECTED_PATHS.some((p) => pathname.startsWith(p));
  const isAuthPage   = AUTH_PATHS.some((p) => pathname.startsWith(p));

  // ── Kasus 1: Akses halaman wajib-login TANPA token → ke /login ──
  if (isProtected && !token) {
    const loginUrl = new URL('/login', request.url);
    // Simpan tujuan asal supaya bisa redirect balik setelah login berhasil
    loginUrl.searchParams.set('redirect', pathname);
    return NextResponse.redirect(loginUrl);
  }

  // ── Kasus 2: Sudah login tapi buka /login atau /register → ke katalog ──
  if (isAuthPage && token) {
    return NextResponse.redirect(new URL('/user/catalog', request.url));
  }

  return NextResponse.next();
}

// ── Matcher: middleware hanya jalan di path berikut (efisiensi) ───
export const config = {
  matcher: [
    '/admin/:path*',
    '/user/:path*',
    '/login',
    '/register',
  ],
};
