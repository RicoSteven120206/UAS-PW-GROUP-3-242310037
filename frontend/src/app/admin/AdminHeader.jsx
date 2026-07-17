'use client'
import React, { useState } from 'react';
import { FaBars } from 'react-icons/fa';
import { ModalBars } from './AdminNavbar';

export default function AdminHeader() {
    const [isOpen, setIsOpen] = useState(false);
    return (
        <>
            <header className='lg:hidden h-16 bg-primary shadow-sm flex items-center justify-between px-6 w-full z-10'>
                <div className='flex flex-row gap-5 items-center'>
                    <button
                        onClick={() => setIsOpen(true)}
                        className='p-2 rounded-md hover:bg-primary transition-colors cursor-pointer'>
                        <FaBars className="text-xl" />
                    </button>
                    <div className='text-neutral-light font-semibold'>
                        welcome, anton
                    </div>
                </div>
                <div className='flex items-center gap-4'>
                    <div className='w-8 h-8 rounded-full bg-secondary flex items-center justify-center text-white font-bold'>
                        A
                    </div>
                </div>
            </header>
            <ModalBars isOpen={isOpen} onClose={() => setIsOpen(false)} />
        </>
    )
}
