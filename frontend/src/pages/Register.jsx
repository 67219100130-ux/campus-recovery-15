import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { toast } from 'sonner';

const Register = () => {
  const [formData, setFormData] = useState({
    email: '',
    nationalId: '',
    name: '',
    phone: ''
  });
  const [loading, setLoading] = useState(false);
  const { register } = useAuth();
  const navigate = useNavigate();

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (formData.nationalId.length !== 13) {
      toast.error('เลขประจำตัวประชาชนต้องมี 13 หลัก');
      return;
    }
    setLoading(true);
    const result = await register(formData.email, formData.nationalId, formData.name, formData.phone);
    setLoading(false);
    if (result.success) {
      toast.success('ลงทะเบียนสำเร็จ!');
      navigate('/');
    } else {
      toast.error(result.error);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 p-4">
      <div className="w-full max-w-md">
        <div className="bg-white rounded-3xl shadow-xl p-8">
          <h1 
            className="text-4xl font-bold text-slate-800 mb-2" 
            style={{ fontFamily: 'Fredoka, sans-serif' }}
          >
            ลงทะเบียน
          </h1>
          <p className="text-slate-600 mb-8" style={{ fontFamily: 'Nunito, sans-serif' }}>
            สร้างบัญชีใหม่
          </p>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <Label htmlFor="name" className="text-slate-700">ชื่อ-นามสกุล</Label>
              <Input
                id="name"
                name="name"
                type="text"
                value={formData.name}
                onChange={handleChange}
                required
                className="mt-2 rounded-xl bg-slate-50 border-slate-200 focus:ring-sky-400 focus:border-sky-400"
                data-testid="register-name"
              />
            </div>

            <div>
              <Label htmlFor="email" className="text-slate-700">อีเมลวิทยาลัย</Label>
              <Input
                id="email"
                name="email"
                type="email"
                value={formData.email}
                onChange={handleChange}
                placeholder="student@college.ac.th"
                required
                className="mt-2 rounded-xl bg-slate-50 border-slate-200 focus:ring-sky-400 focus:border-sky-400"
                data-testid="register-email"
              />
            </div>

            <div>
              <Label htmlFor="nationalId" className="text-slate-700">เลขประจำตัวประชาชน (13 หลัก)</Label>
              <Input
                id="nationalId"
                name="nationalId"
                type="text"
                value={formData.nationalId}
                onChange={handleChange}
                placeholder="1234567890123"
                required
                maxLength={13}
                className="mt-2 rounded-xl bg-slate-50 border-slate-200 focus:ring-sky-400 focus:border-sky-400"
                data-testid="register-national-id"
              />
              <p className="text-xs text-slate-500 mt-1">เลขนี้จะถูกใช้เป็นรหัสผ่านของคุณ</p>
            </div>

            <div>
              <Label htmlFor="phone" className="text-slate-700">เบอร์โทรศัพท์ (ถ้ามี)</Label>
              <Input
                id="phone"
                name="phone"
                type="tel"
                value={formData.phone}
                onChange={handleChange}
                className="mt-2 rounded-xl bg-slate-50 border-slate-200 focus:ring-sky-400 focus:border-sky-400"
                data-testid="register-phone"
              />
            </div>

            <Button
              type="submit"
              disabled={loading}
              className="w-full rounded-full bg-sky-500 hover:bg-sky-600 text-white font-semibold py-6 text-lg shadow-lg hover:shadow-xl transition-all duration-200 hover:-translate-y-1"
              style={{ fontFamily: 'Nunito, sans-serif' }}
              data-testid="register-submit"
            >
              {loading ? 'กำลังลงทะเบียน...' : 'ลงทะเบียน'}
            </Button>
          </form>

          <div className="mt-6 text-center">
            <p className="text-sm text-slate-500">
              มีบัญชีอยู่แล้ว?{' '}
              <Link to="/login" className="text-sky-500 hover:text-sky-600 font-semibold" data-testid="login-link">
                เข้าสู่ระบบ
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Register;