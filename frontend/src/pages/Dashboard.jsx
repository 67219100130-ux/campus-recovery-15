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
    <div className="min-h-screen bg-slate-50 pb-24 sm:pb-8">
      {/* Mobile-first Navbar */}
      <nav className="sticky top-0 z-40 backdrop-blur-xl bg-white/80 border-b border-slate-100 shadow-sm safe-top">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 sm:py-4">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0 flex-1">
              <h1 
                className="text-xl sm:text-3xl font-bold text-slate-800 truncate" 
                style={{ fontFamily: 'Fredoka, sans-serif' }}
                data-testid="app-title"
              >
                Campus Recovery
              </h1>
              <p className="text-xs sm:text-sm text-slate-500 truncate" style={{ fontFamily: 'Nunito, sans-serif' }}>
                ค้นหาของหายของคุณ
              </p>
            </div>
            
            <div className="flex items-center gap-1 sm:gap-2 shrink-0">
              {user?.role === 'admin' && (
                <Button
                  onClick={() => navigate('/admin/approval')}
                  variant="ghost"
                  size="icon"
                  className="rounded-full text-sky-600 hover:bg-sky-50"
                  data-testid="admin-approval-nav-btn"
                  title="อนุมัติรายการ"
                >
                  <Shield className="w-5 h-5" />
                </Button>
              )}
              <button
                onClick={() => navigate('/notifications')}
                className="relative p-2 hover:bg-slate-100 rounded-full transition-all duration-200"
                data-testid="notifications-btn"
                aria-label="การแจ้งเตือน"
              >
                <Bell className="w-5 h-5 sm:w-6 sm:h-6 text-slate-600" />
                {unreadCount > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 bg-red-500 text-white text-[10px] sm:text-xs rounded-full min-w-[18px] h-[18px] sm:min-w-[20px] sm:h-5 px-1 flex items-center justify-center font-bold" data-testid="unread-badge">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </button>
              <Button
                onClick={handleLogout}
                variant="ghost"
                size="icon"
                className="rounded-full"
                data-testid="logout-btn"
                aria-label="ออกจากระบบ"
              >
                <LogOut className="w-5 h-5 text-slate-600" />
              </Button>
            </div>
          </div>
          
          {/* User Greeting - separate row on mobile */}
          <div className="mt-2 sm:mt-3 flex items-center gap-2">
            <div className="flex items-center gap-2 px-3 py-1.5 bg-sky-50 rounded-full">
              <UserCircle className="w-4 h-4 text-sky-600" />
              <span className="text-sm font-medium text-sky-700" data-testid="user-name">{user?.name}</span>
            </div>
            {user?.role === 'admin' && (
              <span className="text-xs px-2 py-1 bg-yellow-100 text-yellow-700 rounded-full font-semibold">
                ผู้ดูแล
              </span>
            )}
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        {/* Desktop Add Button (mobile uses FAB) */}
        <div className="mb-6 sm:mb-8 hidden sm:flex justify-center">
          <Button
            onClick={() => setShowAddModal(true)}
            className="rounded-full bg-gradient-to-r from-sky-500 to-sky-600 hover:from-sky-600 hover:to-sky-700 text-white font-semibold px-8 py-6 text-lg shadow-xl hover:shadow-2xl transition-all duration-200 hover:-translate-y-1"
            style={{ fontFamily: 'Nunito, sans-serif' }}
            data-testid="add-item-btn"
          >
            <Plus className="w-6 h-6 mr-2" />
            เพิ่มรายการของที่เจอ
          </Button>
        </div>

        {/* Section heading on mobile */}
        <h2 className="text-lg sm:text-2xl font-bold text-slate-800 mb-4 sm:hidden" style={{ fontFamily: 'Fredoka, sans-serif' }}>
          ของที่เจอล่าสุด
        </h2>

        {/* Items Grid */}
        {loading ? (
          <div className="text-center py-12">
            <div className="text-slate-500">กำลังโหลดข้อมูล...</div>
          </div>
        ) : items.length === 0 ? (
          <div className="text-center py-16 sm:py-20">
            <div className="inline-block p-6 bg-sky-50 rounded-full mb-4">
              <Bell className="w-12 h-12 text-sky-400" />
            </div>
            <p className="text-slate-500 text-base sm:text-lg">ยังไม่มีรายการของที่เจอ</p>
            <p className="text-slate-400 text-sm mt-2">กดปุ่ม + เพื่อแจ้งรายการของที่เจอ</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6" data-testid="items-grid">
            {items.map((item, index) => (
              <ItemCard key={item._id} item={item} index={index} />
            ))}
          </div>
        )}
      </div>

      {/* Mobile Floating Action Button */}
      <button
        onClick={() => setShowAddModal(true)}
        className="sm:hidden fixed bottom-6 right-6 z-[60] w-16 h-16 bg-gradient-to-br from-sky-500 to-sky-600 hover:from-sky-600 hover:to-sky-700 text-white rounded-full shadow-2xl flex items-center justify-center active:scale-95 transition-all duration-200"
        data-testid="add-item-fab"
        aria-label="เพิ่มรายการ"
      >
        <Plus className="w-7 h-7" />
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
