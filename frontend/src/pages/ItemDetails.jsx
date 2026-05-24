import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { api } from '../contexts/AuthContext';
import { Button } from '../components/ui/button';
import { ArrowLeft, MapPin, Calendar, Tag, Phone, Mail, User } from 'lucide-react';
import { toast } from 'sonner';

const ItemDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [item, setItem] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchItem();
  }, [id]);

  const fetchItem = async () => {
    try {
      const { data } = await api.get(`/api/items/${id}`);
      setItem(data);
    } catch (error) {
      toast.error('ไม่พบข้อมูลรายการ');
      navigate('/');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-slate-500">กำลังโหลด...</div>
      </div>
    );
  }

  if (!item) return null;

  const imageUrl = `${process.env.REACT_APP_BACKEND_URL}${item.image_path}`;

  return (
    <div className="min-h-screen bg-slate-50 pb-12">
      {/* Header */}
      <div className="bg-white border-b border-slate-100 shadow-sm">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <Button
            onClick={() => navigate('/')}
            variant="ghost"
            className="rounded-full"
            data-testid="back-btn"
          >
            <ArrowLeft className="w-5 h-5 mr-2" />
            กลับ
          </Button>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Image */}
        <div className="mb-6 sm:mb-8">
          <img
            src={imageUrl}
            alt={item.title}
            className="w-full max-h-[40vh] sm:max-h-[50vh] object-cover rounded-2xl sm:rounded-3xl shadow-xl"
            data-testid="item-image"
          />
        </div>

        {/* Item Info */}
        <div className="bg-white rounded-2xl sm:rounded-3xl shadow-lg p-5 sm:p-8 mb-6">
          <h1 
            className="text-2xl sm:text-4xl font-bold text-slate-800 mb-4" 
            style={{ fontFamily: 'Fredoka, sans-serif' }}
            data-testid="item-title"
          >
            {item.title}
          </h1>

          <div className="space-y-3 mb-6">
            <div className="flex items-center text-slate-600">
              <Tag className="w-5 h-5 mr-3 text-sky-500" />
              <span data-testid="item-category">{item.category}</span>
            </div>
            <div className="flex items-center text-slate-600">
              <MapPin className="w-5 h-5 mr-3 text-sky-500" />
              <span data-testid="item-location">{item.location}</span>
            </div>
            <div className="flex items-center text-slate-600">
              <Calendar className="w-5 h-5 mr-3 text-sky-500" />
              <span data-testid="item-date">เจอเมื่อ: {item.found_date}</span>
            </div>
          </div>

          <div>
            <h2 className="text-xl font-semibold text-slate-800 mb-3" style={{ fontFamily: 'Nunito, sans-serif' }}>
              รายละเอียด
            </h2>
            <p className="text-slate-600 leading-relaxed" data-testid="item-description">{item.description}</p>
          </div>
        </div>

        {/* Finder Info */}
        <div className="bg-gradient-to-br from-sky-50 to-yellow-50 rounded-2xl sm:rounded-3xl shadow-lg p-5 sm:p-8">
          <h2 
            className="text-xl sm:text-2xl font-semibold text-slate-800 mb-5 sm:mb-6" 
            style={{ fontFamily: 'Fredoka, sans-serif' }}
          >
            ข้อมูลผู้เก็บของได้
          </h2>

          <div className="space-y-4">
            <div className="flex items-center">
              <div className="p-3 bg-white rounded-full mr-4">
                <User className="w-6 h-6 text-sky-500" />
              </div>
              <div>
                <p className="text-sm text-slate-500">ชื่อ</p>
                <p className="text-lg font-semibold text-slate-800" data-testid="finder-name">{item.finder_name}</p>
              </div>
            </div>

            <div className="flex items-center">
              <div className="p-3 bg-white rounded-full mr-4">
                <Mail className="w-6 h-6 text-sky-500" />
              </div>
              <div>
                <p className="text-sm text-slate-500">อีเมล</p>
                <a 
                  href={`mailto:${item.finder_email}`} 
                  className="text-lg font-semibold text-sky-600 hover:text-sky-700"
                  data-testid="finder-email"
                >
                  {item.finder_email}
                </a>
              </div>
            </div>

            {item.finder_phone && (
              <div className="flex items-center">
                <div className="p-3 bg-white rounded-full mr-4">
                  <Phone className="w-6 h-6 text-sky-500" />
                </div>
                <div>
                  <p className="text-sm text-slate-500">เบอร์โทรศัพท์</p>
                  <a 
                    href={`tel:${item.finder_phone}`} 
                    className="text-lg font-semibold text-sky-600 hover:text-sky-700"
                    data-testid="finder-phone"
                  >
                    {item.finder_phone}
                  </a>
                </div>
              </div>
            )}
          </div>

          <Button
            onClick={() => window.location.href = `mailto:${item.finder_email}`}
            className="w-full mt-6 rounded-full bg-sky-500 hover:bg-sky-600 text-white font-semibold py-6 text-lg shadow-lg hover:shadow-xl transition-all duration-200 hover:-translate-y-1"
            data-testid="contact-finder-btn"
          >
            ติดต่อผู้เก็บของได้
          </Button>
        </div>
      </div>
    </div>
  );
};

export default ItemDetails;