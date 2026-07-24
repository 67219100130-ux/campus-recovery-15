import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { toast } from 'sonner';
import { Shield } from 'lucide-react';

const AdminLogin = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const { adminLogin } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    const result = await adminLogin(email, password);
    setLoading(false);
    if (result.success) {
      toast.success('เข้าสู่ระบบสำเร็จ!');
      navigate('/admin/approval');
    } else {
      toast.error(result.error);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 p-4">
      <div className="w-full max-w-md">
        <div className="bg-white rounded-3xl shadow-xl p-8">
          <div className="flex items-center justify-center mb-6">
            <div className="p-4 bg-sky-100 rounded-full">
              <Shield className="w-12 h-12 text-sky-600" />
            </div>
          </div>

          <h1 
            className="text-4xl font-bold text-slate-800 mb-2 text-center" 
            style={{ fontFamily: 'Fredoka, sans-serif' }}
          >
            ผู้ดูแลระบบ
          </h1>
          <p className="text-slate-600 mb-8 text-center" style={{ fontFamily: 'Nunito, sans-serif' }}>
            เข้าสู่ระบบจัดการ
          </p>

          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <Label htmlFor="email" className="text-slate-700">อีเมลผู้ดูแล</Label>
              <Input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder=""
                required
                className="mt-2 rounded-xl bg-slate-50/50 border-slate-200 focus:ring-sky-200 focus:border-sky-300 transition-all text-black"
                data-testid="admin-login-email"
              />
            </div>

            <div>
              <Label htmlFor="password" className="text-slate-700">รหัสผ่าน</Label>
              <Input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder=""
                required
               className="mt-2 rounded-xl bg-slate-50/50 border-slate-200 focus:ring-sky-200 focus:border-sky-300 transition-all text-black"
                data-testid="admin-login-password"
              />
            </div>

            <Button
              type="submit"
              disabled={loading}
              className="w-full rounded-full bg-sky-600 hover:bg-sky-700 text-white font-semibold py-6 text-lg shadow-lg hover:shadow-xl transition-all duration-200 hover:-translate-y-1"
              style={{ fontFamily: 'Nunito, sans-serif' }}
              data-testid="admin-login-submit"
            >
              {loading ? 'กำลังเข้าสู่ระบบ...' : 'เข้าสู่ระบบ'}
            </Button>
          </form>

          <div className="mt-6 text-center">
            <Link 
              to="/login" 
              className="text-sm text-slate-400 hover:text-slate-600"
              data-testid="student-login-link"
            >
              กลับไปหน้าเข้าสู่ระบบนักศึกษา
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminLogin;