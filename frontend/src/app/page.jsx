'use client';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { getCurrentUser, isAuthenticated } from '../services/authService';

export default function RootPage() {
  const router = useRouter();

  useEffect(() => {
    if (isAuthenticated()) {
      const user = getCurrentUser();
      router.replace(user?.role === 'admin' ? '/admin/dashboard' : '/user/catalog');
    } else {
      router.replace('/login');
    }
  }, [router]);

  // Tampilan singkat sebelum redirect selesai
  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="w-8 h-8 border-3 border-primary border-t-transparent rounded-full animate-spin" />
    </div>
  );
}
