import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { toast } from 'sonner';

const StudentLogin = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    const result = await login(email, password);
    setLoading(false);
    if (result.success) {
      toast.success('เข้าสู่ระบบสำเร็จ!');
      navigate('/');
    } else {
      toast.error(result.error);
    }
  };

  return (
    <div className="min-h-screen grid lg:grid-cols-2">
      {/* Hero Section */}
      <div 
        className="hidden lg:flex items-center justify-center relative overflow-hidden"
        style={{
          backgroundImage: 'url(https://images.unsplash.com/photo-1623631484725-fef26b75b402?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NDk1ODB8MHwxfHNlYXJjaHwyfHxzdHVkZW50JTIwY2FtcHVzJTIwY29sb3JmdWx8ZW58MHx8fHwxNzc5NTk4ODA3fDA&ixlib=rb-4.1.0&q=85)',
          backgroundSize: 'cover',
          backgroundPosition: 'center'
        }}
      >
        <div className="absolute inset-0 bg-gradient-to-br from-sky-500/30 to-yellow-500/20" />
        <div className="relative z-10 text-center px-8">
          <div className="text-6xl font-bold text-white mb-4" style={{ fontFamily: 'Fredoka, sans-serif' }}>
            Campus Recovery
          </div>
          <p className="text-xl text-white/90" style={{ fontFamily: 'Nunito, sans-serif' }}>
            ระบบค้นหาของหายสำหรับวิทยาลัย
          </p>
        </div>
      </div>

      {/* Login Form */}
      <div className="flex items-center justify-center p-5 sm:p-8 bg-slate-50">
        <div className="w-full max-w-md">
          <div className="bg-white rounded-3xl shadow-lg p-6 sm:p-8">
            <h1 
              className="text-3xl sm:text-4xl font-bold text-slate-800 mb-2" 
              style={{ fontFamily: 'Fredoka, sans-serif' }}
            >
              เข้าสู่ระบบ
            </h1>
            <p className="text-slate-600 mb-8" style={{ fontFamily: 'Nunito, sans-serif' }}>
              สำหรับนักศึกษา
            </p>

            <form onSubmit={handleSubmit} className="space-y-6">
              <div>
                <Label htmlFor="email" className="text-slate-700">อีเมลวิทยาลัย</Label>
                <Input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="student@college.ac.th"
                  required
                  className="mt-2 rounded-xl bg-slate-50 border-slate-200 focus:ring-sky-400 focus:border-sky-400"
                  data-testid="student-login-email"
                />
              </div>

              <div>
                <Label htmlFor="password" className="text-slate-700">เลขประจำตัวประชาชน (13 หลัก)</Label>
                <Input
                  id="password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="1234567890123"
                  required
                  maxLength={13}
                  className="mt-2 rounded-xl bg-slate-50 border-slate-200 focus:ring-sky-400 focus:border-sky-400"
                  data-testid="student-login-password"
                />
              </div>

              <Button
                type="submit"
                disabled={loading}
                className="w-full rounded-full bg-sky-500 hover:bg-sky-600 text-white font-semibold py-6 text-lg shadow-lg hover:shadow-xl transition-all duration-200 hover:-translate-y-1"
                style={{ fontFamily: 'Nunito, sans-serif' }}
                data-testid="student-login-submit"
              >
                {loading ? 'กำลังเข้าสู่ระบบ...' : 'เข้าสู่ระบบ'}
              </Button>
            </form>

            <div className="mt-6 text-center space-y-3">
              <p className="text-sm text-slate-500">
                ยังไม่มีบัญชี?{' '}
                <Link to="/register" className="text-sky-500 hover:text-sky-600 font-semibold" data-testid="register-link">
                  ลงทะเบียน
                </Link>
              </p>
              <Link 
                to="/admin/login" 
                className="text-sm text-slate-400 hover:text-slate-600 block"
                data-testid="admin-login-link"
              >
                เข้าสู่ระบบสำหรับผู้ดูแลระบบ
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default StudentLogin;