import React from 'react';
import { Medicine } from '../types';
import { getUnitOptions, stockDescription } from '../services/api';
import {
  Camera,
  Edit3,
  Trash2,
  Plus,
  Minus,
  CheckCircle2,
  AlertCircle,
  Barcode,
  Layers,
  Copy,
  Check,
  ExternalLink,
  ArrowLeftRight
} from 'lucide-react';
import { MedicineThumbnail } from '../utils/medicineImage';
import {
  getMedicineCategory,
  getCategoryBadgeInfo,
  getMedicineDepartment
} from '../utils/categories';
import { copyToClipboard, getGoogleImagesUrl } from '../utils/clipboard';

interface AdminMedicineCardProps {
  medicine: Medicine;
  onEditImage: (medicine: Medicine) => void;
  onEditDetails: (medicine: Medicine) => void;
  onQuickStockChange?: (medicine: Medicine, deltaQty1: number, deltaQty2: number) => void;
  onDelete?: (medicine: Medicine) => void;
  onViewAlternatives?: (medicine: Medicine) => void;
  isReadOnly?: boolean;
}

export const AdminMedicineCard: React.FC<AdminMedicineCardProps> = ({
  medicine,
  onEditImage,
  onEditDetails,
  onQuickStockChange,
  onDelete,
  onViewAlternatives,
  isReadOnly = false
}) => {
  const options = getUnitOptions(medicine);
  const extra = [medicine.conc, medicine.dose, medicine.manufacturer].filter(Boolean).join(' · ');
  const stockText = stockDescription(medicine);
  const totalStock = (medicine.qty1 || 0) + (medicine.qty2 || 0) || medicine.qty || 0;
  const hasStock = totalStock > 0;
  const hasBothBoxAndStrip =
    options.some((o) => o.label === 'علبة') && options.some((o) => o.label === 'شريط');
  const categoryId = getMedicineCategory(medicine);
  const badgeInfo = getCategoryBadgeInfo(categoryId);
  const department = getMedicineDepartment(medicine);

  const [copied, setCopied] = React.useState(false);
  const [isHoveringName, setIsHoveringName] = React.useState(false);

  const handleCopyName = async (textToCopy: string, e?: React.MouseEvent) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    const ok = await copyToClipboard(textToCopy);
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2400);
    }
  };

  return (
    <article className="bg-white border-2 border-[#e0ebf8] hover:border-[#0755b8]/50 rounded-2xl p-3 sm:p-4 shadow-[0_8px_24px_rgba(7,85,184,0.06)] hover:shadow-[0_14px_30px_rgba(7,85,184,0.14)] transition-all flex flex-col justify-between relative group">
      <div>
        {/* Medicine Image Container with Admin Edit Badge */}
        <div className="relative mb-3 rounded-xl overflow-hidden bg-gray-50">
          <MedicineThumbnail
            medicine={medicine}
            className="h-36 sm:h-40 w-full rounded-xl object-contain"
            showBadge={false}
          />

          {/* Interactive Edit Image Overlay & Marker */}
          {!isReadOnly && (
            <>
              {/* Clickable Image Overlay */}
              <button
                type="button"
                onClick={() => onEditImage(medicine)}
                className="absolute inset-0 bg-slate-900/40 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center gap-1 text-white cursor-pointer z-20 backdrop-blur-[2px]"
                title="اضغط لتغيير أو رفع صورة هذا الصنف 📷"
              >
                <div className="w-10 h-10 rounded-full bg-white/90 text-[#0755b8] flex items-center justify-center shadow-lg transform group-hover:scale-110 transition-transform">
                  <Camera className="w-5 h-5" />
                </div>
                <span className="text-xs font-black bg-black/60 px-2.5 py-1 rounded-full shadow-xs">
                  تغيير صورة الصنف 📷
                </span>
              </button>

              {/* Permanent Edit Camera Marker / Badge on Image (Requested by user) */}
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onEditImage(medicine);
                }}
                className="absolute bottom-2 left-2 bg-gradient-to-r from-[#0755b8] to-[#1062cd] hover:from-[#06479b] hover:to-[#0755b8] text-white text-[11px] font-black px-2.5 py-1.5 rounded-xl shadow-lg flex items-center gap-1.5 backdrop-blur-xs cursor-pointer z-30 transition-transform hover:scale-105 active:scale-95 border border-white/40"
                title="اضغط لتعديل أو رفع صورة جديدة لهذا الصنف 📷"
              >
                <Camera className="w-3.5 h-3.5 text-amber-300 animate-pulse" />
                <span>تعديل الصورة 📷</span>
              </button>
            </>
          )}

          {/* Category Badge */}
          <span
            className={`absolute top-2 left-2 text-[10px] font-black px-2 py-0.5 rounded-full shadow-2xs border backdrop-blur-xs z-10 flex items-center gap-1 ${badgeInfo.className}`}
          >
            <span>{badgeInfo.icon}</span>
            <span>{badgeInfo.label}</span>
          </span>

          {/* Department indicator */}
          <span
            className={`absolute top-2 right-2 text-[10px] font-black px-2 py-0.5 rounded-full shadow-xs flex items-center gap-1 backdrop-blur-xs z-10 ${
              department === 'cosmetics'
                ? 'bg-pink-600/90 text-white'
                : department === 'mens'
                ? 'bg-indigo-900/90 text-white'
                : 'bg-blue-700/90 text-white'
            }`}
          >
            <span>{department === 'cosmetics' ? '🧴 مستحضر' : department === 'mens' ? '⚡ رجالي' : '💊 دواء'}</span>
          </span>

          {/* Low / Out of stock warning banner on image */}
          {totalStock <= 0 && (
            <div className="absolute inset-x-0 bottom-0 bg-rose-600/95 text-white text-center text-[10px] font-black py-0.5 z-10">
              ⚠️ غير متوفر (الكمية 0)
            </div>
          )}
        </div>

        {/* Medicine Name (Click name to edit details, or click Copy next to 'تعديل') */}
        <div
          className="mb-1 relative"
          onMouseEnter={() => setIsHoveringName(true)}
          onMouseLeave={() => setIsHoveringName(false)}
        >
          <div className="flex items-start justify-between gap-1.5 mb-0.5">
            <button
              type="button"
              onClick={() => onEditDetails(medicine)}
              className="text-right flex-1 font-black text-sm sm:text-base text-[#174477] hover:text-[#0755b8] line-clamp-2 min-h-[2.5rem] leading-snug cursor-pointer group/name transition-colors"
              title="اضغط على الاسم للدخول وتعديل كامل بيانات الصنف ✏️"
            >
              <span className="group-hover/name:underline underline-offset-2">
                {medicine.name}
              </span>
            </button>

            {/* Quick Actions Next to Name: Copy Name + Edit */}
            <div className="flex items-center gap-1 shrink-0 pt-0.5">
              {/* Copy Name Button - next to 'تعديل' (Requested by user) */}
              <button
                type="button"
                onClick={(e) => handleCopyName(medicine.name, e)}
                className={`text-[10px] px-2 py-0.5 rounded-lg font-bold transition-all flex items-center gap-1 cursor-pointer shadow-2xs ${
                  copied
                    ? 'bg-emerald-600 text-white animate-pulse'
                    : 'bg-teal-600 hover:bg-teal-700 text-white'
                }`}
                title="نسخ اسم هذا الصنف لتسهيل البحث عن صوره ولصقها 📋"
              >
                {copied ? (
                  <>
                    <Check className="w-3 h-3 text-white" />
                    <span className="font-black">تم النسخ! ✓</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3 h-3 text-white" />
                    <span>نسخ</span>
                  </>
                )}
              </button>

              {!isReadOnly && (
                <button
                  type="button"
                  onClick={() => onEditDetails(medicine)}
                  className="text-[10px] bg-[#0755b8] hover:bg-[#06479b] text-white px-2 py-0.5 rounded-lg shrink-0 font-bold transition-colors flex items-center gap-0.5 cursor-pointer shadow-2xs"
                  title="دخول لتعديل الصنف"
                >
                  <Edit3 className="w-3 h-3" />
                  <span>تعديل</span>
                </button>
              )}
            </div>
          </div>

          {/* Quick Hover Bar for instant copy & image search when moving mouse over name */}
          {isHoveringName && (
            <div className="flex items-center justify-between text-[10px] bg-gradient-to-r from-emerald-50 to-blue-50 text-emerald-950 border border-emerald-200/90 rounded-lg px-2 py-1 my-1 animate-in fade-in transition-all shadow-xs">
              <button
                type="button"
                onClick={(e) => handleCopyName(medicine.name, e)}
                className="font-black text-[#0755b8] hover:text-[#06479b] hover:underline cursor-pointer flex items-center gap-1"
                title="اضغط هنا لنسخ اسم الصنف للحافظة 📋"
              >
                <Copy className="w-3 h-3 text-emerald-600" />
                <span>{copied ? '✓ تم النسخ بنجاح!' : 'انقر لنسخ الاسم'}</span>
              </button>
              <a
                href={getGoogleImagesUrl(medicine.name)}
                target="_blank"
                rel="noreferrer"
                onClick={(e) => e.stopPropagation()}
                className="text-gray-600 hover:text-[#0755b8] flex items-center gap-0.5 font-bold hover:underline"
                title="فتح بحث صور جوجل لهذا الصنف في صفحة جديدة"
              >
                <span>صور Google</span>
                <ExternalLink className="w-2.5 h-2.5" />
              </a>
            </div>
          )}

          {medicine.nameEn && medicine.nameEn !== medicine.name && (
            <div className="flex items-center justify-between gap-1 text-xs text-[#687b8b] mt-0.5 font-sans">
              <p className="line-clamp-1">{medicine.nameEn}</p>
              <button
                type="button"
                onClick={(e) => handleCopyName(medicine.nameEn || '', e)}
                className="text-[9px] text-gray-500 hover:text-emerald-700 hover:underline shrink-0 font-sans cursor-pointer"
                title="نسخ الاسم الإنجليزي"
              >
                نسخ English
              </button>
            </div>
          )}
        </div>

        {/* Active Ingredient (clickable for edit as well) */}
        {medicine.active ? (
          <div
            onClick={() => onEditDetails(medicine)}
            className="text-xs text-[#2a4d7a] bg-[#f2f7fd] hover:bg-blue-100/70 border border-blue-100 rounded-lg px-2 py-1 mt-1 font-bold line-clamp-1 cursor-pointer transition-colors"
            title="المادة الفعالة - اضغط للتعديل"
          >
            🧪 {medicine.active}
          </div>
        ) : (
          <button
            type="button"
            onClick={() => onEditDetails(medicine)}
            className="text-[11px] text-amber-700 bg-amber-50 hover:bg-amber-100 border border-dashed border-amber-300 rounded-lg px-2 py-0.5 mt-1 font-bold w-full text-right cursor-pointer"
          >
            ⚠️ بدون مادة فعالة - اضغط لإضافتها
          </button>
        )}

        {/* Extra info (strength, dose, manufacturer, code) */}
        {extra && <p className="text-[11px] text-[#687b8b] mt-1 line-clamp-1">{extra}</p>}

        {/* Code / Barcode row */}
        {(medicine.code || medicine.barcode) && (
          <div className="flex items-center gap-2 mt-1.5 text-[10px] text-gray-500 font-mono">
            {medicine.code && (
              <span className="bg-gray-100 px-1.5 py-0.5 rounded text-gray-700">
                كود: {medicine.code}
              </span>
            )}
            {medicine.barcode && (
              <span className="bg-gray-100 px-1.5 py-0.5 rounded text-gray-700 flex items-center gap-0.5" dir="ltr">
                <Barcode className="w-3 h-3" /> {medicine.barcode}
              </span>
            )}
          </div>
        )}
      </div>

      {/* Admin Quick Stock & Price Section */}
      <div className="mt-3 pt-3 border-t border-[#edf4ff]">
        {/* Availability status line */}
        <div className="flex items-center justify-between text-xs mb-2">
          <span className="text-[11px] text-gray-500 font-bold flex items-center gap-1">
            <Layers className="w-3 h-3 text-[#0755b8]" />
            <span>المخزون والأسعار:</span>
          </span>
          <span
            className={`flex items-center gap-1 font-bold text-[11px] ${
              hasStock ? 'text-[#16845d]' : 'text-[#b42318]'
            }`}
          >
            {hasStock ? <CheckCircle2 className="w-3.5 h-3.5" /> : <AlertCircle className="w-3.5 h-3.5" />}
            {stockText}
          </span>
        </div>

        {/* Unit & Stock Cards (Box & Strip) with Quick +/- buttons */}
        <div className="space-y-1.5">
          <div className="grid grid-cols-2 gap-2">
            {/* Box Price & Stock */}
            <div className="p-2 rounded-xl bg-blue-50/70 border border-blue-200 text-center flex flex-col justify-between">
              <div className="text-[10px] font-bold text-[#0755b8]">
                📦 {medicine.unit1 || 'علبة'}
              </div>
              <div className="text-xs font-black text-[#0755b8] my-0.5">
                {(medicine.price || 0).toFixed(2)} ج.م
              </div>
              <div className="flex items-center justify-between bg-white rounded-lg px-1 py-0.5 border border-blue-100 text-[11px] font-bold">
                {!isReadOnly && onQuickStockChange && (
                  <button
                    type="button"
                    onClick={() => onQuickStockChange(medicine, -1, 0)}
                    disabled={(medicine.qty1 || 0) <= 0}
                    className="w-5 h-5 rounded bg-gray-100 hover:bg-rose-100 hover:text-rose-700 flex items-center justify-center text-xs font-bold disabled:opacity-30 cursor-pointer"
                    title="إنقاص علبة واحدة"
                  >
                    <Minus className="w-3 h-3" />
                  </button>
                )}
                <span className="text-gray-800 font-black">
                  {medicine.qty1 ?? medicine.qty ?? 0}
                </span>
                {!isReadOnly && onQuickStockChange && (
                  <button
                    type="button"
                    onClick={() => onQuickStockChange(medicine, 1, 0)}
                    className="w-5 h-5 rounded bg-gray-100 hover:bg-emerald-100 hover:text-emerald-700 flex items-center justify-center text-xs font-bold cursor-pointer"
                    title="زيادة علبة واحدة"
                  >
                    <Plus className="w-3 h-3" />
                  </button>
                )}
              </div>
            </div>

            {/* Strip Price & Stock */}
            <div className="p-2 rounded-xl bg-teal-50/70 border border-teal-200 text-center flex flex-col justify-between">
              <div className="text-[10px] font-bold text-[#0f766e]">
                💊 {medicine.unit2 || 'شريط'}
              </div>
              <div className="text-xs font-black text-[#0f766e] my-0.5">
                {(medicine.price2 || medicine.stripPrice || (medicine.price ? Number((medicine.price / 2).toFixed(2)) : 0)).toFixed(2)} ج.م
              </div>
              <div className="flex items-center justify-between bg-white rounded-lg px-1 py-0.5 border border-teal-100 text-[11px] font-bold">
                {!isReadOnly && onQuickStockChange && (
                  <button
                    type="button"
                    onClick={() => onQuickStockChange(medicine, 0, -1)}
                    disabled={(medicine.qty2 || 0) <= 0}
                    className="w-5 h-5 rounded bg-gray-100 hover:bg-rose-100 hover:text-rose-700 flex items-center justify-center text-xs font-bold disabled:opacity-30 cursor-pointer"
                    title="إنقاص شريط واحد"
                  >
                    <Minus className="w-3 h-3" />
                  </button>
                )}
                <span className="text-gray-800 font-black">
                  {medicine.qty2 || 0}
                </span>
                {!isReadOnly && onQuickStockChange && (
                  <button
                    type="button"
                    onClick={() => onQuickStockChange(medicine, 0, 1)}
                    className="w-5 h-5 rounded bg-gray-100 hover:bg-emerald-100 hover:text-emerald-700 flex items-center justify-center text-xs font-bold cursor-pointer"
                    title="زيادة شريط واحد"
                  >
                    <Plus className="w-3 h-3" />
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Action buttons (Edit details & Delete) */}
          <div className="flex items-center gap-1.5 pt-2">
            <button
              type="button"
              onClick={() => onEditDetails(medicine)}
              className="flex-1 py-2 px-2.5 rounded-xl text-center font-bold text-xs bg-[#0755b8] hover:bg-[#06479b] text-white transition-all cursor-pointer flex items-center justify-center gap-1.5 shadow-2xs"
              title="دخول داخل الصنف لتعديل جميع التفاصيل"
            >
              <Edit3 className="w-3.5 h-3.5" />
              <span>تعديل الصنف ✏️</span>
            </button>

            {/* Quick copy name button in action bar next to تعديل */}
            <button
              type="button"
              onClick={(e) => handleCopyName(medicine.name, e)}
              className={`py-2 px-2.5 rounded-xl text-center font-bold text-xs transition-all cursor-pointer flex items-center justify-center gap-1 shrink-0 shadow-2xs ${
                copied
                  ? 'bg-emerald-600 text-white'
                  : 'bg-teal-600 hover:bg-teal-700 text-white'
              }`}
              title="نسخ اسم الدواء للبحث عن الصور وإضافتها بسهولة 📋"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-white" />
                  <span>تم النسخ!</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5 text-white" />
                  <span>نسخ الاسم</span>
                </>
              )}
            </button>

            {!isReadOnly && onDelete && (
              <button
                type="button"
                onClick={() => onDelete(medicine)}
                className="p-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white transition-colors cursor-pointer shrink-0 shadow-2xs"
                title="حذف هذا الصنف من المخزون"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Quick Alternatives Link for Pharmacist */}
          {onViewAlternatives && (
            <button
              type="button"
              onClick={() => onViewAlternatives(medicine)}
              className="w-full mt-2 py-2 px-2 rounded-xl text-center font-bold text-[11px] bg-indigo-600 hover:bg-indigo-700 text-white transition-colors cursor-pointer flex items-center justify-center gap-1.5 shadow-xs"
              title="عرض البدائل المتوفرة في المخزون بنفس المادة الفعالة"
            >
              <ArrowLeftRight className="w-3.5 h-3.5 text-amber-300" />
              <span>فحص البدائل والمثائل المتوفرة بالمخزون 🔄</span>
            </button>
          )}
        </div>
      </div>
    </article>
  );
};
