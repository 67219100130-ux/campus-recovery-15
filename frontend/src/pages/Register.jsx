import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { toast } from 'sonner';
import { AlertCircle } from 'lucide-react';

const Register = () => {
  const [formData, setFormData] = useState({
    email: '',
    nationalId: '',
    name: '',
    phone: ''
  });
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const { register } = useAuth();
  const navigate = useNavigate();

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    setErrorMsg('');
  };

  const handleNationalIdChange = (e) => {
    // Allow only digits, strip dashes/spaces, max 13 digits
    const value = e.target.value.replace(/\D/g, '').slice(0, 13);
    setFormData({ ...formData, nationalId: value });
    setErrorMsg('');
  };

  // Format display as X-XXXX-XXXXX-XX-X for readability
  const formatNationalId = (id) => {
    if (!id) return '';
    const d = id;
    let result = d.substring(0, 1);
    if (d.length > 1) result += '-' + d.substring(1, 5);
    if (d.length > 5) result += '-' + d.substring(5, 10);
    if (d.length > 10) result += '-' + d.substring(10, 12);
    if (d.length > 12) result += '-' + d.substring(12, 13);
    return result;
  };

  const validateForm = () => {
    if (!formData.name.trim()) {
      return 'กรุณากรอกชื่อ-นามสกุล';
    }
    if (!formData.email.trim()) {
      return 'กรุณากรอกอีเมล';
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(formData.email)) {
      return 'รูปแบบอีเมลไม่ถูกต้อง';
    }
    if (formData.nationalId.length !== 13) {
      return 'เลขประจำตัวประชาชนต้องเป็นตัวเลข 13 หลัก';
    }
    if (!/^\d{13}$/.test(formData.nationalId)) {
      return 'เลขประจำตัวประชาชนต้องเป็นตัวเลขเท่านั้น';
    }
    return null;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    const validationError = validateForm();
    if (validationError) {
      setErrorMsg(validationError);
      toast.error(validationError);
      return;
    }

    setLoading(true);
    setErrorMsg('');
    
    const result = await register(formData.email, formData.nationalId, formData.name, formData.phone);
    setLoading(false);
    
    if (result.success) {
      toast.success('ลงทะเบียนสำเร็จ! ยินดีต้อนรับสู่ระบบ');
      navigate('/');
    } else {
      setErrorMsg(result.error);
      toast.error(result.error);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 p-4">
      <div className="w-full max-w-md">
        <div className="bg-white rounded-3xl shadow-xl p-6 sm:p-8">
          <h1 
            className="text-3xl sm:text-4xl font-bold text-slate-800 mb-2" 
            style={{ fontFamily: 'Fredoka, sans-serif' }}
          >
            ลงทะเบียน
          </h1>
          <p className="text-slate-600 mb-6" style={{ fontFamily: 'Nunito, sans-serif' }}>
            สร้างบัญชีใหม่
          </p>

          {/* Error Banner */}
          {errorMsg && (
            <div className="mb-5 p-4 bg-red-50 border border-red-200 rounded-xl flex items-start gap-3" data-testid="register-error">
              <AlertCircle className="w-5 h-5 text-red-500 shrink-0 mt-0.5" />
              <p className="text-sm text-red-700">{errorMsg}</p>
            </div>
          )}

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
                placeholder="เช่น สมชาย ใจดี"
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
                placeholder="เช่น 67219100130@technicrayong.ac.th"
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
                inputMode="numeric"
                value={formatNationalId(formData.nationalId)}
                onChange={handleNationalIdChange}
                placeholder="1-2345-67890-12-3"
                required
                maxLength={17}
                className="mt-2 rounded-xl bg-slate-50 border-slate-200 focus:ring-sky-400 focus:border-sky-400 font-mono tracking-wider text-base"
                data-testid="register-national-id"
                autoComplete="off"
              />
              <p className="text-xs text-slate-500 mt-1">
                เลขนี้จะถูกใช้เป็น<span className="text-sky-600 font-semibold">รหัสผ่าน</span>ของคุณในการเข้าสู่ระบบ
                <span className="block mt-1">กรอกแล้ว: <span className={`font-bold ${formData.nationalId.length === 13 ? 'text-green-600' : 'text-slate-700'}`}>{formData.nationalId.length}/13</span> หลัก {formData.nationalId.length === 13 && '✓'}</span>
              </p>
            </div>

            <div>
              <Label htmlFor="phone" className="text-slate-700">เบอร์โทรศัพท์ (ถ้ามี)</Label>
              <Input
                id="phone"
                name="phone"
                type="tel"
                value={formData.phone}
                onChange={handleChange}
                placeholder="0812345678"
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
