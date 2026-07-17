'use client';
import React, { useState } from 'react'
import { FaPlus, FaPlusCircle, FaSearch } from 'react-icons/fa'

export default function Manajemen() {
    const [materials, setMaterials] = useState([
        { id: 'MAT-001', judul: 'Aljabar Linear Dasar', kategori: 'Matematika', views: 1250, rating: 4.8 },
        { id: 'PRG-001', judul: 'Pengenalan ReactJS', kategori: 'Pemrograman', views: 890, rating: 4.5 },
        { id: 'FIS-001', judul: 'Hukum Newton', kategori: 'Fisika', views: 450, rating: 4.2 },
        { id: 'MAT-002', judul: 'Trigonometri Lanjut', kategori: 'Matematika', views: 2100, rating: 4.9 },
    ]);

    const handleEdit = (id) => {
        console.log('Data berhasil di update');
    }

    const handleDelete = (id) => {
        const confirmDelete = window.confirm('Apakah Anda yakin ingin menghapus data ini?');
        if (confirmDelete) {
            setMaterials(materials.filter((item) => item.id !== id));
        }
    };

    return (
        <div>
            <div className='flex flex-row justify-between'>
                <button className='flex flex-row w-30 h-full p-3 bg-primary items-center rounded-xl gap-2 hover:bg-primary-light'>
                    <FaPlusCircle className='text-xl text-primary-light hover:text-primary' />
                    <span className='text-primary-light hover:text-primary text-bold hover:font-bold'>Tambah</span>
                </button>
                <div className='w-full max-w-150 rounded-xl h-full flex flex-row gap-2 items-center p-3 border border-primary'>
                    <FaSearch className='text-xl text-primary' />
                    <input
                        type="text"
                        className='w-full focus:outline-none'
                    />
                </div>
            </div>
            <div className='overflow-x-auto bg-white mt-6 rounded-t-xl shadow-md border border-primary-dark'>
                <table className='w-full text-left border-collapse'>
                    <thead className='bg-primary text-primary-light text-sm uppercase'>
                        <tr>
                            <th className='px-6 py-4 border-b'>ID</th>
                            <th className='px-6 py-4 border-b'>Judul</th>
                            <th className='px-6 py-4 border-b'>Kategori</th>
                            <th className='px-6 py-4 border-b'>Views/Ratings</th>
                            <th className='px-6 py-4 border-b'>Aksi</th>
                        </tr>
                    </thead>
                    <tbody>
                        {materials.length > 0 ? (
                            materials.map((item) => (
                                <tr key={item.id} className='hover:bg-gray-50'>
                                    <td className='p-2'>{item.id}</td>
                                    <td>{item.judul}</td>
                                    <td>{item.kategori}</td>
                                    <td className=''>{item.views}/{item.rating}</td>
                                    <td>
                                        <div className='flex flex-row m-2 gap-2'>
                                            <button
                                                className='flex items-center pt-2 pb-2 pl-4 pr-4 border bg-yellow-400 rounded-lg'
                                                onClick={handleEdit}
                                            >Edit</button>
                                            <button
                                                className='flex items-center pt-2 pb-2 pl-4 -r-4 border bg-red-600 rounded-lg'
                                                onClick={handleDelete}
                                            >Delete
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            ))
                        ) :
                            (
                                <div>ext</div>
                            )}
                    </tbody>
                </table>
            </div>
        </div>
    )
}
