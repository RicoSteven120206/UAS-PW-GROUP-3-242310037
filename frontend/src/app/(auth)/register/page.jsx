'use client';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import React, { useState } from 'react';
import { register } from '../../../services/authService';

export default function Login() {
  const router = useRouter();

  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [educationLevel, setEducationLevel] = useState('SMA');
  const [grade, setGrade] = useState(10);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  const handleRegister = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMessage('');

    if (!firstName || !email || !password || !educationLevel || !grade) {
      return setError('Semua field wajib diisi, kecuali nama belakang');
    }

    setLoading(true);

    const fullName = lastName ? `${firstName} ${lastName}` : firstName;

    const payload = {
      name: fullName,
      email: email,
      password: password,
      education_level: educationLevel,
      grade: Number(grade),
    };

    try {
      const data = await register(payload);
      if (data.success) {
        setSuccessMessage('Pendaftaran berhasil mengalihkan ke halaman login...');
        setTimeout(() => {
          router.push('/login');
        }, 2000);
      }
    } catch (error) {
      setError(error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className='flex flex-row h-screen w-full'>
      {/* Sisi Kiri: Logo (Diambil dari kode awal Anda) */}
      <div className='bg-primary h-screen w-1/2 items-center justify-center flex flex-col'>
        <div className='flex flex-col items-center'>
          <img src="/logo/LOGO.png" alt="logo" />
          <img src="/logo/APEXSTUDIES.png" alt="apex" />
        </div>
      </div>
      
      {/* Sisi Kanan: Form */}
      <div className='flex flex-1 items-center justify-center bg-background-all overflow-y-auto py-8'>
        <form 
          onSubmit={handleRegister}
          className='flex flex-col bg-white h-auto w-full max-w-120 border-2 border-none shadow-lg rounded-lg p-6 mx-4 my-auto'
        >
          <div className='flex flex-col items-center font-bold text-primary-dark'>
            <span className='font-bold text-primary-dark mt-3 text-2xl mb-4'>APEX STUDIES</span>
            <span className='mb-4 text-center'>Ayo Mulai Perjalanan Belajarmu dengan Apex Studies!</span>
          </div>

          {error && <div className='mb-4 p-3 bg-red-100 text-red-600 rounded-lg text-sm text-center'>{error}</div>}
          
          {/* PERBAIKAN: successMsg diubah menjadi successMessage */}
          {successMessage && <div className='mb-4 p-3 bg-green-100 text-green-600 rounded-lg text-sm text-center'>{successMessage}</div>}

          <div className='flex gap-4 mb-4'>
            <div className='flex flex-col flex-1'>
              <label className='mb-2 text-sm' htmlFor="firstName">Nama Depan</label>
              <input 
                id="firstName"
                type="text"
                placeholder='Nama Depan'
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                className='border border-gray-300 focus:outline-none focus:ring-2 focus:ring-tertiary text-primary h-12 rounded-lg p-2 w-full bg-white'
              />
            </div>
            <div className='flex flex-col flex-1'>
              <label className='mb-2 text-sm' htmlFor="lastName">Nama Belakang</label>
              <input 
                id="lastName"
                type="text"
                placeholder='Nama Belakang'
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                className='border border-gray-300 focus:outline-none focus:ring-2 focus:ring-tertiary text-primary h-12 rounded-lg p-2 w-full bg-white'
              />
            </div>
          </div>

          <div className='flex flex-col mb-4'>
            <label className='mb-2 text-sm' htmlFor="email">Email</label>
            <input 
              id="email"
              type="email"
              placeholder='contoh@email.com'
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className='border border-gray-300 focus:outline-none focus:ring-2 focus:ring-tertiary text-primary h-12 rounded-lg p-2 w-full bg-white'
            />
          </div>

          <div className='flex gap-4 mb-4'>
            <div className='flex flex-col flex-1'>
              <label className='mb-2 text-sm' htmlFor="educationLevel">Tingkat Pendidikan</label>
              <select 
                id="educationLevel"
                value={educationLevel}
                onChange={(e) => setEducationLevel(e.target.value)}
                className='border border-gray-300 focus:outline-none focus:ring-2 focus:ring-tertiary text-primary h-12 rounded-lg p-2 w-full bg-white'
              >
                <option value="SD">SD</option>
                <option value="SMP">SMP</option>
                <option value="SMA">SMA</option>
              </select>
            </div>
            <div className='flex flex-col flex-1'>
              <label className='mb-2 text-sm' htmlFor="grade">Kelas</label>
              <input 
                id="grade"
                type="number"
                min="1"
                max="12"
                placeholder='Contoh: 10'
                value={grade}
                onChange={(e) => setGrade(e.target.value)}
                className='border border-gray-300 focus:outline-none focus:ring-2 focus:ring-tertiary text-primary h-12 rounded-lg p-2 w-full bg-white'
              />
            </div>
          </div>

          <div className='flex flex-col mb-6'>
            <label className='mb-2 text-sm' htmlFor="password">Password</label>
            <input 
              id="password"
              type="password"
              placeholder='••••••••'
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className='border border-gray-300 focus:outline-none focus:ring-2 focus:ring-tertiary text-primary h-12 rounded-lg p-2 w-full bg-white'
            />
          </div>

          <button 
            type='submit'
            disabled={loading}
            className={`w-full p-3 rounded-lg text-center justify-center mb-3 text-white transition-colors ${loading ? 'bg-gray-400 cursor-not-allowed' : 'bg-tertiary hover:bg-green-700'}`}
          >
            {loading ? 'Memproses...' : 'Sign Up'}
          </button>

          <div className='flex justify-center'>
            <span>Sudah memiliki akun? <a className='text-blue-600' href="/login">Sign In</a></span>
          </div>
        </form>
      </div>
    </div>
  )
}
