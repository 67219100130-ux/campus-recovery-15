import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import StudentLogin from './pages/StudentLogin';
import AdminLogin from './pages/AdminLogin';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import ItemDetails from './pages/ItemDetails';
import AdminApproval from './pages/AdminApproval';
import Notifications from './pages/Notifications';
import { Toaster } from './components/ui/sonner';
import './App.css';

const ProtectedRoute = ({ children, adminOnly = false }) => {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-lg">กำลังโหลด...</div>
      </div>
    );
  }

  if (!user || user === false) {
    return <Navigate to="/login" replace />;
  }

  if (adminOnly && user.role !== 'admin') {
    return <Navigate to="/" replace />;
  }

  return children;
};

function AppRoutes() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-lg">กำลังโหลด...</div>
      </div>
    );
  }

  return (
    <Routes>
      <Route path="/login" element={user && user !== false ? <Navigate to={user.role === 'admin' ? '/admin/approval' : '/'} replace /> : <StudentLogin />} />
      <Route path="/admin/login" element={user && user !== false ? <Navigate to={user.role === 'admin' ? '/admin/approval' : '/'} replace /> : <AdminLogin />} />
      <Route path="/register" element={user && user !== false ? <Navigate to={user.role === 'admin' ? '/admin/approval' : '/'} replace /> : <Register />} />
      <Route path="/" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
      <Route path="/items/:id" element={<ProtectedRoute><ItemDetails /></ProtectedRoute>} />
      <Route path="/notifications" element={<ProtectedRoute><Notifications /></ProtectedRoute>} />
      <Route path="/admin/approval" element={<ProtectedRoute adminOnly><AdminApproval /></ProtectedRoute>} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

function App() {
  return (
    <AuthProvider>
      <Router>
        <AppRoutes />
        <Toaster position="top-right" />
      </Router>
    </AuthProvider>
  );
}

export default App;