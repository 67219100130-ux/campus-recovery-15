import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../contexts/AuthContext';
import { Button } from '../components/ui/button';
import { ArrowLeft, CheckCircle, XCircle } from 'lucide-react';

const Notifications = () => {
  const navigate = useNavigate();
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchNotifications();
  }, []);

  const fetchNotifications = async () => {
    try {
      const { data } = await api.get('/api/notifications');
      setNotifications(data);
    } catch (error) {
      console.error('Error fetching notifications:', error);
    } finally {
      setLoading(false);
    }
  };

  const markAsRead = async (notifId) => {
    try {
      await api.post(`/api/notifications/${notifId}/read`);
      setNotifications(notifications.map(n => 
        n._id === notifId ? { ...n, is_read: true } : n
      ));
    } catch (error) {
      console.error('Error marking notification as read:', error);
    }
  };

  const handleNotificationClick = (notif) => {
    if (!notif.is_read) {
      markAsRead(notif._id);
    }
    if (notif.item_id) {
      navigate(`/items/${notif.item_id}`);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Header */}
      <div className="bg-white border-b border-slate-100 shadow-sm">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center gap-4">
            <Button
              onClick={() => navigate('/')}
              variant="ghost"
              className="rounded-full"
              data-testid="back-btn"
            >
              <ArrowLeft className="w-5 h-5 mr-2" />
              กลับ
            </Button>
            <div>
              <h1 
                className="text-3xl font-bold text-slate-800" 
                style={{ fontFamily: 'Fredoka, sans-serif' }}
              >
                การแจ้งเตือน
              </h1>
            </div>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {loading ? (
          <div className="text-center py-12">
            <div className="text-slate-500">กำลังโหลด...</div>
          </div>
        ) : notifications.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-slate-500 text-lg">ไม่มีการแจ้งเตือน</p>
          </div>
        ) : (
          <div className="space-y-3" data-testid="notifications-list">
            {notifications.map((notif) => (
              <div
                key={notif._id}
                onClick={() => handleNotificationClick(notif)}
                className={`p-6 rounded-3xl shadow-md cursor-pointer transition-all duration-200 hover:shadow-lg ${
                  notif.is_read ? 'bg-white' : 'bg-sky-50 border-2 border-sky-200'
                }`}
                data-testid="notification-item"
              >
                <div className="flex items-start gap-4">
                  <div className={`p-3 rounded-full ${
                    notif.type === 'approval' ? 'bg-green-100' : 'bg-red-100'
                  }`}>
                    {notif.type === 'approval' ? (
                      <CheckCircle className="w-6 h-6 text-green-600" />
                    ) : (
                      <XCircle className="w-6 h-6 text-red-600" />
                    )}
                  </div>
                  <div className="flex-1">
                    <h3 className="text-lg font-semibold text-slate-800 mb-1" data-testid="notification-title">
                      {notif.title}
                    </h3>
                    <p className="text-slate-600" data-testid="notification-message">{notif.message}</p>
                    <p className="text-sm text-slate-400 mt-2">
                      {new Date(notif.created_at).toLocaleString('th-TH')}
                    </p>
                  </div>
                  {!notif.is_read && (
                    <div className="w-3 h-3 bg-sky-500 rounded-full" data-testid="unread-indicator" />
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default Notifications;