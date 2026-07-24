import React, { useState, useEffect } from 'react';
import { Button } from './ui/button';
import { Download, X } from 'lucide-react';

const InstallPWAPrompt = () => {
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [showPrompt, setShowPrompt] = useState(false);

  useEffect(() => {
    const handler = (e) => {
      e.preventDefault();
      setDeferredPrompt(e);
      // Only show if user hasn't dismissed
      const dismissed = localStorage.getItem('pwa-prompt-dismissed');
      if (!dismissed) {
        setShowPrompt(true);
      }
    };

    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  const handleInstall = async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      setShowPrompt(false);
    }
    setDeferredPrompt(null);
  };

  const handleDismiss = () => {
    setShowPrompt(false);
    localStorage.setItem('pwa-prompt-dismissed', 'true');
  };

  if (!showPrompt) return null;

  return (
    <div className="fixed bottom-4 left-4 right-4 sm:left-auto sm:right-4 sm:w-96 bg-white rounded-2xl shadow-2xl p-4 z-50 border border-sky-100 animate-in slide-in-from-bottom" data-testid="pwa-install-prompt">
      <div className="flex items-start gap-3">
        <div className="p-3 bg-sky-100 rounded-xl shrink-0">
          <Download className="w-6 h-6 text-sky-600" />
        </div>
        <div className="flex-1 min-w-0">
          <h3 className="font-bold text-slate-800 text-sm" style={{ fontFamily: 'Fredoka, sans-serif' }}>
            ติดตั้งแอป An Object Tracking Application Utilizing the Emergent Software
          </h3>
          <p className="text-xs text-slate-500 mt-1">
            ติดตั้งบนหน้าจอเพื่อใช้งานสะดวกขึ้น
          </p>
          <div className="flex gap-2 mt-3">
            <Button
              onClick={handleInstall}
              size="sm"
              className="rounded-full bg-sky-500 hover:bg-sky-600 text-white text-xs px-4"
              data-testid="install-pwa-btn"
            >
              ติดตั้ง
            </Button>
            <Button
              onClick={handleDismiss}
              size="sm"
              variant="ghost"
              className="rounded-full text-xs"
              data-testid="dismiss-pwa-btn"
            >
              ไม่ใช่ตอนนี้
            </Button>
          </div>
        </div>
        <button
          onClick={handleDismiss}
          className="p-1 hover:bg-slate-100 rounded-full shrink-0"
        >
          <X className="w-4 h-4 text-slate-400" />
        </button>
      </div>
    </div>
  );
};

export default InstallPWAPrompt;
