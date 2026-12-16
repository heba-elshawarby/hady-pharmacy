import React, { useState, useRef, useEffect, useMemo } from 'react';
import * as XLSX from 'xlsx';
import { Medicine } from '../types';
import { getMedicineImageUrl, MedicineThumbnail } from '../utils/medicineImage';
import { fillActiveIngredientsBatch } from '../services/api';
import {
  FileSpreadsheet,
  Upload,
  CheckCircle2,
  AlertCircle,
  Download,
  X,
  FileText,
  Layers,
  Sparkles,
  Loader2
} from 'lucide-react';

interface ExcelImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  onImportMedicines: (
    importedMeds: Medicine[],
    mode: 'merge' | 'replace',
    autoFillActive?: boolean,
    autoAssignImages?: boolean
  ) => void;
  existingCount: number;
}

interface ColumnMapping {
  name: string;
  price: string;
  qty: string;
  active: string;
  barcode: string;
  code: string;
  company: string;
  stripPrice: string;
}

export const ExcelImportModal: React.FC<ExcelImportModalProps> = ({
  isOpen,
  onClose,
  onImportMedicines,
  existingCount
}) => {
  const [file, setFile] = useState<File | null>(null);
  const [headers, setHeaders] = useState<string[]>([]);
  const [rawRows, setRawRows] = useState<any[]>([]);
  const [columnMapping, setColumnMapping] = useState<ColumnMapping>({
    name: '',
    price: '',
    qty: '',
    active: '',
    barcode: '',
    code: '',
    company: '',
    stripPrice: ''
  });
  const [importMode, setImportMode] = useState<'merge' | 'replace'>('merge');
  const [autoFillActiveOnImport, setAutoFillActiveOnImport] = useState(true);
  const [autoAssignImagesOnImport, setAutoAssignImagesOnImport] = useState(true);
  const [isEnrichingSheet, setIsEnrichingSheet] = useState(false);
  const [enrichProgress, setEnrichProgress] = useState<{ current: number; total: number; updated: number } | null>(null);
  const [enrichSuccessMsg, setEnrichSuccessMsg] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [step, setStep] = useState<'upload' | 'mapping' | 'preview'>('upload');
  const [previewEnrichment, setPreviewEnrichment] = useState<
    Record<string, { active: string; form?: string; nameEn?: string; img: string }>
  >({});
  const [isEnrichingPreview, setIsEnrichingPreview] = useState(false);
  const lastPreviewSignatureRef = useRef<string>('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const NON_NAME_TOKENS = useMemo(
    () =>
      new Set([
        'علبة', 'شريط', 'زجاجة', 'امبول', 'أمبول', 'كيس', 'اكياس', 'أكياس',
        'قرص', 'اقراص', 'أقراص', 'كبسول', 'كبسولة', 'كريم', 'مرهم', 'شراب', 'قطرة',
        'وحدة', 'الوحدة', 'المادة الفعالة', 'الماده الفعاله', 'اسم الدواء', 'اسم الصنف',
        'الكمية', 'الرصيد', 'السعر', 'سعر الجمهور', 'سعر الشريط', 'الباركود', 'كود', 'الشركة'
      ]),
    []
  );

  const previewCandidateMeds = useMemo(() => {
    if (!isOpen || step !== 'mapping' || !columnMapping.name || rawRows.length === 0) return [];
    const results: Medicine[] = [];
    for (let idx = 0; idx < rawRows.length && results.length < 5; idx++) {
      const row = rawRows[idx];
      let nameVal = String(row[columnMapping.name] || '').trim();
      if (NON_NAME_TOKENS.has(nameVal)) nameVal = '';
      if (!nameVal) {
        for (const h of headers) {
          if (h === columnMapping.qty || h === columnMapping.price || h === columnMapping.barcode) continue;
          const candidate = String(row[h] || '').trim();
          if (
            candidate &&
            isNaN(Number(candidate)) &&
            candidate.length >= 2 &&
            !NON_NAME_TOKENS.has(candidate) &&
            !candidate.startsWith('http') &&
            candidate !== 'null' &&
            candidate !== 'undefined'
          ) {
            nameVal = candidate;
            break;
          }
        }
      }
      if (!nameVal) continue;
      const activeVal = columnMapping.active ? String(row[columnMapping.active] || '').trim() : '';
      const alphaOnly = nameVal.replace(/[0-9.\s\-_/]/g, '');
      if (alphaOnly.length < 2) continue;

      results.push({
        id: `preview_${idx}`,
        name: nameVal,
        nameAr: nameVal,
        nameEn: /[a-zA-Z]/.test(nameVal) && !/[\u0600-\u06FF]/.test(nameVal) ? nameVal : '',
        active: activeVal,
        manufacturer: columnMapping.company ? String(row[columnMapping.company] || '').trim() : '',
        price: 0,
        qty: 5,
        qty1: 5,
        qty2: 0,
        price1: 0,
        price2: 0,
        unit1: 'علبة',
        unit2: 'شريط'
      });
    }
    return results;
  }, [isOpen, step, columnMapping.name, columnMapping.active, columnMapping.qty, columnMapping.price, columnMapping.barcode, columnMapping.company, rawRows, headers, NON_NAME_TOKENS]);

  // Auto-enrich the first 5 preview items with live AI active ingredients & dosage-form images
  useEffect(() => {
    if (!isOpen || step !== 'mapping' || previewCandidateMeds.length === 0) {
      return;
    }

    const targets = previewCandidateMeds.filter((m) => !m.active || !m.active.trim());
    if (targets.length === 0) return;

    const sig = `${columnMapping.name}|${columnMapping.active}|${targets.map((t) => t.name).join('|')}`;
    if (lastPreviewSignatureRef.current === sig) return;
    lastPreviewSignatureRef.current = sig;

    let cancelled = false;
    setIsEnrichingPreview(true);

    fillActiveIngredientsBatch(targets)
      .then((results) => {
        if (cancelled || !Array.isArray(results)) return;
        const resultMap = new Map(results.map((r) => [String(r.id), r]));
        const nextMap: Record<string, { active: string; form?: string; nameEn?: string; img: string }> = {};

        targets.forEach((m) => {
          const found = resultMap.get(String(m.id));
          if (found?.active?.trim()) {
            const enrichedMed: Medicine = {
              ...m,
              active: found.active.trim(),
              dose: m.dose || found.form?.trim() || undefined,
              nameEn: m.nameEn || found.nameEn?.trim() || ''
            };
            nextMap[m.name] = {
              active: enrichedMed.active,
              form: enrichedMed.dose,
              nameEn: enrichedMed.nameEn,
              img: getMedicineImageUrl(enrichedMed, true)
            };
          }
        });

        if (Object.keys(nextMap).length > 0) {
          setPreviewEnrichment((prev) => ({ ...prev, ...nextMap }));
        }
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setIsEnrichingPreview(false);
      });

    return () => {
      cancelled = true;
    };
  }, [isOpen, step, columnMapping.name, columnMapping.active, previewCandidateMeds]);

  if (!isOpen) return null;

  // Smart detect column headers based on common Egyptian pharmacy software (Pharmacy, Yosr, Matrix, etc.)
  const detectColumns = (cols: string[], sampleRows: any[] = []) => {
    const mapping: ColumnMapping = {
      name: '',
      price: '',
      qty: '',
      active: '',
      barcode: '',
      code: '',
      company: '',
      stripPrice: ''
    };

    const normCol = (c: string) =>
      c
        .toLowerCase()
        .replace(/[أإآ]/g, 'ا')
        .replace(/ة/g, 'ه')
        .replace(/ى/g, 'ي')
        .replace(/[\s_\-\/]/g, '')
        .trim();

    cols.forEach((col) => {
      const n = normCol(col);

      // Active ingredient detection (check BEFORE name so "اسم المادة الفعالة" goes to active, not name!)
      if (!mapping.active && (n.includes('ماده') || n.includes('فعال') || n.includes('active') || n.includes('generic') || n.includes('composition') || n.includes('scientific'))) {
        mapping.active = col;
      }
      // Name detection
      else if (!mapping.name && (n.includes('اسم') || n.includes('صنف') || n.includes('دواء') || n.includes('name') || n.includes('item') || n.includes('trade') || n.includes('descr') || n.includes('product'))) {
        mapping.name = col;
      }
      // Strip price
      else if (!mapping.stripPrice && (n.includes('سعرشريط') || (n.includes('شريط') && n.includes('سعر')) || n.includes('stripprice'))) {
        mapping.stripPrice = col;
      }
      // Price detection (سعر الجمهور / سعر البيع)
      else if (!mapping.price && (n.includes('سعر') || n.includes('جمهور') || n.includes('بيع') || n.includes('price') || n.includes('rate') || n.includes('cost'))) {
        if (!n.includes('شريط') && !n.includes('strip')) {
          mapping.price = col;
        }
      }
      // Quantity / Stock detection
      else if (!mapping.qty && (n.includes('كمي') || n.includes('رصيد') || n.includes('مخزن') || n.includes('عدد') || n.includes('qty') || n.includes('stock') || n.includes('balance') || n.includes('count'))) {
        if (!n.includes('شريط') && !n.includes('strip')) {
          mapping.qty = col;
        }
      }
      // Barcode detection (ONLY true barcode keywords - NEVER 'شريط')
      else if (!mapping.barcode && (n.includes('باركود') || n.includes('barcode') || n.includes('upc') || n.includes('ean'))) {
        mapping.barcode = col;
      }
      // Code detection
      else if (!mapping.code && (n.includes('كود') || n.includes('code') || n === 'id' || n.includes('رقمصنف') || n.includes('itemno'))) {
        mapping.code = col;
      }
      // Company / Manufacturer
      else if (!mapping.company && (n.includes('شرك') || n.includes('مصنع') || n.includes('company') || n.includes('manufact') || n.includes('supplier'))) {
        mapping.company = col;
      }
    });

    // Smart fallback for Name column if header text was ambiguous
    if (!mapping.name && cols.length > 0) {
      const usedCols = new Set(Object.values(mapping).filter(Boolean));
      const candidate = cols.find((col) => {
        if (usedCols.has(col)) return false;
        const n = normCol(col);
        if (n.includes('وحد') || n.includes('unit') || n.includes('ملاحظ') || n.includes('note')) return false;
        // Prefer columns whose sample rows contain non-numeric medicine names (not unit words like علبة/شريط)
        const samples = sampleRows.slice(0, 8).map((r) => String(r[col] || '').trim()).filter(Boolean);
        return samples.some((v) => isNaN(Number(v)) && v.length > 3 && !NON_NAME_TOKENS.has(v));
      });
      mapping.name = candidate || cols.find((c) => !usedCols.has(c)) || cols[0];
    }

    // Only auto-fallback Price if there is a clear numeric non-quantity unused column
    if (!mapping.price) {
      const usedCols = new Set(Object.values(mapping).filter(Boolean));
      const unusedCol = cols.find((c) => {
        if (usedCols.has(c)) return false;
        const n = normCol(c);
        return (
          !n.includes('كمي') &&
          !n.includes('qty') &&
          !n.includes('stock') &&
          !n.includes('رصيد') &&
          !n.includes('وحد') &&
          !n.includes('unit')
        );
      });
      if (unusedCol && sampleRows.length > 0) {
        const samples = sampleRows.slice(0, 8).map((r) => String(r[unusedCol] || '').trim()).filter(Boolean);
        const looksNumeric = samples.length > 0 && samples.every((v) => !isNaN(Number(v.replace(/[^0-9.]/g, ''))) && /[0-9]/.test(v));
        if (looksNumeric) {
          mapping.price = unusedCol;
        }
      }
    }

    setColumnMapping(mapping);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files?.[0];
    if (!selected) return;
    processSelectedFile(selected);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const dropped = e.dataTransfer.files?.[0];
    if (!dropped) return;
    processSelectedFile(dropped);
  };

  const processSelectedFile = (selectedFile: File) => {
    setErrorMsg('');
    setEnrichSuccessMsg('');
    setPreviewEnrichment({});
    lastPreviewSignatureRef.current = '';
    setFile(selectedFile);
    setIsProcessing(true);

    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const buffer = evt.target?.result;
        const workbook = XLSX.read(buffer, { type: 'array' });
        const sheetName = workbook.SheetNames[0];
        if (!sheetName) {
          throw new Error('الملف لا يحتوي على أوراق عمل (Sheets).');
        }

        const worksheet = workbook.Sheets[sheetName];
        const matrix: any[][] = XLSX.utils.sheet_to_json(worksheet, { header: 1, defval: '' });

        if (!matrix || matrix.length === 0) {
          throw new Error('شيت الإكسيل فارغ ولا يحتوي على صفوف بيانات.');
        }

        // Scan first 20 rows to locate the true header row (handles title banners / blank top rows / merged headers)
        const headerKeywords = [
          'اسم', 'صنف', 'دواء', 'كمي', 'رصيد', 'مخزن', 'سعر', 'باركود', 'كود',
          'فعال', 'ماده', 'مادة', 'وحد', 'شرك', 'جمهور',
          'name', 'item', 'qty', 'stock', 'price', 'active', 'barcode', 'code', 'unit', 'product'
        ];
        const normalizeText = (v: any) =>
          String(v ?? '')
            .toLowerCase()
            .replace(/[أإآ]/g, 'ا')
            .replace(/ة/g, 'ه')
            .replace(/ى/g, 'ي')
            .trim();

        let bestHeaderRowIdx = 0;
        let bestScore = -1;
        const scanLimit = Math.min(matrix.length, 20);

        for (let r = 0; r < scanLimit; r++) {
          const row = matrix[r] || [];
          const nonEmptyCells = row.filter((c) => String(c ?? '').trim().length > 0);
          if (nonEmptyCells.length === 0) continue;

          let score = nonEmptyCells.length;
          let keywordHits = 0;
          for (const cell of nonEmptyCells) {
            const txt = normalizeText(cell);
            if (!txt) continue;
            if (headerKeywords.some((kw) => txt.includes(kw))) {
              keywordHits++;
              score += 15;
            }
            // Pure numbers are unlikely to be headers
            if (!isNaN(Number(txt))) {
              score -= 2;
            }
          }

          // Prefer rows with at least 2 columns or a header keyword hit
          if (keywordHits > 0 || nonEmptyCells.length >= 2) {
            if (score > bestScore) {
              bestScore = score;
              bestHeaderRowIdx = r;
            }
          }
        }

        const headerRow = matrix[bestHeaderRowIdx] || [];
        const dataMatrix = matrix.slice(bestHeaderRowIdx + 1);

        // Determine max column count across header and data
        const maxCols = Math.max(
          headerRow.length,
          ...dataMatrix.slice(0, 50).map((r) => (r ? r.length : 0))
        );

        // Keep only columns that actually have a header OR data below
        const activeColIndices: number[] = [];
        const extractedHeaders: string[] = [];
        const seenHeaders = new Map<string, number>();

        for (let c = 0; c < maxCols; c++) {
          const rawHeader = String(headerRow[c] ?? '').trim();
          const hasDataBelow = dataMatrix.some((r) => r && String(r[c] ?? '').trim().length > 0);

          if (!rawHeader && !hasDataBelow) continue;

          let colTitle = rawHeader || `عمود_${c + 1}`;
          const count = seenHeaders.get(colTitle) || 0;
          seenHeaders.set(colTitle, count + 1);
          if (count > 0) {
            colTitle = `${colTitle} (${count + 1})`;
          }

          activeColIndices.push(c);
          extractedHeaders.push(colTitle);
        }

        // Convert rows below header into clean objects
        const json: any[] = [];
        for (const row of dataMatrix) {
          if (!row) continue;
          const obj: Record<string, any> = {};
          let hasAnyValue = false;
          activeColIndices.forEach((colIdx, i) => {
            const val = row[colIdx] ?? '';
            if (String(val).trim().length > 0) hasAnyValue = true;
            obj[extractedHeaders[i]] = val;
          });
          if (hasAnyValue) {
            json.push(obj);
          }
        }

        if (json.length === 0) {
          throw new Error('شيت الإكسيل لا يحتوي على صفوف بيانات صالحة بعد صف العناوين.');
        }

        setHeaders(extractedHeaders);
        setRawRows(json);
        detectColumns(extractedHeaders, json);
        setStep('mapping');
      } catch (err: any) {
        console.error('Excel parse error:', err);
        setErrorMsg(err.message || 'فشل في قراءة ملف الإكسيل. تأكد من أن الملف سليم بصيغة xlsx أو csv.');
      } finally {
        setIsProcessing(false);
      }
    };

    reader.onerror = () => {
      setErrorMsg('حدث خطأ أثناء قراءة الملف من جهازك.');
      setIsProcessing(false);
    };

    reader.readAsArrayBuffer(selectedFile);
  };

  // Convert raw Excel rows to valid Medicine objects without losing any row
  const getMappedMedicines = (): Medicine[] => {
    return rawRows
      .map((row, idx) => {
        // 1. Medicine Name detection with multi-column fallback (skip unit/header tokens)
        let nameVal = String(row[columnMapping.name] || '').trim();
        if (NON_NAME_TOKENS.has(nameVal)) {
          nameVal = '';
        }
        if (!nameVal) {
          // If the mapped column was empty for this specific row, search other columns
          for (const h of headers) {
            if (h === columnMapping.qty || h === columnMapping.price || h === columnMapping.barcode) continue;
            const candidate = String(row[h] || '').trim();
            if (
              candidate &&
              isNaN(Number(candidate)) &&
              candidate.length >= 2 &&
              !NON_NAME_TOKENS.has(candidate) &&
              !candidate.startsWith('http') &&
              candidate !== 'null' &&
              candidate !== 'undefined'
            ) {
              nameVal = candidate;
              break;
            }
          }
        }
        if (!nameVal) return null; // Skip only empty spacer, unit-only, or subheader rows

        // 2. Price parsing (optional - defaults to 0 if no price column)
        const rawPriceStr = columnMapping.price ? String(row[columnMapping.price] || '0') : '0';
        const priceNum = parseFloat(rawPriceStr.replace(/[^0-9.]/g, '')) || 0;

        // 3. Stock/Quantity (default to 5 if empty or not provided)
        let qtyNum = 5;
        if (columnMapping.qty && row[columnMapping.qty] !== undefined && row[columnMapping.qty] !== '') {
          const parsedQty = parseInt(String(row[columnMapping.qty]).replace(/[^0-9\-]/g, ''), 10);
          if (!isNaN(parsedQty)) {
            qtyNum = Math.max(0, parsedQty);
          }
        }

        // 4. Strip Price
        const stripPriceNum = columnMapping.stripPrice
          ? parseFloat(String(row[columnMapping.stripPrice] || '0').replace(/[^0-9.]/g, '')) || 0
          : (priceNum > 0 ? Number((priceNum / 2).toFixed(2)) : 0);

        // 5. Clean Barcode (filter out dummy barcodes like 0, -, null)
        let rawBarcode = columnMapping.barcode ? String(row[columnMapping.barcode] || '').trim() : '';
        const cleanBarcode =
          rawBarcode &&
          !['0', '00', '000', '-', '--', 'none', 'null', 'undefined', 'n/a', 'nan', 'false'].includes(rawBarcode.toLowerCase()) &&
          rawBarcode.length >= 4
            ? rawBarcode
            : '';

        // 6. Clean Code
        let rawCode = columnMapping.code ? String(row[columnMapping.code] || '').trim() : '';
        const cleanCode =
          rawCode &&
          !['0', '-', 'none', 'null', 'undefined', 'n/a'].includes(rawCode.toLowerCase())
            ? rawCode
            : '';

        const activeVal = columnMapping.active ? String(row[columnMapping.active] || '').trim() : '';
        const companyVal = columnMapping.company ? String(row[columnMapping.company] || '').trim() : '';

        // Auto split Arabic/English if separated by dash or slash
        let nameAr = nameVal;
        let nameEn = '';
        if (/[a-zA-Z]/.test(nameVal) && /[\u0600-\u06FF]/.test(nameVal)) {
          const parts = nameVal.split(/[-–—/|]/);
          if (parts.length >= 2) {
            const p1 = parts[0].trim();
            const p2 = parts[1].trim();
            if (/[\u0600-\u06FF]/.test(p1)) {
              nameAr = p1;
              nameEn = p2;
            } else {
              nameEn = p1;
              nameAr = p2;
            }
          }
        } else if (/[a-zA-Z]/.test(nameVal) && !/[\u0600-\u06FF]/.test(nameVal)) {
          nameEn = nameVal;
        }

        // Guaranteed unique ID for every single row
        const uniqueId = cleanCode
          ? `c_${cleanCode}_${idx + 1}`
          : cleanBarcode
          ? `b_${cleanBarcode}_${idx + 1}`
          : `med_${idx + 1}_${Date.now()}`;

        const medItem: Medicine = {
          id: uniqueId,
          code: cleanCode || String(idx + 1),
          barcode: cleanBarcode,
          name: nameVal,
          nameAr: nameAr,
          nameEn: nameEn,
          active: activeVal,
          manufacturer: companyVal,
          price: priceNum,
          price1: priceNum,
          qty: qtyNum,
          qty1: qtyNum,
          unit1: 'علبة',
          qty2: 0,
          unit2: 'شريط',
          stripPrice: stripPriceNum > 0 ? stripPriceNum : undefined,
          price2: stripPriceNum > 0 ? stripPriceNum : 0,
          boxStock: qtyNum,
          boxPrice: priceNum
        };

        const explicitImg = String(row['رابط الصورة'] || '').trim();
        const explicitDose = String(row['الشكل الصيدلاني'] || '').trim();
        const cached = previewEnrichment[nameVal];
        if (!medItem.active && cached?.active) {
          medItem.active = cached.active;
        }
        if (explicitDose) {
          medItem.dose = explicitDose;
        } else if (!medItem.dose && cached?.form) {
          medItem.dose = cached.form;
        }
        if (!medItem.nameEn && cached?.nameEn) {
          medItem.nameEn = cached.nameEn;
        }
        medItem.img = explicitImg && explicitImg.startsWith('http')
          ? explicitImg
          : (cached?.img || getMedicineImageUrl(medItem, true));
        return medItem;
      })
      .filter(Boolean) as Medicine[];
  };

  const handleConfirmImport = () => {
    const medicinesToImport = getMappedMedicines();
    if (medicinesToImport.length === 0) {
      setErrorMsg('لم يتم العثور على أي أدوية صالحة للاستيراد. يرجى التأكد من عمود اسم الدواء.');
      return;
    }

    onImportMedicines(
      medicinesToImport,
      importMode,
      autoFillActiveOnImport,
      autoAssignImagesOnImport
    );
    onClose();
  };

  // Enrich the uploaded Excel rows with Active Ingredients via AI and download ready .xlsx
  const handleEnrichAndDownloadSheet = async () => {
    if (!columnMapping.name || rawRows.length === 0 || isEnrichingSheet) return;
    setErrorMsg('');
    setEnrichSuccessMsg('');

    const activeColName = columnMapping.active || 'المادة الفعالة';
    const updatedRows = rawRows.map((r) => ({ ...r }));

    // Identify rows needing active ingredient
    const targets: { rowIdx: number; med: Medicine }[] = [];
    updatedRows.forEach((row, idx) => {
      let nameVal = String(row[columnMapping.name] || '').trim();
      if (!nameVal) {
        for (const h of headers) {
          const candidate = String(row[h] || '').trim();
          if (candidate && isNaN(Number(candidate)) && candidate.length >= 2) {
            nameVal = candidate;
            break;
          }
        }
      }
      if (!nameVal) return;

      const existingActive = columnMapping.active ? String(row[columnMapping.active] || '').trim() : '';
      if (existingActive) return;

      const alphaOnly = nameVal.replace(/[0-9.\s\-_/]/g, '');
      if (alphaOnly.length < 2) return;

      targets.push({
        rowIdx: idx,
        med: {
          id: `row_${idx}`,
          name: nameVal,
          nameAr: nameVal,
          nameEn: /[a-zA-Z]/.test(nameVal) && !/[\u0600-\u06FF]/.test(nameVal) ? nameVal : '',
          active: '',
          manufacturer: columnMapping.company ? String(row[columnMapping.company] || '').trim() : '',
          price: 0,
          qty: 0,
          qty1: 0,
          qty2: 0,
          price1: 0,
          price2: 0,
          unit1: 'علبة',
          unit2: 'شريط'
        }
      });
    });

    if (targets.length === 0) {
      // Just export with existing columns
      const ws = XLSX.utils.json_to_sheet(updatedRows);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, 'الأدوية_بالمواد_الفعالة');
      XLSX.writeFile(wb, 'شيت_الأدوية_بالمواد_الفعالة.xlsx');
      setEnrichSuccessMsg('المواد الفعالة مكتملة بالفعل وتم تحميل الشيت! ✅');
      return;
    }

    setIsEnrichingSheet(true);
    setEnrichProgress({ current: 0, total: targets.length, updated: 0 });

    let filledCount = 0;
    const BATCH_SIZE = 80;

    try {
      for (let i = 0; i < targets.length; i += BATCH_SIZE) {
        const batch = targets.slice(i, i + BATCH_SIZE);
        let results: { id: string; active: string; form?: string; nameEn?: string }[] = [];

        for (let attempt = 0; attempt < 2; attempt++) {
          try {
            results = await fillActiveIngredientsBatch(batch.map((t) => t.med));
            if (results.length > 0) break;
          } catch (err) {
            if (attempt === 1) throw err;
            await new Promise((r) => setTimeout(r, 1500));
          }
        }

        const resultMap = new Map(results.map((r) => [String(r.id), r]));
        batch.forEach((t) => {
          const found = resultMap.get(String(t.med.id));
          const activeText = found?.active?.trim() || '';
          const formText = found?.form?.trim() || '';
          const enText = found?.nameEn?.trim() || t.med.nameEn || '';

          if (activeText) {
            updatedRows[t.rowIdx][activeColName] = activeText;
            filledCount++;
          } else if (updatedRows[t.rowIdx][activeColName] === undefined) {
            updatedRows[t.rowIdx][activeColName] = '';
          }

          if (formText) {
            updatedRows[t.rowIdx]['الشكل الصيدلاني'] = formText;
          }

          updatedRows[t.rowIdx]['رابط الصورة'] = getMedicineImageUrl(
            {
              ...t.med,
              active: activeText || t.med.active,
              nameEn: enText,
              dose: formText || t.med.dose
            },
            true
          );
        });

        setEnrichProgress({
          current: Math.min(i + BATCH_SIZE, targets.length),
          total: targets.length,
          updated: filledCount
        });

        if (i + BATCH_SIZE < targets.length) {
          await new Promise((r) => setTimeout(r, 300));
        }
      }

      // Ensure every remaining row also has its image link populated
      updatedRows.forEach((row) => {
        if (!row['رابط الصورة']) {
          const nameVal = String(row[columnMapping.name] || '').trim();
          const activeVal = String(row[activeColName] || '').trim();
          row['رابط الصورة'] = getMedicineImageUrl({ name: nameVal, active: activeVal }, true);
        }
      });

      // Update modal state with enriched rows & active column
      setRawRows(updatedRows);
      if (!headers.includes(activeColName)) {
        setHeaders((prev) => [...prev, activeColName]);
      }
      setColumnMapping((prev) => ({ ...prev, active: activeColName }));
      setAutoFillActiveOnImport(false);

      // Export enriched Excel file immediately
      const ws = XLSX.utils.json_to_sheet(updatedRows);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, 'الأدوية_بالمواد_الفعالة_والصور');
      XLSX.writeFile(wb, 'شيت_الأدوية_بالمواد_الفعالة_والصور.xlsx');

      setEnrichSuccessMsg(
        `تم استخراج المواد الفعالة وتعيين الصور لـ ${filledCount} صنف وتحميل الشيت الجديد جاهزاً! 🎉 يمكنك الآن الضغط على "تأكيد استيراد" لرفعه مباشرة للموقع.`
      );
    } catch (err: any) {
      setErrorMsg('حدث خطأ أثناء استخراج المواد الفعالة والصور: ' + (err.message || 'حاول مرة أخرى'));
    } finally {
      setIsEnrichingSheet(false);
      setEnrichProgress(null);
    }
  };

  // Download a sample pre-formatted Excel template for the user
  const handleDownloadTemplate = () => {
    const sampleData = [
      {
        'كود الصنف': '101',
        'الباركود': '6221123456789',
        'اسم الدواء': 'بنادول إكسترا أقراص (Panadol Extra)',
        'المادة الفعالة': 'Paracetamol + Caffeine',
        'سعر الجمهور': 45.0,
        'الرصيد بالمخزن': 20,
        'سعر الشريط': 22.5,
        'الشركة المصنعة': 'GSK'
      },
      {
        'كود الصنف': '102',
        'الباركود': '6229876543210',
        'اسم الدواء': 'كونجستال أقراص (Congestal)',
        'المادة الفعالة': 'Paracetamol + Pseudoephedrine',
        'سعر الجمهور': 31.0,
        'الرصيد بالمخزن': 15,
        'سعر الشريط': 15.5,
        'الشركة المصنعة': 'Sigma'
      },
      {
        'كود الصنف': '103',
        'الباركود': '6224567890123',
        'اسم الدواء': 'أوجمنتين 1 جم أقراص (Augmentin 1g)',
        'المادة الفعالة': 'Amoxicillin + Clavulanic Acid',
        'سعر الجمهور': 115.0,
        'الرصيد بالمخزن': 8,
        'سعر الشريط': 57.5,
        'الشركة المصنعة': 'GlaxoSmithKline'
      },
      {
        'كود الصنف': '104',
        'الباركود': '6223344556677',
        'اسم الدواء': 'أنتينال كبسول (Antinal 200mg)',
        'المادة الفعالة': 'Nifuroxazide',
        'سعر الجمهور': 36.0,
        'الرصيد بالمخزن': 12,
        'سعر الشريط': 18.0,
        'الشركة المصنعة': 'Amoun'
      }
    ];

    const ws = XLSX.utils.json_to_sheet(sampleData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'مخزون_الأدوية');
    XLSX.writeFile(wb, 'نموذج_مخزون_صيدلية_هبه.xlsx');
  };

  const previewMedicines = step === 'preview' || step === 'mapping' ? getMappedMedicines().slice(0, 5) : [];

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 bg-[#071b2a]/80 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto"
      dir="rtl"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white w-full max-w-3xl rounded-3xl p-5 sm:p-7 shadow-2xl relative border border-[#dce9f8] my-auto max-h-[92vh] flex flex-col animate-in fade-in zoom-in-95 duration-200"
      >
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-gray-100 flex-shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center shadow-xs">
              <FileSpreadsheet className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-lg sm:text-xl font-black text-[#102a43]">
                استيراد الأدوية من شيت إكسيل (Excel / CSV)
              </h3>
              <p className="text-xs text-gray-500 mt-0.5">
                إدخال مخزون صيدليتك بالكامل بضغطة زر واحدة بكل سهولة
              </p>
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

        {/* Modal Body */}
        <div className="py-4 overflow-y-auto flex-1 space-y-5">
          {errorMsg && (
            <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-2xl text-xs font-bold text-rose-700 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {step === 'upload' && (
            <div className="space-y-4">
              {/* Drag & drop upload area */}
              <div
                onDragOver={(e) => e.preventDefault()}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                className="border-2 border-dashed border-emerald-300 hover:border-emerald-500 bg-emerald-50/40 hover:bg-emerald-50/70 rounded-3xl p-8 sm:p-10 text-center cursor-pointer transition-all flex flex-col items-center justify-center group"
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".xlsx, .xls, .csv"
                  onChange={handleFileUpload}
                  className="hidden"
                />
                <div className="w-16 h-16 rounded-3xl bg-emerald-600 text-white flex items-center justify-center shadow-md mb-3 group-hover:scale-105 transition-transform">
                  <Upload className="w-8 h-8" />
                </div>
                <h4 className="text-base font-black text-gray-800 mb-1">
                  اسحب ملف الإكسيل هنا، أو اضغط لاختياره من جهازك
                </h4>
                <p className="text-xs text-gray-500 max-w-sm mb-3">
                  يدعم جميع صيغ ملفات الإكسيل (.xlsx, .xls) وشيتات (.csv) المصدرة من أي برنامج صيدلية
                </p>
                <span className="inline-flex items-center gap-1.5 bg-emerald-600 text-white text-xs font-bold px-4 py-2 rounded-xl shadow-xs">
                  <FileText className="w-4 h-4" />
                  اختيار ملف Excel من الجهاز
                </span>
              </div>

              {/* Template Download Option */}
              <div className="p-4 bg-gray-50 border border-gray-200 rounded-2xl flex items-center justify-between gap-4 flex-wrap">
                <div className="text-xs">
                  <span className="font-bold text-gray-800 block mb-0.5">هل تريد نموذج شيت إكسيل جاهز للملء؟</span>
                  <span className="text-gray-500">يمكنك تحميل نموذج معد مسبقاً بالأعمدة الأساسية (الاسم، السعر، الرصيد، الباركود).</span>
                </div>
                <button
                  type="button"
                  onClick={handleDownloadTemplate}
                  className="flex items-center gap-1.5 text-xs font-bold text-emerald-700 bg-emerald-100 hover:bg-emerald-200 px-3.5 py-2 rounded-xl transition-colors cursor-pointer flex-shrink-0"
                >
                  <Download className="w-4 h-4" />
                  <span>تحميل شيت تجريبي (.xlsx)</span>
                </button>
              </div>
            </div>
          )}

          {step === 'mapping' && (
            <div className="space-y-4">
              <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-3.5 flex items-center justify-between flex-wrap gap-2 text-xs">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  <span className="font-bold text-emerald-900">
                    تمت قراءة الملف بنجاح! تم العثور على {rawRows.length} صنف/سطر.
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setFile(null);
                    setStep('upload');
                  }}
                  className="text-xs text-gray-500 hover:text-gray-800 underline cursor-pointer"
                >
                  تغيير الملف
                </button>
              </div>

              {/* Column Mapping Selectors */}
              <div className="border border-gray-200 rounded-2xl p-4 space-y-3 bg-gray-50/50">
                <h4 className="text-xs font-black text-gray-800 flex items-center gap-1.5">
                  <Layers className="w-4 h-4 text-[#0755b8]" />
                  <span>مطابقة أعمدة الإكسيل مع بيانات الصيدلية:</span>
                </h4>
                <p className="text-[11px] text-gray-500">
                  قمنا بتحديد الأعمدة تلقائياً، ويمكنك تعديلها إذا كانت أسماء الأعمدة في شيتك مختلفة:
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  {/* Name column */}
                  <div>
                    <label className="block text-[11px] font-bold text-gray-700 mb-1">
                      عمود اسم الدواء <span className="text-rose-500">*</span>
                    </label>
                    <select
                      value={columnMapping.name}
                      onChange={(e) => setColumnMapping({ ...columnMapping, name: e.target.value })}
                      className="w-full text-xs border border-gray-300 rounded-xl px-2.5 py-2 bg-white outline-none focus:border-emerald-500 font-bold"
                    >
                      <option value="">-- اختر عمود الاسم --</option>
                      {headers.map((h) => (
                        <option key={h} value={h}>
                          {h}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Price column */}
                  <div>
                    <label className="block text-[11px] font-bold text-gray-700 mb-1">
                      عمود السعر (سعر الجمهور)
                    </label>
                    <select
                      value={columnMapping.price}
                      onChange={(e) => setColumnMapping({ ...columnMapping, price: e.target.value })}
                      className="w-full text-xs border border-gray-300 rounded-xl px-2.5 py-2 bg-white outline-none focus:border-emerald-500 font-bold"
                    >
                      <option value="">-- اختياري (بدون عمود سعر = 0 ج.م) --</option>
                      {headers.map((h) => (
                        <option key={h} value={h}>
                          {h}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Qty column */}
                  <div>
                    <label className="block text-[11px] font-bold text-gray-700 mb-1">
                      عمود الكمية / الرصيد
                    </label>
                    <select
                      value={columnMapping.qty}
                      onChange={(e) => setColumnMapping({ ...columnMapping, qty: e.target.value })}
                      className="w-full text-xs border border-gray-300 rounded-xl px-2.5 py-2 bg-white outline-none focus:border-emerald-500"
                    >
                      <option value="">-- اختياري (افتراضي: 5 علب) --</option>
                      {headers.map((h) => (
                        <option key={h} value={h}>
                          {h}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Barcode column */}
                  <div>
                    <label className="block text-[11px] font-bold text-gray-700 mb-1">
                      عمود الباركود الدولي
                    </label>
                    <select
                      value={columnMapping.barcode}
                      onChange={(e) => setColumnMapping({ ...columnMapping, barcode: e.target.value })}
                      className="w-full text-xs border border-gray-300 rounded-xl px-2.5 py-2 bg-white outline-none focus:border-emerald-500"
                    >
                      <option value="">-- اختياري --</option>
                      {headers.map((h) => (
                        <option key={h} value={h}>
                          {h}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Active ingredient */}
                  <div>
                    <label className="block text-[11px] font-bold text-gray-700 mb-1">
                      عمود المادة الفعالة
                    </label>
                    <select
                      value={columnMapping.active}
                      onChange={(e) => setColumnMapping({ ...columnMapping, active: e.target.value })}
                      className="w-full text-xs border border-gray-300 rounded-xl px-2.5 py-2 bg-white outline-none focus:border-emerald-500"
                    >
                      <option value="">-- اختياري --</option>
                      {headers.map((h) => (
                        <option key={h} value={h}>
                          {h}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Strip price */}
                  <div>
                    <label className="block text-[11px] font-bold text-gray-700 mb-1">
                      عمود سعر الشريط
                    </label>
                    <select
                      value={columnMapping.stripPrice}
                      onChange={(e) => setColumnMapping({ ...columnMapping, stripPrice: e.target.value })}
                      className="w-full text-xs border border-gray-300 rounded-xl px-2.5 py-2 bg-white outline-none focus:border-emerald-500"
                    >
                      <option value="">-- اختياري (نصف سعر العلبة افتراضياً) --</option>
                      {headers.map((h) => (
                        <option key={h} value={h}>
                          {h}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              {/* AI Active Ingredients Enrichment Panel */}
              <div className="border-2 border-indigo-200 rounded-2xl p-4 bg-gradient-to-l from-indigo-50/80 to-purple-50/60 space-y-3">
                <div className="flex items-start justify-between gap-3 flex-wrap">
                  <div className="flex items-start gap-2.5">
                    <div className="w-9 h-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center flex-shrink-0 mt-0.5">
                      <Sparkles className="w-5 h-5 text-yellow-300" />
                    </div>
                    <div>
                      <h4 className="text-xs sm:text-sm font-black text-indigo-950">
                        البحث التلقائي عن المواد الفعالة والصور ({rawRows.length} صنف)
                      </h4>
                      <p className="text-[11px] text-indigo-800/80 mt-0.5">
                        سيقوم الموقع تلقائياً بالبحث عن المادة الفعالة العلمية والصور المناسبة لكل صنف بمجرد رفع الشيت، أو يمكنك تجهيز وتحميل الشيت مكتمل الآن.
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleEnrichAndDownloadSheet}
                    disabled={!columnMapping.name || isEnrichingSheet}
                    className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-black shadow-sm transition-all cursor-pointer disabled:opacity-50 flex-shrink-0"
                  >
                    {isEnrichingSheet ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Download className="w-4 h-4" />
                    )}
                    <span>
                      {isEnrichingSheet
                        ? 'جاري جلب المواد الفعالة والصور...'
                        : 'ملء المواد الفعالة والصور وتحميل الشيت (.xlsx) ✨'}
                    </span>
                  </button>
                </div>

                {isEnrichingSheet && enrichProgress && (
                  <div className="bg-white border border-indigo-200 rounded-xl p-3 space-y-2">
                    <div className="flex items-center justify-between text-xs font-bold text-indigo-900">
                      <span>
                        جاري تحليل الأصناف: {enrichProgress.current} / {enrichProgress.total} (تم ملء {enrichProgress.updated})
                      </span>
                      <span>{Math.round((enrichProgress.current / enrichProgress.total) * 100)}%</span>
                    </div>
                    <div className="w-full h-2.5 bg-indigo-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-indigo-600 transition-all duration-300"
                        style={{ width: `${Math.round((enrichProgress.current / enrichProgress.total) * 100)}%` }}
                      />
                    </div>
                  </div>
                )}

                {enrichSuccessMsg && (
                  <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs font-bold text-emerald-800 flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                    <span>{enrichSuccessMsg}</span>
                  </div>
                )}

                <label className="flex items-center gap-2.5 cursor-pointer text-xs bg-white/80 p-2.5 rounded-xl border border-indigo-100">
                  <input
                    type="checkbox"
                    checked={autoFillActiveOnImport}
                    onChange={(e) => setAutoFillActiveOnImport(e.target.checked)}
                    className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500"
                  />
                  <span className="font-bold text-indigo-950">
                    البحث عن المواد الفعالة الناقصة وتعبئتها تلقائياً فور الاستيراد ✨
                  </span>
                </label>

                <label className="flex items-center gap-2.5 cursor-pointer text-xs bg-white/80 p-2.5 rounded-xl border border-indigo-100">
                  <input
                    type="checkbox"
                    checked={autoAssignImagesOnImport}
                    onChange={(e) => setAutoAssignImagesOnImport(e.target.checked)}
                    className="w-4 h-4 rounded text-sky-600 focus:ring-sky-500"
                  />
                  <span className="font-bold text-sky-950">
                    البحث وتعيين صور الأصناف تلقائياً حسب اسم الدواء والشكل الصيدلاني فور الاستيراد 🖼️
                  </span>
                </label>
              </div>

              {/* Import Mode Options */}
              <div className="border border-gray-200 rounded-2xl p-4 bg-white">
                <h4 className="text-xs font-bold text-gray-800 mb-2">طريقة تطبيق البيانات:</h4>
                <div className="space-y-2">
                  <label className="flex items-start gap-2.5 cursor-pointer text-xs p-2 rounded-xl hover:bg-gray-50 border border-transparent hover:border-gray-200">
                    <input
                      type="radio"
                      name="importMode"
                      checked={importMode === 'merge'}
                      onChange={() => setImportMode('merge')}
                      className="mt-0.5 text-emerald-600 focus:ring-emerald-500"
                    />
                    <div>
                      <span className="font-bold text-gray-900 block">
                        إضافة للمخزون الحالي وتحديث الأسعار (موصى به)
                      </span>
                      <span className="text-[11px] text-gray-500">
                        سيتم الاحتفاظ بالأدوية الحالية، وتحديث سعر ورصيد أي دواء مكرر، وإضافة الأصناف الجديدة.
                      </span>
                    </div>
                  </label>

                  <label className="flex items-start gap-2.5 cursor-pointer text-xs p-2 rounded-xl hover:bg-gray-50 border border-transparent hover:border-gray-200">
                    <input
                      type="radio"
                      name="importMode"
                      checked={importMode === 'replace'}
                      onChange={() => setImportMode('replace')}
                      className="mt-0.5 text-rose-600 focus:ring-rose-500"
                    />
                    <div>
                      <span className="font-bold text-rose-800 block">
                        استبدال كامل للمخزون (مسح الأدوية الحالية والاعتماد فقط على الشيت)
                      </span>
                      <span className="text-[11px] text-gray-500">
                        سيتم استبدال الـ {existingCount} صنف الموجودين حالياً بأصناف شيت الإكسيل بالكامل.
                      </span>
                    </div>
                  </label>
                </div>
              </div>

              {/* Live Preview Table */}
              <div>
                <h4 className="text-xs font-black text-gray-800 mb-2 flex items-center justify-between">
                  <span>معاينة لأول 5 أصناف من الشيت:</span>
                  <span className="text-[11px] font-normal text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md">
                    إجمالي الأصناف: {rawRows.length} صنف
                  </span>
                </h4>
                <div className="border border-gray-200 rounded-xl overflow-x-auto">
                  <table className="w-full text-right text-xs">
                    <thead className="bg-gray-100 border-b border-gray-200 text-gray-600 font-bold">
                      <tr>
                        <th className="p-2">الصورة</th>
                        <th className="p-2">اسم الدواء</th>
                        <th className="p-2">السعر</th>
                        <th className="p-2">الرصيد</th>
                        <th className="p-2">المادة الفعالة</th>
                        <th className="p-2">الباركود</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {previewMedicines.map((m, i) => (
                        <tr key={i} className="hover:bg-gray-50">
                          <td className="p-2">
                            <MedicineThumbnail
                              medicine={m}
                              className="w-11 h-11 rounded-lg"
                              showBadge={false}
                            />
                          </td>
                          <td className="p-2 font-bold text-gray-900">
                            <div>{m.name}</div>
                            {m.dose && <span className="text-[10px] text-sky-700 font-semibold">{m.dose}</span>}
                          </td>
                          <td className="p-2 text-emerald-700 font-bold">{m.price} ج.م</td>
                          <td className="p-2">{m.qty} علبة</td>
                          <td className="p-2 text-[11px]">
                            {m.active ? (
                              <span className="text-indigo-800 font-bold bg-indigo-50 px-2 py-0.5 rounded-md inline-block">
                                {m.active}
                              </span>
                            ) : isEnrichingPreview ? (
                              <span className="inline-flex items-center gap-1 text-indigo-600 font-bold">
                                <Loader2 className="w-3 h-3 animate-spin" />
                                جاري البحث...
                              </span>
                            ) : (
                              <span className="text-gray-500">سيتم ملؤها تلقائياً ✨</span>
                            )}
                          </td>
                          <td className="p-2 font-mono text-[11px] text-gray-400">{m.barcode || '—'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer Buttons */}
        <div className="pt-4 border-t border-gray-100 flex items-center justify-between gap-3 flex-shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 rounded-xl border border-gray-200 text-gray-700 text-xs font-bold hover:bg-gray-50 transition-colors cursor-pointer"
          >
            إلغاء
          </button>

          {step === 'mapping' && (
            <button
              type="button"
              onClick={handleConfirmImport}
              disabled={!columnMapping.name}
              className={`flex items-center gap-2 px-6 py-2.5 rounded-xl text-white text-xs sm:text-sm font-black shadow-md transition-all cursor-pointer ${
                !columnMapping.name
                  ? 'bg-gray-400 cursor-not-allowed'
                  : 'bg-emerald-600 hover:bg-emerald-700 active:scale-95'
              }`}
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>تأكيد استيراد {getMappedMedicines().length} صنف إلى المخزون 🚀</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
