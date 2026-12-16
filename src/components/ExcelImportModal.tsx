import React, { useState, useRef } from 'react';
import * as XLSX from 'xlsx';
import { Medicine } from '../types';
import { getMedicineImageUrl } from '../utils/medicineImage';
import {
  FileSpreadsheet,
  Upload,
  CheckCircle2,
  AlertCircle,
  Download,
  X,
  FileText,
  RefreshCw,
  Layers,
  ArrowRight
} from 'lucide-react';

interface ExcelImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  onImportMedicines: (importedMeds: Medicine[], mode: 'merge' | 'replace') => void;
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
  const [isProcessing, setIsProcessing] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [step, setStep] = useState<'upload' | 'mapping' | 'preview'>('upload');
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  // Smart detect column headers based on common Egyptian pharmacy software (Pharmacy, Yosr, Matrix, etc.)
  const detectColumns = (cols: string[]) => {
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
      c.toLowerCase().replace(/[\s_\-\/]/g, '').trim();

    cols.forEach((col) => {
      const n = normCol(col);

      // Name detection
      if (!mapping.name && (n.includes('اسم') || n.includes('صنف') || n.includes('دواء') || n.includes('name') || n.includes('item') || n.includes('trade') || n.includes('descr') || n.includes('product'))) {
        mapping.name = col;
      }
      // Price detection (سعر الجمهور / سعر البيع)
      else if (!mapping.price && (n.includes('سعر') || n.includes('جمهور') || n.includes('بيع') || n.includes('price') || n.includes('rate') || n.includes('cost'))) {
        if (!n.includes('شريط') && !n.includes('strip')) {
          mapping.price = col;
        }
      }
      // Strip price
      else if (!mapping.stripPrice && (n.includes('سعرشريط') || n.includes('سعر_شريط') || (n.includes('شريط') && n.includes('سعر')) || n.includes('stripprice'))) {
        mapping.stripPrice = col;
      }
      // Quantity / Stock detection
      else if (!mapping.qty && (n.includes('كمي') || n.includes('رصيد') || n.includes('مخزن') || n.includes('عدد') || n.includes('qty') || n.includes('stock') || n.includes('balance') || n.includes('count'))) {
        if (!n.includes('شريط') && !n.includes('strip')) {
          mapping.qty = col;
        }
      }
      // Barcode detection (ONLY true barcode keywords - NEVER 'شريط')
      else if (!mapping.barcode && (n.includes('باركود') || n.includes('barcode') || n.includes('upc') || n.includes('ean') || n.includes('bar_code'))) {
        mapping.barcode = col;
      }
      // Code detection
      else if (!mapping.code && (n.includes('كود') || n.includes('code') || n.includes('id') || n.includes('رقم_الصنف') || n.includes('item_no'))) {
        mapping.code = col;
      }
      // Active ingredient detection
      else if (!mapping.active && (n.includes('ماده') || n.includes('فعال') || n.includes('active') || n.includes('generic') || n.includes('composition'))) {
        mapping.active = col;
      }
      // Company / Manufacturer
      else if (!mapping.company && (n.includes('شرك') || n.includes('مصنع') || n.includes('company') || n.includes('manufact') || n.includes('supplier'))) {
        mapping.company = col;
      }
    });

    // Fallbacks if not auto-detected
    if (!mapping.name && cols.length > 0) mapping.name = cols[0];
    if (!mapping.price && cols.length > 1) mapping.price = cols[1];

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
        const json: any[] = XLSX.utils.sheet_to_json(worksheet, { defval: '' });

        if (!json || json.length === 0) {
          throw new Error('شيت الإكسيل فارغ ولا يحتوي على صفوف بيانات.');
        }

        const firstRow = json[0];
        const extractedHeaders = Object.keys(firstRow);

        setHeaders(extractedHeaders);
        setRawRows(json);
        detectColumns(extractedHeaders);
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
        // 1. Medicine Name detection with multi-column fallback
        let nameVal = String(row[columnMapping.name] || '').trim();
        if (!nameVal) {
          // If the mapped column was empty for this specific row, search other columns
          for (const h of headers) {
            const candidate = String(row[h] || '').trim();
            if (candidate && isNaN(Number(candidate)) && candidate.length >= 2 && !candidate.startsWith('http') && candidate !== 'null' && candidate !== 'undefined') {
              nameVal = candidate;
              break;
            }
          }
        }
        if (!nameVal) return null; // Skip only empty spacer or blank footer rows

        // 2. Price parsing
        const rawPriceStr = String(row[columnMapping.price] || '0');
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

        medItem.img = getMedicineImageUrl(medItem);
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

    onImportMedicines(medicinesToImport, importMode);
    onClose();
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
                      عمود السعر (سعر الجمهور) <span className="text-rose-500">*</span>
                    </label>
                    <select
                      value={columnMapping.price}
                      onChange={(e) => setColumnMapping({ ...columnMapping, price: e.target.value })}
                      className="w-full text-xs border border-gray-300 rounded-xl px-2.5 py-2 bg-white outline-none focus:border-emerald-500 font-bold"
                    >
                      <option value="">-- اختر عمود السعر --</option>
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
                          <td className="p-2 font-bold text-gray-900">{m.name}</td>
                          <td className="p-2 text-emerald-700 font-bold">{m.price} ج.م</td>
                          <td className="p-2">{m.qty} علبة</td>
                          <td className="p-2 text-gray-500 text-[11px]">{m.active || '—'}</td>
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
              disabled={!columnMapping.name || !columnMapping.price}
              className={`flex items-center gap-2 px-6 py-2.5 rounded-xl text-white text-xs sm:text-sm font-black shadow-md transition-all cursor-pointer ${
                !columnMapping.name || !columnMapping.price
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
