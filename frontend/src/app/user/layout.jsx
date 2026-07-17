'use client';
import ProtectedRoute from '../../components/ProtectedRoute';

export default function UserLayout({ children }) {
  return (
    <ProtectedRoute requiredRole="user">
      {children}
    </ProtectedRoute>
  );
}
