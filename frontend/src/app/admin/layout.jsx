'use client';
import React from 'react';
import AdminNavbar from './AdminNavbar';
import Header from './AdminHeader';
import ProtectedRoute from '../../components/ProtectedRoute';

const AdminLayout = ({
    children
}) => {
    return (
        <ProtectedRoute requiredRole="admin">
            <div className='min-h-screen flex flex-row bg-background'>
                <AdminNavbar />
                <div className='flex flex-col flex-1 2-full'>
                    <Header />
                    <main className='flex-1 overflow-y-auto p-6 lg:p-8'>
                        <div className='bg-white rounded-lg shadow-sm p-6 min-h-full'>
                            {children}
                        </div>
                    </main>
                </div>
            </div>
        </ProtectedRoute>
    )
}

export default AdminLayout;
