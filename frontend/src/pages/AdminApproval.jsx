import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../contexts/AuthContext';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Textarea } from '../components/ui/textarea';
import { Label } from '../components/ui/label';
import { ArrowLeft, Check, X, Upload } from 'lucide-react';
import { toast } from 'sonner';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '../components/ui/dialog';

const AdminApproval = () => {
  const navigate = useNavigate();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedItem, setSelectedItem] = useState(null);
  const [showRejectDialog, setShowRejectDialog] = useState(false);
  const [rejectReason, setRejectReason] = useState('');
  const [showImportDialog, setShowImportDialog] = useState(false);
  const [importFile, setImportFile] = useState(null);
  const [importing, setImporting] = useState(false);

  useEffect(() => {
    fetchPendingItems();
  }, []);

  const fetchPendingItems = async () => {
    try {
      const { data } = await api.get('/api/admin/items/pending');
      setItems(data);
    } catch (error) {
      toast.error('ไม่สามารถโหลดข้อมูลได้');
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async (itemId) => {
    try {
      await api.post(`/api/admin/items/${itemId}/approve`, { status: 'approved' });
      toast.success('อนุมัติรายการสำเร็จ');
      setItems(items.filter(item => item._id !== itemId));
    } catch (error) {
      toast.error('เกิดข้อผิดพลาด');
    }
  };

  const handleReject = async () => {
    if (!selectedItem) return;
    try {
      await api.post(`/api/admin/items/${selectedItem._id}/approve`, { 
        status: 'rejected',
        reason: rejectReason
      });
      toast.success('ปฏิเสธรายการสำเร็จ');
      setItems(items.filter(item => item._id !== selectedItem._id));
      setShowRejectDialog(false);
      setSelectedItem(null);
      setRejectReason('');
    } catch (error) {
      toast.error('เกิดข้อผิดพลาด');
    }
  };

  const handleImport = async () => {
    if (!importFile) {
      toast.error('กรุณาเลือกไฟล์ CSV');
      return;
    }
    
    setImporting(true);
    const formData = new FormData();
    formData.append('file', importFile);
    
    try {
      const { data } = await api.post('/api/admin/import-students', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      toast.success(`นำเข้าข้อมูลสำเร็จ ${data.imported} รายการ`);
      if (data.errors.length > 0) {
        console.log('Import errors:', data.errors);
      }
      setShowImportDialog(false);
      setImportFile(null);
    } catch (error) {
      toast.error('ไม่สามารถนำเข้าข้อมูลได้');
    } finally {
      setImporting(false);
    }
  };

  return (
    /* เปลี่ยนจาก bg-slate-50/60 เป็น bg-sky-50 แบบทึบ เพื่อแก้ปัญหาสีเหลืองทะลุ */
    <div className="flex sm:flex-col gap-2 justify-center sm:justify-start min-w-[120px]">
      {/* Header */}
      <div className="bg-white border-b border-slate-100 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-2 sm:gap-4 min-w-0">
              <Button
                onClick={() => navigate('/')}
                variant="ghost"
                size="sm"
                className="rounded-full shrink-0 text-slate-500 hover:text-slate-700 hover:bg-slate-50"
                data-testid="back-btn"
              >
                <ArrowLeft className="w-5 h-5 sm:mr-2" />
                <span className="hidden sm:inline">กลับ</span>
              </Button>
              <div className="min-w-0">
                <h1 
                  className="text-xl sm:text-2xl font-bold text-slate-700 truncate" 
                  style={{ fontFamily: 'Fredoka, sans-serif' }}
                >
                  อนุมัติรายการ
                </h1>
                <p className="text-xs sm:text-sm text-slate-400 mt-0.5">{items.length} รายการรอดำเนินการ</p>
              </div>
            </div>
            <Button
              onClick={() => setShowImportDialog(true)}
              size="sm"
              className="rounded-full bg-sky-400 hover:bg-sky-500 text-white shadow-sm shadow-sky-100 hover:shadow-md transition-all duration-200"
              data-testid="import-students-btn"
            >
              <Upload className="w-4 h-4 sm:mr-2" />
              <span className="hidden sm:inline">นำเข้าข้อมูลนักศึกษา</span>
              <span className="sm:hidden ml-1">นำเข้า</span>
            </Button>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {loading ? (
          <div className="text-center py-12">
            <div className="text-slate-400 text-sm">กำลังโหลดข้อมูล...</div>
          </div>
        ) : items.length === 0 ? (
          <div className="text-center py-12 bg-white rounded-3xl border border-dashed border-slate-200 p-8">
            <p className="text-slate-400 text-base">ไม่มีรายการรออนุมัติในขณะนี้</p>
          </div>
        ) : (
          <div className="space-y-4" data-testid="pending-items-list">
            {items.map((item) => {
              const imageUrl = `${process.env.REACT_APP_BACKEND_URL}${item.image_path}`;
              return (
                <div key={item._id} className="bg-white rounded-3xl shadow-sm border border-slate-100/80 p-4 sm:p-6 flex flex-col sm:flex-row gap-4 sm:gap-6 hover:shadow-md transition-all duration-200" data-testid="pending-item">
                  <img
                    src={imageUrl}
                    alt={item.title}
                    className="w-full sm:w-32 h-48 sm:h-32 object-cover rounded-2xl border border-slate-100"
                    data-testid="pending-item-image"
                  />
                  <div className="flex-1 min-w-0">
                    <h3 className="text-lg font-semibold text-slate-700 mb-1.5" data-testid="pending-item-title">{item.title}</h3>
                    <p className="text-slate-500 mb-4 line-clamp-2 text-sm leading-relaxed" data-testid="pending-item-description">{item.description}</p>
                    <div className="flex flex-wrap gap-x-4 gap-y-2 text-xs text-slate-400">
                      <span className="bg-slate-50 px-2.5 py-1 rounded-lg">หมวด: {item.category}</span>
                      <span className="bg-slate-50 px-2.5 py-1 rounded-lg">สถานที่: {item.location}</span>
                      <span className="bg-slate-50 px-2.5 py-1 rounded-lg">โดย: {item.finder_name}</span>
                    </div>
                  </div>
                  <div className="flex sm:flex-col gap-2 justify-center sm:justify-start min-w-[120px]">
                    <Button
                      onClick={() => handleApprove(item._id)}
                      className="flex-1 sm:flex-none rounded-full bg-emerald-400 hover:bg-emerald-500 text-white shadow-sm shadow-emerald-50"
                      data-testid="approve-btn"
                    >
                      <Check className="w-4 h-4 mr-1.5" />
                      อนุมัติ
                    </Button>
                    <Button
                      onClick={() => {
                        setSelectedItem(item);
                        setShowRejectDialog(true);
                      }}
                      variant="destructive"
                      className="flex-1 sm:flex-none rounded-full bg-rose-400 hover:bg-rose-500 text-white shadow-sm shadow-rose-50 border-0"
                      data-testid="reject-btn"
                    >
                      <X className="w-4 h-4 mr-1.5" />
                      ปฏิเสธ
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Reject Dialog */}
      <Dialog open={showRejectDialog} onOpenChange={setShowRejectDialog}>
        <DialogContent className="rounded-3xl border border-slate-100 shadow-xl max-w-md">
          <DialogHeader>
            <DialogTitle className="text-slate-700 font-bold">ปฏิเสธรายการ</DialogTitle>
            <DialogDescription className="text-slate-400 text-sm">
              กรุณาระบุเหตุผลในการปฏิเสธรายการแจ้งชิ้นนี้
            </DialogDescription>
          </DialogHeader>
          <div className="mt-4">
            <Label htmlFor="reason" className="text-slate-600 font-medium text-sm">เหตุผล (ถ้ามี)</Label>
            <Textarea
              id="reason"
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="ระบุเหตุผลที่ปฏิเสธ..."
              className="mt-2 rounded-xl bg-slate-50/50 border-slate-200 focus:ring-sky-200 focus:border-sky-300 transition-all"
              data-testid="reject-reason-input"
            />
          </div>
          <div className="flex gap-3 mt-6">
            <Button
              onClick={() => {
                setShowRejectDialog(false);
                setRejectReason('');
                setSelectedItem(null);
              }}
              variant="outline"
              className="flex-1 rounded-full border-slate-200 text-slate-500 hover:bg-slate-50"
            >
              ยกเลิก
            </Button>
            <Button
              onClick={handleReject}
              className="flex-1 rounded-full bg-rose-400 hover:bg-rose-500 text-white border-0 shadow-sm"
              data-testid="confirm-reject-btn"
            >
              ยืนยันปฏิเสธ
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Import Dialog */}
      <Dialog open={showImportDialog} onOpenChange={setShowImportDialog}>
        <DialogContent className="rounded-3xl border border-slate-100 shadow-xl max-w-md">
          <DialogHeader>
            <DialogTitle className="text-slate-700 font-bold">นำเข้าข้อมูลนักศึกษา</DialogTitle>
            <DialogDescription className="text-slate-400 text-sm">
              อัปโหลดไฟล์ CSV ที่มีรูปแบบคอลัมน์: email, name, national_id, phone
            </DialogDescription>
          </DialogHeader>
          <div className="mt-4">
            <Label htmlFor="csv-file" className="text-slate-600 font-medium text-sm">เลือกไฟล์ CSV</Label>
            <Input
              id="csv-file"
              type="file"
              accept=".csv"
              onChange={(e) => setImportFile(e.target.files[0])}
              className="mt-2 rounded-xl bg-slate-50/50 border-slate-200 focus:ring-sky-200 focus:border-sky-300 file:bg-sky-50 file:text-sky-600 file:border-0 file:rounded-lg file:px-3 file:py-1 file:mr-3 hover:file:bg-sky-100 transition-all"
              data-testid="csv-file-input"
            />
          </div>
          <div className="flex gap-3 mt-6">
            <Button
              onClick={() => {
                setShowImportDialog(false);
                setImportFile(null);
              }}
              variant="outline"
              className="flex-1 rounded-full border-slate-200 text-slate-500 hover:bg-slate-50"
            >
              ยกเลิก
            </Button>
            <Button
              onClick={handleImport}
              disabled={!importFile || importing}
              className="flex-1 rounded-full bg-sky-400 hover:bg-sky-500 text-white border-0 shadow-sm disabled:bg-slate-100 disabled:text-slate-400"
              data-testid="confirm-import-btn"
            >
              {importing ? 'กำลังนำเข้า...' : 'นำเข้าข้อมูล'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AdminApproval;