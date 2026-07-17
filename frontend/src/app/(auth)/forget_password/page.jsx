'use client';
import Image from 'next/image'
import { useRouter } from 'next/navigation';
import React from 'react'

export default function Login() {
    const router = useRouter();

    const handleToLogin = () => {
        router.push('/login');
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
                <div className='flex flex-col bg-white h-120 w-full max-w-120 border-2 border-none shadow-lg rounded-lg p-6'>
                    <div className='flex flex-col items-center font-bold text-primary-dark'>
                        <span className='font-bold text-primary-dark mt-3 text-2xl mb-4'>APEX STUDIES</span>
                        <span className='mb-4'>Selamat datang kembali di Apex Studies. Buat akun anda yuk!</span>
                    </div>
                    
                    <div className='flex flex-col mb-4'>
                        <label
                            className='mb-2'
                            htmlFor="email/username">Password</label>
                        <input
                            type="password"
                            placeholder='password123'
                            className='border-1 border-gray-300 focus:outline-none focus:ring-2 focus:ring-tertiary focus:border-transparent text-primary h-12 rounded-lg p-2 w-full bg-white overflow-hidden transition-all duration-500'
                        />
                    </div>
                    <div className='flex flex-col mb-5'>
                        <label
                            className='mb-2'
                            htmlFor="email/username">Konfirmasi Password</label>
                        <input
                            type="password"
                            placeholder='password123'
                            className='border-1 border-gray-300 focus:outline-none focus:ring-2 focus:ring-tertiary focus:border-transparent text-primary h-12 rounded-lg p-2 w-full bg-white overflow-hidden transition-all duration-500'
                        />
                        
                    </div>
                    <button
                        className='w-full p-3 rounded-lg bg-tertiary text-center justify-center mb-3 text-white'
                        type='button'
                        onClick={handleToLogin}
                    >Perbarui Password</button>
                </div>
            </div>
        </div>
    )
}
