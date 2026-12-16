import React, { useState, useMemo, useRef } from 'react';
import { Medicine } from '../types';
import { saveLocalInventory, updateMedicineRemote } from '../services/api';
import {
  detectSmartDepartmentAndCategory,
  getCategoryBadgeInfo,
  getMedicineDepartment,
  getMedicineCategory
} from '../utils/categories';
import { getMedicineImageUrl, isPlaceholderOrGenericImage } from '../utils/medicineImage';
import { copyToClipboard, getGoogleImagesUrl } from '../utils/clipboard';
import {
  Search,
  Save,
  Check,
  Copy,
  ExternalLink,
  Image as ImageIcon,
  Pill,
  Upload,
  X,
  ArrowRight,
  ChevronRight,
  ChevronLeft,
  Layers,
  AlertCircle,
  CheckCircle2,
  Loader2
} from 'lucide-react';

interface BulkImagesActiveEditorProps {
  medicines: Medicine[];
  onUpdateMedicines: (updated: Medicine[]) => void;
  isReadOnly?: boolean;
  onBackToInventory?: () => void;
}

interface RowDraft {
  img?: string;
  active?: string;
}

function needsCustomImage(m: Medicine): boolean {
  if (!m.img || !m.img.trim()) return true;
  if (isPlaceholderOrGenericImage(m.img)) return true;
  if (m.img.includes('images.unsplash.com')) return true;
  return false;
}

export const BulkImagesActiveEditor: React.FC<BulkImagesActiveEditorProps> = ({
  medicines,
  onUpdateMedicines,
  isReadOnly = false,
  onBackToInventory
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'missing_img' | 'missing_active' | 'missing_any'>('all');
  const [deptFilter, setDeptFilter] = useState<'all' | 'medicines' | 'cosmetics' | 'mens'>('all');
  const [pageSize, setPageSize] = useState<number>(40);
  const [currentPage, setCurrentPage] = useState<number>(1);

  const [drafts, setDrafts] = useState<Record<string, RowDraft>>({});
  const [savingIds, setSavingIds] = useState<Record<string, boolean>>({});
  const [savedIds, setSavedIds] = useState<Record<string, boolean>>({});
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [brokenPreviews, setBrokenPreviews] = useState<Record<string, boolean>>({});
  const [statusBanner, setStatusBanner] = useState<string>('');
  const [isSavingAll, setIsSavingAll] = useState(false);

  const fileInputRefs = useRef<Record<string, HTMLInputElement | null>>({});

  // KPI metrics
  const stats = useMemo(() => {
    let withoutImg = 0;
    let withoutActive = 0;
    let withoutAny = 0;
    for (const m of medicines) {
      const noImg = needsCustomImage(m);
      const noActive = !m.active || !m.active.trim();
      if (noImg) withoutImg++;
      if (noActive) withoutActive++;
      if (noImg || noActive) withoutAny++;
    }
    return {
      total: medicines.length,
      withoutImg,
      withoutActive,
      withoutAny,
      complete: medicines.length - withoutAny
    };
  }, [medicines]);

  // Filtered list
  const filteredMedicines = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return medicines.filter((m) => {
      if (deptFilter !== 'all') {
        if (getMedicineDepartment(m) !== deptFilter) return false;
      }

      if (statusFilter === 'missing_img' && !needsCustomImage(m)) return false;
      if (statusFilter === 'missing_active' && m.active && m.active.trim()) return false;
      if (statusFilter === 'missing_any' && !needsCustomImage(m) && m.active && m.active.trim()) return false;

      if (!q) return true;
      const hay = `${m.name || ''} ${m.nameAr || ''} ${m.nameEn || ''} ${m.active || ''} ${m.code || ''} ${m.barcode || ''}`.toLowerCase();
      return hay.includes(q);
    });
  }, [medicines, searchTerm, statusFilter, deptFilter]);

  const totalPages = pageSize === 0 ? 1 : Math.max(1, Math.ceil(filteredMedicines.length / pageSize));
  const safePage = Math.min(currentPage, totalPages);
  const visibleMedicines = useMemo(() => {
    if (pageSize === 0) return filteredMedicines;
    const start = (safePage - 1) * pageSize;
    return filteredMedicines.slice(start, start + pageSize);
  }, [filteredMedicines, safePage, pageSize]);

  const dirtyIds = useMemo(() => {
    return Object.keys(drafts).filter((key) => {
      const med = medicines.find((m) => String(m.id) === key);
      if (!med) return false;
      const d = drafts[key];
      const imgChanged = d.img !== undefined && d.img !== (med.img || '');
      const activeChanged = d.active !== undefined && d.active !== (med.active || '');
      return imgChanged || activeChanged;
    });
  }, [drafts, medicines]);

  const updateDraft = (med: Medicine, field: 'img' | 'active', value: string) => {
    const key = String(med.id);
    if (field === 'img') {
      setBrokenPreviews((prev) => {
        if (!prev[key]) return prev;
        const copy = { ...prev };
        delete copy[key];
        return copy;
      });
    }
    setDrafts((prev) => ({
      ...prev,
      [key]: {
        ...prev[key],
        [field]: value
      }
    }));
  };

  const handleSaveRow = async (med: Medicine) => {
    if (isReadOnly) return;
    const key = String(med.id);
    const d = drafts[key] || {};

    const nextImg = (d.img !== undefined ? d.img : med.img || '').trim();
    const nextActive = (d.active !== undefined ? d.active : med.active || '').trim();

    setSavingIds((prev) => ({ ...prev, [key]: true }));

    // Re-evaluate smart department & category automatically when active ingredient or details clarify it
    const candidateMed: Medicine = {
      ...med,
      active: nextActive,
      img: nextImg || getMedicineImageUrl({ ...med, active: nextActive })
    };

    const isGenericOrUnset =
      !med.category || ['all_meds', 'other_meds', 'all_cosmetics', 'all_mens'].includes(med.category);
    const smart = detectSmartDepartmentAndCategory(candidateMed);
    const updatedMed: Medicine = isGenericOrUnset
      ? {
          ...candidateMed,
          department: smart.department,
          category: smart.category
        }
      : candidateMed;

    const updatedList = medicines.map((item) => (String(item.id) === key ? updatedMed : item));
    onUpdateMedicines(updatedList);
    saveLocalInventory(updatedList);
    await updateMedicineRemote(updatedMed);

    setDrafts((prev) => {
      const copy = { ...prev };
      delete copy[key];
      return copy;
    });

    setSavingIds((prev) => {
      const copy = { ...prev };
      delete copy[key];
      return copy;
    });

    setSavedIds((prev) => ({ ...prev, [key]: true }));
    setTimeout(() => {
      setSavedIds((prev) => {
        const copy = { ...prev };
        delete copy[key];
        return copy;
      });
    }, 2500);

    setStatusBanner(`تم حفظ رابط الصورة والمادة الفعالة للصنف "${med.name}" وتحديث المتجر فوراً.`);
    setTimeout(() => setStatusBanner(''), 3500);
  };

  const handleSaveAllModified = async () => {
    if (isReadOnly || dirtyIds.length === 0) return;
    setIsSavingAll(true);
    const dirtySet = new Set(dirtyIds);
    const toSyncRemote: Medicine[] = [];

    const updatedList = medicines.map((med) => {
      const key = String(med.id);
      if (!dirtySet.has(key)) return med;
      const d = drafts[key] || {};
      const nextImg = (d.img !== undefined ? d.img : med.img || '').trim();
      const nextActive = (d.active !== undefined ? d.active : med.active || '').trim();

      const candidateMed: Medicine = {
        ...med,
        active: nextActive,
        img: nextImg || getMedicineImageUrl({ ...med, active: nextActive })
      };

      const isGenericOrUnset =
        !med.category || ['all_meds', 'other_meds', 'all_cosmetics', 'all_mens'].includes(med.category);
      const smart = detectSmartDepartmentAndCategory(candidateMed);

      const finalMed: Medicine = isGenericOrUnset
        ? { ...candidateMed, department: smart.department, category: smart.category }
        : candidateMed;

      toSyncRemote.push(finalMed);
      return finalMed;
    });

    onUpdateMedicines(updatedList);
    saveLocalInventory(updatedList);

    for (const m of toSyncRemote) {
      await updateMedicineRemote(m);
    }

    const newlySaved: Record<string, boolean> = {};
    dirtyIds.forEach((id) => {
      newlySaved[id] = true;
    });

    setDrafts({});
    setSavedIds((prev) => ({ ...prev, ...newlySaved }));
    setTimeout(() => setSavedIds({}), 3000);
    setIsSavingAll(false);
    setStatusBanner(`تم حفظ ${toSyncRemote.length} صنف دفعة واحدة ونشرها للمتجر.`);
    setTimeout(() => setStatusBanner(''), 4500);
  };

  const handleFileUpload = (med: Medicine, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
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
          updateDraft(med, 'img', compressed);
        } else {
          updateDraft(med, 'img', src);
        }
      };
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleCopyName = async (med: Medicine) => {
    const clean = (med.nameAr || med.name || '').trim();
    if (!clean) return;
    const ok = await copyToClipboard(clean);
    if (ok) {
      setCopiedId(String(med.id));
      setTimeout(() => setCopiedId(null), 2000);
    }
  };

  return (
    <div className="space-y-5" dir="rtl">
      {/* Header & Summary Strip */}
      <div className="bg-white border border-[#e0ebf8] rounded-3xl p-5 sm:p-7 shadow-[0_8px_24px_rgba(7,85,184,0.06)]">
        <div className="flex items-center justify-between flex-wrap gap-4 pb-4 border-b border-gray-100">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-[#0755b8] text-white flex items-center justify-center shrink-0">
              <ImageIcon className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-lg sm:text-2xl font-black text-[#102a43]">
                صفحة الرفع السريع لروابط الصور والمادة الفعالة
              </h2>
              <p className="text-xs sm:text-sm text-[#47658a] mt-0.5">
                جميع الأصناف المرفوعة في قائمة واحدة: الصق رابط الصورة واكتب المادة الفعالة واضغط حفظ بجانب كل صنف أو Enter.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {onBackToInventory && (
              <button
                type="button"
                onClick={onBackToInventory}
                className="flex items-center gap-1.5 bg-slate-700 hover:bg-slate-800 text-white px-4 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 shadow-xs"
              >
                <ArrowRight className="w-4 h-4" />
                <span>العودة لإدارة المخزون</span>
              </button>
            )}

            {!isReadOnly && dirtyIds.length > 0 && (
              <button
                type="button"
                onClick={handleSaveAllModified}
                disabled={isSavingAll}
                className="flex items-center gap-2 bg-[#168c4a] hover:bg-[#12723c] text-white px-5 py-2.5 rounded-xl text-xs sm:text-sm font-black shadow-md transition-colors cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-60"
              >
                {isSavingAll ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                <span>حفظ كل التعديلات ({dirtyIds.length})</span>
              </button>
            )}
          </div>
        </div>

        {/* Clean Tabular Summary Metrics */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-4">
          <div className="bg-[#f8fbff] border border-[#dcecff] rounded-2xl p-3.5">
            <div className="text-[11px] font-bold text-[#47658a]">إجمالي الأصناف المرفوعة</div>
            <div className="text-xl font-black text-[#0755b8] tabular-nums mt-1">{stats.total}</div>
          </div>
          <div className="bg-amber-50/70 border border-amber-200 rounded-2xl p-3.5">
            <div className="text-[11px] font-bold text-amber-800">بدون رابط صورة مخصصة</div>
            <div className="text-xl font-black text-amber-900 tabular-nums mt-1">{stats.withoutImg}</div>
          </div>
          <div className="bg-rose-50/70 border border-rose-200 rounded-2xl p-3.5">
            <div className="text-[11px] font-bold text-rose-800">بدون مادة فعالة</div>
            <div className="text-xl font-black text-rose-900 tabular-nums mt-1">{stats.withoutActive}</div>
          </div>
          <div className="bg-emerald-50/70 border border-emerald-200 rounded-2xl p-3.5">
            <div className="text-[11px] font-bold text-emerald-800">أصناف مكتملة</div>
            <div className="text-xl font-black text-emerald-900 tabular-nums mt-1">{stats.complete}</div>
          </div>
        </div>

        {/* Search & Filter Bar */}
        <div className="mt-4 flex items-center justify-between gap-3 flex-wrap">
          <div className="flex-1 min-w-[240px] flex items-center gap-2 bg-[#f4f7fc] border border-gray-200 rounded-xl px-3 py-2.5">
            <Search className="w-4 h-4 text-gray-400 shrink-0" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setCurrentPage(1);
              }}
              placeholder="ابحث باسم الدواء، المادة الفعالة، الكود، أو الباركود..."
              className="w-full bg-transparent border-none outline-none text-xs sm:text-sm text-[#15345b]"
            />
            {searchTerm && (
              <button
                type="button"
                onClick={() => {
                  setSearchTerm('');
                  setCurrentPage(1);
                }}
                className="text-gray-400 hover:text-gray-600 cursor-pointer"
                aria-label="مسح البحث"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Completion Filter Tabs */}
          <div className="flex items-center gap-1.5 bg-slate-200 p-1 rounded-xl text-xs font-bold flex-wrap">
            <button
              type="button"
              onClick={() => {
                setStatusFilter('all');
                setCurrentPage(1);
              }}
              className={`px-3 py-1.5 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                statusFilter === 'all' ? 'bg-[#0755b8] text-white shadow-sm' : 'bg-slate-700 text-white hover:bg-slate-800'
              }`}
            >
              الكل (<span className="tabular-nums">{stats.total}</span>)
            </button>
            <button
              type="button"
              onClick={() => {
                setStatusFilter('missing_img');
                setCurrentPage(1);
              }}
              className={`px-3 py-1.5 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                statusFilter === 'missing_img'
                  ? 'bg-amber-600 text-white shadow-sm'
                  : 'bg-amber-100 text-amber-950 border border-amber-300 hover:bg-amber-600 hover:text-white'
              }`}
            >
              بدون صورة (<span className="tabular-nums">{stats.withoutImg}</span>)
            </button>
            <button
              type="button"
              onClick={() => {
                setStatusFilter('missing_active');
                setCurrentPage(1);
              }}
              className={`px-3 py-1.5 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                statusFilter === 'missing_active'
                  ? 'bg-rose-600 text-white shadow-sm'
                  : 'bg-rose-100 text-rose-950 border border-rose-300 hover:bg-rose-600 hover:text-white'
              }`}
            >
              بدون مادة فعالة (<span className="tabular-nums">{stats.withoutActive}</span>)
            </button>
            <button
              type="button"
              onClick={() => {
                setStatusFilter('missing_any');
                setCurrentPage(1);
              }}
              className={`px-3 py-1.5 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                statusFilter === 'missing_any'
                  ? 'bg-[#102a43] text-white shadow-sm'
                  : 'bg-indigo-100 text-indigo-950 border border-indigo-300 hover:bg-[#102a43] hover:text-white'
              }`}
            >
              تحتاج إكمال (<span className="tabular-nums">{stats.withoutAny}</span>)
            </button>
          </div>

          {/* Department Filter */}
          <div className="flex items-center gap-1.5 bg-blue-100/80 p-1 rounded-xl text-xs font-bold border border-blue-200 flex-wrap">
            {[
              { id: 'all', label: 'كل الأقسام' },
              { id: 'medicines', label: 'الأدوية' },
              { id: 'cosmetics', label: 'المستحضرات' },
              { id: 'mens', label: 'صحة الرجل' }
            ].map((d) => (
              <button
                key={d.id}
                type="button"
                onClick={() => {
                  setDeptFilter(d.id as any);
                  setCurrentPage(1);
                }}
                className={`px-2.5 py-1.5 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  deptFilter === d.id
                    ? 'bg-[#0755b8] text-white shadow-sm'
                    : 'bg-[#e6f0ff] text-[#0b3b75] border border-blue-300 hover:bg-[#0755b8] hover:text-white'
                }`}
              >
                {d.label}
              </button>
            ))}
          </div>
        </div>

        {statusBanner && (
          <div className="mt-3 p-3 bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-bold rounded-xl flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{statusBanner}</span>
          </div>
        )}
      </div>

      {/* Rows List */}
      <div className="bg-white border border-[#e0ebf8] rounded-3xl shadow-sm overflow-hidden">
        {/* Pagination & Count Bar */}
        <div className="px-4 py-3 bg-[#f8fbff] border-b border-[#e0ebf8] flex items-center justify-between flex-wrap gap-3 text-xs">
          <div className="font-bold text-[#15345b] tabular-nums">
            عرض {visibleMedicines.length} من أصل {filteredMedicines.length} صنف
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <label className="flex items-center gap-1.5 text-gray-600 font-bold">
              <span>عدد الصفوف بالصفحة:</span>
              <select
                value={pageSize}
                onChange={(e) => {
                  setPageSize(Number(e.target.value));
                  setCurrentPage(1);
                }}
                className="bg-white border border-gray-200 rounded-lg px-2 py-1 text-xs font-bold text-[#0755b8] outline-none"
              >
                <option value={40}>40 صنف</option>
                <option value={80}>80 صنف</option>
                <option value={150}>150 صنف</option>
                <option value={0}>عرض الكل</option>
              </select>
            </label>

            {pageSize > 0 && totalPages > 1 && (
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  disabled={safePage <= 1}
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  className="p-1.5 rounded-lg border border-gray-200 bg-white hover:bg-gray-50 disabled:opacity-40 cursor-pointer"
                  aria-label="الصفحة السابقة"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
                <span className="px-2 font-bold tabular-nums text-[#102a43]">
                  {safePage} / {totalPages}
                </span>
                <button
                  type="button"
                  disabled={safePage >= totalPages}
                  onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                  className="p-1.5 rounded-lg border border-gray-200 bg-white hover:bg-gray-50 disabled:opacity-40 cursor-pointer"
                  aria-label="الصفحة التالية"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Column Header (Desktop) */}
        <div className="hidden lg:grid lg:grid-cols-12 gap-3 px-4 py-2.5 bg-[#102a43] text-white text-xs font-bold">
          <div className="col-span-4">الصنف والقسم</div>
          <div className="col-span-4">رابط الصورة (URL) أو رفع صورة</div>
          <div className="col-span-3">المادة الفعالة (Active Ingredient)</div>
          <div className="col-span-1 text-center">حفظ</div>
        </div>

        {visibleMedicines.length === 0 ? (
          <div className="p-12 text-center">
            <AlertCircle className="w-10 h-10 text-gray-300 mx-auto mb-2" />
            <p className="text-sm font-bold text-gray-700">لا توجد أصناف مطابقة للبحث أو الفلتر الحالي.</p>
            <button
              type="button"
              onClick={() => {
                setSearchTerm('');
                setStatusFilter('all');
                setDeptFilter('all');
              }}
              className="mt-3 px-4 py-2 bg-[#0755b8] text-white text-xs font-bold rounded-xl hover:bg-[#06479b] cursor-pointer"
            >
              عرض جميع الأصناف
            </button>
          </div>
        ) : (
          <div className="divide-y divide-gray-100">
            {visibleMedicines.map((med, idx) => {
              const key = String(med.id);
              const draft = drafts[key] || {};
              const imgValue = draft.img !== undefined ? draft.img : med.img || '';
              const activeValue = draft.active !== undefined ? draft.active : med.active || '';
              const isDirty =
                (draft.img !== undefined && draft.img !== (med.img || '')) ||
                (draft.active !== undefined && draft.active !== (med.active || ''));
              const isSaving = !!savingIds[key];
              const isJustSaved = !!savedIds[key];
              const isCopied = copiedId === key;

              const previewSrc = imgValue.trim() || getMedicineImageUrl(med);
              const isBroken = !!brokenPreviews[key];
              const catInfo = getCategoryBadgeInfo(getMedicineCategory(med));
              const dept = getMedicineDepartment(med);
              const deptLabel = dept === 'mens' ? 'صحة الرجل' : dept === 'cosmetics' ? 'المستحضرات' : 'الأدوية';

              return (
                <div
                  key={key}
                  className={`p-3.5 sm:px-4 transition-colors grid grid-cols-1 lg:grid-cols-12 gap-3 items-center ${
                    isDirty
                      ? 'bg-amber-50/50'
                      : isJustSaved
                      ? 'bg-emerald-50/40'
                      : 'hover:bg-[#fbfdff]'
                  }`}
                >
                  {/* Column 1: Thumbnail + Medicine Name + Copy & Google Search */}
                  <div className="lg:col-span-4 flex items-center gap-3 min-w-0">
                    <div className="relative w-14 h-14 rounded-xl bg-gray-50 border border-gray-200 shrink-0 overflow-hidden flex items-center justify-center">
                      {!isBroken && previewSrc ? (
                        <img
                          src={previewSrc}
                          alt={med.name}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-contain p-0.5"
                          loading="lazy"
                          onError={() => setBrokenPreviews((prev) => ({ ...prev, [key]: true }))}
                        />
                      ) : (
                        <Pill className="w-6 h-6 text-gray-300" />
                      )}
                      {!isReadOnly && (
                        <>
                          <input
                            ref={(el) => {
                              fileInputRefs.current[key] = el;
                            }}
                            type="file"
                            accept="image/*"
                            onChange={(e) => handleFileUpload(med, e)}
                            className="hidden"
                          />
                          <button
                            type="button"
                            onClick={() => fileInputRefs.current[key]?.click()}
                            title="رفع صورة من الجهاز"
                            className="absolute inset-0 bg-black/45 opacity-0 hover:opacity-100 transition-opacity flex items-center justify-center text-white cursor-pointer"
                          >
                            <Upload className="w-4 h-4" />
                          </button>
                        </>
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span className="text-[11px] font-mono tabular-nums text-gray-400 shrink-0">
                          {((safePage - 1) * (pageSize || 0) + idx + 1)}.
                        </span>
                        <h3 className="font-black text-xs sm:text-sm text-[#102a43] truncate" title={med.name}>
                          {med.name}
                        </h3>
                      </div>

                      {med.nameEn && med.nameEn !== med.name && (
                        <p className="text-[11px] text-gray-500 truncate mt-0.5" dir="ltr">
                          {med.nameEn}
                        </p>
                      )}

                      {/* Clean Unboxed Metadata with typographic separator */}
                      <div className="flex items-center gap-1.5 text-[11px] text-[#47658a] mt-1 flex-wrap">
                        <span>{deptLabel}</span>
                        <span aria-hidden="true">·</span>
                        <span>{catInfo.label}</span>
                        {med.code && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono tabular-nums">كود {med.code}</span>
                          </>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5 mt-1.5">
                        <button
                          type="button"
                          onClick={() => handleCopyName(med)}
                          className={`text-[10px] font-bold px-2.5 py-1 rounded-md transition-colors cursor-pointer flex items-center gap-1 whitespace-nowrap shrink-0 shadow-2xs ${
                            isCopied
                              ? 'bg-emerald-600 text-white'
                              : 'bg-teal-600 hover:bg-teal-700 text-white'
                          }`}
                        >
                          {isCopied ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                          <span>{isCopied ? 'تم النسخ' : 'نسخ الاسم'}</span>
                        </button>
                        <a
                          href={getGoogleImagesUrl(med.nameAr || med.name)}
                          target="_blank"
                          rel="noreferrer"
                          className="text-[10px] font-bold px-2.5 py-1 rounded-md bg-sky-600 hover:bg-sky-700 text-white flex items-center gap-1 whitespace-nowrap shrink-0 shadow-2xs"
                        >
                          <span>صور Google</span>
                          <ExternalLink className="w-2.5 h-2.5" />
                        </a>
                      </div>
                    </div>
                  </div>

                  {/* Column 2: Image URL Input */}
                  <div className="lg:col-span-4">
                    <label className="block lg:hidden text-[11px] font-bold text-gray-600 mb-1">
                      رابط الصورة (URL)
                    </label>
                    <div className="flex items-center gap-1.5">
                      <div className="relative flex-1">
                        <input
                          type="text"
                          value={imgValue.startsWith('data:') ? '(صورة مرفوعة من الجهاز)' : imgValue}
                          readOnly={isReadOnly || imgValue.startsWith('data:')}
                          onChange={(e) => !isReadOnly && updateDraft(med, 'img', e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' && !isReadOnly) {
                              e.preventDefault();
                              handleSaveRow(med);
                            }
                          }}
                          placeholder="الصق رابط الصورة هنا https://..."
                          dir="ltr"
                          className={`w-full text-xs border rounded-xl px-3 py-2.5 outline-none transition-colors ${
                            isDirty && draft.img !== undefined
                              ? 'border-amber-400 bg-white focus:border-[#0755b8]'
                              : 'border-gray-200 bg-white focus:border-[#0755b8]'
                          }`}
                        />
                        {!isReadOnly && imgValue && (
                          <button
                            type="button"
                            onClick={() => updateDraft(med, 'img', '')}
                            title="مسح رابط الصورة"
                            className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-rose-600 p-0.5 cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                      {!isReadOnly && (
                        <button
                          type="button"
                          onClick={() => fileInputRefs.current[key]?.click()}
                          title="رفع صورة من الجهاز"
                          className="p-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white transition-colors cursor-pointer shrink-0 shadow-2xs"
                        >
                          <Upload className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Column 3: Active Ingredient Input */}
                  <div className="lg:col-span-3">
                    <label className="block lg:hidden text-[11px] font-bold text-gray-600 mb-1">
                      المادة الفعالة
                    </label>
                    <input
                      type="text"
                      value={activeValue}
                      readOnly={isReadOnly}
                      onChange={(e) => !isReadOnly && updateDraft(med, 'active', e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && !isReadOnly) {
                          e.preventDefault();
                          handleSaveRow(med);
                        }
                      }}
                      placeholder="أدخل المادة الفعالة (مثال: Paracetamol)"
                      className={`w-full text-xs border rounded-xl px-3 py-2.5 outline-none transition-colors ${
                        isDirty && draft.active !== undefined
                          ? 'border-amber-400 bg-white focus:border-[#0755b8]'
                          : 'border-gray-200 bg-white focus:border-[#0755b8]'
                      }`}
                    />
                  </div>

                  {/* Column 4: Save Button next to each medicine */}
                  <div className="lg:col-span-1 flex items-center justify-end lg:justify-center">
                    <button
                      type="button"
                      disabled={isReadOnly || isSaving}
                      onClick={() => handleSaveRow(med)}
                      className={`w-full lg:w-auto px-4 py-2.5 rounded-xl text-xs font-black transition-colors cursor-pointer flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 min-h-[40px] shadow-sm ${
                        isJustSaved
                          ? 'bg-emerald-600 text-white'
                          : isDirty
                          ? 'bg-[#f20c69] hover:bg-[#d8085b] text-white'
                          : 'bg-[#0755b8] hover:bg-[#06479b] text-white'
                      } disabled:opacity-50`}
                      title="حفظ رابط الصورة والمادة الفعالة لهذا الصنف"
                    >
                      {isSaving ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : isJustSaved ? (
                        <>
                          <Check className="w-4 h-4" />
                          <span>تم الحفظ</span>
                        </>
                      ) : (
                        <>
                          <Save className="w-3.5 h-3.5" />
                          <span>حفظ</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Bottom Sticky Save Bar when multiple rows have unsaved edits */}
      {!isReadOnly && dirtyIds.length > 0 && (
        <div className="sticky bottom-4 z-30 bg-[#102a43] text-white rounded-2xl px-4 py-3 shadow-xl flex items-center justify-between gap-3 flex-wrap border border-blue-800">
          <div className="flex items-center gap-2 text-xs sm:text-sm font-bold">
            <Layers className="w-4 h-4 text-amber-300 shrink-0" />
            <span>
              يوجد <span className="tabular-nums font-black text-amber-300">{dirtyIds.length}</span> صنف به تعديلات غير محفوظة
            </span>
          </div>
          <button
            type="button"
            onClick={handleSaveAllModified}
            disabled={isSavingAll}
            className="bg-emerald-500 hover:bg-emerald-600 text-white font-black text-xs sm:text-sm px-5 py-2 rounded-xl cursor-pointer flex items-center gap-1.5 whitespace-nowrap shrink-0 disabled:opacity-60"
          >
            {isSavingAll ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            <span>حفظ جميع التعديلات الآن</span>
          </button>
        </div>
      )}
    </div>
  );
};
