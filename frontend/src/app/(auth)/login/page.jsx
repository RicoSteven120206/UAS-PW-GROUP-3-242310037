'use client';
import { useRouter, useSearchParams } from 'next/navigation';
import React, { useState, Suspense } from 'react';
import { login } from '../../../services/authService';

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const redirectTo = searchParams.get('redirect');

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleToMain = async (e) => {
    e.preventDefault();
    setError('');

    if (!email || !password) {
      return setError('Email atau Password tidak boleh kosong');
    }

    setLoading(true);

    try {
      const data = await login(email, password);

      if (data.success) {
        if (redirectTo) {
          router.push(redirectTo);
        } else if (data.user.role === 'admin') {
          router.push('/admin/dashboard');
        } else {
          router.push('/user/dashboard');
        }
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className='flex flex-row h-screen w-full'>
      <div className='bg-primary h-screen w-1/2 items-center justify-center flex'>
        <div className='flex flex-col items-center'>
          <img src="/logo/LOGO.png" alt="logo" />
          <img src="/logo/APEXSTUDIES.png" alt="apex" />
        </div>
      </div>

      <div className='flex flex-1 items-center justify-center bg-background-all'>
        <form
          onSubmit={handleToMain}
          className='flex flex-col bg-white h-auto w-full max-w-120 border-2 border-none shadow-lg rounded-lg p-6 mx-4'
        >
          <div className='flex flex-col items-center font-bold text-primary-dark'>
            <span className='font-bold text-primary-dark mt-3 text-2xl mb-4'>APEX STUDIES</span>
            <span className='mb-4 text-center'>Selamat datang kembali di Apex Studies. Mari lanjutkan perjalanan belajarmu!</span>
          </div>

          {redirectTo && !error && (
            <div className='mb-4 p-3 bg-blue-50 text-blue-600 rounded-lg text-sm text-center'>
              Silakan login terlebih dahulu untuk mengakses halaman tersebut
            </div>
          )}

          {error && (
            <div className='mb-4 p-3 bg-red-100 text-red-600 rounded-lg text-sm text-center'>
              {error}
            </div>
          )}

          <div className='flex flex-col mb-4'>
            <label className='mb-2' htmlFor="email">Email</label>
            <input
              id='email'
              type="email"
              placeholder='contoh@email.com'
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className='border-1 border-gray-300 focus:outline-none focus:ring-2 focus:ring-tertiary focus:border-transparent text-primary h-12 rounded-lg p-2 w-full bg-white overflow-hidden transition-all duration-500'
            />
          </div>

          <div className='flex flex-col mb-5'>
            <label className='mb-2' htmlFor="password">Password</label>
            <input
              id='password'
              type="password"
              placeholder='password123'
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className='border-1 border-gray-300 focus:outline-none focus:ring-2 focus:ring-tertiary focus:border-transparent text-primary h-12 rounded-lg p-2 w-full bg-white overflow-hidden transition-all duration-500'
            />
            <div className='flex justify-end mt-1'>
              <a className='text-blue-600 hover:underline' href='/forget_password'>Lupa password?</a>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className={`w-full p-3 rounded-lg text-center justify-center mb-3 text-white transition-colors ${loading ? 'bg-gray-400 cursor-not-allowed' : 'bg-tertiary hover:bg-green-700'}`}
          >
            {loading ? 'Memproses...' : 'Log In'}
          </button>

          <div className='flex justify-center'>
            <span>Tidak memiliki akun? <a className='text-blue-600 hover:underline' href="/register">Sign Up</a></span>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function Login() {
  return (
    <Suspense fallback={null}>
      <LoginForm />
    </Suspense>
  );
}
