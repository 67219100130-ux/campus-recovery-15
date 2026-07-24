import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth, api } from '../contexts/AuthContext';
import { Button } from '../components/ui/button';
import { Bell, Plus, LogOut, UserCircle, Shield } from 'lucide-react';
import AddItemModal from '../components/AddItemModal';
import ItemCard from '../components/ItemCard';
import InstallPWAPrompt from '../components/InstallPWAPrompt';
import { toast } from 'sonner';

const Dashboard = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    fetchItems();
    fetchUnreadCount();
  }, []);

  const fetchItems = async () => {
    try {
      const { data } = await api.get('/api/items');
      setItems(data);
    } catch (error) {
      console.error('Error fetching items:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchUnreadCount = async () => {
    try {
      const { data } = await api.get('/api/notifications/unread/count');
      setUnreadCount(data.count);
    } catch (error) {
      console.error('Error fetching unread count:', error);
    }
  };

  // ✅ ฟังก์ชันเปิดแชทอัจฉริยะ ค้นหา ID คู่สนทนาล่าสุดของบัญชีนี้
  const handleOpenChat = async () => {
    try {
      // 1. ลองดึงจาก API รายการแชท
      let targetId = null;
      
      try {
        const chatsRes = await api.get('/api/chats');
        const chats = chatsRes.data;
        if (Array.isArray(chats) && chats.length > 0) {
          const first = chats[0];
          targetId = first.partner_id || first.sender_id || first.finder_id || first.user_id || first.owner_id;
        }
      } catch (e) {
        console.warn('Endpoint /api/chats failed, trying fallback endpoints...');
      }

      // 2. ถ้ายังไม่เจอ ID ลองดึงจากประวัติข้อความ หรือการแจ้งเตือน
      if (!targetId) {
        try {
          const notifRes = await api.get('/api/notifications');
          const notifications = notifRes.data;
          if (Array.isArray(notifications)) {
            const chatNotif = notifications.find(n => n.sender_id || n.finder_id || n.owner_id || n.user_id);
            if (chatNotif) {
              targetId = chatNotif.sender_id || chatNotif.finder_id || chatNotif.owner_id || chatNotif.user_id;
            }
          }
        } catch (e) {
          console.warn('Endpoint /api/notifications check failed');
        }
      }

      // 3. ถ้าระบบพบ ID คู่สนทนาล่าสุด ให้เปิดห้องแชทนั้นทันที
      if (targetId) {
        navigate(`/chat/${targetId}`);
      } else {
        // หากไม่มีข้อมูลคู่สนทนาเลย ให้ไปที่หน้าแชทหลักหรือหน้าแจ้งเตือน
        navigate('/chat');
      }
    } catch (error) {
      console.error('Error opening chat:', error);
      navigate('/chat');
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const handleItemAdded = () => {
    toast.success('เพิ่มรายการสำเร็จ! รอการอนุมัติจากผู้ดูแลระบบ');
    setShowAddModal(false);
    fetchItems();
  };

  return (
    <div className="min-h-screen bg-slate-50/60 pb-24 sm:pb-8">
      {/* Mobile-first Navbar */}
      <nav className="sticky top-0 z-40 backdrop-blur-xl bg-white/80 border-b border-slate-100/80 shadow-sm safe-top">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 sm:py-4">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0 flex-1">
              <h1 
                className="text-xl sm:text-2xl font-bold text-slate-700 truncate" 
                style={{ fontFamily: 'Fredoka, sans-serif' }}
                data-testid="app-title"
              >
                An Object Tracking Application Utilizing the Emergent Software
              </h1>
              <p className="text-xs sm:text-sm text-slate-400 truncate mt-0.5" style={{ fontFamily: 'Nunito, sans-serif' }}>
                ค้นหาของหายของคุณ
              </p>
            </div>
            
            <div className="flex items-center gap-1 sm:gap-2 shrink-0">
              {user?.role === 'admin' && (
                <Button
                  onClick={() => navigate('/admin/approval')}
                  variant="ghost"
                  size="icon"
                  className="rounded-full text-sky-500 hover:bg-sky-50 hover:text-sky-600"
                  title="อนุมัติรายการ"
                >
                  <Shield className="w-5 h-5" />
                </Button>
              )}

              {/* ✅ ปุ่มแชทเปิดเข้าหน้าข้อความสนทนา */}
              <button
                onClick={handleOpenChat}
                className="p-2 hover:bg-slate-50 rounded-full transition-all duration-200"
                aria-label="แชท"
                title="กล่องข้อความแชท"
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  className="w-5 h-5 sm:w-6 sm:h-6 text-slate-500 hover:text-slate-700"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M8 10h.01M12 10h.01M16 10h.01M21 12c0 4.418-4.03 8-9 8a9.77 9.77 0 01-4-.83L3 20l1.83-3.66A8.96 8.96 0 013 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"
                  />
                </svg>
              </button>

              {/* กระดิ่ง (การแจ้งเตือน) */}
              <button
                onClick={() => navigate('/notifications')}
                className="relative p-2 hover:bg-slate-50 rounded-full transition-all duration-200"
                aria-label="การแจ้งเตือน"
                title="การแจ้งเตือน"
              >
                <Bell className="w-5 h-5 sm:w-6 sm:h-6 text-slate-500 hover:text-slate-700" />
                {unreadCount > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 bg-rose-400 text-white text-[10px] sm:text-xs rounded-full min-w-[18px] h-[18px] sm:min-w-[20px] sm:h-5 px-1 flex items-center justify-center font-bold shadow-sm">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </button>

              {/* ออกจากระบบ */}
              <Button
                onClick={handleLogout}
                variant="ghost"
                size="icon"
                className="rounded-full text-slate-400 hover:text-slate-600 hover:bg-slate-50"
                aria-label="ออกจากระบบ"
                title="ออกจากระบบ"
              >
                <LogOut className="w-5 h-5" />
              </Button>
            </div>
          </div>
          
          {/* User Greeting */}
          <div className="mt-2.5 sm:mt-3 flex items-center gap-2">
            <div className="flex items-center gap-2 px-3 py-1 bg-sky-50/60 rounded-full border border-sky-100/50">
              <UserCircle className="w-4 h-4 text-sky-500" />
              <span className="text-xs sm:text-sm font-medium text-sky-700" data-testid="user-name">{user?.name}</span>
            </div>
            {user?.role === 'admin' && (
              <span className="text-[11px] sm:text-xs px-2.5 py-1 bg-amber-50 text-amber-700 border border-amber-100/50 rounded-full font-semibold">
                ผู้ดูแล
              </span>
            )}
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <div className="max-w-md mx-auto px-4 py-4">
        {/* Desktop Add Button */}
        <div className="mb-6 sm:mb-8 hidden sm:flex justify-center">
          <Button
            onClick={() => setShowAddModal(true)}
            className="rounded-full bg-sky-400 hover:bg-sky-500 text-white font-semibold px-8 py-5 text-base shadow-md shadow-sky-100 hover:shadow-lg hover:shadow-sky-200 transition-all duration-200 hover:-translate-y-0.5"
            style={{ fontFamily: 'Nunito, sans-serif' }}
            data-testid="add-item-btn"
          >
            <Plus className="w-5 h-5 mr-1.5" />
            เพิ่มรายการของที่เจอ
          </Button>
        </div>

        {/* Section heading on mobile */}
        <h2 className="text-base sm:text-xl font-bold text-slate-700 mb-3.5 sm:hidden" style={{ fontFamily: 'Fredoka, sans-serif' }}>
          ของที่เจอล่าสุด
        </h2>

        {/* Items Grid */}
        {loading ? (
          <div className="text-center py-12">
            <div className="text-slate-400 text-sm">กำลังโหลดข้อมูล...</div>
          </div>
        ) : items.length === 0 ? (
          <div className="text-center py-16 sm:py-20 bg-white rounded-3xl border border-dashed border-slate-200 p-6 shadow-sm">
            <div className="inline-block p-4 bg-sky-50/50 rounded-full mb-3">
              <Bell className="w-10 h-10 text-sky-300" />
            </div>
            <p className="text-slate-500 text-sm sm:text-base font-medium">ยังไม่มีรายการของที่เจอ</p>
            <p className="text-slate-400 text-xs mt-1">กดปุ่ม + เพื่อแจ้งรายการของที่เจอได้เลย</p>
          </div>
        ) : (
          <div className="flex flex-col gap-4" data-testid="items-grid">
            {items.map((item, index) => (
              <ItemCard key={item._id} item={item} index={index} />
            ))}
          </div>
        )}
      </div>

      {/* Mobile Floating Action Button */}
      <button
        onClick={() => setShowAddModal(true)}
        className="sm:hidden fixed bottom-6 right-6 z-[60] w-14 h-14 bg-sky-400 hover:bg-sky-500 text-white rounded-full shadow-lg shadow-sky-200 flex items-center justify-center active:scale-95 transition-all duration-200"
        data-testid="add-item-fab"
        aria-label="เพิ่มรายการ"
      >
        <Plus className="w-6 h-6" />
      </button>

      {/* PWA Install Prompt */}
      <InstallPWAPrompt />

      {/* Add Item Modal */}
      {showAddModal && (
        <AddItemModal
          onClose={() => setShowAddModal(false)}
          onSuccess={handleItemAdded}
        />
      )}
    </div>
  );
};

export default Dashboard;