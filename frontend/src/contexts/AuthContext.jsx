// src/contexts/AuthContext.js
import React, { createContext, useContext, useState, useEffect } from 'react';
import axios from 'axios';

const AuthContext = createContext(null);

// ✅ ถ้าไม่มีค่าใน .env ให้ fallback เป็น localhost:8001
const API_URL = process.env.REACT_APP_BACKEND_URL || 'http://localhost:8001';

export const api = axios.create({
  baseURL: API_URL,
  withCredentials: true, // ✅ ส่ง cookie/token ทุกครั้ง
});

export const formatApiErrorDetail = (detail) => {
  if (detail == null) return 'เกิดข้อผิดพลาด กรุณาลองอีกครั้ง';
  if (typeof detail === 'string') return detail;
  if (Array.isArray(detail))
    return detail
      .map((e) => (e && typeof e.msg === 'string' ? e.msg : JSON.stringify(e)))
      .filter(Boolean)
      .join(' ');
  if (detail && typeof detail.msg === 'string') return detail.msg;
  return String(detail);
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    checkAuth();
  }, []);

  const checkAuth = async () => {
    try {
      const { data } = await api.get('/api/auth/me');
      setUser(data);
    } catch (error) {
      setUser(false);
    } finally {
      setLoading(false);
    }
  };

  const register = async (email, nationalId, name, phone) => {
    try {
      const { data } = await api.post('/api/auth/register', {
        email,
        national_id: nationalId,
        name,
        phone,
      });
      setUser(data);
      return { success: true, data };
    } catch (error) {
      return {
        success: false,
        error:
          formatApiErrorDetail(error.response?.data?.detail) || error.message,
      };
    }
  };

  const login = async (email, password) => {
    try {
      const { data } = await api.post('/api/auth/login', { email, password });
      setUser(data);
      return { success: true, data };
    } catch (error) {
      return {
        success: false,
        error:
          formatApiErrorDetail(error.response?.data?.detail) || error.message,
      };
    }
  };

  const adminLogin = async (email, password) => {
    try {
      const { data } = await api.post('/api/auth/admin/login', {
        email,
        password,
      });
      setUser(data);
      return { success: true, data };
    } catch (error) {
      return {
        success: false,
        error:
          formatApiErrorDetail(error.response?.data?.detail) || error.message,
      };
    }
  };

  const logout = async () => {
    try {
      await api.post('/api/auth/logout');
      setUser(false);
    } catch (error) {
      console.error('Logout error:', error);
    }
  };

  return (
    <AuthContext.Provider
      value={{ user, loading, register, login, adminLogin, logout }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
};
