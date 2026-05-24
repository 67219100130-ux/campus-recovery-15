import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { toast } from 'sonner';
import { AlertCircle, Eye, EyeOff } from 'lucide-react';

const StudentLogin = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const { login } = useAuth();
  const navigate = useNavigate();

  const handlePasswordChange = (e) => {
    const value = e.target.value.replace(/\D/g, '').slice(0, 13);
    setPassword(value);
    setErrorMsg('');
  };

  const formatNationalId = (id) => {
    if (!id) return '';
    let result = id.substring(0, 1);
    if (id.length > 1) result += '-' + id.substring(1, 5);
    if (id.length > 5) result += '-' + id.substring(5, 10);
    if (id.length > 10) result += '-' + id.substring(10, 12);
    if (id.length > 12) result += '-' + id.substring(12, 13);
    return result;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    
    if (!email.trim()) {
      setErrorMsg('กรุณากรอกอีเมล');
      return;
    }
    if (password.length !== 13) {
      setErrorMsg('เลขประจำตัวประชาชนต้องเป็น 13 หลัก');
      return;
    }
    
    setLoading(true);
    const result = await login(email, password);
    setLoading(false);
    if (result.success) {
      toast.success('เข้าสู่ระบบสำเร็จ!');
      navigate('/');
    } else {
      setErrorMsg(result.error);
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
            <p className="text-slate-600 mb-6" style={{ fontFamily: 'Nunito, sans-serif' }}>
              สำหรับนักศึกษา
            </p>

            {/* Error Banner */}
            {errorMsg && (
              <div className="mb-5 p-4 bg-red-50 border border-red-200 rounded-xl flex items-start gap-3" data-testid="login-error">
                <AlertCircle className="w-5 h-5 text-red-500 shrink-0 mt-0.5" />
                <p className="text-sm text-red-700">{errorMsg}</p>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-6">
              <div>
                <Label htmlFor="email" className="text-slate-700">อีเมลวิทยาลัย</Label>
                <Input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => { setEmail(e.target.value); setErrorMsg(''); }}
                  placeholder="67219100130@technicrayong.ac.th"
                  required
                  className="mt-2 rounded-xl bg-slate-50 border-slate-200 focus:ring-sky-400 focus:border-sky-400"
                  data-testid="student-login-email"
                />
              </div>

              <div>
                <Label htmlFor="password" className="text-slate-700">เลขประจำตัวประชาชน (13 หลัก)</Label>
                <div className="relative mt-2">
                  <Input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    inputMode="numeric"
                    value={showPassword ? formatNationalId(password) : password}
                    onChange={handlePasswordChange}
                    placeholder="1-2345-67890-12-3"
                    required
                    maxLength={17}
                    autoComplete="off"
                    className="rounded-xl bg-slate-50 border-slate-200 focus:ring-sky-400 focus:border-sky-400 font-mono tracking-wider pr-12"
                    data-testid="student-login-password"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-600"
                    aria-label={showPassword ? 'ซ่อน' : 'แสดง'}
                    data-testid="toggle-password-btn"
                  >
                    {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                  </button>
                </div>
                {password.length > 0 && (
                  <p className="text-xs text-slate-500 mt-1">
                    กรอกแล้ว: <span className={`font-bold ${password.length === 13 ? 'text-green-600' : 'text-slate-700'}`}>{password.length}/13</span> หลัก {password.length === 13 && '✓'}
                  </p>
                )}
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