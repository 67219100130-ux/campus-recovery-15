import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth, api } from '../contexts/AuthContext';
import { Button } from '../components/ui/button';
import { ArrowLeft, MapPin, Calendar, Tag, Phone, Mail, User, MessageCircle } from 'lucide-react';
import { toast } from 'sonner';

const ItemDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user: currentUser } = useAuth();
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
      <div className="min-h-screen flex items-center justify-center bg-slate-50/60">
        <div className="text-slate-400 text-sm">กำลังโหลด...</div>
      </div>
    );
  }

  if (!item) return null;

  const imageUrl = `${process.env.REACT_APP_BACKEND_URL}${item.image_path}`;

  return (
    <div className="min-h-screen bg-slate-50/60 pb-12">
      {/* Header */}
      <div className="bg-white border-b border-slate-100/80 shadow-sm">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <Button
            onClick={() => navigate('/')}
            variant="ghost"
            className="rounded-full text-slate-500 hover:text-slate-700 hover:bg-slate-50"
            data-testid="back-btn"
          >
            <ArrowLeft className="w-5 h-5 mr-1.5" />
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
            className="w-full max-h-[40vh] sm:max-h-[50vh] object-cover rounded-3xl shadow-md border border-slate-100"
            data-testid="item-image"
          />
        </div>

        {/* Item Info */}
        <div className="bg-white rounded-3xl shadow-sm border border-slate-100/80 p-5 sm:p-8 mb-6">
          <h1 
            className="text-xl sm:text-3xl font-bold text-slate-700 mb-4" 
            style={{ fontFamily: 'Fredoka, sans-serif' }}
            data-testid="item-title"
          >
            {item.title}
          </h1>

          <div className="space-y-3 mb-6">
            <div className="flex items-center text-slate-500 text-sm sm:text-base">
              <Tag className="w-5 h-5 mr-3 text-sky-400" />
              <span data-testid="item-category">{item.category}</span>
            </div>
            <div className="flex items-center text-slate-500 text-sm sm:text-base">
              <MapPin className="w-5 h-5 mr-3 text-sky-400" />
              <span data-testid="item-location">{item.location}</span>
            </div>
            <div className="flex items-center text-slate-500 text-sm sm:text-base">
              <Calendar className="w-5 h-5 mr-3 text-sky-400" />
              <span data-testid="item-date">เจอเมื่อ: {item.found_date}</span>
            </div>
          </div>

          <div className="border-t border-slate-50 pt-4">
            <h2 className="text-base sm:text-lg font-semibold text-slate-700 mb-2" style={{ fontFamily: 'Nunito, sans-serif' }}>
              รายละเอียด
            </h2>
            <p className="text-slate-500 text-sm sm:text-base leading-relaxed" data-testid="item-description">{item.description}</p>
          </div>
        </div>

        {/* Finder Info */}
        <div className="bg-gradient-to-br from-sky-50/70 to-white rounded-3xl shadow-sm border border-sky-100/40 p-5 sm:p-8">
          <h2 
            className="text-lg sm:text-xl font-bold text-slate-700 mb-5 sm:mb-6" 
            style={{ fontFamily: 'Fredoka, sans-serif' }}
          >
            ข้อมูลผู้เก็บของได้
          </h2>

          <div className="space-y-4">
            <div className="flex items-center">
              <div className="p-2.5 bg-white rounded-xl mr-4 border border-sky-100/30 shadow-sm">
                <User className="w-5 h-5 text-sky-400" />
              </div>
              <div>
                <p className="text-xs text-slate-400">ชื่อ</p>
                <p className="text-sm sm:text-base font-semibold text-slate-600" data-testid="finder-name">{item.finder_name}</p>
              </div>
            </div>

            <div className="flex items-center">
              <div className="p-2.5 bg-white rounded-xl mr-4 border border-sky-100/30 shadow-sm">
                <Mail className="w-5 h-5 text-sky-400" />
              </div>
              <div>
                <p className="text-xs text-slate-400">อีเมล</p>
                <a 
                  href={`mailto:${item.finder_email}`} 
                  className="text-sm sm:text-base font-semibold text-sky-500 hover:text-sky-600 transition-colors"
                  data-testid="finder-email"
                >
                  {item.finder_email}
                </a>
              </div>
            </div>

            {item.finder_phone && (
              <div className="flex items-center">
                <div className="p-2.5 bg-white rounded-xl mr-4 border border-sky-100/30 shadow-sm">
                  <Phone className="w-5 h-5 text-sky-400" />
                </div>
                <div>
                  <p className="text-xs text-slate-400">เบอร์โทรศัพท์</p>
                  <a 
                    href={`tel:${item.finder_phone}`} 
                    className="text-sm sm:text-base font-semibold text-sky-500 hover:text-sky-600 transition-colors"
                    data-testid="finder-phone"
                  >
                    {item.finder_phone}
                  </a>
                </div>
              </div>
            )}
          </div>

          {item.finder_id && String(item.finder_id) !== String(currentUser?._id) ? (
            <Button
              onClick={() => navigate(`/chat/${item.finder_id}`)}
              className="w-full mt-6 rounded-full bg-emerald-500 hover:bg-emerald-600 text-white font-semibold py-5 text-base shadow-md hover:shadow-lg transition-all duration-200 hover:-translate-y-0.5"
              data-testid="chat-with-finder-btn"
            >
              <MessageCircle className="w-5 h-5 mr-2" />
              แชทกับ{item.item_type === 'lost' ? 'เจ้าของ' : 'ผู้พบ'}
            </Button>
          ) : (
            <div className="w-full mt-6 rounded-full bg-slate-100 text-slate-500 text-center py-4 text-sm">
              {String(item.finder_id) === String(currentUser?._id)
                ? 'นี่คือรายการของคุณ'
                : 'ไม่สามารถแชทกับผู้ใช้นี้ได้'}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
export default ItemDetails;