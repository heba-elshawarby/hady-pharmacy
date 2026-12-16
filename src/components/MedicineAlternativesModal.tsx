import React from 'react';
import { Medicine } from '../types';
import { getAllAlternatives } from '../utils/activeIngredients';
import { getUnitOptions, stockDescription } from '../services/api';
import {
  X,
  Layers,
  CheckCircle2,
  AlertCircle,
  ShoppingBag,
  ExternalLink,
  ShieldCheck,
  Sparkles,
  ArrowLeftRight
} from 'lucide-react';
import { MedicineThumbnail } from '../utils/medicineImage';

interface MedicineAlternativesModalProps {
  isOpen: boolean;
  onClose: () => void;
  targetMedicine: Medicine | null;
  allMedicines: Medicine[];
  onAddToCart?: (medicine: Medicine, unitKey: string, unitLabel: string, price: number, stock: number) => void;
}

export const MedicineAlternativesModal: React.FC<MedicineAlternativesModalProps> = ({
  isOpen,
  onClose,
  targetMedicine,
  allMedicines,
  onAddToCart
}) => {
  if (!isOpen || !targetMedicine) return null;

  const { inStock, outOfStock, activeTitle } = getAllAlternatives(targetMedicine, allMedicines);
  const targetOpts = getUnitOptions(targetMedicine);
  const isTargetInStock = targetOpts.length > 0;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div
        className="bg-white w-full max-w-3xl rounded-3xl shadow-2xl border border-blue-100 flex flex-col max-h-[90vh] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-4 sm:p-6 bg-gradient-to-r from-[#0755b8] to-[#0966cf] text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-white/20 backdrop-blur-sm flex items-center justify-center shadow-inner">
              <ArrowLeftRight className="w-5 h-5 text-white" />
            </div>
            <div>
              <h3 className="text-lg sm:text-xl font-black">
                بدائل ومثائل الدواء بنفس المادة الفعالة
              </h3>
              <p className="text-xs text-blue-100 font-medium">
                تطابق علاجي كامل وموثوق مسجل في صيدلية د. هبه الشواربي
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors cursor-pointer"
            title="إغلاق"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-4 sm:p-6 overflow-y-auto space-y-6">
          {/* Target Medicine Summary Box */}
          <div className="bg-[#f5f9ff] border-2 border-[#d5e7fc] rounded-2xl p-4 sm:p-5">
            <div className="flex items-center justify-between gap-2 mb-2 pb-2 border-b border-blue-100">
              <span className="text-xs font-bold text-[#0755b8] flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-[#0755b8]" />
                <span>الدواء المطلوب:</span>
              </span>
              <span
                className={`text-xs font-black px-2.5 py-0.5 rounded-full flex items-center gap-1 ${
                  isTargetInStock
                    ? 'bg-emerald-100 text-emerald-800'
                    : 'bg-rose-100 text-rose-800'
                }`}
              >
                {isTargetInStock ? (
                  <>
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>متوفر بالمخزون ({stockDescription(targetMedicine)})</span>
                  </>
                ) : (
                  <>
                    <AlertCircle className="w-3.5 h-3.5" />
                    <span>غير متوفر حالياً</span>
                  </>
                )}
              </span>
            </div>

            <div className="flex items-center gap-3.5">
              <div className="w-16 h-16 rounded-xl overflow-hidden border border-blue-200 flex-shrink-0 bg-white">
                <MedicineThumbnail medicine={targetMedicine} className="w-full h-full" showBadge={false} />
              </div>
              <div className="flex-1 min-w-0">
                <h4 className="font-black text-base text-[#15345b] truncate">{targetMedicine.name}</h4>
                {targetMedicine.nameEn && (
                  <p className="text-xs text-gray-500 font-sans truncate">{targetMedicine.nameEn}</p>
                )}
                <div className="mt-1 flex items-center gap-2 flex-wrap">
                  <span className="text-xs font-black text-[#0755b8] bg-blue-100/70 px-2 py-0.5 rounded-md">
                    المادة الفعالة: {activeTitle || targetMedicine.active || 'غير محددة'}
                  </span>
                  <span className="text-xs font-bold text-gray-700">
                    السعر: {targetMedicine.price.toFixed(2)} ج.م
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Verification Banner */}
          <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-3.5 flex items-center gap-3 text-emerald-900 text-xs sm:text-sm">
            <ShieldCheck className="w-5 h-5 text-emerald-600 flex-shrink-0" />
            <p className="leading-relaxed">
              <b>دقة صيدلانية معتمدة:</b> جميع البدائل المذكورة بالأسفل تحتوي على <b>نفس المادة الفعالة بالضبط</b> وتكافئ الدواء المطلوب علاجياً ونفس التأثير الدوائي.
            </p>
          </div>

          {/* In-Stock Substitutes Section */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <h4 className="text-base font-black text-[#15345b] flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                <span>البدائل المتوفرة فوراً في الصيدلية ({inStock.length})</span>
              </h4>
              <span className="text-xs text-emerald-700 font-bold bg-emerald-100 px-2.5 py-0.5 rounded-full">
                متاح للتسليم والطلب الآن ⚡
              </span>
            </div>

            {inStock.length === 0 ? (
              <div className="bg-amber-50/70 border border-amber-200 rounded-2xl p-6 text-center text-amber-900 text-sm">
                <p className="font-bold mb-1">لا توجد بدائل متوفرة حالياً في المخزون بنفس المادة الفعالة.</p>
                <p className="text-xs text-amber-800">
                  يمكنك طلب توفير هذا الدواء فوراً وسيقوم فريق الصيدلية بتأمينه لك والتواصل معك.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {inStock.map((alt) => {
                  const opts = getUnitOptions(alt);
                  const priceDiff = alt.price - targetMedicine.price;
                  return (
                    <div
                      key={alt.id}
                      className="bg-white border-2 border-emerald-200 hover:border-emerald-400 rounded-2xl p-3.5 flex flex-col justify-between shadow-xs transition-all hover:shadow-md"
                    >
                      <div>
                        <div className="flex items-center gap-3 mb-2.5">
                          <div className="w-16 h-16 rounded-xl overflow-hidden border border-gray-200 flex-shrink-0 bg-gray-50">
                            <MedicineThumbnail medicine={alt} className="w-full h-full" showBadge={false} />
                          </div>
                          <div className="min-w-0 flex-1">
                            <span className="inline-block bg-emerald-600 text-white text-[10px] font-black px-2 py-0.5 rounded-md mb-1">
                              ✓ بديل متطابق متوفر
                            </span>
                            <h5 className="font-bold text-sm text-[#174477] truncate">{alt.name}</h5>
                            <p className="text-xs text-[#0755b8] font-bold mt-0.5">
                              {alt.price.toFixed(2)} ج.م
                              {priceDiff < 0 && (
                                <span className="text-emerald-700 font-black mr-2 text-[11px]">
                                  (أوفر بـ {Math.abs(priceDiff).toFixed(2)} ج.م)
                                </span>
                              )}
                            </p>
                          </div>
                        </div>

                        {/* Active Ingredient check badge */}
                        <div className="bg-blue-50 text-[#0755b8] text-[11px] font-bold p-1.5 rounded-lg truncate mb-2">
                          🧪 {alt.active}
                        </div>
                      </div>

                      {/* Add to Cart Unit Options */}
                      {onAddToCart && opts.length > 0 && (
                        <div className="flex gap-1.5 pt-2 border-t border-gray-100 flex-wrap">
                          {opts.map((opt) => (
                            <button
                              key={opt.key}
                              type="button"
                              onClick={() => {
                                onAddToCart(alt, opt.key, opt.label, opt.price, opt.stock);
                                onClose();
                              }}
                              className="flex-1 bg-[#0755b8] hover:bg-[#06479b] text-white py-1.5 px-2 rounded-xl text-xs font-bold transition-colors cursor-pointer flex items-center justify-center gap-1 shadow-2xs"
                            >
                              <ShoppingBag className="w-3 h-3" />
                              <span>أضف {opt.label} ({opt.price.toFixed(2)} ج.م)</span>
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Out of Stock Substitutes Section (if any) */}
          {outOfStock.length > 0 && (
            <div className="pt-3 border-t border-gray-200">
              <h4 className="text-xs font-bold text-gray-500 mb-2 flex items-center gap-1.5">
                <AlertCircle className="w-4 h-4 text-gray-400" />
                <span>بدائل أخرى مسجلة بنفس المادة لكن غير متوفرة حالياً بالمخزون ({outOfStock.length}):</span>
              </h4>
              <div className="flex flex-wrap gap-2">
                {outOfStock.map((alt) => (
                  <span
                    key={alt.id}
                    className="text-xs bg-gray-100 text-gray-600 px-3 py-1 rounded-xl font-medium border border-gray-200 flex items-center gap-1.5"
                  >
                    <span>{alt.name}</span>
                    <span className="text-[10px] text-gray-400">({alt.price.toFixed(2)} ج.م)</span>
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="p-4 bg-gray-50 border-t border-gray-100 flex items-center justify-between">
          <span className="text-xs text-gray-500">
            لأي استشارة صيدلانية يمكنك التحدث مع د. هبه الشواربي مباشرة عبر واتساب الصيدلية.
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 rounded-xl text-xs font-bold bg-gray-200 hover:bg-gray-300 text-gray-800 transition-colors cursor-pointer"
          >
            إغلاق
          </button>
        </div>
      </div>
    </div>
  );
};
