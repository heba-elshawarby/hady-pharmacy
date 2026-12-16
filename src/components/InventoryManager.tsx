import React, { useState } from 'react';
import * as XLSX from 'xlsx';
import { Medicine } from '../types';
import {
  norm,
  compact,
  saveLocalInventory,
  recordDeletedMedicineId,
  recordDeletedMedicineIds,
  clearDeletedMedicineIds,
  createMedicineRemote,
  updateMedicineRemote,
  deleteMedicineRemote,
  bulkUpsertMedicinesRemote,
  fillActiveIngredientsBatch,
  forceReloadRemoteInventory,
  batchAssignMedicineImages
} from '../services/api';
import { INITIAL_MEDICINES } from '../constants/sampleData';
import { ExcelImportModal } from './ExcelImportModal';
import { MedicineDetailEditModal } from './MedicineDetailEditModal';
import { AutoAssignImagesModal } from './AutoAssignImagesModal';
import { DeduplicateModal } from './DeduplicateModal';
import { detectDuplicateMedicines } from '../utils/deduplication';
import { AdminMedicineCard } from './AdminMedicineCard';
import { QuickImageModal } from './QuickImageModal';
import { MedicineAlternativesModal } from './MedicineAlternativesModal';
import { getMedicineImageUrl, isPlaceholderOrGenericImage } from '../utils/medicineImage';
import {
  getMedicineDepartment,
  getMedicineCategory,
  getCategoryBadgeInfo,
  detectSmartDepartmentAndCategory,
  autoClassifyInventoryList,
  STORE_CATEGORIES,
  MEDICINE_CATEGORIES,
  COSMETICS_CATEGORIES,
  MENS_CATEGORIES
} from '../utils/categories';
import {
  Package,
  Barcode,
  Search,
  Plus,
  Save,
  Trash2,
  Share2,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  RefreshCw,
  Eye,
  FileSpreadsheet,
  Upload,
  Camera,
  Sparkles,
  Image as ImageIcon,
  LayoutGrid,
  List,
  Edit3,
  Layers,
  Copy,
  Check,
  ExternalLink,
  Download,
  Zap
} from 'lucide-react';
import { copyToClipboard, getGoogleImagesUrl } from '../utils/clipboard';

interface InventoryManagerProps {
  medicines: Medicine[];
  onUpdateMedicines: (updated: Medicine[]) => void;
  onPreviewCustomerStore?: () => void;
  onOpenBulkImagesActive?: () => void;
  adminRole?: 'owner' | 'pharmacist';
  onSwitchToOwner?: () => void;
}

export const InventoryManager: React.FC<InventoryManagerProps> = ({
  medicines,
  onUpdateMedicines,
  onPreviewCustomerStore,
  onOpenBulkImagesActive,
  adminRole = 'owner',
  onSwitchToOwner
}) => {
  const isReadOnly = adminRole === 'pharmacist';
  // View mode: default to 'grid' to match customer storefront as requested by user
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid');
  const [barcodeInput, setBarcodeInput] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [stockFilter, setStockFilter] = useState<'all' | 'instock' | 'outstock'>('all');
  const [lowStockThreshold, setLowStockThreshold] = useState<number>(2);
  const [showAddBox, setShowAddBox] = useState(false);
  const [showExcelModal, setShowExcelModal] = useState(false);
  const [selectedMedicineForEdit, setSelectedMedicineForEdit] = useState<Medicine | null>(null);
  const [quickImageMedicine, setQuickImageMedicine] = useState<Medicine | null>(null);
  const [statusMessage, setStatusMessage] = useState<string>('');
  const [isAutoFillingActive, setIsAutoFillingActive] = useState(false);
  const [autoFillProgress, setAutoFillProgress] = useState<{ current: number; total: number } | null>(null);
  const [isSyncingCloud, setIsSyncingCloud] = useState(false);
  const [showAutoAssignImagesModal, setShowAutoAssignImagesModal] = useState(false);
  const [isAutoAssigningImages, setIsAutoAssigningImages] = useState(false);
  const [imageAssignProgress, setImageAssignProgress] = useState<{ current: number; total: number } | null>(null);
  const [isRunningFullSetup, setIsRunningFullSetup] = useState(false);
  const [showDeduplicateModal, setShowDeduplicateModal] = useState(false);
  const [copiedMedId, setCopiedMedId] = useState<string | null>(null);
  const [selectedMedicineForAlternatives, setSelectedMedicineForAlternatives] = useState<Medicine | null>(null);

  const handleCopyMedicineName = async (nameToCopy: string, medId?: string | number, e?: React.MouseEvent) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    const clean = nameToCopy?.trim();
    if (!clean) return;
    const ok = await copyToClipboard(clean);
    if (ok) {
      if (medId !== undefined) {
        setCopiedMedId(String(medId));
        setTimeout(() => setCopiedMedId(null), 2400);
      }
      setStatusMessage(`تم نسخ اسم الصنف "${clean}" بنجاح! جاهز للصق في البحث عن الصور 📋`);
      setTimeout(() => setStatusMessage(''), 3000);
    }
  };

  // Real-time duplicate detection across inventory
  const duplicateGroups = React.useMemo(() => detectDuplicateMedicines(medicines), [medicines]);
  const duplicateCount = React.useMemo(
    () => duplicateGroups.reduce((acc, g) => acc + g.duplicates.length, 0),
    [duplicateGroups]
  );

  // Editable rows state (keyed by medicine id)
  const [editedRows, setEditedRows] = useState<Record<string, Partial<Medicine>>>({});

  // New product form fields
  const [newCode, setNewCode] = useState('');
  const [newBarcode, setNewBarcode] = useState('');
  const [newNameAr, setNewNameAr] = useState('');
  const [newNameEn, setNewNameEn] = useState('');
  const [newActive, setNewActive] = useState('');
  const [newDetails, setNewDetails] = useState('');
  const [newDose, setNewDose] = useState('');
  const [newPrice, setNewPrice] = useState<number | ''>('');
  const [newStripPrice, setNewStripPrice] = useState<number | ''>('');
  const [newQty1, setNewQty1] = useState<number>(5);
  const [newUnit1, setNewUnit1] = useState('علبة');
  const [newQty2, setNewQty2] = useState<number>(0);
  const [newUnit2, setNewUnit2] = useState('شريط');
  const [newImageUrl, setNewImageUrl] = useState('');
  const [newDepartment, setNewDepartment] = useState<'medicines' | 'cosmetics' | 'mens'>('medicines');
  const [newCategory, setNewCategory] = useState<string>('all_meds');

  // Department filter for inventory table
  const [deptFilter, setDeptFilter] = useState<'all' | 'medicines' | 'cosmetics' | 'mens'>('all');

  // Filtered medicines
  const filteredMeds = medicines.filter((m) => {
    // Stock filter
    const totalQty = (m.qty1 || 0) + (m.qty2 || 0) || m.qty || 0;
    if (stockFilter === 'instock' && totalQty <= 0) return false;
    if (stockFilter === 'outstock' && totalQty > 0) return false;

    // Department filter
    if (deptFilter !== 'all') {
      const d = getMedicineDepartment(m);
      if (d !== deptFilter) return false;
    }

    // Search query
    const query = norm(searchTerm || barcodeInput);
    if (!query) return true;

    const hay = [
      m.name,
      m.nameAr,
      m.nameEn,
      m.active,
      m.code,
      m.barcode,
      m.manufacturer
    ]
      .filter(Boolean)
      .map(norm)
      .join(' ');

    return hay.includes(query) || compact(hay).includes(compact(query));
  });

  const totalItemsCount = medicines.length;
  const inStockCount = medicines.filter((m) => ((m.qty1 || 0) + (m.qty2 || 0) || m.qty || 0) > 0).length;

  // Shortages (items <= threshold)
  const shortages = medicines.filter(
    (m) => ((m.qty1 || 0) + (m.qty2 || 0) || m.qty || 0) <= lowStockThreshold
  );

  const handleCellChange = (id: string | number, field: keyof Medicine, value: any) => {
    const key = String(id);
    setEditedRows((prev) => ({
      ...prev,
      [key]: {
        ...prev[key],
        [field]: value
      }
    }));
  };

  const handleSaveRow = (med: Medicine) => {
    const key = String(med.id);
    const changes = editedRows[key];
    if (!changes) return;

    let savedMed: Medicine | null = null;
    const updated = medicines.map((item) => {
      if (String(item.id) === key) {
        const merged = { ...item, ...changes };
        merged.qty = (merged.qty1 || 0) + (merged.qty2 || 0);
        if (changes.name !== undefined && changes.nameAr === undefined) {
          merged.nameAr = changes.name;
        }
        // Automatically route to proper department & category unless user manually picked department
        if (changes.department === undefined) {
          const smart = detectSmartDepartmentAndCategory(merged);
          merged.department = smart.department;
          merged.category = smart.category;
        } else if (changes.category === undefined) {
          const smartCat = getMedicineCategory({ ...merged, category: undefined });
          merged.category = smartCat;
        }
        savedMed = merged;
        return merged;
      }
      return item;
    });

    onUpdateMedicines(updated);
    saveLocalInventory(updated);

    // Sync to remote database so customers see it immediately
    if (savedMed) {
      updateMedicineRemote(savedMed);
    }

    // clear from editedRows
    setEditedRows((prev) => {
      const copy = { ...prev };
      delete copy[key];
      return copy;
    });

    const routedBadge = savedMed ? getCategoryBadgeInfo(getMedicineCategory(savedMed)) : null;
    setStatusMessage(
      routedBadge
        ? `تم حفظ "${med.name}" وتوجيهه تلقائياً لقسم (${routedBadge.label}) ✅`
        : `تم حفظ وتحديث الصنف "${med.name}" في قاعدة بيانات الصيدلية والمخزون ✅`
    );
    setTimeout(() => setStatusMessage(''), 4000);
  };

  const handleDeleteRow = (med: Medicine) => {
    if (!window.confirm(`هل أنت متأكد من حذف الصنف "${med.name}" من المخزون؟`)) return;

    const updated = medicines.filter((m) => String(m.id) !== String(med.id));
    onUpdateMedicines(updated);
    saveLocalInventory(updated);
    recordDeletedMedicineId(med.id);
    deleteMedicineRemote(med.id);
    setStatusMessage(`تم حذف الصنف "${med.name}" من المخزون بنجاح 🗑️`);
    setTimeout(() => setStatusMessage(''), 3500);
  };

  const handleQuickStockChange = (med: Medicine, deltaQty1: number, deltaQty2: number) => {
    const curQty1 = med.qty1 ?? med.qty ?? 0;
    const curQty2 = med.qty2 || 0;
    const nextQty1 = Math.max(0, curQty1 + deltaQty1);
    const nextQty2 = Math.max(0, curQty2 + deltaQty2);
    const total = nextQty1 + nextQty2;

    const updatedMed: Medicine = {
      ...med,
      qty1: nextQty1,
      boxStock: nextQty1,
      qty2: nextQty2,
      stripStock: nextQty2,
      qty: total
    };

    const updatedList = medicines.map((item) => (String(item.id) === String(med.id) ? updatedMed : item));
    onUpdateMedicines(updatedList);
    saveLocalInventory(updatedList);
    updateMedicineRemote(updatedMed);
  };

  const handleSaveQuickImage = (med: Medicine, newImgUrl: string) => {
    const updatedMed: Medicine = {
      ...med,
      img: newImgUrl || undefined
    };

    const updatedList = medicines.map((item) => (String(item.id) === String(med.id) ? updatedMed : item));
    onUpdateMedicines(updatedList);
    saveLocalInventory(updatedList);
    updateMedicineRemote(updatedMed);

    setStatusMessage(`تم تحديث صورة دواء "${med.name}" بنجاح ونشرها للعملاء 📷✅`);
    setTimeout(() => setStatusMessage(''), 4500);
  };

  const handleAddNewProduct = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newNameAr.trim()) {
      alert('يرجى كتابة اسم المنتج العربي');
      return;
    }

    const p = typeof newPrice === 'number' ? newPrice : 0;
    const pStrip = typeof newStripPrice === 'number' && newStripPrice > 0 ? newStripPrice : (p > 0 ? Number((p / 2).toFixed(2)) : 0);
    // Guarantee that stock is greater than 0 so the medicine is considered available in the customer storefront!
    const initialQty1 = typeof newQty1 === 'number' && newQty1 > 0 ? newQty1 : (newQty2 > 0 ? 0 : 5);
    const initialQty2 = typeof newQty2 === 'number' && newQty2 > 0 ? newQty2 : initialQty1 * 2;
    const totalQty = initialQty1 + initialQty2;

    const baseMed: Medicine = {
      id: 'med-' + Date.now(),
      name: newNameAr.trim(),
      nameAr: newNameAr.trim(),
      nameEn: newNameEn.trim(),
      active: newActive.trim(),
      price: p,
      price1: p,
      price2: pStrip,
      boxPrice: p,
      boxStock: initialQty1,
      stripPrice: pStrip,
      stripStock: initialQty2,
      qty: totalQty,
      qty1: initialQty1,
      qty2: initialQty2,
      unit1: newUnit1 || 'علبة',
      unit2: newUnit2 || 'شريط',
      details: newDetails.trim(),
      dose: newDose.trim() || undefined,
      code: newCode.trim(),
      barcode: newBarcode.trim(),
      department: newDepartment,
      category: newCategory,
      img: newImageUrl.trim() || undefined
    };

    const smartNew = detectSmartDepartmentAndCategory(baseMed);
    const newMed: Medicine =
      newCategory === 'all_meds' || !newCategory
        ? { ...baseMed, department: smartNew.department, category: smartNew.category }
        : baseMed;

    const updated = [newMed, ...medicines];
    onUpdateMedicines(updated);
    saveLocalInventory(updated);
    // Push directly to online database so all customers see it immediately!
    createMedicineRemote(newMed);

    // Reset form with default 5 units for next item
    setNewCode('');
    setNewBarcode('');
    setNewNameAr('');
    setNewNameEn('');
    setNewActive('');
    setNewDetails('');
    setNewDose('');
    setNewPrice('');
    setNewStripPrice('');
    setNewQty1(5);
    setNewQty2(0);
    setNewImageUrl('');
    setNewDepartment('medicines');
    setNewCategory('all_meds');
    setShowAddBox(false);

    setStatusMessage(`تمت إضافة الدواء الجديد "${newMed.name}" بنجاح! أصبح متوفراً الآن فوراً في واجهة العملاء للطلب ✅`);
    setTimeout(() => setStatusMessage(''), 4500);
  };

  const outOfStockItems = medicines.filter(
    (m) => ((m.qty1 || 0) + (m.qty2 || 0) || m.qty || 0) <= 0
  );

  const handleDeleteAllOutOfStock = () => {
    if (outOfStockItems.length === 0) {
      alert('لا توجد أصناف منتهية أو غير متوفرة في المخزون حالياً.');
      return;
    }
    if (
      window.confirm(
        `هل تريد بالتأكيد حذف ${outOfStockItems.length} صنف غير متوفر نهائياً من المخزون؟`
      )
    ) {
      const remaining = medicines.filter(
        (m) => ((m.qty1 || 0) + (m.qty2 || 0) || m.qty || 0) > 0
      );
      onUpdateMedicines(remaining);
      saveLocalInventory(remaining);
      const deletedIds = outOfStockItems.map((item) => item.id);
      recordDeletedMedicineIds(deletedIds);
      outOfStockItems.forEach((item) => deleteMedicineRemote(item.id));
      setStatusMessage(`تم حذف ${outOfStockItems.length} صنف غير متوفر من المخزون بنجاح 🗑️`);
      setTimeout(() => setStatusMessage(''), 3500);
    }
  };

  const handleResetToDefault = () => {
    if (window.confirm('هل تريد استعادة بيانات مخزون الصيدلية الافتراضية؟')) {
      clearDeletedMedicineIds();
      onUpdateMedicines(INITIAL_MEDICINES);
      saveLocalInventory(INITIAL_MEDICINES);
      setStatusMessage('تمت استعادة مخزون الصيدلية الافتراضي.');
      setTimeout(() => setStatusMessage(''), 3000);
    }
  };

  const handleImportMedicines = async (
    importedMeds: Medicine[],
    mode: 'merge' | 'replace',
    autoFillActive = false,
    autoAssignImages = true
  ) => {
    let updatedList: Medicine[];

    if (mode === 'replace') {
      updatedList = importedMeds;
      clearDeletedMedicineIds();
    } else {
      // Merge: Match ONLY on valid real barcode (>=5 chars) or valid item code
      const barcodeIndex = new Map<string, number>();
      const codeIndex = new Map<string, number>();
      const exactNameIndex = new Map<string, number>();

      updatedList = [...medicines];

      updatedList.forEach((m, idx) => {
        const b = m.barcode?.trim();
        if (b && b.length >= 5 && b !== '0') {
          barcodeIndex.set(b, idx);
        }
        const c = m.code?.trim();
        if (c && c !== '0' && c !== '-') {
          codeIndex.set(c, idx);
        }
        if (m.name && m.name.trim().length >= 3) {
          exactNameIndex.set(norm(m.name), idx);
        }
      });

      importedMeds.forEach((newMed) => {
        let matchIdx = -1;

        // 1. Try real barcode (at least 5 characters, not 0)
        const newB = newMed.barcode?.trim();
        if (newB && newB.length >= 5 && newB !== '0' && barcodeIndex.has(newB)) {
          matchIdx = barcodeIndex.get(newB)!;
        }
        // 2. Try unique item code
        else if (newMed.code && newMed.code !== '0' && codeIndex.has(newMed.code)) {
          matchIdx = codeIndex.get(newMed.code)!;
        }
        // 3. Try exact full name
        else if (newMed.name && exactNameIndex.has(norm(newMed.name))) {
          matchIdx = exactNameIndex.get(norm(newMed.name))!;
        }

        if (matchIdx >= 0) {
          // Update existing medicine price & stock
          const old = updatedList[matchIdx];
          updatedList[matchIdx] = {
            ...old,
            ...newMed,
            active: newMed.active || old.active || '',
            price: newMed.price > 0 ? newMed.price : old.price,
            price1: newMed.price1 > 0 ? newMed.price1 : old.price1,
            qty: newMed.qty !== undefined ? newMed.qty : old.qty,
            qty1: newMed.qty1 !== undefined ? newMed.qty1 : old.qty1,
            img: !isPlaceholderOrGenericImage(old.img) ? old.img : newMed.img
          };
        } else {
          // Add as a distinct new medicine
          updatedList.push(newMed);
          const newIdx = updatedList.length - 1;
          if (newB && newB.length >= 5) barcodeIndex.set(newB, newIdx);
          if (newMed.code) codeIndex.set(newMed.code, newIdx);
          if (newMed.name) exactNameIndex.set(norm(newMed.name), newIdx);
        }
      });
    }

    // Auto-route all imported medicines into their exact departments & categories immediately
    const { updatedMedicines: classifiedList } = autoClassifyInventoryList(updatedList);
    updatedList = classifiedList;

    onUpdateMedicines(updatedList);
    saveLocalInventory(updatedList);

    // Sync ALL imported medicines in chunks of 100 in background
    bulkUpsertMedicinesRemote(importedMeds).catch((err) => {
      console.warn('Background bulk sync warning:', err);
    });

    setStatusMessage(`تم استيراد ${importedMeds.length} صنف وتوجيههم لأقسامهم تلقائياً! إجمالي المخزون الآن: ${updatedList.length} صنف ✅`);
    setTimeout(() => setStatusMessage(''), 7000);

    if (autoFillActive) {
      await runAutoFillActiveForList(updatedList, autoAssignImages);
    } else if (autoAssignImages) {
      const imgResult = await batchAssignMedicineImages(updatedList, undefined, true);
      const { updatedMedicines: finalList } = autoClassifyInventoryList(imgResult.updatedMeds);
      onUpdateMedicines(finalList);
      saveLocalInventory(finalList);
      setStatusMessage(`تم استيراد ${importedMeds.length} صنف وتوجيه الأقسام وتعيين الصور التلقائية بنجاح! 🖼️✅`);
      setTimeout(() => setStatusMessage(''), 6000);
    }
  };

  const handleExportExcel = () => {
    if (medicines.length === 0) {
      alert('لا توجد أصناف في المخزون للتصدير حالياً.');
      return;
    }

    const rows = medicines.map((m) => ({
      'كود الصنف': m.code || '',
      'الباركود': m.barcode || '',
      'اسم الدواء': m.nameAr || m.name || '',
      'الاسم الإنجليزي': m.nameEn || '',
      'المادة الفعالة': m.active || '',
      'الكمية (علبة)': m.qty1 ?? m.qty ?? 0,
      'سعر الجمهور': m.price1 || m.price || 0,
      'سعر الشريط': m.stripPrice || m.price2 || 0,
      'الشركة المصنعة': m.manufacturer || '',
      'رابط الصورة': m.img || ''
    }));

    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'مخزون_الصيدلية');
    XLSX.writeFile(wb, `مخزون_صيدلية_هبه_${medicines.length}_صنف.xlsx`);
    setStatusMessage(`تم تصدير ${medicines.length} صنف إلى ملف إكسيل بنجاح 📥✅`);
    setTimeout(() => setStatusMessage(''), 4000);
  };

  const handleSaveDetailedMedicine = (updated: Medicine) => {
    const newList = medicines.map((m) => (m.id === updated.id ? updated : m));
    onUpdateMedicines(newList);
    saveLocalInventory(newList);
    updateMedicineRemote(updated);

    // Clear any pending row draft for this item
    setEditedRows((prev) => {
      const copy = { ...prev };
      delete copy[String(updated.id)];
      return copy;
    });

    const catBadge = getCategoryBadgeInfo(getMedicineCategory(updated));
    const deptName =
      getMedicineDepartment(updated) === 'mens'
        ? 'صحة وحيوية الرجل'
        : getMedicineDepartment(updated) === 'cosmetics'
        ? 'قسم المستحضرات'
        : 'قسم الأدوية';
    setStatusMessage(`تم تحديث "${updated.name}" وتوجيهه إلى (${deptName} / ${catBadge.label}) ونشره للعملاء ✅`);
    setTimeout(() => setStatusMessage(''), 5000);
  };

  const handleAutoClassifyAll = () => {
    const { updatedMedicines, changedCount } = autoClassifyInventoryList(medicines);
    onUpdateMedicines(updatedMedicines);
    saveLocalInventory(updatedMedicines);
    if (changedCount > 0) {
      setStatusMessage(`تم تصنيف وتوجيه ${changedCount} صنف تلقائياً إلى أقسامها الصحيحة (شراب، مضادات حيوية، مستحضرات...) ✅`);
    } else {
      setStatusMessage('جميع الأصناف موجهة بالفعل إلى أقسامها الصحيحة! ✅');
    }
    setTimeout(() => setStatusMessage(''), 5000);
  };

  const handleSendWhatsAppShortages = () => {
    if (shortages.length === 0) {
      alert('لا توجد أصناف ناقصة أو أقل من حد التنبيه حالياً!');
      return;
    }

    let text = `*قائمة نواقص صيدلية د. هبه الشواربي*\n`;
    text += `التاريخ: ${new Date().toLocaleDateString('ar-EG')}\n`;
    text += `حد التنبيه: ${lowStockThreshold} أو أقل\n\n`;

    shortages.forEach((m, idx) => {
      const q1 = m.qty1 || 0;
      const u1 = m.unit1 || 'علبة';
      const q2 = m.qty2 || 0;
      const u2 = m.unit2 || 'شريط';
      text += `${idx + 1}. *${m.name}* (المتبقي: ${q1} ${u1}${q2 > 0 ? ` + ${q2} ${u2}` : ''})\n`;
    });

    const url = `https://wa.me/?text=${encodeURIComponent(text)}`;
    window.open(url, '_blank');
  };

  // Count medicines without active ingredients
  const missingActiveCount = medicines.filter(
    (m) => (!m.active || !m.active.trim()) && ((m.nameAr || m.name || '').replace(/[0-9.\s\-_/]/g, '').length >= 2)
  ).length;

  const runAutoFillActiveForList = async (sourceList: Medicine[], alsoAssignImages = true): Promise<Medicine[]> => {
    const missingMeds = sourceList.filter(
      (m) => (!m.active || !m.active.trim()) && ((m.nameAr || m.name || '').replace(/[0-9.\s\-_/]/g, '').length >= 2)
    );

    if (missingMeds.length === 0) {
      const { updatedMedicines: preClassified } = autoClassifyInventoryList(sourceList);
      if (alsoAssignImages) {
        const imgRes = await batchAssignMedicineImages(preClassified, undefined, true);
        onUpdateMedicines(imgRes.updatedMeds);
        saveLocalInventory(imgRes.updatedMeds);
        return imgRes.updatedMeds;
      }
      onUpdateMedicines(preClassified);
      saveLocalInventory(preClassified);
      return preClassified;
    }

    setIsAutoFillingActive(true);
    setAutoFillProgress({ current: 0, total: missingMeds.length });

    let currentList = [...sourceList];
    const validCategorySet = new Set(STORE_CATEGORIES.map((c) => c.id));

    try {
      const BATCH_SIZE = 80;
      let updatedTotal = 0;
      const modifiedMeds: Medicine[] = [];

      for (let i = 0; i < missingMeds.length; i += BATCH_SIZE) {
        const batch = missingMeds.slice(i, i + BATCH_SIZE);
        let results: { id: string; active: string; form?: string; category?: string; nameEn?: string }[] = [];

        for (let attempt = 0; attempt < 2; attempt++) {
          try {
            results = await fillActiveIngredientsBatch(batch);
            if (results.length > 0) break;
          } catch (err) {
            if (attempt === 1) throw err;
            await new Promise((r) => setTimeout(r, 1500));
          }
        }

        if (Array.isArray(results) && results.length > 0) {
          const map = new Map(results.map((r) => [String(r.id), r]));

          currentList = currentList.map((med) => {
            const found = map.get(String(med.id));
            if (found && found.active && found.active.trim()) {
              const enriched: Medicine = {
                ...med,
                active: found.active.trim(),
                dose: med.dose || found.form?.trim() || undefined,
                nameEn: med.nameEn || found.nameEn?.trim() || ''
              };
              const smart = detectSmartDepartmentAndCategory(enriched);
              const aiCat = found.category && validCategorySet.has(found.category) ? found.category : '';
              const isGenericSmart =
                smart.category === 'other_meds' ||
                smart.category === 'all_cosmetics' ||
                smart.category === 'all_mens';
              const finalCategory = !isGenericSmart ? smart.category : aiCat || smart.category;
              const finalDepartment = !isGenericSmart
                ? smart.department
                : aiCat
                ? getMedicineDepartment({ ...enriched, category: aiCat })
                : smart.department;

              const updatedMed: Medicine = {
                ...enriched,
                department: finalDepartment,
                category: finalCategory,
                img:
                  alsoAssignImages && (!med.img || isPlaceholderOrGenericImage(med.img))
                    ? getMedicineImageUrl(enriched, true)
                    : med.img
              };
              modifiedMeds.push(updatedMed);
              updatedTotal++;
              return updatedMed;
            }
            return med;
          });

          onUpdateMedicines(currentList);
          saveLocalInventory(currentList);
        }

        setAutoFillProgress({
          current: Math.min(i + BATCH_SIZE, missingMeds.length),
          total: missingMeds.length
        });

        if (i + BATCH_SIZE < missingMeds.length) {
          await new Promise((r) => setTimeout(r, 250));
        }
      }

      const { updatedMedicines: finalClassified } = autoClassifyInventoryList(currentList);
      currentList = finalClassified;
      onUpdateMedicines(currentList);
      saveLocalInventory(currentList);

      if (modifiedMeds.length > 0) {
        bulkUpsertMedicinesRemote(modifiedMeds).catch((err) => {
          console.warn('Bulk sync after active fill warning:', err);
        });
      }

      setStatusMessage(`تم بنجاح إدخال المواد الفعالة وتوجيه الأقسام وتعيين الصور لـ ${updatedTotal} صنف بالذكاء الاصطناعي وحفظها! ✨💊🖼️`);
      setTimeout(() => setStatusMessage(''), 7000);
      return currentList;
    } catch (err: any) {
      console.error('Error auto-filling active ingredients:', err);
      setStatusMessage(`تنبيه: ${err?.message || 'حدث خطأ أثناء الاتصال بخدمة الذكاء الاصطناعي.'}`);
      setTimeout(() => setStatusMessage(''), 8000);
      return currentList;
    } finally {
      setIsAutoFillingActive(false);
      setAutoFillProgress(null);
    }
  };

  const handleAutoFillActiveIngredients = async () => {
    const missingMeds = medicines.filter(
      (m) => (!m.active || !m.active.trim()) && ((m.nameAr || m.name || '').replace(/[0-9.\s\-_/]/g, '').length >= 2)
    );

    if (missingMeds.length === 0) {
      alert('جميع الأدوية المسجلة في المخزون تحتوي على مادتها الفعالة بالفعل! ✅');
      return;
    }

    if (
      !window.confirm(
        `تم العثور على ${missingMeds.length} دواء لا يحتوي على مادة فعالة.\n\nهل تريد استخراج وإدخال المواد الفعالة العلمية لها تلقائياً باستخدام الذكاء الاصطناعي الصيدلاني؟`
      )
    ) {
      return;
    }

    await runAutoFillActiveForList(medicines);
  };

  const handleSyncCloud = async () => {
    setIsSyncingCloud(true);
    setStatusMessage('جاري مزامنة وسحب جميع الأدوية والمواد الفعالة من قاعدة البيانات السحابية... 🔄');
    try {
      const freshMeds = await forceReloadRemoteInventory();
      onUpdateMedicines(freshMeds);
      setStatusMessage(`تمت المزامنة بنجاح! تم تحميل ${freshMeds.length} صنف بجميع المواد الفعالة المحدثة من السحابة ✅`);
      setTimeout(() => setStatusMessage(''), 5000);
    } catch (err: any) {
      console.error('Cloud sync error:', err);
      setStatusMessage('حدث خطأ أثناء المزامنة: ' + (err.message || ''));
    } finally {
      setIsSyncingCloud(false);
    }
  };

  const handleAutoAssignImages = async () => {
    setIsAutoAssigningImages(true);
    setStatusMessage('جاري البحث والربط التلقائي للصور الصيدلانية عالية الجودة لجميع الأدوية وحفظها... 🖼️✨');
    try {
      const result = await batchAssignMedicineImages(medicines, (current, total) => {
        setImageAssignProgress({ current, total });
      });
      onUpdateMedicines(result.updatedMeds);
      setStatusMessage(`تم بنجاح ربط وحفظ صور صيدلانية احترافية لـ ${result.updatedCount} دواء في قاعدة البيانات السحابية! 🖼️✅`);
      setTimeout(() => setStatusMessage(''), 6000);
    } catch (err: any) {
      console.error('Failed to assign medicine images:', err);
      setStatusMessage('حدث خطأ أثناء تعيين الصور: ' + (err.message || ''));
    } finally {
      setIsAutoAssigningImages(false);
      setImageAssignProgress(null);
    }
  };

  const handleOneClickFullAutoSetup = async () => {
    if (isRunningFullSetup || isAutoFillingActive || isAutoAssigningImages) return;
    setIsRunningFullSetup(true);
    setStatusMessage('جاري تجهيز وتنظيم المخزون بالكامل (المواد الفعالة + الأقسام + الصور + السحابة)... ⚡');

    try {
      // 1. Classify existing items immediately
      const { updatedMedicines: preClassified } = autoClassifyInventoryList(medicines);
      onUpdateMedicines(preClassified);
      saveLocalInventory(preClassified);

      // 2. Fill missing active ingredients, dosage forms & AI categories
      const afterAiList = await runAutoFillActiveForList(preClassified, true);

      // 3. Assign accurate pharmaceutical images across the entire inventory and sync remotely
      setIsAutoAssigningImages(true);
      const imgResult = await batchAssignMedicineImages(
        afterAiList,
        (current, total) => setImageAssignProgress({ current, total }),
        true
      );
      const { updatedMedicines: finalClassified } = autoClassifyInventoryList(imgResult.updatedMeds);
      onUpdateMedicines(finalClassified);
      saveLocalInventory(finalClassified);

      setStatusMessage(
        `تم تجهيز وتنظيم كل المخزون (${finalClassified.length} صنف: المواد الفعالة + الأقسام + الصور + المزامنة السحابية) بضغطة واحدة! ⚡✅`
      );
      setTimeout(() => setStatusMessage(''), 8000);
    } catch (err: any) {
      console.error('One-click full setup error:', err);
      setStatusMessage(`تنبيه: ${err?.message || 'حدث خطأ أثناء التجهيز التلقائي.'}`);
      setTimeout(() => setStatusMessage(''), 7000);
    } finally {
      setIsAutoAssigningImages(false);
      setImageAssignProgress(null);
      setIsRunningFullSetup(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Progress banner for active ingredients auto-fill */}
      {isAutoFillingActive && autoFillProgress && (
        <div className="bg-gradient-to-r from-indigo-900 to-purple-900 text-white p-4 rounded-2xl shadow-xl flex items-center justify-between gap-4 border border-indigo-500 animate-pulse">
          <div className="flex items-center gap-3">
            <Sparkles className="w-6 h-6 text-yellow-300 animate-spin" />
            <div>
              <div className="font-black text-sm sm:text-base">
                جاري توليد وإدخال المواد الفعالة بالذكاء الاصطناعي...
              </div>
              <div className="text-xs text-indigo-200">
                تمت معالجة {autoFillProgress.current} من أصل {autoFillProgress.total} دواء بدقة صيدلانية
              </div>
            </div>
          </div>
          <div className="text-sm font-black bg-white/20 px-3 py-1.5 rounded-xl">
            {Math.round((autoFillProgress.current / autoFillProgress.total) * 100)}%
          </div>
        </div>
      )}

      {/* Progress banner for medicine image auto-assign */}
      {isAutoAssigningImages && imageAssignProgress && (
        <div className="bg-gradient-to-r from-sky-900 to-blue-900 text-white p-4 rounded-2xl shadow-xl flex items-center justify-between gap-4 border border-sky-500 animate-pulse">
          <div className="flex items-center gap-3">
            <ImageIcon className="w-6 h-6 text-sky-300 animate-spin" />
            <div>
              <div className="font-black text-sm sm:text-base">
                جاري فحص وربط صور الأدوية والمستحضرات تلقائياً...
              </div>
              <div className="text-xs text-sky-200">
                تم ربط وتحديث {imageAssignProgress.current} من أصل {imageAssignProgress.total} صنف بصور صيدلانية واقعية
              </div>
            </div>
          </div>
          <div className="text-sm font-black bg-white/20 px-3 py-1.5 rounded-xl">
            {Math.round((imageAssignProgress.current / imageAssignProgress.total) * 100)}%
          </div>
        </div>
      )}

      {/* Duplicate items warning and quick deduplication banner */}
      {duplicateCount > 0 && !isReadOnly && (
        <div className="bg-gradient-to-r from-amber-500 via-orange-500 to-red-500 text-white p-4 sm:p-5 rounded-2xl shadow-xl flex items-center justify-between gap-4 flex-wrap border-2 border-amber-300 animate-pulse">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-white/20 backdrop-blur-md flex items-center justify-center font-black flex-shrink-0 border border-white/30">
              <Layers className="w-6 h-6 text-yellow-200" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-black text-sm sm:text-base">
                  ⚠️ تنبيه: تم كشف وجود {duplicateCount} صنف مكرر ({duplicateGroups.length} مجموعة تطابق) في مخزون الصيدلية!
                </span>
                <span className="bg-white text-red-700 text-[10px] font-black px-2 py-0.5 rounded-full shadow-2xs">
                  مطلوب فحص 🧹
                </span>
              </div>
              <p className="text-xs text-amber-100 mt-1">
                يمكنك الآن فحص تفاصيل المكررات وحذفها مع دمج كميات المخزون تلقائياً بضغطة زر واحدة لحماية كميات الصيدلية.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setShowDeduplicateModal(true)}
            className="bg-amber-300 hover:bg-amber-200 text-gray-950 font-black text-xs sm:text-sm px-5 py-2.5 rounded-xl shadow-lg transition-transform active:scale-95 cursor-pointer flex items-center gap-2 border-2 border-amber-100 flex-shrink-0"
          >
            <Trash2 className="w-4 h-4 text-rose-700" />
            <span>فحص وحذف المكررات الآن ({duplicateCount}) 🧹</span>
          </button>
        </div>
      )}

      {/* Title & Introduction */}
      <div className="bg-white border border-[#e0ebf8] rounded-3xl p-6 sm:p-8 shadow-[0_8px_24px_rgba(7,85,184,0.06)]">
        <div className="flex items-center justify-between flex-wrap gap-4 pb-4 border-b border-gray-100">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[#0755b8] text-white flex items-center justify-center font-bold">
              <Package className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-xl sm:text-2xl font-black text-[#0755b8]">
                📦 إدارة مخزون الصيدلية
              </h2>
              <p className="text-xs sm:text-sm text-[#47658a]">
                تعديل مباشر على الأسعار والكميات والوحدات مع تنبيه النواقص ودعم قارئ الباركود.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {/* Dedicated Quick Bulk Images & Active Ingredients Page Button */}
            {onOpenBulkImagesActive && (
              <button
                type="button"
                onClick={onOpenBulkImagesActive}
                className="flex items-center gap-2 px-4 py-2.5 rounded-xl font-black text-xs sm:text-sm shadow-md transition-all cursor-pointer active:scale-95 bg-[#0755b8] hover:bg-[#06479b] text-white whitespace-nowrap shrink-0 border-2 border-[#60a5fa]"
                style={{ backgroundColor: '#0755b8', color: '#ffffff' }}
                title="فتح صفحة مستقلة لعرض كل الأدوية وبجانبها رابط الصورة والمادة الفعالة وزرار الحفظ"
              >
                <ImageIcon className="w-4 h-4" />
                <span>صفحة روابط الصور والمادة الفعالة 🖼️</span>
              </button>
            )}

            {/* Cloud Sync Button (Always Available) */}
            <button
              type="button"
              onClick={handleSyncCloud}
              disabled={isSyncingCloud}
              className="flex items-center gap-1.5 bg-[#0284c7] hover:bg-[#0369a1] text-white px-3.5 py-2.5 rounded-xl font-bold text-xs sm:text-sm transition-all cursor-pointer disabled:opacity-50 active:scale-95 shadow-sm"
              style={{ backgroundColor: '#0284c7', color: '#ffffff' }}
              title="سحب وتحديث جميع بيانات الأدوية والمواد الفعالة من قاعدة البيانات السحابية"
            >
              <RefreshCw className={`w-4 h-4 text-white ${isSyncingCloud ? 'animate-spin' : ''}`} />
              <span>{isSyncingCloud ? 'جاري التحديث...' : 'مزامنة السحابة 🔄'}</span>
            </button>

            {!isReadOnly ? (
              <>
                {/* One-Click Full Inventory Setup Master Button */}
                <button
                  type="button"
                  onClick={handleOneClickFullAutoSetup}
                  disabled={isRunningFullSetup || isAutoFillingActive || isAutoAssigningImages}
                  className="flex items-center gap-2 px-4 py-2.5 rounded-xl font-black text-xs sm:text-sm shadow-lg transition-all cursor-pointer active:scale-95 border-2 border-[#fde047] text-white whitespace-nowrap shrink-0 disabled:opacity-60"
                  style={{
                    backgroundColor: '#0f766e',
                    backgroundImage: 'linear-gradient(135deg, #059669 0%, #0284c7 55%, #4f46e5 100%)',
                    color: '#ffffff'
                  }}
                  title="إكمال المواد الفعالة + ربط الصور + توجيه الأقسام + المزامنة السحابية بضغطة واحدة"
                >
                  <Zap className={`w-4 h-4 text-[#fde047] ${isRunningFullSetup ? 'animate-spin' : ''}`} />
                  <span>
                    {isRunningFullSetup
                      ? 'جاري تجهيز وتنظيم كل المخزون...'
                      : 'تجهيز وتنظيم كل المخزون بضغطة واحدة ⚡'}
                  </span>
                </button>

                {/* Auto Classify & Route All Items Button */}
                <button
                  type="button"
                  onClick={handleAutoClassifyAll}
                  className="flex items-center gap-2 px-4 py-2.5 rounded-xl font-bold text-xs sm:text-sm shadow-sm transition-all cursor-pointer active:scale-95 bg-[#0d9488] hover:bg-[#0f766e] text-white whitespace-nowrap shrink-0"
                  style={{ backgroundColor: '#0d9488', color: '#ffffff' }}
                  title="توجيه جميع الأدوية تلقائياً لأقسامها الصحيحة (مثل أدوية شراب، مضادات حيوية، مستحضرات...)"
                >
                  <Layers className="w-4 h-4 text-white" />
                  <span>توجيه الأقسام تلقائياً</span>
                </button>

                {/* AI Active Ingredients Generator Button */}
                <button
                  type="button"
                  onClick={handleAutoFillActiveIngredients}
                  disabled={isAutoFillingActive}
                  className="flex items-center gap-2 px-4 py-2.5 rounded-xl font-black text-xs sm:text-sm shadow-md transition-all cursor-pointer active:scale-95 border-2 border-[#818cf8] text-white disabled:opacity-50"
                  style={{
                    backgroundColor: '#4f46e5',
                    backgroundImage: 'linear-gradient(135deg, #4f46e5 0%, #9333ea 100%)',
                    color: '#ffffff'
                  }}
                  title="توليد واستخراج المادة الفعالة العلمية بالذكاء الاصطناعي للأدوية التي لا تحتوي على مادة فعالة"
                >
                  <Sparkles className="w-5 h-5 text-[#fde047] animate-pulse" />
                  <span>
                    {isAutoFillingActive
                      ? 'جاري المعالجة...'
                      : missingActiveCount > 0
                      ? `ملء المواد الفعالة بالذكاء الاصطناعي ✨ (${missingActiveCount})`
                      : 'المواد الفعالة مكتملة ✨'}
                  </span>
                </button>

                {/* Auto Assign Medicine Images Button */}
                <button
                  type="button"
                  onClick={() => setShowAutoAssignImagesModal(true)}
                  className="flex items-center gap-2 px-4 py-2.5 rounded-xl font-black text-xs sm:text-sm shadow-md transition-all cursor-pointer active:scale-95 border-2 border-[#38bdf8] text-white hover:brightness-110"
                  style={{
                    backgroundColor: '#0284c7',
                    backgroundImage: 'linear-gradient(135deg, #0284c7 0%, #2563eb 50%, #4f46e5 100%)',
                    color: '#ffffff'
                  }}
                  title="فتح أداة البحث والربط الذكي لصور الأدوية والمستحضرات وتثبيتها"
                >
                  <ImageIcon className="w-5 h-5 text-[#bae6fd]" />
                  <span>ربط صور الأصناف تلقائياً 🖼️✨</span>
                </button>

                {/* Deduplicate Button */}
                <button
                  type="button"
                  onClick={() => setShowDeduplicateModal(true)}
                  className={`flex items-center gap-2 px-4 py-2.5 rounded-xl font-black text-xs sm:text-sm shadow-md transition-all cursor-pointer active:scale-95 border-2 text-white ${
                    duplicateCount > 0 ? 'border-[#fbbf24] animate-pulse' : 'border-[#a855f7]'
                  }`}
                  style={
                    duplicateCount > 0
                      ? {
                          backgroundColor: '#d97706',
                          backgroundImage: 'linear-gradient(135deg, #d97706 0%, #ea580c 50%, #dc2626 100%)',
                          color: '#ffffff'
                        }
                      : {
                          backgroundColor: '#9333ea',
                          color: '#ffffff'
                        }
                  }
                  title="كشف الأصناف المكررة بالاسم أو الباركود وحذفها ودمج كمياتها"
                >
                  <Layers className="w-5 h-5 text-white" />
                  <span>
                    {duplicateCount > 0
                      ? `حذف المكررات (${duplicateCount}) 🧹`
                      : 'فحص المكررات 🔍'}
                  </span>
                </button>

                {/* Super Prominent Excel Button */}
                <button
                  type="button"
                  onClick={() => setShowExcelModal(true)}
                  className="flex items-center gap-2 px-4 py-2.5 rounded-xl font-black text-xs sm:text-sm shadow-md transition-all cursor-pointer active:scale-95 border-2 border-[#34d399]"
                  style={{
                    backgroundColor: '#059669',
                    backgroundImage: 'linear-gradient(135deg, #059669 0%, #047857 100%)',
                    color: '#ffffff'
                  }}
                  title="استيراد مخزون الأدوية من شيت إكسيل (Excel / CSV)"
                >
                  <FileSpreadsheet className="w-5 h-5 text-[#fcd34d]" />
                  <span>استيراد من Excel 📊</span>
                </button>

                {/* Export to Excel Button */}
                <button
                  type="button"
                  onClick={handleExportExcel}
                  className="flex items-center gap-2 px-4 py-2.5 rounded-xl font-black text-xs sm:text-sm shadow-sm transition-all cursor-pointer active:scale-95 bg-[#0f766e] hover:bg-[#115e59] text-white"
                  style={{ backgroundColor: '#0f766e', color: '#ffffff' }}
                  title="تحميل شيت إكسيل بجميع الأصناف والمواد الفعالة الحالية"
                >
                  <Download className="w-4 h-4 text-[#99f6e4]" />
                  <span>تصدير Excel 📥</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowAddBox(!showAddBox)}
                  className="flex items-center gap-1.5 bg-[#1f9d72] hover:bg-[#187d5b] text-white px-4 py-2.5 rounded-xl font-bold text-xs sm:text-sm shadow-md transition-all cursor-pointer"
                  style={{ backgroundColor: '#1f9d72', color: '#ffffff' }}
                >
                  <Plus className="w-4 h-4" />
                  <span>إضافة صنف جديد</span>
                </button>
                {outOfStockItems.length > 0 && (
                  <button
                    type="button"
                    onClick={handleDeleteAllOutOfStock}
                    className="flex items-center gap-1.5 bg-[#e11d48] hover:bg-[#be123c] text-white px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer shadow-sm"
                    style={{ backgroundColor: '#e11d48', color: '#ffffff' }}
                    title="حذف جميع الأصناف غير المتوفرة (الكمية 0)"
                  >
                    <Trash2 className="w-4 h-4 text-white" />
                    <span>حذف غير المتوفر ({outOfStockItems.length})</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleResetToDefault}
                  className="flex items-center gap-1.5 bg-[#334155] hover:bg-[#1e293b] text-white px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer shadow-sm"
                  style={{ backgroundColor: '#334155', color: '#ffffff' }}
                  title="استعادة البيانات الأصلية"
                >
                  <RefreshCw className="w-4 h-4" />
                  <span className="hidden sm:inline">إرجاع الأصل</span>
                </button>
              </>
            ) : (
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs bg-amber-50 text-amber-800 border border-amber-200 px-3 py-2 rounded-xl font-bold flex items-center gap-1.5">
                  <span>🔒</span>
                  <span>وضع الصيدلي (استعراض فقط - الإضافة والحذف والتعديل لصاحب الصيدلية)</span>
                </span>
                {onSwitchToOwner && (
                  <button
                    type="button"
                    onClick={onSwitchToOwner}
                    className="bg-[#0755b8] hover:bg-[#06479b] text-white text-xs font-bold px-3 py-2 rounded-xl transition-all shadow-xs cursor-pointer"
                  >
                    👑 دخول صاحب الصيدلية
                  </button>
                )}
              </div>
            )}
            {onPreviewCustomerStore && (
              <button
                type="button"
                onClick={onPreviewCustomerStore}
                className="flex items-center gap-1.5 bg-[#4f46e5] hover:bg-[#4338ca] text-white px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer shadow-sm"
                style={{ backgroundColor: '#4f46e5', color: '#ffffff' }}
                title="معاينة ظهور الأدوية في واجهة العملاء"
              >
                <Eye className="w-4 h-4" />
                <span>معاينة واجهة العميل</span>
              </button>
            )}
          </div>
        </div>

        {/* Dedicated Prominent Quick Banner for Images & Active Ingredients Standalone Page */}
        {onOpenBulkImagesActive && (
          <div
            onClick={onOpenBulkImagesActive}
            className="mt-4 p-4 sm:p-5 rounded-2xl border-2 border-[#38bdf8] text-white shadow-lg flex items-center justify-between gap-4 flex-wrap cursor-pointer hover:brightness-105 transition-all"
            style={{
              backgroundColor: '#0755b8',
              backgroundImage: 'linear-gradient(135deg, #0755b8 0%, #0284c7 55%, #1d4ed8 100%)',
              color: '#ffffff'
            }}
            role="button"
            tabIndex={0}
          >
            <div className="flex items-center gap-3.5">
              <div className="w-12 h-12 rounded-2xl bg-white text-[#0755b8] flex items-center justify-center shadow-md flex-shrink-0">
                <ImageIcon className="w-7 h-7 text-[#0755b8]" />
              </div>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-sm sm:text-base font-black tracking-wide">
                    🖼️ صفحة الإدخال السريع لروابط الصور والمادة الفعالة لجميع الأدوية
                  </span>
                  <span className="bg-[#fbbf24] text-[#030712] text-[10px] font-black px-2.5 py-0.5 rounded-full shadow-xs">
                    صفحة مستقلة
                  </span>
                </div>
                <p className="text-xs text-[#e0f2fe] mt-1">
                  اضغط هنا لفتح كل الأصناف في قائمة واحدة وبجانب كل صنف خانة رابط الصورة وخانة المادة الفعالة وزرار الحفظ مباشرة.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onOpenBulkImagesActive();
              }}
              className="bg-[#fbbf24] hover:bg-[#fcd34d] text-[#030712] font-black text-xs sm:text-sm px-5 py-2.5 rounded-xl shadow-md transition-transform active:scale-95 flex items-center gap-2 flex-shrink-0 border-2 border-[#fde68a] cursor-pointer"
              style={{ backgroundColor: '#fbbf24', color: '#030712' }}
            >
              <ImageIcon className="w-4 h-4 text-[#030712]" />
              <span>فتح صفحة روابط الصور والمادة الفعالة ←</span>
            </button>
          </div>
        )}

        {/* Prominent Excel Import Hero Banner - Only for Owner */}
        {!isReadOnly && (
          <div
            onClick={() => setShowExcelModal(true)}
            className="mt-4 p-4 sm:p-5 rounded-2xl border-2 border-[#34d399] text-white shadow-lg flex items-center justify-between gap-4 flex-wrap cursor-pointer hover:shadow-xl hover:brightness-105 transition-all group"
            style={{
              backgroundColor: '#059669',
              backgroundImage: 'linear-gradient(135deg, #059669 0%, #047857 50%, #0f766e 100%)',
              color: '#ffffff'
            }}
            role="button"
            tabIndex={0}
          >
            <div className="flex items-center gap-3.5">
              <div className="w-12 h-12 rounded-2xl bg-white text-[#047857] flex items-center justify-center shadow-md flex-shrink-0 group-hover:scale-110 transition-transform">
                <FileSpreadsheet className="w-7 h-7 text-[#059669]" />
              </div>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-sm sm:text-base font-black tracking-wide">
                    📊 استيراد ورفع شيت إكسيل (Excel) لمخزون الصيدلية
                  </span>
                  <span className="bg-[#fbbf24] text-[#111827] text-[10px] font-black px-2 py-0.5 rounded-full shadow-xs">
                    جديد ⚡
                  </span>
                </div>
                <p className="text-xs text-[#d1fae5] mt-1">
                  اضغط هنا لرفع ملف الإكسيل بجميع الأدوية والأسعار والكميات دفعة واحدة في ثوانٍ!
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setShowExcelModal(true);
              }}
              className="bg-[#fbbf24] hover:bg-[#fcd34d] text-[#030712] font-black text-xs sm:text-sm px-5 py-2.5 rounded-xl shadow-md transition-transform active:scale-95 flex items-center gap-2 flex-shrink-0 border-2 border-[#fde68a] cursor-pointer"
              style={{ backgroundColor: '#fbbf24', color: '#030712' }}
            >
              <Upload className="w-4 h-4 text-[#030712]" />
              <span>اضغط هنا لرفع ملف الإكسيل 📁</span>
            </button>
          </div>
        )}

        {/* Barcode Scanner row */}
        <div className="mt-4 p-3.5 bg-[#f6fafe] border border-[#dcecff] rounded-2xl flex items-center gap-3 flex-wrap">
          <div className="flex-1 min-w-[240px] flex items-center gap-2 bg-white border border-gray-200 rounded-xl px-3 py-2 shadow-2xs">
            <Barcode className="w-5 h-5 text-gray-400" />
            <input
              type="text"
              value={barcodeInput}
              onChange={(e) => setBarcodeInput(e.target.value)}
              placeholder="📷 امسح أو اكتب الباركود الدولي هنا..."
              className="w-full bg-transparent border-none outline-none text-xs sm:text-sm"
              dir="ltr"
            />
          </div>
          <span className="text-xs text-gray-500 font-medium">
            يدعم أجهزة الباركود USB والمسح السريع تلقائياً.
          </span>
        </div>

        {/* Search & Stock Filter Toolbar */}
        <div className="mt-4 flex items-center justify-between gap-3 flex-wrap">
          <div className="flex-1 min-w-[240px] flex items-center gap-2 bg-[#f4f7fc] border border-gray-200 rounded-xl px-3 py-2">
            <Search className="w-4 h-4 text-gray-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="ابحث بالاسم، المادة الفعالة، الكود، الشركة..."
              className="w-full bg-transparent border-none outline-none text-xs sm:text-sm"
            />
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {/* Department Filter Pills */}
            <div className="flex items-center gap-1.5 bg-[#dbeafe] p-1 rounded-xl text-xs font-bold border border-[#bfdbfe] flex-wrap">
              <button
                type="button"
                onClick={() => setDeptFilter('all')}
                className={`px-2.5 sm:px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                  deptFilter === 'all' ? 'bg-[#0755b8] text-white shadow-sm' : 'bg-[#e6f0ff] text-[#0b3b75] border border-[#93c5fd] hover:bg-[#0755b8] hover:text-white'
                }`}
              >
                🌟 كل الأقسام
              </button>
              <button
                type="button"
                onClick={() => setDeptFilter('medicines')}
                className={`px-2.5 sm:px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                  deptFilter === 'medicines' ? 'bg-[#0755b8] text-white shadow-sm' : 'bg-[#e6f0ff] text-[#0b3b75] border border-[#93c5fd] hover:bg-[#0755b8] hover:text-white'
                }`}
              >
                💊 قسم الأدوية
              </button>
              <button
                type="button"
                onClick={() => setDeptFilter('cosmetics')}
                className={`px-2.5 sm:px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                  deptFilter === 'cosmetics' ? 'bg-[#db2777] text-white shadow-sm' : 'bg-[#fce7f3] text-[#831843] border border-[#f9a8d4] hover:bg-[#db2777] hover:text-white'
                }`}
              >
                🧴 قسم المستحضرات
              </button>
              <button
                type="button"
                onClick={() => setDeptFilter('mens')}
                className={`px-2.5 sm:px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                  deptFilter === 'mens' ? 'bg-[#1e3a8a] text-white shadow-sm' : 'bg-[#e0e7ff] text-[#312e81] border border-[#a5b4fc] hover:bg-[#1e3a8a] hover:text-white'
                }`}
              >
                ⚡ صحة وحيوية الرجل
              </button>
            </div>

            <div className="flex items-center gap-1.5 bg-[#e2e8f0] p-1 rounded-xl text-xs font-bold">
              <button
                type="button"
                onClick={() => setStockFilter('all')}
                className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                  stockFilter === 'all' ? 'bg-[#0755b8] text-white shadow-sm' : 'bg-[#475569] text-white hover:bg-[#334155]'
                }`}
              >
                الكل
              </button>
              <button
                type="button"
                onClick={() => setStockFilter('instock')}
                className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                  stockFilter === 'instock' ? 'bg-[#16845d] text-white shadow-sm' : 'bg-[#d1fae5] text-[#064e3b] border border-[#6ee7b7] hover:bg-[#16845d] hover:text-white'
                }`}
              >
                ✅ المتوفر فقط
              </button>
              <button
                type="button"
                onClick={() => setStockFilter('outstock')}
                className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                  stockFilter === 'outstock' ? 'bg-[#b42318] text-white shadow-sm' : 'bg-[#ffe4e6] text-[#881337] border border-[#fda4af] hover:bg-[#b42318] hover:text-white'
                }`}
              >
                ❌ المنتهي فقط
              </button>
            </div>

            {/* View Mode Toggle (Customer Storefront Cards [Default] vs Table) */}
            <div className="flex items-center gap-1 bg-[#dbeafe] p-1 rounded-xl text-xs font-bold border border-[#bfdbfe] shadow-2xs">
              <button
                type="button"
                onClick={() => setViewMode('grid')}
                className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer flex items-center gap-1.5 ${
                  viewMode === 'grid'
                    ? 'bg-[#0755b8] text-white shadow-xs font-black'
                    : 'bg-[#e6f0ff] text-[#0755b8] border border-[#93c5fd] hover:bg-[#0755b8] hover:text-white'
                }`}
                title="عرض المخزون في كروت متجر مطابقة تماماً لواجهة العميل مع تعديل مباشر للصورة والاسم"
              >
                <LayoutGrid className="w-3.5 h-3.5" />
                <span>🛍️ واجهة كروت المتجر (الافتراضية)</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('table')}
                className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer flex items-center gap-1.5 ${
                  viewMode === 'table'
                    ? 'bg-[#0755b8] text-white shadow-xs font-black'
                    : 'bg-[#e6f0ff] text-[#0755b8] border border-blue-300 hover:bg-[#0755b8] hover:text-white'
                }`}
                title="التبديل إلى الجدول المحاسبي السريع"
              >
                <List className="w-3.5 h-3.5" />
                <span>📊 الجدول المحاسبي</span>
              </button>
            </div>
          </div>
        </div>

        {/* Stats & Shortage WhatsApp Button */}
        <div className="mt-4 pt-3 border-t border-gray-100 flex items-center justify-between gap-4 flex-wrap text-xs">
          <div className="flex items-center gap-2 flex-wrap font-bold text-gray-600">
            <span className="bg-[#f0f6ff] text-[#0755b8] px-3 py-1.5 rounded-full">
              إجمالي الأصناف: {totalItemsCount}
            </span>
            <span className="bg-emerald-50 text-emerald-800 px-3 py-1.5 rounded-full">
              المتوفر: {inStockCount}
            </span>
            <span className="bg-rose-50 text-rose-800 px-3 py-1.5 rounded-full">
              المعروض حالياً: {filteredMeds.length}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <label className="text-gray-600 font-bold flex items-center gap-1 text-xs">
              <span>حد النواقص:</span>
              <input
                type="number"
                min={0}
                value={lowStockThreshold}
                onChange={(e) => setLowStockThreshold(Number(e.target.value) || 0)}
                className="w-14 border border-gray-200 rounded-lg p-1 text-center font-bold"
              />
            </label>
            <button
              type="button"
              onClick={handleSendWhatsAppShortages}
              className="flex items-center gap-1.5 bg-[#168c4a] hover:bg-[#12723c] text-white px-3 py-1.5 rounded-xl font-bold transition-all cursor-pointer"
            >
              <Share2 className="w-3.5 h-3.5" />
              <span>📱 إرسال النواقص على WhatsApp ({shortages.length})</span>
            </button>
          </div>
        </div>

        {statusMessage && (
          <div className="mt-3 p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold rounded-xl animate-in fade-in">
            {statusMessage}
          </div>
        )}
      </div>

      {/* Add New Product Form */}
      {showAddBox && (
        <form
          onSubmit={handleAddNewProduct}
          className="bg-white border-2 border-[#1f9d72]/30 rounded-3xl p-6 shadow-md animate-in slide-in-from-top-4"
        >
          <h3 className="font-black text-lg text-[#1f9d72] mb-4 flex items-center gap-2">
            <Plus className="w-5 h-5" />
            <span>إضافة منتج جديد لمخزون الصيدلية</span>
          </h3>

          {/* Quick Excel Import Banner inside Add form */}
          <div className="mb-5 p-4 bg-emerald-50 border-2 border-dashed border-emerald-300 rounded-2xl flex items-center justify-between gap-4 flex-wrap">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center shadow-xs flex-shrink-0">
                <FileSpreadsheet className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-xs sm:text-sm font-black text-emerald-950">
                  هل لديك شيت إكسيل بجميع أدوية الصيدلية؟ 📊
                </h4>
                <p className="text-[11px] text-emerald-800">
                  بدلاً من كتابة كل دواء بمفرده، يمكنك رفع ملف Excel أو CSV بجميع الأدوية والأسعار بضغطة زر واحدة.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setShowExcelModal(true)}
              className="bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs px-4 py-2.5 rounded-xl shadow-xs transition-all cursor-pointer flex items-center gap-1.5 active:scale-95 flex-shrink-0"
            >
              <Upload className="w-4 h-4" />
              <span>اضغط هنا لرفع شيت الإكسيل 📁</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">الكود التعريفي</label>
              <input
                type="text"
                value={newCode}
                onChange={(e) => setNewCode(e.target.value)}
                placeholder="مثال: 1055"
                className="w-full border border-gray-200 rounded-xl p-2.5 text-xs outline-none focus:border-[#1f9d72]"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">الباركود الدولي</label>
              <input
                type="text"
                value={newBarcode}
                onChange={(e) => setNewBarcode(e.target.value)}
                placeholder="الباركود"
                className="w-full border border-gray-200 rounded-xl p-2.5 text-xs outline-none focus:border-[#1f9d72]"
                dir="ltr"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">اسم الصنف العربي *</label>
              <input
                type="text"
                required
                value={newNameAr}
                onChange={(e) => setNewNameAr(e.target.value)}
                placeholder="اسم الدواء"
                className="w-full border border-gray-200 rounded-xl p-2.5 text-xs outline-none focus:border-[#1f9d72]"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">الاسم بالإنجليزي</label>
              <input
                type="text"
                value={newNameEn}
                onChange={(e) => setNewNameEn(e.target.value)}
                placeholder="English Name"
                className="w-full border border-gray-200 rounded-xl p-2.5 text-xs outline-none focus:border-[#1f9d72]"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">المادة الفعالة</label>
              <input
                type="text"
                value={newActive}
                onChange={(e) => setNewActive(e.target.value)}
                placeholder="Active Ingredient"
                className="w-full border border-gray-200 rounded-xl p-2.5 text-xs outline-none focus:border-[#1f9d72]"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">دواعي الاستعمال</label>
              <input
                type="text"
                value={newDetails}
                onChange={(e) => setNewDetails(e.target.value)}
                placeholder="مثال: مسكن للآلام وخافض للحرارة"
                className="w-full border border-gray-200 rounded-xl p-2.5 text-xs outline-none focus:border-[#1f9d72]"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">سعر العلبة (ج.م)</label>
              <input
                type="number"
                step="0.01"
                min={0}
                value={newPrice}
                onChange={(e) => {
                  const val = e.target.value === '' ? '' : Number(e.target.value);
                  setNewPrice(val);
                  if (typeof val === 'number' && val > 0 && newStripPrice === '') {
                    setNewStripPrice(Number((val / 2).toFixed(2)));
                  }
                }}
                placeholder="0.00"
                className="w-full border border-gray-200 rounded-xl p-2.5 text-xs outline-none focus:border-[#1f9d72]"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">
                سعر الشريط (ج.م) <span className="text-[10px] text-gray-400 font-normal">(نصف العلبة افتراضياً)</span>
              </label>
              <input
                type="number"
                step="0.01"
                min={0}
                value={newStripPrice}
                onChange={(e) => setNewStripPrice(e.target.value === '' ? '' : Number(e.target.value))}
                placeholder={typeof newPrice === 'number' && newPrice > 0 ? (newPrice / 2).toFixed(2) : "0.00"}
                className="w-full border border-gray-200 rounded-xl p-2.5 text-xs outline-none focus:border-[#1f9d72]"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">كمية العلب (وحدة 1)</label>
                <input
                  type="number"
                  min={0}
                  value={newQty1}
                  onChange={(e) => setNewQty1(Number(e.target.value))}
                  className="w-full border border-gray-200 rounded-xl p-2.5 text-xs outline-none focus:border-[#1f9d72]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">الوحدة 1</label>
                <select
                  value={newUnit1}
                  onChange={(e) => setNewUnit1(e.target.value)}
                  className="w-full border border-gray-200 rounded-xl p-2.5 text-xs outline-none focus:border-[#1f9d72] bg-white"
                >
                  <option>علبة</option>
                  <option>عبوة</option>
                  <option>كريم</option>
                  <option>زيت</option>
                  <option>شامبو</option>
                  <option>زجاجة</option>
                  <option>أمبول</option>
                  <option>أنبوبة</option>
                  <option>شريط</option>
                  <option>كيس</option>
                  <option>قرص</option>
                </select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  كمية الأشرطة المنفصلة <span className="text-[10px] text-gray-400 font-normal">(اختياري)</span>
                </label>
                <input
                  type="number"
                  min={0}
                  value={newQty2}
                  onChange={(e) => setNewQty2(Number(e.target.value))}
                  placeholder="0"
                  className="w-full border border-gray-200 rounded-xl p-2.5 text-xs outline-none focus:border-[#1f9d72]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">الوحدة 2</label>
                <select
                  value={newUnit2}
                  onChange={(e) => setNewUnit2(e.target.value)}
                  className="w-full border border-gray-200 rounded-xl p-2.5 text-xs outline-none focus:border-[#1f9d72] bg-white"
                >
                  <option>شريط</option>
                  <option>عبوة</option>
                  <option>قطعة</option>
                  <option>قرص</option>
                  <option>كيس</option>
                  <option>أمبول</option>
                  <option>علبة</option>
                </select>
              </div>
            </div>

            {/* Dosage Form / Description Field */}
            <div className="sm:col-span-2 lg:col-span-4 bg-gray-50/80 p-3 rounded-2xl border border-gray-200">
              <label className="block text-xs font-bold text-gray-700 mb-1">
                وصف / شكل الصنف (الشكل الدوائي)
              </label>
              <input
                type="text"
                list="new-dose-options"
                value={newDose}
                onChange={(e) => setNewDose(e.target.value)}
                placeholder="اختر أو اكتب: زيت، شامبو، كريم، عبوة، أقراص، شراب..."
                className="w-full border border-gray-200 rounded-xl p-2 text-xs outline-none focus:border-[#1f9d72] bg-white"
              />
              <datalist id="new-dose-options">
                <option value="زيت" />
                <option value="شامبو" />
                <option value="كريم" />
                <option value="عبوة" />
                <option value="أقراص" />
                <option value="كبسولات" />
                <option value="شراب" />
                <option value="مرهم" />
                <option value="نقط" />
              </datalist>

              <div className="flex items-center gap-1.5 flex-wrap mt-2">
                <span className="text-[10px] text-gray-400 font-bold">إضافة سريعة:</span>
                {['زيت', 'شامبو', 'كريم', 'عبوة', 'أقراص', 'شراب', 'مرهم'].map((item) => (
                  <button
                    key={item}
                    type="button"
                    onClick={() => setNewDose(item)}
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-lg border transition-all cursor-pointer ${
                      newDose === item
                        ? 'bg-[#1f9d72] text-white border-[#1f9d72]'
                        : 'bg-white text-gray-600 hover:bg-emerald-50 hover:text-[#1f9d72] border-gray-200'
                    }`}
                  >
                    {item}
                  </button>
                ))}
              </div>
            </div>

            {/* Department and Category Selection */}
            <div className="sm:col-span-2 lg:col-span-4 bg-gradient-to-r from-blue-50/70 via-indigo-50/40 to-pink-50/60 p-4 rounded-2xl border border-blue-200">
              <div className="flex items-center justify-between mb-2">
                <label className="text-xs font-black text-[#0755b8]">
                  تحديد القسم والتصنيف (ليظهر الصنف في قسمه الصحيح للمستهلك):
                </label>
                <span className="text-[11px] font-bold text-gray-500">
                  {newDepartment === 'mens'
                    ? '⚡ صحة وحيوية الرجل'
                    : newDepartment === 'cosmetics'
                    ? '🧴 قسم المستحضرات'
                    : '💊 قسم الأدوية'}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 mb-3">
                <button
                  type="button"
                  onClick={() => {
                    setNewDepartment('medicines');
                    if (!MEDICINE_CATEGORIES.some((c) => c.id === newCategory)) {
                      setNewCategory('all_meds');
                    }
                  }}
                  className={`py-2 px-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                    newDepartment === 'medicines'
                      ? 'bg-[#0755b8] text-white border-[#0755b8] shadow-xs'
                      : 'bg-white text-gray-700 border-gray-200 hover:bg-blue-50'
                  }`}
                >
                  <span>💊</span>
                  <span>قسم الأدوية</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setNewDepartment('cosmetics');
                    if (!COSMETICS_CATEGORIES.some((c) => c.id === newCategory)) {
                      setNewCategory('hair_shampoo');
                    }
                  }}
                  className={`py-2 px-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                    newDepartment === 'cosmetics'
                      ? 'bg-[#db2777] text-white border-[#db2777] shadow-xs'
                      : 'bg-white text-gray-700 border-gray-200 hover:bg-pink-50'
                  }`}
                >
                  <span>🧴</span>
                  <span>قسم المستحضرات</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setNewDepartment('mens');
                    if (!MENS_CATEGORIES.some((c) => c.id === newCategory)) {
                      setNewCategory('mens_vitality');
                    }
                  }}
                  className={`py-2 px-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                    newDepartment === 'mens'
                      ? 'bg-[#1e3a8a] text-white border-[#1e3a8a] shadow-xs'
                      : 'bg-white text-gray-700 border-gray-200 hover:bg-indigo-50'
                  }`}
                >
                  <span>⚡</span>
                  <span>صحة وحيوية الرجل</span>
                </button>
              </div>

              <div className="flex items-center gap-1.5 flex-wrap">
                {(newDepartment === 'mens' ? MENS_CATEGORIES : newDepartment === 'cosmetics' ? COSMETICS_CATEGORIES : MEDICINE_CATEGORIES).map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setNewCategory(cat.id)}
                    className={`text-[11px] font-bold px-2.5 py-1 rounded-lg border transition-all cursor-pointer flex items-center gap-1 ${
                      newCategory === cat.id
                        ? newDepartment === 'mens'
                          ? 'bg-[#1e3a8a] text-white border-[#1e3a8a]'
                          : newDepartment === 'cosmetics'
                          ? 'bg-[#db2777] text-white border-[#db2777]'
                          : 'bg-[#0755b8] text-white border-[#0755b8]'
                        : 'bg-white text-gray-700 hover:bg-gray-100 border-gray-200'
                    }`}
                  >
                    <span>{cat.icon}</span>
                    <span>{cat.name}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="sm:col-span-2 lg:col-span-4">
              <label className="block text-xs font-bold text-gray-700 mb-1">رابط صورة الدواء (اختياري)</label>
              <input
                type="url"
                value={newImageUrl}
                onChange={(e) => setNewImageUrl(e.target.value)}
                placeholder="https://example.com/medicine.jpg"
                className="w-full border border-gray-200 rounded-xl p-2.5 text-xs outline-none focus:border-[#1f9d72]"
                dir="ltr"
              />
            </div>
          </div>

          <div className="mt-4 p-3 bg-blue-50 border border-blue-100 rounded-2xl flex items-center gap-2 text-xs text-[#0755b8]">
            <CheckCircle2 className="w-4 h-4 text-[#1f9d72] shrink-0" />
            <span>
              <b>تأكيد التزامن التلقائي:</b> بمجرد الضغط على زر الحفظ، سيتم نشر هذا الصنف فوراً في واجهة المتجر ليتمكن جميع العملاء من طلبه مباشرة!
            </span>
          </div>

          <div className="mt-5 flex items-center gap-3">
            <button
              type="submit"
              className="bg-[#1f9d72] hover:bg-[#187d5b] text-white px-5 py-2.5 rounded-xl font-bold text-xs cursor-pointer shadow-sm flex items-center gap-1.5"
            >
              <span>💾 حفظ ونشر الدواء فوراً للعملاء</span>
            </button>
            <button
              type="button"
              onClick={() => setShowAddBox(false)}
              className="bg-gray-100 hover:bg-gray-200 text-gray-700 px-4 py-2.5 rounded-xl font-bold text-xs cursor-pointer"
            >
              إلغاء
            </button>
          </div>
        </form>
      )}

      {/* Main Inventory Display: Storefront Grid (Default) vs Accounting Table */}
      {viewMode === 'grid' ? (
        <div className="space-y-4">
          {/* Visual Helper Banner explaining direct photo and name edit triggers */}
          <div className="p-3.5 bg-gradient-to-r from-blue-50 via-indigo-50 to-emerald-50 border-2 border-blue-200 rounded-2xl flex items-center justify-between gap-3 flex-wrap text-xs text-[#0755b8] shadow-sm">
            <div className="flex items-center gap-2.5">
              <span className="text-xl">✨</span>
              <div>
                <span className="font-black text-[#102a43] text-sm block">
                  واجهة المخزون مطابقة لواجهة المتجر للعملاء 🛍️
                </span>
                <span className="text-[#3b5d84] font-medium text-xs">
                  • لتعديل صورة الدواء: اضغط على <b>علامة الكاميرا الزرقاء 📷 أسفل الصورة</b> أو انقر فوق الصورة مباشرة.
                  <br className="hidden sm:inline" />
                  • لتعديل الأسعار والبيانات: اضغط على <b>اسم الصنف ✏️</b> للدخول لصفحة تعديله بالكامل.
                  <br className="hidden sm:inline" />
                  • لنسخ اسم الصنف لإدخال الصور: اضغط على زر <b>[نسخ]</b> الأخضر بجانب كلمة تعديل أو حرك الماوس على الاسم 📋.
                </span>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span className="bg-white text-[#0755b8] border border-blue-200 px-3 py-1.5 rounded-xl font-black text-xs shadow-2xs">
                المعروض: {filteredMeds.length} صنف
              </span>
            </div>
          </div>

          {filteredMeds.length === 0 ? (
            <div className="bg-white border-2 border-dashed border-[#e0ebf8] rounded-3xl p-12 text-center shadow-sm">
              <div className="w-14 h-14 rounded-2xl bg-gray-100 text-gray-400 flex items-center justify-center mx-auto mb-3 text-2xl font-bold">
                🔍
              </div>
              <h3 className="text-base font-black text-gray-700 mb-1">
                لم نجد أي صنف مطابق للبحث أو الفلتر في المخزون
              </h3>
              <p className="text-xs text-gray-500 mb-4">
                جرب تغيير كلمة البحث أو اختيار قسم آخر.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchTerm('');
                  setBarcodeInput('');
                  setStockFilter('all');
                  setDeptFilter('all');
                }}
                className="bg-[#0755b8] text-white text-xs font-bold px-4 py-2 rounded-xl hover:bg-[#06479b] cursor-pointer"
              >
                إلغاء الفلاتر وعرض الكل
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
              {filteredMeds.map((med) => (
                <AdminMedicineCard
                  key={med.id}
                  medicine={med}
                  onEditImage={(item) => setQuickImageMedicine(item)}
                  onEditDetails={(item) => setSelectedMedicineForEdit(item)}
                  onQuickStockChange={handleQuickStockChange}
                  onDelete={handleDeleteRow}
                  onViewAlternatives={(item) => setSelectedMedicineForAlternatives(item)}
                  isReadOnly={isReadOnly}
                />
              ))}
            </div>
          )}
        </div>
      ) : (
        /* Interactive Inventory Table */
        <div className="bg-white border border-[#e0ebf8] rounded-3xl shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-right border-collapse min-w-[950px] text-xs">
              <thead>
                <tr className="bg-[#102a43] text-white text-[11px] font-bold">
                  <th className="p-3 w-14 text-center">الصورة</th>
                  <th className="p-3 w-20">الكود</th>
                  <th className="p-3 w-28">الباركود</th>
                  <th className="p-3 min-w-[180px]">اسم الصنف العربي</th>
                  <th className="p-3 min-w-[150px]">الاسم English</th>
                  <th className="p-3 min-w-[140px]">المادة الفعالة</th>
                  <th className="p-3 w-24">سعر العلبة</th>
                  <th className="p-3 w-24">سعر الشريط</th>
                  <th className="p-3 w-20">كمية 1</th>
                  <th className="p-3 w-24">وحدة 1</th>
                  <th className="p-3 w-20">كمية 2</th>
                  <th className="p-3 w-24">وحدة 2</th>
                  <th className="p-3 w-20">الحالة</th>
                  <th className="p-3 w-32 text-center">إجراءات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filteredMeds.length === 0 ? (
                  <tr>
                    <td colSpan={14} className="text-center py-12 text-gray-400 font-medium">
                      لم نجد أي صنف مطابق للبحث في المخزون.
                    </td>
                  </tr>
                ) : (
                  filteredMeds.map((med) => {
                    const key = String(med.id);
                    const rowDraft = editedRows[key] || {};
                    const isModified = Object.keys(rowDraft).length > 0;

                    const code = rowDraft.code !== undefined ? rowDraft.code : med.code || '';
                    const barcode =
                      rowDraft.barcode !== undefined ? rowDraft.barcode : med.barcode || '';
                    const name = rowDraft.name !== undefined ? rowDraft.name : med.name || '';
                    const nameEn = rowDraft.nameEn !== undefined ? rowDraft.nameEn : med.nameEn || '';
                    const active = rowDraft.active !== undefined ? rowDraft.active : med.active || '';
                    const price = rowDraft.price !== undefined ? rowDraft.price : med.price || 0;
                    const price2 = rowDraft.price2 !== undefined ? rowDraft.price2 : (med.price2 || med.stripPrice || (price > 0 ? Number((price / 2).toFixed(2)) : 0));
                    const qty1 = rowDraft.qty1 !== undefined ? rowDraft.qty1 : med.qty1 || 0;
                    const unit1 = rowDraft.unit1 !== undefined ? rowDraft.unit1 : med.unit1 || 'علبة';
                    const qty2 = rowDraft.qty2 !== undefined ? rowDraft.qty2 : med.qty2 || 0;
                    const unit2 = rowDraft.unit2 !== undefined ? rowDraft.unit2 : med.unit2 || 'شريط';

                    const totalStock = (qty1 || 0) + (qty2 || 0);

                    return (
                      <tr
                        key={key}
                        className={`hover:bg-[#fbfdff] transition-colors ${
                          isModified ? 'bg-amber-50/50' : ''
                        }`}
                      >
                        {/* Photo Thumbnail */}
                        <td className="p-2 text-center">
                          <button
                            type="button"
                            onClick={() => !isReadOnly && setQuickImageMedicine(med)}
                            disabled={isReadOnly}
                            className={`relative w-10 h-10 rounded-xl bg-white border border-gray-200 overflow-hidden shadow-2xs ${
                              !isReadOnly ? 'hover:border-[#0755b8] hover:scale-105 cursor-pointer group' : 'cursor-default'
                            } flex items-center justify-center mx-auto`}
                            title={isReadOnly ? med.name : 'اضغط لتغيير أو رفع صورة الدواء 📷'}
                          >
                            <img
                              src={med.img || getMedicineImageUrl(med)}
                              alt={name}
                              className="w-full h-full object-contain p-0.5"
                              loading="lazy"
                              onError={(e) => {
                                (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?w=500&auto=format&fit=crop&q=80';
                              }}
                            />
                            {!isReadOnly && (
                              <div className="absolute inset-0 bg-black/40 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                                <Camera className="w-3.5 h-3.5" />
                              </div>
                            )}
                          </button>
                        </td>

                        {/* Code */}
                        <td className="p-2.5">
                          <input
                            type="text"
                            value={code}
                            readOnly={isReadOnly}
                            onChange={(e) => !isReadOnly && handleCellChange(med.id, 'code', e.target.value)}
                            className={`w-full border border-gray-200 rounded-lg p-1.5 text-xs text-center ${
                              isReadOnly ? 'bg-gray-50/60 text-gray-700 cursor-default' : 'bg-white'
                            }`}
                          />
                        </td>

                        {/* Barcode */}
                        <td className="p-2.5">
                          <input
                            type="text"
                            value={barcode}
                            readOnly={isReadOnly}
                            onChange={(e) => !isReadOnly && handleCellChange(med.id, 'barcode', e.target.value)}
                            className={`w-full border border-gray-200 rounded-lg p-1.5 text-xs text-center ${
                              isReadOnly ? 'bg-gray-50/60 text-gray-700 cursor-default' : 'bg-white'
                            }`}
                            dir="ltr"
                          />
                        </td>

                        {/* Arabic Name */}
                        <td className="p-2.5">
                          <div className="flex items-center gap-1 group/namecell">
                            <input
                              type="text"
                              value={name}
                              readOnly={isReadOnly}
                              onChange={(e) => !isReadOnly && handleCellChange(med.id, 'name', e.target.value)}
                              className={`w-full border border-gray-200 rounded-lg p-1.5 text-xs font-bold text-[#174477] ${
                                isReadOnly ? 'bg-gray-50/60 cursor-default' : 'bg-white'
                              }`}
                            />
                            {/* Fast Copy Button in Table */}
                            <button
                              type="button"
                              onClick={(e) => handleCopyMedicineName(name, med.id, e)}
                              className={`p-1.5 rounded-lg border text-[11px] shrink-0 transition-all cursor-pointer ${
                                copiedMedId === String(med.id)
                                  ? 'bg-emerald-600 text-white border-emerald-600'
                                  : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border-emerald-300'
                              }`}
                              title="نسخ اسم هذا الدواء للبحث عن صوره ولصقها 📋"
                            >
                              {copiedMedId === String(med.id) ? (
                                <Check className="w-3.5 h-3.5 text-white" />
                              ) : (
                                <Copy className="w-3.5 h-3.5 text-emerald-700" />
                              )}
                            </button>
                            <a
                              href={getGoogleImagesUrl(name)}
                              target="_blank"
                              rel="noreferrer"
                              className="p-1.5 rounded-lg border border-blue-200 bg-blue-50 text-[#0755b8] hover:bg-blue-100 shrink-0 transition-colors"
                              title="بحث مباشر في صور Google"
                            >
                              <ExternalLink className="w-3 h-3" />
                            </a>
                          </div>
                          <div className="flex items-center gap-1.5 mt-1.5 flex-wrap">
                            {/* Quick In-Table Department Switcher */}
                            <div className={`flex items-center gap-1 border rounded-lg px-2 py-0.5 shadow-2xs ${
                              isReadOnly ? 'bg-gray-100 border-gray-200' : 'bg-blue-50/70 border-blue-200/80'
                            }`}>
                              <span className="text-[10px] font-black text-[#0755b8]">القسم:</span>
                              <select
                                disabled={isReadOnly}
                                value={rowDraft.department !== undefined ? rowDraft.department : getMedicineDepartment(med)}
                                onChange={(e) => {
                                  const newDept = e.target.value as 'medicines' | 'cosmetics' | 'mens';
                                  handleCellChange(med.id, 'department', newDept);
                                }}
                                className={`text-[10px] font-bold bg-transparent outline-none ${
                                  isReadOnly ? 'cursor-default text-gray-700' : 'cursor-pointer text-gray-800'
                                }`}
                                title={isReadOnly ? 'خاص بصاحب الصيدلية' : 'تحديد القسم الذي يذهب إليه الصنف في واجهة المتجر للعملاء'}
                              >
                                <option value="medicines">💊 قسم الأدوية</option>
                                <option value="cosmetics">🧴 قسم المستحضرات</option>
                                <option value="mens">⚡ صحة وحيوية الرجل</option>
                              </select>
                            </div>

                            {(() => {
                              const currentDept = rowDraft.department !== undefined ? rowDraft.department : getMedicineDepartment(med);
                              const badge = getCategoryBadgeInfo(getMedicineCategory({ ...med, department: currentDept as any }));
                              return (
                                <span
                                  className={`text-[9px] font-bold px-1.5 py-0.5 rounded-md border flex items-center gap-0.5 ${badge.className}`}
                                >
                                  <span>{badge.icon}</span>
                                  <span>{badge.label}</span>
                                </span>
                              );
                            })()}
                          </div>
                        </td>

                        {/* English Name */}
                        <td className="p-2.5">
                          <input
                            type="text"
                            value={nameEn}
                            readOnly={isReadOnly}
                            onChange={(e) => !isReadOnly && handleCellChange(med.id, 'nameEn', e.target.value)}
                            className={`w-full border border-gray-200 rounded-lg p-1.5 text-xs ${
                              isReadOnly ? 'bg-gray-50/60 text-gray-600 cursor-default' : 'bg-white text-gray-600'
                            }`}
                          />
                        </td>

                        {/* Active Ingredient */}
                        <td className="p-2.5">
                          <input
                            type="text"
                            value={active}
                            readOnly={isReadOnly}
                            onChange={(e) => !isReadOnly && handleCellChange(med.id, 'active', e.target.value)}
                            className={`w-full border border-gray-200 rounded-lg p-1.5 text-xs ${
                              isReadOnly ? 'bg-gray-50/60 text-gray-700 cursor-default' : 'bg-white text-gray-700'
                            }`}
                          />
                        </td>

                        {/* Box Price */}
                        <td className="p-2.5">
                          <div className="flex items-center gap-1">
                            <input
                              type="number"
                              step="0.01"
                              min={0}
                              value={price}
                              readOnly={isReadOnly}
                              onChange={(e) =>
                                !isReadOnly && handleCellChange(med.id, 'price', Number(e.target.value))
                              }
                              className={`w-full border border-gray-200 rounded-lg p-1.5 text-xs text-center font-bold text-[#0755b8] ${
                                isReadOnly ? 'bg-gray-50/60 cursor-default' : 'bg-white'
                              }`}
                              title="سعر العلبة"
                            />
                          </div>
                        </td>

                        {/* Strip Price */}
                        <td className="p-2.5">
                          <div className="flex items-center gap-1">
                            <input
                              type="number"
                              step="0.01"
                              min={0}
                              value={price2}
                              readOnly={isReadOnly}
                              onChange={(e) => {
                                if (isReadOnly) return;
                                const val = Number(e.target.value);
                                handleCellChange(med.id, 'price2', val);
                                handleCellChange(med.id, 'stripPrice', val);
                              }}
                              className={`w-full border border-gray-200 rounded-lg p-1.5 text-xs text-center font-bold text-[#0f766e] ${
                                isReadOnly ? 'bg-gray-50/60 cursor-default' : 'bg-white'
                              }`}
                              title="سعر الشريط"
                            />
                          </div>
                        </td>

                        {/* Qty 1 */}
                        <td className="p-2.5">
                          <input
                            type="number"
                            min={0}
                            value={qty1}
                            readOnly={isReadOnly}
                            onChange={(e) => !isReadOnly && handleCellChange(med.id, 'qty1', Number(e.target.value))}
                            className={`w-full border border-gray-200 rounded-lg p-1.5 text-xs text-center font-bold ${
                              isReadOnly ? 'bg-gray-50/60 text-gray-800 cursor-default' : 'bg-white'
                            }`}
                          />
                        </td>

                        {/* Unit 1 */}
                        <td className="p-2.5">
                          <input
                            type="text"
                            value={unit1}
                            readOnly={isReadOnly}
                            onChange={(e) => !isReadOnly && handleCellChange(med.id, 'unit1', e.target.value)}
                            className={`w-full border border-gray-200 rounded-lg p-1.5 text-xs text-center ${
                              isReadOnly ? 'bg-gray-50/60 text-gray-700 cursor-default' : 'bg-white'
                            }`}
                          />
                        </td>

                        {/* Qty 2 */}
                        <td className="p-2.5">
                          <input
                            type="number"
                            min={0}
                            value={qty2}
                            readOnly={isReadOnly}
                            onChange={(e) => !isReadOnly && handleCellChange(med.id, 'qty2', Number(e.target.value))}
                            className={`w-full border border-gray-200 rounded-lg p-1.5 text-xs text-center font-bold ${
                              isReadOnly ? 'bg-gray-50/60 text-gray-800 cursor-default' : 'bg-white'
                            }`}
                          />
                        </td>

                        {/* Unit 2 */}
                        <td className="p-2.5">
                          <input
                            type="text"
                            value={unit2}
                            readOnly={isReadOnly}
                            onChange={(e) => !isReadOnly && handleCellChange(med.id, 'unit2', e.target.value)}
                            className={`w-full border border-gray-200 rounded-lg p-1.5 text-xs text-center ${
                              isReadOnly ? 'bg-gray-50/60 text-gray-700 cursor-default' : 'bg-white'
                            }`}
                          />
                        </td>

                        {/* Status */}
                        <td className="p-2.5 text-center">
                          {totalStock <= 0 ? (
                            <span className="inline-block bg-rose-50 text-rose-700 border border-rose-200 px-2 py-0.5 rounded-full font-bold text-[10px]">
                              منتهي
                            </span>
                          ) : totalStock <= lowStockThreshold ? (
                            <span className="inline-block bg-amber-50 text-amber-700 border border-amber-200 px-2 py-0.5 rounded-full font-bold text-[10px]">
                              ناقص ({totalStock})
                            </span>
                          ) : (
                            <span className="inline-block bg-emerald-50 text-emerald-700 border border-emerald-200 px-2 py-0.5 rounded-full font-bold text-[10px]">
                              متوفر
                            </span>
                          )}
                        </td>

                        {/* Actions */}
                        <td className="p-2.5 text-center">
                          {isReadOnly ? (
                            <span
                              className="inline-block bg-gray-100 text-gray-500 border border-gray-200 px-2 py-1 rounded-lg text-[10px] font-bold"
                              title="الصلاحية: استعراض فقط للصيدلي (التعديل والحذف لصاحب الصيدلية)"
                            >
                              👁️ استعراض
                            </span>
                          ) : (
                            <div className="flex items-center justify-center gap-1.5">
                              {/* Edit Picture & Details */}
                              <button
                                type="button"
                                onClick={() => setSelectedMedicineForEdit(med)}
                                className="p-1.5 rounded-lg text-white bg-emerald-600 hover:bg-emerald-700 transition-colors cursor-pointer shadow-2xs"
                                title="تعديل الصورة والبيانات بالكامل 📷"
                              >
                                <Camera className="w-3.5 h-3.5" />
                              </button>
                              {/* Quick Copy Name Next to Edit (Requested by user) */}
                              <button
                                type="button"
                                onClick={(e) => handleCopyMedicineName(name, med.id, e)}
                                className={`p-1.5 rounded-lg transition-all cursor-pointer shadow-2xs ${
                                  copiedMedId === String(med.id)
                                    ? 'bg-emerald-600 text-white'
                                    : 'bg-teal-600 hover:bg-teal-700 text-white'
                                }`}
                                title="نسخ اسم هذا الدواء للبحث عن الصور وإضافتها 📋"
                              >
                                {copiedMedId === String(med.id) ? (
                                  <Check className="w-3.5 h-3.5" />
                                ) : (
                                  <Copy className="w-3.5 h-3.5" />
                                )}
                              </button>
                              {/* Alternatives button for pharmacist */}
                              <button
                                type="button"
                                onClick={() => setSelectedMedicineForAlternatives(med)}
                                className="p-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white transition-colors cursor-pointer shadow-2xs"
                                title="عرض وفحص البدائل المتوفرة بالمخزون بنفس المادة الفعالة 🔄"
                              >
                                <Layers className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleSaveRow(med)}
                                disabled={!isModified}
                                className={`p-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                                  isModified
                                    ? 'bg-[#0755b8] hover:bg-[#06479b] text-white shadow-sm'
                                    : 'bg-slate-600 text-white opacity-60 cursor-not-allowed'
                                }`}
                                title="حفظ التعديلات السريعة للسطر"
                              >
                                <Save className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteRow(med)}
                                className="p-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white transition-colors cursor-pointer shadow-2xs"
                                title="حذف الصنف"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Quick Image Edit Modal */}
      <QuickImageModal
        isOpen={!!quickImageMedicine}
        medicine={quickImageMedicine}
        onClose={() => setQuickImageMedicine(null)}
        onSaveImage={handleSaveQuickImage}
        onOpenFullEdit={(med) => setSelectedMedicineForEdit(med)}
      />

      {/* Excel Import Modal */}
      <ExcelImportModal
        isOpen={showExcelModal}
        onClose={() => setShowExcelModal(false)}
        onImportMedicines={handleImportMedicines}
        existingCount={medicines.length}
      />

      {/* Full Medicine Detail & Image Edit Modal */}
      <MedicineDetailEditModal
        isOpen={!!selectedMedicineForEdit}
        medicine={selectedMedicineForEdit}
        onClose={() => setSelectedMedicineForEdit(null)}
        onSave={handleSaveDetailedMedicine}
      />

      {/* Auto Assign Medicine Images Modal */}
      <AutoAssignImagesModal
        isOpen={showAutoAssignImagesModal}
        onClose={() => setShowAutoAssignImagesModal(false)}
        medicines={medicines}
        onApplyUpdatedMedicines={(updated) => {
          onUpdateMedicines(updated);
          setStatusMessage(`تم بنجاح تحديث وربط صور الأصناف في المخزون (${updated.length} صنف)! 🖼️✅`);
          setTimeout(() => setStatusMessage(''), 6000);
        }}
        onPreviewCustomerStore={onPreviewCustomerStore}
      />

      {/* Deduplicate Medicines Modal */}
      <DeduplicateModal
        isOpen={showDeduplicateModal}
        onClose={() => setShowDeduplicateModal(false)}
        medicines={medicines}
        onUpdateMedicines={onUpdateMedicines}
        onSuccessMessage={(msg) => {
          setStatusMessage(msg);
          setTimeout(() => setStatusMessage(''), 6000);
        }}
      />

      {/* Alternatives & Exact Equivalence Modal for Pharmacist */}
      <MedicineAlternativesModal
        isOpen={!!selectedMedicineForAlternatives}
        onClose={() => setSelectedMedicineForAlternatives(null)}
        targetMedicine={selectedMedicineForAlternatives}
        allMedicines={medicines}
      />
    </div>
  );
};
