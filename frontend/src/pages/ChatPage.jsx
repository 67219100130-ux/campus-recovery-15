import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth, api } from '../contexts/AuthContext';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { ArrowLeft, Send, User } from 'lucide-react';
import { toast } from 'sonner';

const POLL_INTERVAL_MS = 3000;

const ChatPage = () => {
  const { partnerId } = useParams();
  const navigate = useNavigate();
  const { user: currentUser } = useAuth();

  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [partner, setPartner] = useState(null);
  const [sending, setSending] = useState(false);
  const [loading, setLoading] = useState(true);
  const messagesEndRef = useRef(null);
  const isMountedRef = useRef(true);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const fetchPartnerInfo = useCallback(async () => {
    try {
      const { data } = await api.get(`/api/users/${partnerId}`);
      setPartner(data);
    } catch (err) {
      console.error('Failed to fetch partner info:', err);
    }
  }, [partnerId]);

  const fetchMessages = useCallback(async () => {
    try {
      const { data } = await api.get(`/api/chat/${partnerId}`);
      if (isMountedRef.current) {
        setMessages(data || []);
      }
    } catch (err) {
      console.error('Failed to fetch messages:', err);
    } finally {
      if (isMountedRef.current) setLoading(false);
    }
  }, [partnerId]);

  useEffect(() => {
    isMountedRef.current = true;
    fetchPartnerInfo();
    fetchMessages();
    return () => { isMountedRef.current = false; };
  }, [fetchPartnerInfo, fetchMessages]);

  useEffect(() => {
    const interval = setInterval(fetchMessages, POLL_INTERVAL_MS);
    return () => clearInterval(interval);
  }, [fetchMessages]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSend = async (e) => {
    e?.preventDefault();
    const text = input.trim();
    if (!text || sending) return;

    setSending(true);
    const tempId = `temp-${Date.now()}`;
    const optimisticMsg = {
      id: tempId,
      sender_id: String(currentUser?._id),
      receiver_id: String(partnerId),
      text,
      created_at: new Date().toISOString(),
    };
    setMessages(prev => [...prev, optimisticMsg]);
    setInput('');

    try {
      const { data } = await api.post(`/api/chat/${partnerId}`, { text });
      setMessages(prev => prev.map(m => m.id === tempId ? data : m));
    } catch (err) {
      console.error('Failed to send message:', err);
      toast.error('ส่งข้อความไม่สำเร็จ กรุณาลองใหม่');
      setMessages(prev => prev.filter(m => m.id !== tempId));
      setInput(text);
    } finally {
      setSending(false);
    }
  };

  const formatTime = (isoString) => {
    if (!isoString) return '';
    try {
      const d = new Date(isoString);
      return d.toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' });
    } catch { return ''; }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <header className="sticky top-0 z-40 bg-white border-b border-slate-100 shadow-sm">
        <div className="max-w-3xl mx-auto px-4 py-3 flex items-center gap-3">
          <Button
            onClick={() => navigate(-1)}
            variant="ghost"
            size="icon"
            className="rounded-full shrink-0"
            data-testid="chat-back-btn"
          >
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <div className="w-10 h-10 rounded-full bg-sky-100 flex items-center justify-center shrink-0">
            <User className="w-5 h-5 text-sky-600" />
          </div>
          <div className="flex-1 min-w-0">
            <h1
              className="text-lg font-bold text-slate-800 truncate"
              style={{ fontFamily: 'Fredoka, sans-serif' }}
              data-testid="chat-partner-name"
            >
              {partner?.name || 'กำลังโหลด...'}
            </h1>
            {partner?.phone && (
              <p className="text-xs text-slate-500 truncate">{partner.phone}</p>
            )}
          </div>
        </div>
      </header>

      <div className="flex-1 overflow-y-auto max-w-3xl w-full mx-auto px-4 py-6" data-testid="chat-messages">
        {loading ? (
          <div className="text-center text-slate-400 py-10">กำลังโหลดข้อความ...</div>
        ) : messages.length === 0 ? (
          <div className="text-center py-16">
            <div className="inline-block p-5 bg-sky-100 rounded-full mb-3">
              <User className="w-10 h-10 text-sky-500" />
            </div>
            <p className="text-slate-500">เริ่มต้นการสนทนากับ {partner?.name || 'ผู้ใช้'}</p>
            <p className="text-xs text-slate-400 mt-1">พิมพ์ข้อความด้านล่างเพื่อทักทาย</p>
          </div>
        ) : (
          <div className="space-y-3">
            {messages.map((msg) => {
              const isMyMessage = String(msg.sender_id) === String(currentUser?._id);
              return (
                <div
                  key={msg.id}
                  className={`flex ${isMyMessage ? 'justify-end' : 'justify-start'}`}
                  data-testid={isMyMessage ? 'my-message' : 'partner-message'}
                >
                  <div
                    className={`max-w-[75%] px-4 py-2.5 rounded-2xl shadow-sm ${
                      isMyMessage
                        ? 'bg-sky-500 text-white rounded-br-sm'
                        : 'bg-white text-slate-800 rounded-bl-sm border border-slate-100'
                    }`}
                  >
                    <p className="whitespace-pre-wrap break-words text-sm">{msg.text}</p>
                    <p
                      className={`text-[10px] mt-1 ${
                        isMyMessage ? 'text-sky-100' : 'text-slate-400'
                      } text-right`}
                    >
                      {formatTime(msg.created_at)}
                    </p>
                  </div>
                </div>
              );
            })}
            <div ref={messagesEndRef} />
          </div>
        )}
      </div>

      <div className="sticky bottom-0 bg-white border-t border-slate-100 p-3">
        <form
          onSubmit={handleSend}
          className="max-w-3xl mx-auto flex items-center gap-2"
        >
          <Input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="พิมพ์ข้อความ..."
            className="rounded-full bg-slate-50 border-slate-200 focus:ring-sky-400 focus:border-sky-400"
            disabled={sending}
            data-testid="chat-input"
            autoComplete="off"
          />
          <Button
            type="submit"
            disabled={!input.trim() || sending}
            className="rounded-full bg-sky-500 hover:bg-sky-600 text-white w-11 h-11 p-0 shrink-0"
            data-testid="chat-send-btn"
            aria-label="ส่งข้อความ"
          >
            <Send className="w-5 h-5" />
          </Button>
        </form>
      </div>
    </div>
  );
};

export default ChatPage;
