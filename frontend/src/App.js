import React from "react";
import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, useAuth } from "./contexts/AuthContext";

import SplashScreen from "./pages/SplashScreen";
import StudentLogin from "./pages/StudentLogin";
import AdminLogin from "./pages/AdminLogin";
import Register from "./pages/Register";
import Dashboard from "./pages/Dashboard";
import ItemDetails from "./pages/ItemDetails";
import AdminApproval from "./pages/AdminApproval";
import Notifications from "./pages/Notifications";
import ChatPage from "./pages/ChatPage";

import { Toaster } from "./components/ui/sonner";
import "./App.css";

const ProtectedRoute = ({ children, adminOnly = false }) => {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        กำลังโหลด...
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (adminOnly && user.role !== "admin") {
    return <Navigate to="/" replace />;
  }

  return children;
};

function AppRoutes() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        กำลังโหลด...
      </div>
    );
  }

  return (
    <Routes>
      {/* Splash */}
      <Route path="/" element={<SplashScreen />} />

      {/* Student Login */}
      <Route
        path="/login"
        element={
          user
            ? <Navigate to="/dashboard" replace />
            : <StudentLogin />
        }
      />

      {/* Admin Login */}
      <Route
        path="/admin/login"
        element={
          user
            ? <Navigate to="/admin/approval" replace />
            : <AdminLogin />
        }
      />

      {/* Register */}
      <Route
        path="/register"
        element={
          user
            ? <Navigate to="/dashboard" replace />
            : <Register />
        }
      />

      {/* Dashboard */}
      <Route
        path="/dashboard"
        element={
          <ProtectedRoute>
            <Dashboard />
          </ProtectedRoute>
        }
      />

      {/* Item Details */}
      <Route
        path="/items/:id"
        element={
          <ProtectedRoute>
            <ItemDetails />
          </ProtectedRoute>
        }
      />

      {/* ✅ Chat Page - unified 1-on-1 chat between any two users */}
      <Route
        path="/chat/:partnerId"
        element={
          <ProtectedRoute>
            <ChatPage />
          </ProtectedRoute>
        }
      />

      {/* Notifications */}
      <Route
        path="/notifications"
        element={
          <ProtectedRoute>
            <Notifications />
          </ProtectedRoute>
        }
      />

      {/* Admin Approval */}
      <Route
        path="/admin/approval"
        element={
          <ProtectedRoute adminOnly>
            <AdminApproval />
          </ProtectedRoute>
        }
      />

      {/* Fallback */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <Router>
        <AppRoutes />
        <Toaster 
          position="top-right" 
          toastOptions={{
            className: 'rounded-2xl border border-slate-100 shadow-xl font-sans text-slate-600 bg-white p-4',
            success: {
              className: 'bg-emerald-50 border-emerald-100 text-emerald-600 rounded-2xl',
            },
            error: {
              className: 'bg-rose-50 border-rose-100 text-rose-600 rounded-2xl',
            }
          }}
        />
      </Router>
    </AuthProvider>
  );
}