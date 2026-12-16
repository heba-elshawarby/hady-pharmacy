import React, { useState, useRef, useEffect } from 'react';
import { Medicine } from '../types';
import { getMedicineImageUrl } from '../utils/medicineImage';
import {
  getMedicineDepartment,
  getMedicineCategory,
  detectSmartDepartmentAndCategory,
  getCategoryBadgeInfo,
  MEDICINE_CATEGORIES,
  COSMETICS_CATEGORIES,
  MENS_CATEGORIES
} from '../utils/categories';
import {
  X,
  Camera,
  Upload,
  Save,
  CheckCircle2,
  Trash2,
  Sparkles,
  Pill,
  Building,
  DollarSign,
  Package,
  Layers,
  FileText,
  Tag,
  Copy,
  Check,
  ExternalLink
} from 'lucide-react';
import { copyToClipboard, getGoogleImagesUrl } from '../utils/clipboard';

interface MedicineDetailEditModalProps {
  isOpen: boolean;
  medicine: Medicine | null;
  onClose: () => void;
  onSave: (updatedMedicine: Medicine) => void;
}

export const MedicineDetailEditModal: React.FC<MedicineDetailEditModalProps> = ({
  isOpen,
  medicine,
  onClose,
  onSave
}) => {
  if (!isOpen || !medicine) return null;

  const [name, setName] = useState(medicine.name || '');
  const [nameAr, setNameAr] = useState(medicine.nameAr || medicine.name || '');
  const [nameEn, setNameEn] = useState(medicine.nameEn || '');
  const [active, setActive] = useState(medicine.active || '');
  const [manufacturer, setManufacturer] = useState(medicine.manufacturer || '');
  const [details, setDetails] = useState(medicine.details || '');
  const [dose, setDose] = useState(medicine.dose || '');
  const [conc, setConc] = useState(medicine.conc || '');
  const [code, setCode] = useState(medicine.code || '');
  const [barcode, setBarcode] = useState(medicine.barcode || '');
  const [price, setPrice] = useState<number>(medicine.price || 0);
  const [stripPrice, setStripPrice] = useState<number>(
    medicine.price2 || medicine.stripPrice || (medicine.price > 0 ? Number((medicine.price / 2).toFixed(2)) : 0)
  );
  const [qty1, setQty1] = useState<number>(medicine.qty1 ?? medicine.qty ?? 0);
  const [unit1, setUnit1] = useState(medicine.unit1 || 'علبة');
  const [qty2, setQty2] = useState<number>(medicine.qty2 || 0);
  const [unit2, setUnit2] = useState(medicine.unit2 || 'شريط');
  const [imgUrl, setImgUrl] = useState<string>(medicine.img || '');
  const [previewImg, setPreviewImg] = useState<string>(
    medicine.img || getMedicineImageUrl(medicine)
  );
  const [department, setDepartment] = useState<'medicines' | 'cosmetics' | 'mens'>(() => {
    if (!medicine) return 'medicines';
    return medicine.department === 'mens' || medicine.department === 'cosmetics' || medicine.department === 'medicines'
      ? medicine.department
      : detectSmartDepartmentAndCategory(medicine).department;
  });
  const [category, setCategory] = useState<string>(() => {
    if (!medicine) return 'all_meds';
    const smart = detectSmartDepartmentAndCategory(medicine);
    const existing = medicine.category;
    if (existing && !['all_meds', 'other_meds', 'all_cosmetics', 'all_mens'].includes(existing)) {
      return existing;
    }
    return smart.category;
  });
  const [autoRoute, setAutoRoute] = useState<boolean>(true);
  const [isCompressing, setIsCompressing] = useState(false);
  const [copiedName, setCopiedName] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleCopyName = async () => {
    const textToCopy = nameAr.trim() || name.trim() || nameEn.trim();
    if (!textToCopy) return;
    const ok = await copyToClipboard(textToCopy);
    if (ok) {
      setCopiedName(true);
      setTimeout(() => setCopiedName(false), 2400);
    }
  };

  useEffect(() => {
    if (medicine) {
      setName(medicine.name || '');
      setNameAr(medicine.nameAr || medicine.name || '');
      setNameEn(medicine.nameEn || '');
      setActive(medicine.active || '');
      setManufacturer(medicine.manufacturer || '');
      setDetails(medicine.details || '');
      setDose(medicine.dose || '');
      setConc(medicine.conc || '');
      setCode(medicine.code || '');
      setBarcode(medicine.barcode || '');
      setPrice(medicine.price || 0);
      setStripPrice(
        medicine.price2 || medicine.stripPrice || (medicine.price > 0 ? Number((medicine.price / 2).toFixed(2)) : 0)
      );
      setQty1(medicine.qty1 ?? medicine.qty ?? 0);
      setUnit1(medicine.unit1 || 'علبة');
      setQty2(medicine.qty2 || 0);
      setUnit2(medicine.unit2 || 'شريط');
      const smart = detectSmartDepartmentAndCategory(medicine);
      const isGenericCat = !medicine.category || ['all_meds', 'other_meds', 'all_cosmetics', 'all_mens'].includes(medicine.category);
      const dept = isGenericCat
        ? smart.department
        : ((medicine.department as 'medicines' | 'cosmetics' | 'mens') || getMedicineDepartment(medicine));
      setDepartment(dept);
      setCategory(isGenericCat ? smart.category : medicine.category!);
      setAutoRoute(isGenericCat);
      const current = medicine.img || '';
      setImgUrl(current);
      setPreviewImg(current || getMedicineImageUrl(medicine));
    }
  }, [medicine]);

  // Automatically update department & category whenever key identifying fields change (unless user picked manually)
  useEffect(() => {
    if (!autoRoute || !medicine) return;
    const detected = detectSmartDepartmentAndCategory({
      ...medicine,
      name: nameAr || name,
      nameAr,
      nameEn,
      active,
      details,
      dose,
      unit1
    });
    setDepartment(detected.department);
    setCategory(detected.category);
  }, [autoRoute, name, nameAr, nameEn, active, details, dose, unit1, medicine]);

  // Handle image upload from PC or camera with in-browser compression to keep it fast
  const handleImageFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsCompressing(true);
    const reader = new FileReader();
    reader.onload = (event) => {
      const src = event.target?.result as string;
      const img = new Image();
      img.src = src;
      img.onload = () => {
        // Resize and compress on canvas (max 500x500px, quality 0.8)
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
          const compressedDataUrl = canvas.toDataURL('image/jpeg', 0.82);
          setImgUrl(compressedDataUrl);
          setPreviewImg(compressedDataUrl);
        } else {
          setImgUrl(src);
          setPreviewImg(src);
        }
        setIsCompressing(false);
      };
    };
    reader.readAsDataURL(file);
  };

  const handleRemoveImage = () => {
    setImgUrl('');
    setPreviewImg(getMedicineImageUrl({ name, nameAr, nameEn, active, dose }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const finalRouting = autoRoute
      ? detectSmartDepartmentAndCategory({
          ...medicine,
          name: nameAr.trim() || name.trim(),
          nameAr: nameAr.trim() || name.trim(),
          nameEn: nameEn.trim(),
          active: active.trim(),
          details: details.trim(),
          dose: dose.trim(),
          unit1: unit1.trim() || 'علبة'
        })
      : { department, category };

    const updated: Medicine = {
      ...medicine,
      name: nameAr.trim() || name.trim(),
      nameAr: nameAr.trim() || name.trim(),
      nameEn: nameEn.trim(),
      active: active.trim(),
      manufacturer: manufacturer.trim(),
      details: details.trim(),
      dose: dose.trim(),
      conc: conc.trim(),
      code: code.trim(),
      barcode: barcode.trim(),
      price: Number(price),
      price1: Number(price),
      price2: Number(stripPrice),
      stripPrice: Number(stripPrice),
      qty: Number(qty1),
      qty1: Number(qty1),
      unit1: unit1.trim() || 'علبة',
      qty2: Number(qty2),
      unit2: unit2.trim() || 'شريط',
      boxStock: Number(qty1),
      boxPrice: Number(price),
      department: finalRouting.department,
      category: finalRouting.category,
      img: imgUrl.trim() || getMedicineImageUrl({ name, nameAr, nameEn, active, dose })
    };

    onSave(updated);
    onClose();
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 bg-[#071b2a]/80 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto"
      dir="rtl"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white w-full max-w-2xl rounded-3xl p-5 sm:p-7 shadow-2xl relative border border-[#dce9f8] my-auto max-h-[92vh] flex flex-col animate-in fade-in zoom-in-95 duration-200"
      >
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-gray-100 flex-shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-blue-100 text-[#0755b8] flex items-center justify-center font-bold shadow-xs">
              <Camera className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-lg sm:text-xl font-black text-[#102a43]">
                تعديل صورة وبيانات الدواء
              </h3>
              <div className="flex items-center gap-2 mt-1 flex-wrap">
                <span className="text-xs text-[#0755b8] font-bold line-clamp-1">
                  {nameAr || name || medicine.name}
                </span>
                <button
                  type="button"
                  onClick={handleCopyName}
                  className={`text-[11px] px-2 py-0.5 rounded-lg font-bold transition-all flex items-center gap-1 cursor-pointer border ${
                    copiedName
                      ? 'bg-emerald-600 text-white border-emerald-600'
                      : 'bg-emerald-50 text-emerald-800 border-emerald-300 hover:bg-emerald-100'
                  }`}
                  title="نسخ اسم هذا الدواء للبحث عن صوره ولصقها 📋"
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
                <a
                  href={getGoogleImagesUrl(nameAr || name || medicine.name)}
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
            className="w-9 h-9 rounded-xl bg-gray-100 hover:bg-rose-50 hover:text-rose-600 text-gray-500 flex items-center justify-center cursor-pointer transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Form Content */}
        <form onSubmit={handleSubmit} className="py-4 overflow-y-auto flex-1 space-y-5">
          {/* Section 1: Medicine Photo Uploader */}
          <div className="bg-[#f8faff] border border-[#dce8f8] rounded-2xl p-4 sm:p-5">
            <label className="block text-xs font-black text-[#0755b8] mb-3 flex items-center gap-1.5">
              <Camera className="w-4 h-4" />
              <span>صورة علبة الدواء المعروضة للعملاء:</span>
            </label>

            <div className="flex items-center gap-4 sm:gap-6 flex-wrap">
              {/* Image Preview Box */}
              <div className="relative w-28 h-28 sm:w-32 sm:h-32 rounded-2xl bg-white border-2 border-dashed border-blue-200 shadow-sm overflow-hidden flex items-center justify-center flex-shrink-0 p-1">
                {previewImg ? (
                  <img
                    src={previewImg}
                    alt={name}
                    className="w-full h-full object-contain"
                  />
                ) : (
                  <Pill className="w-10 h-10 text-gray-300" />
                )}
                {isCompressing && (
                  <div className="absolute inset-0 bg-white/80 flex items-center justify-center text-[10px] font-bold text-[#0755b8]">
                    جاري المعالجة...
                  </div>
                )}
              </div>

              {/* Upload & Action Buttons */}
              <div className="flex-1 min-w-[200px] space-y-2.5">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleImageFileChange}
                  className="hidden"
                />

                <div className="flex items-center gap-2 flex-wrap">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="flex items-center gap-1.5 bg-[#0755b8] hover:bg-[#06479b] text-white text-xs font-bold px-3.5 py-2.5 rounded-xl shadow-xs transition-transform active:scale-95 cursor-pointer"
                  >
                    <Upload className="w-4 h-4" />
                    <span>اختر صورة من جهازك / كاميرا الموبايل 📷</span>
                  </button>

                  {imgUrl && (
                    <button
                      type="button"
                      onClick={handleRemoveImage}
                      className="flex items-center gap-1 text-xs font-bold text-rose-600 bg-rose-50 hover:bg-rose-100 border border-rose-200 px-3 py-2.5 rounded-xl transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>حذف الصورة المخصصة</span>
                    </button>
                  )}
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-[11px] text-gray-500 font-bold">
                      أو ضع رابط صورة مباشر من الإنترنت:
                    </label>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={handleCopyName}
                        className="text-[10px] text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-300 px-2 py-0.5 rounded-lg font-bold flex items-center gap-1 cursor-pointer"
                        title="نسخ اسم الدواء للصق في محرك البحث"
                      >
                        <Copy className="w-2.5 h-2.5 text-emerald-700" />
                        <span>{copiedName ? 'تم النسخ!' : 'نسخ الاسم'}</span>
                      </button>
                      <a
                        href={getGoogleImagesUrl(nameAr || name || medicine.name)}
                        target="_blank"
                        rel="noreferrer"
                        className="text-[10px] text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 px-2 py-0.5 rounded-lg font-bold flex items-center gap-1"
                        title="البحث المباشر في صور Google"
                      >
                        <span>صور Google</span>
                        <ExternalLink className="w-2.5 h-2.5" />
                      </a>
                    </div>
                  </div>
                  <input
                    type="url"
                    value={imgUrl.startsWith('data:') ? '' : imgUrl}
                    onChange={(e) => {
                      setImgUrl(e.target.value);
                      setPreviewImg(e.target.value || getMedicineImageUrl({ name, nameAr, nameEn, active, dose }));
                    }}
                    placeholder="https://example.com/medicine-box.jpg"
                    className="w-full text-xs border border-gray-200 rounded-xl px-3 py-2 bg-white outline-none focus:border-[#0755b8]"
                    dir="ltr"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Section 2: Product Identification */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">
                اسم الصنف بالعربي <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                value={nameAr}
                onChange={(e) => setNameAr(e.target.value)}
                placeholder="مثال: بنادول إكسترا أقراص"
                className="w-full text-xs border border-gray-200 rounded-xl p-2.5 bg-white outline-none focus:border-[#0755b8] font-bold text-[#102a43]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">
                الاسم بالإنجليزية (Trade Name En)
              </label>
              <input
                type="text"
                value={nameEn}
                onChange={(e) => setNameEn(e.target.value)}
                placeholder="Panadol Extra Tablets"
                className="w-full text-xs border border-gray-200 rounded-xl p-2.5 bg-white outline-none focus:border-[#0755b8]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">
                المادة الفعالة (Active Ingredient)
              </label>
              <input
                type="text"
                value={active}
                onChange={(e) => setActive(e.target.value)}
                placeholder="Paracetamol + Caffeine"
                className="w-full text-xs border border-gray-200 rounded-xl p-2.5 bg-white outline-none focus:border-[#0755b8]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1 flex items-center gap-1">
                <FileText className="w-3.5 h-3.5 text-[#0755b8]" />
                <span>دواعي الاستعمال</span>
              </label>
              <input
                type="text"
                value={details}
                onChange={(e) => setDetails(e.target.value)}
                placeholder="مثال: مسكن للآلام وخافض للحرارة / للصداع والبرد"
                className="w-full text-xs border border-gray-200 rounded-xl p-2.5 bg-white outline-none focus:border-[#0755b8]"
              />
            </div>
          </div>

          {/* Section: Department & Category Routing */}
          <div className="bg-gradient-to-r from-blue-50/70 via-indigo-50/40 to-pink-50/60 border border-blue-200/80 rounded-2xl p-4 sm:p-5">
            <div className="flex items-center justify-between gap-2 flex-wrap mb-3">
              <label className="text-xs font-black text-[#0755b8] flex items-center gap-1.5">
                <Tag className="w-4 h-4 text-[#0755b8]" />
                <span>القسم والتصنيف (توجيه الصنف لقسمه المخصص في المتجر):</span>
              </label>
              <button
                type="button"
                onClick={() => {
                  const nextAuto = !autoRoute;
                  setAutoRoute(nextAuto);
                  if (nextAuto) {
                    const detected = detectSmartDepartmentAndCategory({
                      ...medicine,
                      name: nameAr || name,
                      nameAr,
                      nameEn,
                      active,
                      details,
                      dose,
                      unit1
                    });
                    setDepartment(detected.department);
                    setCategory(detected.category);
                  }
                }}
                className={`text-[11px] font-bold px-2.5 py-1 rounded-lg border transition-colors cursor-pointer flex items-center gap-1 whitespace-nowrap shrink-0 ${
                  autoRoute
                    ? 'bg-emerald-600 text-white border-emerald-600'
                    : 'bg-white text-[#0755b8] border-blue-200 hover:bg-blue-50'
                }`}
                title="عند التفعيل يتم توجيه الصنف تلقائياً حسب الاسم والشكل الدوائي (مثل شراب أو شامبو أو مضاد حيوي)"
              >
                <Sparkles className="w-3 h-3" />
                <span>{autoRoute ? 'توجيه تلقائي مفعّل ✓' : 'تفعيل التوجيه التلقائي ⚡'}</span>
              </button>
            </div>

            {(() => {
              const badge = getCategoryBadgeInfo(category);
              return (
                <div className="mb-3 text-[11px] font-bold text-[#15345b] bg-white/80 border border-blue-100 rounded-xl px-3 py-2 flex items-center justify-between gap-2 flex-wrap">
                  <span>
                    سيتم عرض هذا الصنف في:
                  </span>
                  <span className="font-black text-[#0755b8]">
                    {department === 'mens'
                      ? '⚡ صحة وحيوية الرجل'
                      : department === 'cosmetics'
                      ? '🧴 قسم المستحضرات'
                      : '💊 قسم الأدوية'}{' '}
                    / {badge.icon} {badge.label}
                  </span>
                </div>
              );
            })()}

            {/* Department Selection - 3 Departments */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 sm:gap-2.5 mb-3.5">
              <button
                type="button"
                onClick={() => {
                  setAutoRoute(false);
                  setDepartment('medicines');
                  if (!MEDICINE_CATEGORIES.some((c) => c.id === category)) {
                    setCategory('all_meds');
                  }
                }}
                className={`py-2.5 px-3 rounded-xl border text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                  department === 'medicines'
                    ? 'bg-[#0755b8] text-white border-[#0755b8] shadow-sm ring-2 ring-blue-300'
                    : 'bg-[#e3effd] text-[#0b3b75] border-[#96c0f6] hover:bg-[#0755b8] hover:text-white'
                }`}
              >
                <span>💊</span>
                <span>قسم الأدوية</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setAutoRoute(false);
                  setDepartment('cosmetics');
                  if (!COSMETICS_CATEGORIES.some((c) => c.id === category)) {
                    setCategory('hair_shampoo');
                  }
                }}
                className={`py-2.5 px-3 rounded-xl border text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                  department === 'cosmetics'
                    ? 'bg-[#db2777] text-white border-[#db2777] shadow-sm ring-2 ring-pink-300'
                    : 'bg-pink-100 text-pink-900 border-pink-300 hover:bg-[#db2777] hover:text-white'
                }`}
              >
                <span>🧴</span>
                <span>قسم المستحضرات</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setAutoRoute(false);
                  setDepartment('mens');
                  if (!MENS_CATEGORIES.some((c) => c.id === category)) {
                    setCategory('mens_vitality');
                  }
                }}
                className={`py-2.5 px-3 rounded-xl border text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                  department === 'mens'
                    ? 'bg-[#1e3a8a] text-white border-[#1e3a8a] shadow-sm ring-2 ring-indigo-300'
                    : 'bg-indigo-100 text-indigo-900 border-indigo-300 hover:bg-[#1e3a8a] hover:text-white'
                }`}
              >
                <span>⚡</span>
                <span>صحة وحيوية الرجل</span>
              </button>
            </div>

            {/* Subcategory Pills */}
            <div>
              <p className="text-[11px] font-bold text-gray-600 mb-2">
                اختر التصنيف الدقيق داخل {department === 'mens' ? 'صحة وحيوية الرجل' : department === 'medicines' ? 'قسم الأدوية' : 'قسم المستحضرات'}:
              </p>
              <div className="flex items-center gap-1.5 flex-wrap">
                {(department === 'mens' ? MENS_CATEGORIES : department === 'cosmetics' ? COSMETICS_CATEGORIES : MEDICINE_CATEGORIES).map((cat) => {
                  const isSelected = category === cat.id;
                  const selectedBgClass =
                    department === 'mens'
                      ? 'bg-[#1e3a8a] text-white border-[#1e3a8a] shadow-xs scale-105'
                      : department === 'cosmetics'
                      ? 'bg-[#db2777] text-white border-[#db2777] shadow-xs scale-105'
                      : 'bg-[#0755b8] text-white border-[#0755b8] shadow-xs scale-105';

                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => {
                        setAutoRoute(false);
                        setCategory(cat.id);
                      }}
                      className={`text-[11px] font-bold px-2.5 py-1.5 rounded-xl border transition-all cursor-pointer flex items-center gap-1 ${
                        isSelected
                          ? selectedBgClass
                          : 'bg-[#e8f1fc] text-[#102a43] border-[#96c0f6] hover:bg-[#0755b8] hover:text-white'
                      }`}
                    >
                      <span>{cat.icon}</span>
                      <span>{cat.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Section 3: Pricing & Inventory */}
          <div className="bg-gray-50 border border-gray-200 rounded-2xl p-4">
            <h4 className="text-xs font-black text-gray-800 mb-3 flex items-center gap-1.5">
              <DollarSign className="w-4 h-4 text-emerald-600" />
              <span>الأسعار والكميات في المخزن:</span>
            </h4>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-gray-700 mb-1">
                  سعر العلبة / العبوة (ج.م) <span className="text-rose-500">*</span>
                </label>
                <input
                  type="number"
                  step="0.01"
                  min={0}
                  required
                  value={price}
                  onChange={(e) => setPrice(Number(e.target.value))}
                  className="w-full text-xs border border-gray-300 rounded-xl p-2 bg-white outline-none font-bold text-[#0755b8] text-center"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-gray-700 mb-1">
                  الكمية (المخزن 1)
                </label>
                <input
                  type="number"
                  min={0}
                  value={qty1}
                  onChange={(e) => setQty1(Number(e.target.value))}
                  className="w-full text-xs border border-gray-300 rounded-xl p-2 bg-white outline-none font-bold text-center"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-gray-700 mb-1">
                  اسم الوحدة الكبرى
                </label>
                <input
                  type="text"
                  list="unit1-options-list"
                  value={unit1}
                  onChange={(e) => setUnit1(e.target.value)}
                  placeholder="علبة / عبوة / زجاجة / زيت..."
                  className="w-full text-xs border border-gray-300 rounded-xl p-2 bg-white outline-none text-center font-bold"
                />
                <datalist id="unit1-options-list">
                  <option value="علبة" />
                  <option value="عبوة" />
                  <option value="زيت" />
                  <option value="شامبو" />
                  <option value="كريم" />
                  <option value="زجاجة" />
                  <option value="أنبوبة" />
                  <option value="شريط" />
                  <option value="قطعة" />
                  <option value="كيس" />
                </datalist>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-gray-700 mb-1">
                  سعر الشريط / القطعة (ج.م)
                </label>
                <input
                  type="number"
                  step="0.01"
                  min={0}
                  value={stripPrice}
                  onChange={(e) => setStripPrice(Number(e.target.value))}
                  className="w-full text-xs border border-gray-300 rounded-xl p-2 bg-white outline-none font-bold text-emerald-700 text-center"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-gray-700 mb-1">
                  الكمية (المخزن 2 - أشرطة/قطع)
                </label>
                <input
                  type="number"
                  min={0}
                  value={qty2}
                  onChange={(e) => setQty2(Number(e.target.value))}
                  className="w-full text-xs border border-gray-300 rounded-xl p-2 bg-white outline-none font-bold text-center"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-gray-700 mb-1">
                  اسم الوحدة الصغرى
                </label>
                <input
                  type="text"
                  list="unit2-options-list"
                  value={unit2}
                  onChange={(e) => setUnit2(e.target.value)}
                  placeholder="شريط / قطعة / قرص..."
                  className="w-full text-xs border border-gray-300 rounded-xl p-2 bg-white outline-none text-center font-bold"
                />
                <datalist id="unit2-options-list">
                  <option value="شريط" />
                  <option value="قطعة" />
                  <option value="قرص" />
                  <option value="كيس" />
                  <option value="أمبول" />
                  <option value="عبوة" />
                </datalist>
              </div>
            </div>
          </div>

          {/* Section 4: Codes & Dosage Form */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-gray-700 mb-1">
                الباركود الدولي
              </label>
              <input
                type="text"
                value={barcode}
                onChange={(e) => setBarcode(e.target.value)}
                placeholder="622..."
                className="w-full text-xs border border-gray-200 rounded-xl p-2.5 bg-white outline-none"
                dir="ltr"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-gray-700 mb-1">
                كود الصنف الداخلي
              </label>
              <input
                type="text"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="101"
                className="w-full text-xs border border-gray-200 rounded-xl p-2.5 bg-white outline-none text-center"
              />
            </div>

            <div className="sm:col-span-3">
              <div className="flex items-center justify-between mb-1">
                <label className="text-[11px] font-bold text-gray-700">
                  وصف / شكل الدواء (Dosage Form):
                </label>
                <span className="text-[10px] text-gray-400">
                  (اختر من الأزرار أو اكتب وصف الصنف)
                </span>
              </div>
              <input
                type="text"
                list="dose-options-list"
                value={dose}
                onChange={(e) => setDose(e.target.value)}
                placeholder="مثال: زيت، شامبو، كريم، عبوة، أقراص، شراب..."
                className="w-full text-xs border border-gray-200 rounded-xl p-2.5 bg-white outline-none focus:border-[#0755b8] font-bold text-[#0755b8]"
              />
              <datalist id="dose-options-list">
                <option value="زيت" />
                <option value="شامبو" />
                <option value="كريم" />
                <option value="عبوة" />
                <option value="أقراص" />
                <option value="كبسولات" />
                <option value="شراب" />
                <option value="مرهم" />
                <option value="لوشن" />
                <option value="غسول" />
                <option value="جل" />
                <option value="نقط" />
                <option value="فوار" />
                <option value="حقن / أمبول" />
                <option value="أكياس" />
                <option value="بخاخ" />
              </datalist>

              {/* Quick 1-click buttons for most requested forms */}
              <div className="flex items-center gap-1.5 flex-wrap mt-2">
                <span className="text-[10px] font-bold text-gray-400">خيارات سريعة:</span>
                {[
                  { label: '🫒 زيت', val: 'زيت' },
                  { label: '🧴 شامبو', val: 'شامبو' },
                  { label: '🧴 كريم', val: 'كريم' },
                  { label: '📦 عبوة', val: 'عبوة' },
                  { label: '💊 أقراص', val: 'أقراص' },
                  { label: '💊 كبسولات', val: 'كبسولات' },
                  { label: '🥄 شراب', val: 'شراب' },
                  { label: '🧴 مرهم', val: 'مرهم' },
                  { label: '💧 نقط', val: 'نقط' },
                  { label: '✨ لوشن', val: 'لوشن' },
                  { label: '🧼 غسول', val: 'غسول' }
                ].map((item) => (
                  <button
                    key={item.val}
                    type="button"
                    onClick={() => setDose(item.val)}
                    className={`text-[10px] font-bold px-2.5 py-1 rounded-lg border transition-all cursor-pointer ${
                      dose === item.val
                        ? 'bg-[#0755b8] text-white border-[#0755b8] shadow-xs scale-105'
                        : 'bg-[#e8f1fc] text-[#0b3b75] hover:bg-[#0755b8] hover:text-white border-[#96c0f6]'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Modal Footer */}
          <div className="pt-3 border-t border-gray-100 flex items-center justify-between gap-3 flex-shrink-0">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl bg-slate-700 hover:bg-slate-800 text-white text-xs font-bold transition-colors cursor-pointer"
            >
              إلغاء
            </button>

            <button
              type="submit"
              className="flex items-center gap-2 bg-[#0755b8] hover:bg-[#06479b] text-white text-xs sm:text-sm font-black px-6 py-2.5 rounded-xl shadow-md transition-transform active:scale-95 cursor-pointer"
            >
              <Save className="w-4 h-4" />
              <span>حفظ الصورة والبيانات ونشرها فوراً للعملاء ✅</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
