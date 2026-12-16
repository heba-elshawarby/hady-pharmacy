import React, { useState, useRef, useEffect } from 'react';
import { Medicine } from '../types';
import { getMedicineImageUrl } from '../utils/medicineImage';
import {
  X,
  Camera,
  Upload,
  Save,
  CheckCircle2,
  Trash2,
  Sparkles,
  Link as LinkIcon,
  Image as ImageIcon,
  Edit3,
  Copy,
  Check,
  ExternalLink
} from 'lucide-react';
import { copyToClipboard, getGoogleImagesUrl } from '../utils/clipboard';

interface QuickImageModalProps {
  isOpen: boolean;
  medicine: Medicine | null;
  onClose: () => void;
  onSaveImage: (medicine: Medicine, newImageUrl: string) => void;
  onOpenFullEdit: (medicine: Medicine) => void;
}

// Curated high quality pharmacy stock photos for instant 1-tap assignment
const PHARMACY_PHOTO_PRESETS = [
  {
    label: 'أقراص وكبسولات طبية',
    icon: '💊',
    url: 'https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?w=500&auto=format&fit=crop&q=80'
  },
  {
    label: 'أدوية شراب ومستحضرات سائلة',
    icon: '🥄',
    url: 'https://images.unsplash.com/photo-1587854692152-cbe660dbde88?w=500&auto=format&fit=crop&q=80'
  },
  {
    label: 'مضادات حيوية وكبسولات ملونة',
    icon: '🛡️',
    url: 'https://images.unsplash.com/photo-1471864190281-a93a3070b6de?w=500&auto=format&fit=crop&q=80'
  },
  {
    label: 'قطرات عيون وأذن وأنف',
    icon: '💧',
    url: 'https://images.unsplash.com/photo-1607613009820-a29f7bb81c04?w=500&auto=format&fit=crop&q=80'
  },
  {
    label: 'فيتامينات ومكملات غذائية',
    icon: '🍊',
    url: 'https://images.unsplash.com/photo-1577401239170-897942555fb3?w=500&auto=format&fit=crop&q=80'
  },
  {
    label: 'كريمات ومراهم وترطيب',
    icon: '💆',
    url: 'https://images.unsplash.com/photo-1556228720-195a672e8a03?w=500&auto=format&fit=crop&q=80'
  },
  {
    label: 'شامبو وعناية بالشعر والبشرة',
    icon: '🧴',
    url: 'https://images.unsplash.com/photo-1535585209827-a15fcdbc4c2d?w=500&auto=format&fit=crop&q=80'
  },
  {
    label: 'أمبولات وحقن طبية',
    icon: '💉',
    url: 'https://images.unsplash.com/photo-1579154204601-01588f351e67?w=500&auto=format&fit=crop&q=80'
  },
  {
    label: 'صحة وحيوية وطاقة',
    icon: '⚡',
    url: 'https://images.unsplash.com/photo-1526947425960-945c6e72858f?w=500&auto=format&fit=crop&q=80'
  }
];

export const QuickImageModal: React.FC<QuickImageModalProps> = ({
  isOpen,
  medicine,
  onClose,
  onSaveImage,
  onOpenFullEdit
}) => {
  if (!isOpen || !medicine) return null;

  const [imageUrl, setImageUrl] = useState<string>(medicine.img || '');
  const [previewUrl, setPreviewUrl] = useState<string>(
    medicine.img || getMedicineImageUrl(medicine)
  );
  const [isCompressing, setIsCompressing] = useState(false);
  const [copiedName, setCopiedName] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleCopyName = async () => {
    if (!medicine) return;
    const ok = await copyToClipboard(medicine.name);
    if (ok) {
      setCopiedName(true);
      setTimeout(() => setCopiedName(false), 2400);
    }
  };

  useEffect(() => {
    if (medicine) {
      const cur = medicine.img || '';
      setImageUrl(cur);
      setPreviewUrl(cur || getMedicineImageUrl(medicine));
    }
  }, [medicine]);

  // Image upload with compression
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsCompressing(true);
    const reader = new FileReader();
    reader.onload = (event) => {
      const src = event.target?.result as string;
      const img = new Image();
      img.src = src;
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const maxDim = 500;
        let width = img.width;
        let height = img.height;

        if (width > height && width > maxDim) {
          height = Math.round((height * maxDim) / width);
          width = maxDim;
        } else if (height > maxDim) {
          width = Math.round((width * maxDim) / height);
          height = maxDim;
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, width, height);
          const compressed = canvas.toDataURL('image/jpeg', 0.82);
          setImageUrl(compressed);
          setPreviewUrl(compressed);
        } else {
          setImageUrl(src);
          setPreviewUrl(src);
        }
        setIsCompressing(false);
      };
    };
    reader.readAsDataURL(file);
  };

  const handleApplyPreset = (presetUrl: string) => {
    setImageUrl(presetUrl);
    setPreviewUrl(presetUrl);
  };

  const handleSave = () => {
    onSaveImage(medicine, imageUrl.trim());
    onClose();
  };

  const handleRemove = () => {
    setImageUrl('');
    setPreviewUrl(getMedicineImageUrl(medicine));
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in">
      <div className="bg-white rounded-3xl max-w-lg w-full max-h-[90vh] overflow-y-auto shadow-2xl border border-gray-100 flex flex-col">
        {/* Header */}
        <div className="p-5 border-b border-gray-100 flex items-center justify-between bg-gradient-to-r from-blue-50 to-indigo-50">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[#0755b8] text-white flex items-center justify-center shadow-md">
              <Camera className="w-5 h-5 text-yellow-300" />
            </div>
            <div>
              <h3 className="font-black text-base text-[#102a43]">
                📷 تعديل صورة الصنف
              </h3>
              <div className="flex items-center gap-2 mt-1 flex-wrap">
                <span className="text-xs text-[#0755b8] font-bold line-clamp-1">
                  {medicine.name}
                </span>
                {/* Copy Name Button */}
                <button
                  type="button"
                  onClick={handleCopyName}
                  className={`text-[11px] px-2 py-0.5 rounded-lg font-bold transition-all flex items-center gap-1 cursor-pointer border ${
                    copiedName
                      ? 'bg-emerald-600 text-white border-emerald-600'
                      : 'bg-emerald-50 text-emerald-800 border-emerald-300 hover:bg-emerald-100'
                  }`}
                  title="نسخ اسم هذا الصنف للبحث عن صوره ولصقها 📋"
                >
                  {copiedName ? (
                    <>
                      <Check className="w-3 h-3 text-white" />
                      <span>تم النسخ! ✓</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3 h-3 text-emerald-700" />
                      <span>نسخ الاسم</span>
                    </>
                  )}
                </button>
                {/* Google Images Shortcut */}
                <a
                  href={getGoogleImagesUrl(medicine.name)}
                  target="_blank"
                  rel="noreferrer"
                  className="text-[11px] px-2 py-0.5 rounded-lg font-bold bg-white text-blue-700 border border-blue-200 hover:bg-blue-50 flex items-center gap-1 transition-colors"
                  title="فتح بحث صور جوجل لهذا الصنف"
                >
                  <span>صور Google</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-white hover:bg-gray-100 flex items-center justify-center text-gray-500 hover:text-gray-800 transition-colors cursor-pointer border border-gray-200"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 space-y-5">
          {/* Main Image Preview */}
          <div className="flex flex-col items-center">
            <div className="relative w-48 h-48 rounded-2xl border-2 border-blue-200 p-2 bg-[#f8faff] shadow-inner flex items-center justify-center overflow-hidden group">
              <img
                src={previewUrl}
                alt={medicine.name}
                className="w-full h-full object-contain rounded-xl"
                onError={(e) => {
                  (e.target as HTMLImageElement).src =
                    'https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?w=500&auto=format&fit=crop&q=80';
                }}
              />
              {isCompressing && (
                <div className="absolute inset-0 bg-white/80 flex items-center justify-center text-xs font-bold text-[#0755b8]">
                  جاري ضغط ومعالجة الصورة...
                </div>
              )}
            </div>
            <p className="text-[11px] text-gray-500 mt-2 font-medium">
              هذه هي الصورة التي سيراها المريض والعميل في واجهة المتجر
            </p>
          </div>

          {/* Upload Button */}
          <div>
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileUpload}
              accept="image/*"
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={isCompressing}
              className="w-full bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white font-black text-sm py-3 px-4 rounded-2xl shadow-md flex items-center justify-center gap-2 cursor-pointer transition-all active:scale-98 disabled:opacity-50"
            >
              <Upload className="w-5 h-5" />
              <span>رفع صورة من جهازك / التقاط بالكاميرا 📁📸</span>
            </button>
          </div>

          {/* Paste URL */}
          <div>
            <label className="block text-xs font-bold text-gray-700 mb-1 flex items-center gap-1.5">
              <LinkIcon className="w-3.5 h-3.5 text-[#0755b8]" />
              <span>أو ضع رابط صورة مباشر من الإنترنت:</span>
            </label>
            <div className="flex gap-2">
              <input
                type="url"
                value={imageUrl}
                onChange={(e) => {
                  setImageUrl(e.target.value);
                  setPreviewUrl(e.target.value || getMedicineImageUrl(medicine));
                }}
                placeholder="https://example.com/medicine-box.jpg"
                className="flex-1 border border-gray-200 rounded-xl p-2.5 text-xs outline-none focus:border-[#0755b8]"
                dir="ltr"
              />
              {imageUrl && (
                <button
                  type="button"
                  onClick={handleRemove}
                  className="px-3 py-2 text-rose-600 hover:bg-rose-50 border border-rose-200 rounded-xl text-xs font-bold cursor-pointer"
                  title="حذف الرابط والرجوع للأصل"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          {/* Pharmacy Library Presets */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold text-gray-700 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                <span>أو اختر صورة جاهزة صيدلانية احترافية بنقرة واحدة:</span>
              </span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {PHARMACY_PHOTO_PRESETS.map((preset, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => handleApplyPreset(preset.url)}
                  className={`p-2 rounded-xl border text-center transition-all cursor-pointer flex flex-col items-center gap-1 hover:border-[#0755b8] hover:bg-blue-50/50 ${
                    previewUrl === preset.url
                      ? 'border-[#0755b8] bg-blue-50 ring-2 ring-blue-300'
                      : 'border-gray-200 bg-white'
                  }`}
                >
                  <div className="w-10 h-10 rounded-lg overflow-hidden bg-gray-100 flex items-center justify-center">
                    <img
                      src={preset.url}
                      alt={preset.label}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <span className="text-[10px] font-bold text-gray-700 line-clamp-1">
                    {preset.icon} {preset.label}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Option to open full detail editor */}
          <div className="p-3 bg-blue-50 rounded-2xl border border-blue-100 flex items-center justify-between gap-2">
            <div className="text-xs text-[#0755b8] font-bold">
              هل تريد تعديل الاسم، الأسعار، أو المواد الفعالة أيضاً؟
            </div>
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenFullEdit(medicine);
              }}
              className="px-3 py-1.5 bg-white text-[#0755b8] border border-blue-300 rounded-xl text-xs font-bold hover:bg-blue-100 transition-colors cursor-pointer shrink-0 flex items-center gap-1"
            >
              <Edit3 className="w-3.5 h-3.5" />
              <span>تعديل كل البيانات</span>
            </button>
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-gray-100 bg-gray-50 flex items-center justify-end gap-3 rounded-b-3xl">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-bold text-gray-600 hover:bg-gray-200 rounded-xl transition-colors cursor-pointer"
          >
            إلغاء
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="bg-[#0755b8] hover:bg-[#06479b] text-white font-black text-xs sm:text-sm px-6 py-2.5 rounded-xl shadow-md flex items-center gap-2 cursor-pointer transition-transform active:scale-95"
          >
            <Save className="w-4 h-4" />
            <span>حفظ الصورة وتحديث الصنف للعملاء 💾</span>
          </button>
        </div>
      </div>
    </div>
  );
};
