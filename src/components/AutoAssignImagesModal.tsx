import React, { useState } from 'react';
import { Medicine } from '../types';
import { batchAssignMedicineImages } from '../services/api';
import { isPlaceholderOrGenericImage, getMedicineImageUrl } from '../utils/medicineImage';
import {
  X,
  Sparkles,
  Image as ImageIcon,
  CheckCircle2,
  Play,
  Eye,
  RefreshCw,
  Layers,
  ArrowRight,
  ShieldCheck
} from 'lucide-react';

interface AutoAssignImagesModalProps {
  isOpen: boolean;
  onClose: () => void;
  medicines: Medicine[];
  onApplyUpdatedMedicines: (updated: Medicine[]) => void;
  onPreviewCustomerStore?: () => void;
}

export const AutoAssignImagesModal: React.FC<AutoAssignImagesModalProps> = ({
  isOpen,
  onClose,
  medicines,
  onApplyUpdatedMedicines,
  onPreviewCustomerStore
}) => {
  if (!isOpen) return null;

  const [isRunning, setIsRunning] = useState(false);
  const [progress, setProgress] = useState<{ current: number; total: number } | null>(null);
  const [currentMedName, setCurrentMedName] = useState<string>('');
  const [forceReassignAll, setForceReassignAll] = useState(true);
  const [recentlyUpdated, setRecentlyUpdated] = useState<Medicine[]>([]);
  const [completedStats, setCompletedStats] = useState<{ total: number; updated: number } | null>(null);

  const genericCount = medicines.filter((m) => isPlaceholderOrGenericImage(m.img)).length;
  const specificCount = medicines.length - genericCount;

  const handleStartProcess = async () => {
    setIsRunning(true);
    setCompletedStats(null);
    setRecentlyUpdated([]);
    setProgress({ current: 0, total: medicines.length });

    try {
      const recentBuffer: Medicine[] = [];

      const result = await batchAssignMedicineImages(
        medicines,
        (current, total, med, wasUpdated) => {
          setProgress({ current, total });
          setCurrentMedName(med.nameAr || med.name);

          if (wasUpdated || recentBuffer.length < 8) {
            recentBuffer.unshift(med);
            if (recentBuffer.length > 8) recentBuffer.pop();
            setRecentlyUpdated([...recentBuffer]);
          }
        },
        forceReassignAll
      );

      // Apply to parent state and save
      onApplyUpdatedMedicines(result.updatedMeds);
      setCompletedStats({
        total: medicines.length,
        updated: result.updatedCount
      });
    } catch (err: any) {
      console.error('Error during image auto-assignment:', err);
      alert('حدث خطأ أثناء تعيين الصور: ' + (err.message || ''));
    } finally {
      setIsRunning(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto animate-in fade-in"
      onClick={() => !isRunning && onClose()}
    >
      <div
        className="bg-white rounded-3xl max-w-2xl w-full p-5 sm:p-7 shadow-2xl border border-sky-100 flex flex-col max-h-[92vh] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
        dir="rtl"
      >
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-gray-100">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-sky-600 to-blue-600 text-white flex items-center justify-center shadow-md">
              <ImageIcon className="w-6 h-6 text-white" />
            </div>
            <div>
              <h2 className="text-lg sm:text-xl font-black text-gray-900 flex items-center gap-2">
                <span>البحث والربط الذكي لصور الأدوية</span>
                <span className="text-[11px] bg-sky-100 text-sky-800 font-bold px-2.5 py-0.5 rounded-full">
                  تلقائي بالكامل ⚡
                </span>
              </h2>
              <p className="text-xs text-gray-500 mt-0.5">
                فحص أسماء وأشكال الأدوية وربط صور صيدلانية واقعية عالية الجودة وتثبيتها فوراً.
              </p>
            </div>
          </div>
          {!isRunning && (
            <button
              type="button"
              onClick={onClose}
              className="w-9 h-9 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-600 flex items-center justify-center transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto py-4 space-y-4 pr-1">
          {/* Inventory Stats Cards */}
          <div className="grid grid-cols-3 gap-2 sm:gap-3 text-center">
            <div className="bg-sky-50 border border-sky-200 rounded-2xl p-3">
              <span className="text-[11px] font-bold text-sky-700 block">إجمالي الأصناف</span>
              <span className="text-xl sm:text-2xl font-black text-sky-950">{medicines.length}</span>
              <span className="text-[10px] text-sky-600 block mt-0.5">في المخزون</span>
            </div>
            <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-3">
              <span className="text-[11px] font-bold text-emerald-700 block">صور خاصة محددة</span>
              <span className="text-xl sm:text-2xl font-black text-emerald-950">{specificCount}</span>
              <span className="text-[10px] text-emerald-600 block mt-0.5">صنف مخصص</span>
            </div>
            <div className="bg-amber-50 border border-amber-200 rounded-2xl p-3">
              <span className="text-[11px] font-bold text-amber-700 block">صور عامة / مفقودة</span>
              <span className="text-xl sm:text-2xl font-black text-amber-950">{genericCount}</span>
              <span className="text-[10px] text-amber-600 block mt-0.5">بحاجة لربط أدق</span>
            </div>
          </div>

          {/* Explanation Box */}
          <div className="bg-[#f8fbfe] border border-[#dcecff] rounded-2xl p-3.5 text-xs text-gray-700 space-y-2">
            <div className="font-black text-[#0755b8] flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-sky-500" />
              <span>كيف يعمل الربط التلقائي؟</span>
            </div>
            <p className="text-gray-600 leading-relaxed text-[11px]">
              تقوم الأداة بفحص اسم كل دواء وشكله الصيدلاني (أقراص، شراب، قطرة، مرهم، حقن، فوار، شامبو، زيت) وتربط له صورة صيدلانية واضحة مطابقة من مكتبة الصور الصيدلانية، مع حفظها فوراً في قاعدة البيانات حتى تظهر مباشرة للعملاء عند تصفح المتجر.
            </p>
          </div>

          {/* Configuration Options (when not running) */}
          {!isRunning && !completedStats && (
            <div className="bg-white border border-gray-200 rounded-2xl p-3.5 space-y-2.5">
              <label className="flex items-start gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={forceReassignAll}
                  onChange={(e) => setForceReassignAll(e.target.checked)}
                  className="mt-1 w-4 h-4 text-sky-600 rounded-sm cursor-pointer accent-sky-600"
                />
                <div className="text-xs">
                  <span className="font-black text-gray-900 block">
                    ترقية جميع الأصناف وربط أدق صورة مطابقة للشكل الدوائي (موصى به)
                  </span>
                  <span className="text-gray-500 text-[11px]">
                    سيتم استبدال الصور العامة بصور مخصصة (الشراب بزجاجة شراب صيدلانية، الأقراص بشريط وعلبة أقراص، المراهم بأنبوب كريم، إلخ).
                  </span>
                </div>
              </label>
            </div>
          )}

          {/* Active Live Progress Bar */}
          {isRunning && progress && (
            <div className="bg-gradient-to-r from-sky-900 to-blue-900 text-white p-4 rounded-2xl shadow-md border border-sky-400 space-y-3">
              <div className="flex items-center justify-between text-xs font-black">
                <div className="flex items-center gap-2">
                  <RefreshCw className="w-4 h-4 text-sky-300 animate-spin" />
                  <span>جاري فحص وتحديث صور الأصناف...</span>
                </div>
                <span className="bg-white/20 px-2 py-0.5 rounded-lg text-white font-mono">
                  {Math.round((progress.current / progress.total) * 100)}%
                </span>
              </div>

              {/* Progress Track */}
              <div className="w-full bg-white/20 h-3 rounded-full overflow-hidden p-0.5">
                <div
                  className="bg-gradient-to-r from-sky-300 to-emerald-400 h-full rounded-full transition-all duration-150"
                  style={{ width: `${Math.round((progress.current / progress.total) * 100)}%` }}
                />
              </div>

              <div className="flex items-center justify-between text-[11px] text-sky-200">
                <span className="truncate max-w-[280px]">
                  الصنف الحالي: <b>{currentMedName || 'جاري الفحص...'}</b>
                </span>
                <span>
                  {progress.current} من {progress.total}
                </span>
              </div>
            </div>
          )}

          {/* Completed State */}
          {completedStats && (
            <div className="bg-emerald-50 border-2 border-emerald-400 p-4 rounded-2xl text-emerald-950 space-y-3 animate-in zoom-in-95">
              <div className="flex items-center gap-3">
                <CheckCircle2 className="w-8 h-8 text-emerald-600 shrink-0" />
                <div>
                  <h3 className="font-black text-sm sm:text-base text-emerald-900">
                    🎉 اكتمل ربط وحفظ الصور الصيدلانية بنجاح!
                  </h3>
                  <p className="text-xs text-emerald-800 mt-0.5">
                    تم فحص جميع الأصناف ({completedStats.total} صنف) وربط وتحديث الصور لـ {completedStats.updated} صنف في قاعدة البيانات السحابية.
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 pt-2 border-t border-emerald-200 flex-wrap">
                {onPreviewCustomerStore && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onPreviewCustomerStore();
                    }}
                    className="flex items-center gap-1.5 bg-emerald-700 hover:bg-emerald-800 text-white px-4 py-2 rounded-xl text-xs font-black shadow-xs cursor-pointer transition-transform active:scale-95"
                  >
                    <Eye className="w-4 h-4" />
                    <span>معاينة واجهة المتجر للعملاء الآن 🛍️</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={onClose}
                  className="bg-white hover:bg-emerald-100 text-emerald-800 border border-emerald-300 px-4 py-2 rounded-xl text-xs font-bold cursor-pointer"
                >
                  العودة لإدارة المخزون
                </button>
              </div>
            </div>
          )}

          {/* Live Photo Gallery of Updated Medicines */}
          {recentlyUpdated.length > 0 && (
            <div className="space-y-2 pt-2">
              <span className="text-xs font-black text-gray-700 block">
                معاينة مباشرة للصور التي يتم ربطها لحظياً:
              </span>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {recentlyUpdated.map((med) => (
                  <div
                    key={med.id}
                    className="bg-white border border-gray-200 rounded-xl p-2 shadow-2xs flex flex-col items-center text-center animate-in fade-in"
                  >
                    <div className="w-full h-20 rounded-lg overflow-hidden bg-gray-50 mb-1.5 border border-gray-100">
                      <img
                        src={med.img || getMedicineImageUrl(med)}
                        alt={med.name}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <span className="text-[10px] font-black text-gray-800 line-clamp-1 w-full">
                      {med.nameAr || med.name}
                    </span>
                    <span className="text-[9px] text-gray-500 line-clamp-1">
                      {med.dose || med.unit1 || 'صنف'}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="pt-4 border-t border-gray-100 flex items-center justify-between gap-3">
          {!isRunning && !completedStats ? (
            <>
              <button
                type="button"
                onClick={handleStartProcess}
                className="flex-1 bg-gradient-to-r from-sky-600 via-blue-600 to-indigo-600 hover:from-sky-700 hover:to-blue-700 text-white font-black text-xs sm:text-sm py-3 px-5 rounded-2xl shadow-lg transition-transform active:scale-95 flex items-center justify-center gap-2 cursor-pointer border border-sky-400"
              >
                <Play className="w-4 h-4 fill-white" />
                <span>بدء الفحص والربط التلقائي للصور الآن 🚀</span>
              </button>
              <button
                type="button"
                onClick={onClose}
                className="bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold text-xs py-3 px-4 rounded-2xl transition-colors cursor-pointer"
              >
                إلغاء
              </button>
            </>
          ) : isRunning ? (
            <div className="w-full text-center text-xs text-gray-500 font-bold py-2">
              جاري معالجة الأصناف وحفظها في قاعدة البيانات السحابية، يرجى الانتظار لحظات...
            </div>
          ) : (
            <button
              type="button"
              onClick={onClose}
              className="w-full bg-gray-100 hover:bg-gray-200 text-gray-800 font-bold text-xs py-2.5 px-4 rounded-xl cursor-pointer"
            >
              إغلاق النافذة
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
