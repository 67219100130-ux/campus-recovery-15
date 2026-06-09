import React, { useState } from 'react';
import { api } from '../contexts/AuthContext';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Textarea } from './ui/textarea';
import { X, Upload } from 'lucide-react';
import { toast } from 'sonner';

const AddItemModal = ({ onClose, onSuccess }) => {
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    category: '',
    location: '',
    found_date: '',
    item_type: 'found'
  });
  const [image, setImage] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [uploading, setUploading] = useState(false);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setImage(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!image) {
      toast.error('กรุณาอัปโหลดรูปภาพ');
      return;
    }

    setUploading(true);

    try {
      // Upload image first
      const imageFormData = new FormData();
      imageFormData.append('file', image);
      const { data: uploadData } = await api.post('/api/items/upload', imageFormData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });

      // Create item with image path
      await api.post('/api/items', {
        ...formData,
        image_path: uploadData.url
      });

      toast.success('เพิ่มรายการสำเร็จ!');
      onSuccess();
    } catch (error) {
      console.error('Error creating item:', error);
      toast.error('ไม่สามารถเพิ่มรายการได้');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-end sm:items-center justify-center z-50 sm:p-4" data-testid="add-item-modal">
      <div className="bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl max-w-2xl w-full max-h-[95vh] sm:max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-white border-b border-slate-100 px-5 sm:px-8 py-4 sm:py-6 flex items-center justify-between rounded-t-3xl z-10">
          <h2 
            className="text-xl sm:text-3xl font-bold text-slate-800" 
            style={{ fontFamily: 'Fredoka, sans-serif' }}
          >
            เพิ่มรายการของที่เจอ
          </h2>
          <button
            onClick={onClose}
            className="p-2 hover:bg-slate-100 rounded-full transition-colors"
            data-testid="close-modal-btn"
          >
            <X className="w-6 h-6 text-slate-600" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 sm:p-8 space-y-5 sm:space-y-6">
          {/* Item Type Selector */}
          <div>
            <Label className="text-slate-700">ประเภทการแจ้ง</Label>
            <div className="mt-2 grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setFormData({ ...formData, item_type: 'found' })}
                className={`p-4 rounded-2xl border-2 transition-all ${
                  formData.item_type === 'found'
                    ? 'border-sky-500 bg-sky-50 text-sky-700'
                    : 'border-slate-200 bg-slate-50 text-slate-600'
                }`}
                data-testid="type-found-btn"
              >
                <div className="font-bold">เจอของ</div>
                <div className="text-xs mt-1">แจ้งว่าเจอของของคนอื่น</div>
              </button>
              <button
                type="button"
                onClick={() => setFormData({ ...formData, item_type: 'lost' })}
                className={`p-4 rounded-2xl border-2 transition-all ${
                  formData.item_type === 'lost'
                    ? 'border-yellow-500 bg-yellow-50 text-yellow-700'
                    : 'border-slate-200 bg-slate-50 text-slate-600'
                }`}
                data-testid="type-lost-btn"
              >
                <div className="font-bold">ของหาย</div>
                <div className="text-xs mt-1">แจ้งว่าทำของของตัวเองหาย</div>
              </button>
            </div>
          </div>

          {/* Image Upload */}
          <div>
            <Label htmlFor="image" className="text-slate-700">รูปภาพของ</Label>
            <div className="mt-2">
              {imagePreview ? (
                <div className="relative">
                  <img
                    src={imagePreview}
                    alt="Preview"
                    className="w-full h-64 object-cover rounded-2xl"
                    data-testid="image-preview"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      setImage(null);
                      setImagePreview(null);
                    }}
                    className="absolute top-3 right-3 p-2 bg-red-500 text-white rounded-full hover:bg-red-600"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <label
                  htmlFor="image"
                  className="flex flex-col items-center justify-center w-full h-64 border-2 border-dashed border-slate-300 rounded-2xl cursor-pointer hover:bg-slate-50 transition-colors"
                  data-testid="image-upload-area"
                >
                  <Upload className="w-12 h-12 text-slate-400 mb-3" />
                  <p className="text-slate-500">คลิกเพื่ออัปโหลดรูปภาพ</p>
                  <Input
                    id="image"
                    type="file"
                    accept="image/*"
                    onChange={handleImageChange}
                    className="hidden"
                    data-testid="image-input"
                  />
                </label>
              )}
            </div>
          </div>

          <div>
            <Label htmlFor="title" className="text-slate-700">ชื่อของ</Label>
            <Input
              id="title"
              name="title"
              value={formData.title}
              onChange={handleChange}
              required
              placeholder="เช่น กระเป๋าสตางค์"
              className="mt-2 rounded-xl bg-slate-50 border-slate-200 focus:ring-sky-400 focus:border-sky-400"
              data-testid="title-input"
            />
          </div>

          <div>
            <Label htmlFor="category" className="text-slate-700">หมวดหมู่</Label>
            <Input
              id="category"
              name="category"
              value={formData.category}
              onChange={handleChange}
              required
              placeholder="เช่น ของใช้ส่วนตัว, อุปกรณ์ไอที, เอกสาร"
              className="mt-2 rounded-xl bg-slate-50 border-slate-200 focus:ring-sky-400 focus:border-sky-400"
              data-testid="category-input"
            />
          </div>

          <div>
            <Label htmlFor="location" className="text-slate-700">สถานที่ที่เจอ</Label>
            <Input
              id="location"
              name="location"
              value={formData.location}
              onChange={handleChange}
              required
              placeholder="เช่น ห้องสมุด, โรงอาหาร, ห้องสมุดคอมพิวเตอร์"
              className="mt-2 rounded-xl bg-slate-50 border-slate-200 focus:ring-sky-400 focus:border-sky-400"
              data-testid="location-input"
            />
          </div>

          <div>
            <Label htmlFor="found_date" className="text-slate-700">วันที่เจอ</Label>
            <Input
              id="found_date"
              name="found_date"
              type="date"
              value={formData.found_date}
              onChange={handleChange}
              required
              className="mt-2 rounded-xl bg-slate-50 border-slate-200 focus:ring-sky-400 focus:border-sky-400"
              data-testid="date-input"
            />
          </div>

          <div>
            <Label htmlFor="description" className="text-slate-700">รายละเอียด</Label>
            <Textarea
              id="description"
              name="description"
              value={formData.description}
              onChange={handleChange}
              required
              placeholder="อธิบายรายละเอียดของที่เจอ..."
              rows={4}
              className="mt-2 rounded-xl bg-slate-50 border-slate-200 focus:ring-sky-400 focus:border-sky-400"
              data-testid="description-input"
            />
          </div>

          <div className="flex gap-3 pt-4">
            <Button
              type="button"
              onClick={onClose}
              variant="outline"
              className="flex-1 rounded-full"
            >
              ยกเลิก
            </Button>
            <Button
              type="submit"
              disabled={uploading}
              className="flex-1 rounded-full bg-sky-500 hover:bg-sky-600 text-white font-semibold py-6 shadow-lg hover:shadow-xl transition-all duration-200"
              data-testid="submit-item-btn"
            >
              {uploading ? 'กำลังบันทึก...' : 'บันทึกรายการ'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default AddItemModal;