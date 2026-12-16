import React, { useState, useMemo } from 'react';
import { Medicine } from '../types';
import {
  detectDuplicateMedicines,
  deduplicateMedicinesList,
  DuplicateGroup
} from '../utils/deduplication';
import {
  recordDeletedMedicineIds,
  deleteMedicineRemote,
  updateMedicineRemote,
  saveLocalInventory
} from '../services/api';
import {
  AlertTriangle,
  Copy,
  Trash2,
  CheckCircle2,
  X,
  Layers,
  Sparkles,
  ArrowRight,
  ShieldCheck,
  RefreshCw,
  Barcode
} from 'lucide-react';

interface DeduplicateModalProps {
  isOpen: boolean;
  onClose: () => void;
  medicines: Medicine[];
  onUpdateMedicines: (updated: Medicine[]) => void;
  onSuccessMessage: (msg: string) => void;
}

export const DeduplicateModal: React.FC<DeduplicateModalProps> = ({
  isOpen,
  onClose,
  medicines,
  onUpdateMedicines,
  onSuccessMessage
}) => {
  const [isProcessing, setIsProcessing] = useState(false);
  const [selectedGroupIds, setSelectedGroupIds] = useState<string[]>([]);
  const [selectAll, setSelectAll] = useState(true);

  // Compute duplicate groups
  const duplicateGroups = useMemo(() => {
    return detectDuplicateMedicines(medicines);
  }, [medicines]);

  // Synchronize selection when groups change
  React.useEffect(() => {
    if (selectAll) {
      setSelectedGroupIds(duplicateGroups.map((g) => g.id));
    }
  }, [duplicateGroups, selectAll]);

  const totalDuplicatesCount = useMemo(() => {
    return duplicateGroups.reduce((acc, g) => acc + g.duplicates.length, 0);
  }, [duplicateGroups]);

  if (!isOpen) return null;

  const handleToggleGroup = (groupId: string) => {
    if (selectedGroupIds.includes(groupId)) {
      setSelectedGroupIds(selectedGroupIds.filter((id) => id !== groupId));
      setSelectAll(false);
    } else {
      const next = [...selectedGroupIds, groupId];
      setSelectedGroupIds(next);
      if (next.length === duplicateGroups.length) setSelectAll(true);
    }
  };

  const handleSelectAllToggle = () => {
    if (selectAll) {
      setSelectedGroupIds([]);
      setSelectAll(false);
    } else {
      setSelectedGroupIds(duplicateGroups.map((g) => g.id));
      setSelectAll(true);
    }
  };

  const handleExecuteDeduplication = async (targetGroupIds?: string[]) => {
    const groupsToClean = targetGroupIds || selectedGroupIds;
    if (groupsToClean.length === 0) {
      alert('يرجى تحديد مجموعة مكررات واحدة على الأقل لمعالجتها.');
      return;
    }

    const confirmMessage = targetGroupIds && targetGroupIds.length === 1
      ? 'هل أنت متأكد من دمج هذا الصنف وحذف التكرارات الزائدة؟'
      : `هل أنت متأكد من حذف ${totalDuplicatesCount} صنف مكرر ودمج كمياتها مع الأصناف الأساسية في المخزون والسحابة؟`;

    if (!window.confirm(confirmMessage)) return;

    setIsProcessing(true);

    try {
      const {
        cleanedMedicines,
        deletedIds,
        updatedPrimaries,
        removedDuplicatesCount
      } = deduplicateMedicinesList(medicines, groupsToClean);

      // 1. Update React state and local storage immediately
      onUpdateMedicines(cleanedMedicines);
      saveLocalInventory(cleanedMedicines);

      // 2. Permanently record deleted IDs so they never return upon fetch or refresh
      recordDeletedMedicineIds(deletedIds);

      // 3. Remote deletions and updates in background
      deletedIds.forEach((id) => {
        deleteMedicineRemote(id);
      });

      updatedPrimaries.forEach((primary) => {
        updateMedicineRemote(primary);
      });

      const msg = `تم بنجاح كشف وحذف ${removedDuplicatesCount} صنف مكرر ودمج كمياتها في المخزون والسحابة! 🧹✨`;
      onSuccessMessage(msg);

      if (groupsToClean.length === duplicateGroups.length || cleanedMedicines.length === medicines.length - removedDuplicatesCount) {
        onClose();
      }
    } catch (err: any) {
      console.error('Deduplication failed:', err);
      alert('حدث خطأ أثناء حذف الأصناف المكررة: ' + (err.message || ''));
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="bg-white rounded-3xl w-full max-w-4xl max-h-[90vh] flex flex-col shadow-2xl border border-gray-100 overflow-hidden">
        {/* Header */}
        <div className="bg-gradient-to-r from-blue-700 via-indigo-700 to-sky-700 text-white p-5 sm:p-6 flex items-center justify-between flex-wrap gap-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-white/10 backdrop-blur-md flex items-center justify-center border border-white/20">
              <Layers className="w-6 h-6 text-yellow-300" />
            </div>
            <div>
              <h3 className="text-lg sm:text-xl font-black flex items-center gap-2">
                <span>🔍 فحص وحذف الأصناف المكررة</span>
                {duplicateGroups.length > 0 && (
                  <span className="bg-amber-400 text-gray-950 text-xs px-2.5 py-0.5 rounded-full font-bold">
                    {totalDuplicatesCount} صنف مكرر
                  </span>
                )}
              </h3>
              <p className="text-xs text-blue-100 mt-0.5">
                كشف وتصفية التكرارات (بالاسم أو الباركود) ودمج كمياتها لحماية المخزون مع الحذف السحابي الدائم
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl bg-white/10 hover:bg-white/20 transition-colors text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4">
          {duplicateGroups.length === 0 ? (
            <div className="text-center py-12 px-4 space-y-4">
              <div className="w-20 h-20 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto border-4 border-emerald-100">
                <CheckCircle2 className="w-10 h-10" />
              </div>
              <div>
                <h4 className="text-lg font-black text-gray-800">
                  مخزون الصيدلية سليم 100% ولا توجد أي أصناف مكررة!
                </h4>
                <p className="text-xs sm:text-sm text-gray-500 max-w-md mx-auto mt-1">
                  تم فحص جميع الباركودات والأسماء العربية والإنجليزية وأكواد الأصناف، ولا يوجد أي صنف مكرر حالياً.
                </p>
              </div>
            </div>
          ) : (
            <>
              {/* Guidance Bar */}
              <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 flex items-start gap-3">
                <AlertTriangle className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
                <div className="text-xs sm:text-sm text-amber-900 leading-relaxed">
                  <span className="font-bold">كيف يعمل نظام التنظيف التلقائي:</span>
                  <p className="text-amber-800 text-xs mt-0.5">
                    النظام يحدد الصنف الأفضل كـ <span className="font-bold underline">صنف أساسي</span> (الذي يحتوي على صورة صيدلانية أو مادة فعالة أو سعر صحيح)، ويقوم بجمع كميات المخزون من الأصناف المكررة وضمها إليه، ثم حذف الأصناف المكررة نهائياً من المتجر والسحابة حتى لا تعود مجدداً.
                  </p>
                </div>
              </div>

              {/* Selection and Action Toolbar */}
              <div className="flex items-center justify-between flex-wrap gap-3 bg-gray-50 p-3 rounded-2xl border border-gray-200">
                <label className="flex items-center gap-2 cursor-pointer select-none text-xs font-bold text-gray-700">
                  <input
                    type="checkbox"
                    checked={selectAll}
                    onChange={handleSelectAllToggle}
                    className="w-4 h-4 rounded text-blue-600 cursor-pointer"
                  />
                  <span>تحديد جميع المجموعات ({duplicateGroups.length} مجموعة تطابق)</span>
                </label>

                <div className="flex items-center gap-2">
                  <span className="text-xs text-gray-500 font-medium">
                    المحدد: {selectedGroupIds.length} مجموعة ({selectedGroupIds.reduce((acc, gId) => {
                      const g = duplicateGroups.find(x => x.id === gId);
                      return acc + (g ? g.duplicates.length : 0);
                    }, 0)} مكرر)
                  </span>

                  <button
                    type="button"
                    onClick={() => handleExecuteDeduplication()}
                    disabled={isProcessing || selectedGroupIds.length === 0}
                    className="flex items-center gap-2 bg-gradient-to-r from-rose-600 to-red-600 hover:from-rose-700 hover:to-red-700 text-white px-4 py-2 rounded-xl text-xs sm:text-sm font-black shadow-md transition-all active:scale-95 disabled:opacity-50 cursor-pointer"
                  >
                    {isProcessing ? (
                      <RefreshCw className="w-4 h-4 animate-spin" />
                    ) : (
                      <Trash2 className="w-4 h-4" />
                    )}
                    <span>حذف ودمج المكررات المحددة</span>
                  </button>
                </div>
              </div>

              {/* List of Duplicate Groups */}
              <div className="space-y-3.5">
                {duplicateGroups.map((group, idx) => {
                  const isChecked = selectedGroupIds.includes(group.id);
                  const totalGroupQty1 = (group.primaryItem.qty1 || 0) + group.duplicates.reduce((acc, d) => acc + (d.qty1 || 0), 0);
                  const totalGroupQty2 = (group.primaryItem.qty2 || 0) + group.duplicates.reduce((acc, d) => acc + (d.qty2 || 0), 0);

                  return (
                    <div
                      key={group.id}
                      className={`border-2 rounded-2xl p-4 transition-all ${
                        isChecked ? 'border-blue-400 bg-blue-50/20 shadow-xs' : 'border-gray-200 bg-white'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3 flex-wrap border-b border-gray-100 pb-3">
                        <div className="flex items-center gap-2.5">
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={() => handleToggleGroup(group.id)}
                            className="w-4 h-4 rounded text-blue-600 cursor-pointer"
                          />
                          <div>
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="font-black text-sm text-gray-900">
                                {idx + 1}. {group.title}
                              </span>
                              <span className={`text-[10px] font-black px-2 py-0.5 rounded-full ${
                                group.matchType === 'barcode'
                                  ? 'bg-purple-100 text-purple-800 border border-purple-200'
                                  : 'bg-blue-100 text-blue-800 border border-blue-200'
                              }`}>
                                {group.matchType === 'barcode' ? 'تطابق باركود 🏷️' : 'تطابق اسم الصنف 💊'}
                              </span>
                              <span className="bg-rose-100 text-rose-800 text-[10px] font-black px-2 py-0.5 rounded-full border border-rose-200">
                                {group.duplicates.length} مكرر زائد
                              </span>
                            </div>
                            <p className="text-[11px] text-gray-500 mt-0.5">
                              سيتم الاحتفاظ بالصنف الأساسي ودمج إجمالي الكمية لتصبح: ({totalGroupQty1} علبة + {totalGroupQty2} شريط)
                            </p>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleExecuteDeduplication([group.id])}
                          disabled={isProcessing}
                          className="flex items-center gap-1.5 text-xs font-bold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 px-3 py-1.5 rounded-xl transition-all cursor-pointer"
                          title="حذف هذا المكرر بشكل منفرد"
                        >
                          <Trash2 className="w-3.5 h-3.5 text-rose-600" />
                          <span>حذف هذا التكرار</span>
                        </button>
                      </div>

                      {/* Primary vs Duplicates Comparison */}
                      <div className="mt-3 grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                        {/* Primary Record (Kept) */}
                        <div className="bg-emerald-50/80 border border-emerald-200 rounded-xl p-3 flex gap-3">
                          <img
                            src={group.primaryItem.img}
                            alt=""
                            className="w-14 h-14 rounded-lg object-cover bg-white border border-emerald-300 flex-shrink-0"
                            onError={(e) => {
                              (e.target as any).style.display = 'none';
                            }}
                          />
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-1 text-[10px] font-bold text-emerald-800">
                              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                              <span>الصنف الأساسي المعتمد (سيتم الاحتفاظ به وتحديثه)</span>
                            </div>
                            <div className="font-bold text-gray-900 truncate mt-0.5" title={group.primaryItem.name}>
                              {group.primaryItem.name}
                            </div>
                            <div className="text-gray-500 text-[11px] truncate">
                              {group.primaryItem.active || 'بدون مادة فعالة'}
                            </div>
                            <div className="flex items-center gap-2 mt-1 font-semibold text-gray-700 text-[11px]">
                              <span>السعر: {group.primaryItem.price} ج.م</span>
                              <span>·</span>
                              <span>المخزون الحالي: {group.primaryItem.qty1 || 0} علبة</span>
                            </div>
                          </div>
                        </div>

                        {/* Redundant Duplicates (To be removed) */}
                        <div className="space-y-2">
                          {group.duplicates.map((dup, dIdx) => (
                            <div
                              key={dup.id || dIdx}
                              className="bg-rose-50/60 border border-rose-200 rounded-xl p-2.5 flex items-center justify-between gap-2"
                            >
                              <div className="flex items-center gap-2.5 min-w-0">
                                <span className="w-5 h-5 rounded-full bg-rose-200 text-rose-800 text-[10px] font-bold flex items-center justify-center flex-shrink-0">
                                  {dIdx + 1}
                                </span>
                                <div className="min-w-0">
                                  <div className="font-bold text-gray-800 text-xs truncate">
                                    {dup.name}
                                  </div>
                                  <div className="text-[10px] text-gray-500 flex items-center gap-2">
                                    <span>باركود: {dup.barcode || '—'}</span>
                                    <span>·</span>
                                    <span>كمية: {dup.qty1 || dup.qty || 0} علبة</span>
                                  </div>
                                </div>
                              </div>
                              <span className="text-[10px] font-bold text-rose-600 bg-white border border-rose-200 px-2 py-0.5 rounded-md flex-shrink-0">
                                سيُحذف 🗑️
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </div>

        {/* Footer */}
        <div className="bg-gray-50 p-4 border-t border-gray-100 flex items-center justify-between gap-3 flex-wrap">
          <div className="text-xs text-gray-500">
            {duplicateGroups.length > 0 ? (
              <span>
                إجمالي التكرارات: <strong className="text-gray-900">{totalDuplicatesCount} صنف</strong> في {duplicateGroups.length} مجموعة
              </span>
            ) : (
              <span>لا توجد تكرارات تتطلب المعالجة</span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-gray-300 text-gray-700 text-xs sm:text-sm font-bold hover:bg-gray-100 transition-colors cursor-pointer"
            >
              إغلاق
            </button>

            {duplicateGroups.length > 0 && (
              <button
                type="button"
                onClick={() => handleExecuteDeduplication()}
                disabled={isProcessing || selectedGroupIds.length === 0}
                className="flex items-center gap-2 bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-700 hover:to-rose-700 text-white px-5 py-2 rounded-xl text-xs sm:text-sm font-black shadow-md transition-all active:scale-95 disabled:opacity-50 cursor-pointer"
              >
                {isProcessing ? (
                  <RefreshCw className="w-4 h-4 animate-spin" />
                ) : (
                  <Trash2 className="w-4 h-4" />
                )}
                <span>حذف ودمج جميع المكررات الآن ({totalDuplicatesCount})</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
