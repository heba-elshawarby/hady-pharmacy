import { Medicine } from '../types';

export type DepartmentId = 'all' | 'medicines' | 'cosmetics' | 'mens';

export interface DepartmentDef {
  id: DepartmentId;
  name: string;
  icon: string;
  description: string;
  accentColor: string;
  activeBg: string;
  textColor: string;
}

export interface CategoryDef {
  id: string;
  name: string;
  icon: string;
  dept: 'medicines' | 'cosmetics' | 'mens';
  description: string;
  accentColor: string;
  badgeBg: string;
  badgeText: string;
}

export const DEPARTMENTS: DepartmentDef[] = [
  {
    id: 'all',
    name: '🌟 كل الأقسام',
    icon: '🌟',
    description: 'كافة الأدوية والمستحضرات المتاحة في الصيدلية',
    accentColor: '#0755b8',
    activeBg: 'bg-[#0755b8] text-white shadow-md',
    textColor: 'text-[#0755b8]'
  },
  {
    id: 'medicines',
    name: '💊 قسم الأدوية',
    icon: '💊',
    description: 'أدوية شراب، مضادات حيوية، مسكنات، وأدوية علاجية متكاملة',
    accentColor: '#0755b8',
    activeBg: 'bg-[#0755b8] text-white shadow-md',
    textColor: 'text-[#0755b8]'
  },
  {
    id: 'cosmetics',
    name: '🧴 قسم المستحضرات',
    icon: '🧴',
    description: 'شامبو، زيوت وسيروم، كريمات وترطيب، وغسول عناية شخصية',
    accentColor: '#db2777',
    activeBg: 'bg-[#db2777] text-white shadow-md',
    textColor: 'text-[#db2777]'
  },
  {
    id: 'mens',
    name: '⚡ صحة وحيوية الرجل',
    icon: '⚡',
    description: 'مقويات ونشاط عام، منتجات وقاية وعناية خاصة، ومكملات رجالية',
    accentColor: '#1e3a8a',
    activeBg: 'bg-[#1e3a8a] text-white shadow-md',
    textColor: 'text-[#1e3a8a]'
  }
];

export const MEDICINE_CATEGORIES: CategoryDef[] = [
  {
    id: 'all_meds',
    name: 'كل الأدوية',
    icon: '💊',
    dept: 'medicines',
    description: 'كافة الأدوية العلاجية والمستلزمات الصيدلانية',
    accentColor: '#0755b8',
    badgeBg: 'bg-blue-50',
    badgeText: 'text-blue-700'
  },
  {
    id: 'syrup',
    name: 'أدوية شراب',
    icon: '🥄',
    dept: 'medicines',
    description: 'أدوية الشراب والمعلقات ونقط الفم للأطفال والكبار',
    accentColor: '#d97706',
    badgeBg: 'bg-amber-50',
    badgeText: 'text-amber-800'
  },
  {
    id: 'antibiotic',
    name: 'مضادات حيوية',
    icon: '💊',
    dept: 'medicines',
    description: 'مضادات حيوية لمكافحة العدوى والالتهابات البكتيرية',
    accentColor: '#dc2626',
    badgeBg: 'bg-rose-50',
    badgeText: 'text-rose-800'
  },
  {
    id: 'pain',
    name: 'مسكنات وحرارة',
    icon: '⚡',
    dept: 'medicines',
    description: 'مسكنات الصداع والآلام وخافضات الحرارة والالتهاب',
    accentColor: '#ea580c',
    badgeBg: 'bg-orange-50',
    badgeText: 'text-orange-800'
  },
  {
    id: 'diabetes',
    name: 'أدوية السكر',
    icon: '🩸',
    dept: 'medicines',
    description: 'أدوية تنظيم نسبة الجلوكوز والإنسولين ومستلزمات السكري',
    accentColor: '#7c3aed',
    badgeBg: 'bg-purple-50',
    badgeText: 'text-purple-800'
  },
  {
    id: 'hypertension',
    name: 'أدوية الضغط والقلب',
    icon: '🫀',
    dept: 'medicines',
    description: 'أدوية تنظيم ضغط الدم وصحة القلب والأوعية الدموية',
    accentColor: '#0284c7',
    badgeBg: 'bg-sky-50',
    badgeText: 'text-sky-800'
  },
  {
    id: 'digestive',
    name: 'المعدة والهضم',
    icon: '🍃',
    dept: 'medicines',
    description: 'أدوية الحموضة والقولون والمطهرات المعوية والتقلصات',
    accentColor: '#059669',
    badgeBg: 'bg-emerald-50',
    badgeText: 'text-emerald-800'
  },
  {
    id: 'vitamins',
    name: 'فيتامينات ومقويات',
    icon: '🛡️',
    dept: 'medicines',
    description: 'مكملات غذائية وفيتامينات لدعم المناعة والنشاط',
    accentColor: '#ca8a04',
    badgeBg: 'bg-yellow-50',
    badgeText: 'text-yellow-900'
  },
  {
    id: 'cold_flu',
    name: 'برد وإنفلونزا',
    icon: '🤧',
    dept: 'medicines',
    description: 'أدوية علاج نزلات البرد والرشح والاحتقان والحساسية',
    accentColor: '#0891b2',
    badgeBg: 'bg-cyan-50',
    badgeText: 'text-cyan-800'
  },
  {
    id: 'otc',
    name: 'أدوية بدون وصفة (OTC)',
    icon: '🟢',
    dept: 'medicines',
    description: 'أدوية آمنة يمكن صرفها مباشرة بدون تذكرة طبية',
    accentColor: '#16a34a',
    badgeBg: 'bg-green-50',
    badgeText: 'text-green-800'
  },
  {
    id: 'other_meds',
    name: 'أدوية علاجية أخرى',
    icon: '🩺',
    dept: 'medicines',
    description: 'أدوية وعلاجات متنوعة متوفرة بالصيدلية',
    accentColor: '#475569',
    badgeBg: 'bg-slate-50',
    badgeText: 'text-slate-800'
  }
];

export const COSMETICS_CATEGORIES: CategoryDef[] = [
  {
    id: 'all_cosmetics',
    name: 'كل المستحضرات',
    icon: '✨',
    dept: 'cosmetics',
    description: 'كافة مستحضرات التجميل والعناية بالبشرة والشعر',
    accentColor: '#db2777',
    badgeBg: 'bg-pink-50',
    badgeText: 'text-pink-800'
  },
  {
    id: 'hair_shampoo',
    name: 'شامبو وعناية بالشعر',
    icon: '🧴',
    dept: 'cosmetics',
    description: 'شامبو، بلسم، حمام كريم، وعلاجات تساقط وقشرة الشعر',
    accentColor: '#be185d',
    badgeBg: 'bg-pink-50',
    badgeText: 'text-pink-800'
  },
  {
    id: 'oils_serum',
    name: 'زيوت وسيروم',
    icon: '🫒',
    dept: 'cosmetics',
    description: 'زيوت طبيعية، سيروم للشعر والبشرة، ومغذيات عضوية',
    accentColor: '#b45309',
    badgeBg: 'bg-amber-50',
    badgeText: 'text-amber-800'
  },
  {
    id: 'creams_moisturizer',
    name: 'كريمات وترطيب',
    icon: '💆',
    dept: 'cosmetics',
    description: 'كريمات ترطيب البشرة واليدين، علاج الجفاف، والتفتيح',
    accentColor: '#ec4899',
    badgeBg: 'bg-rose-50',
    badgeText: 'text-rose-800'
  },
  {
    id: 'cleanser_face',
    name: 'غسول وعناية شخصية',
    icon: '🧼',
    dept: 'cosmetics',
    description: 'غسول للوجه، صابون طبي، مزيلات عرق، وعناية يومية',
    accentColor: '#0d9488',
    badgeBg: 'bg-teal-50',
    badgeText: 'text-teal-800'
  },
  {
    id: 'sunscreen_beauty',
    name: 'واقي شمس وتجميل',
    icon: '☀️',
    dept: 'cosmetics',
    description: 'صن بلوك، واقيات شمس، ومستحضرات تجميلية',
    accentColor: '#e11d48',
    badgeBg: 'bg-red-50',
    badgeText: 'text-red-800'
  },
  {
    id: 'baby_care',
    name: 'عناية بالطفل',
    icon: '🍼',
    dept: 'cosmetics',
    description: 'شامبو وكريمات الأطفال ومنتجات العناية بالبشرة الحساسة',
    accentColor: '#8b5cf6',
    badgeBg: 'bg-violet-50',
    badgeText: 'text-violet-800'
  }
];

export const MENS_CATEGORIES: CategoryDef[] = [
  {
    id: 'all_mens',
    name: 'كل منتجات صحة الرجل',
    icon: '⚡',
    dept: 'mens',
    description: 'كافة منتجات ومكملات صحة وحيوية الرجل والوقاية الخاصة',
    accentColor: '#1e3a8a',
    badgeBg: 'bg-indigo-50',
    badgeText: 'text-indigo-900'
  },
  {
    id: 'mens_vitality',
    name: 'مقويات ونشاط عام',
    icon: '⚡',
    dept: 'mens',
    description: 'مقويات النشاط والحيوية والقدرة المصرح بها طبياً',
    accentColor: '#2563eb',
    badgeBg: 'bg-blue-50',
    badgeText: 'text-blue-800'
  },
  {
    id: 'mens_protection',
    name: 'منتجات وقاية وعناية خاصة',
    icon: '🛡️',
    dept: 'mens',
    description: 'منتجات الوقاية والعوازل والعناية الزوجية الخاصة (مثل الواقي وديوركس)',
    accentColor: '#475569',
    badgeBg: 'bg-slate-100',
    badgeText: 'text-slate-800'
  },
  {
    id: 'mens_supplements',
    name: 'فيتامينات ومكملات للرجال',
    icon: '💪',
    dept: 'mens',
    description: 'جنسنج، رويال جيلي، زنك، أوميجا، ومقويات طاقة طبيعية',
    accentColor: '#059669',
    badgeBg: 'bg-emerald-50',
    badgeText: 'text-emerald-800'
  }
];

export const STORE_CATEGORIES: CategoryDef[] = [
  ...MEDICINE_CATEGORIES,
  ...COSMETICS_CATEGORIES,
  ...MENS_CATEGORIES
];

/**
 * Determine the department of a medicine:
 * Returns 'medicines', 'cosmetics', or 'mens'
 */
export function getMedicineDepartment(m: Medicine): 'medicines' | 'cosmetics' | 'mens' {
  // 1. Explicit department property
  if (m.department === 'mens') return 'mens';
  if (m.department === 'cosmetics') return 'cosmetics';
  if (m.department === 'medicines') return 'medicines';

  // 2. Check explicit category field
  if (m.category) {
    const c = m.category.toLowerCase();
    if (
      c.startsWith('mens') ||
      c === 'all_mens' ||
      c.includes('رجال') ||
      c.includes('حيوية') ||
      c.includes('واقي') ||
      c.includes('وافي') ||
      c.includes('condom') ||
      c.includes('منشط')
    ) {
      return 'mens';
    }
    if (
      c === 'cosmetics' ||
      c === 'all_cosmetics' ||
      c.startsWith('cosmetic') ||
      c.includes('hair') ||
      c.includes('shampoo') ||
      c.includes('oil') ||
      c.includes('cream') ||
      c.includes('cleanser') ||
      c.includes('تجميل') ||
      c.includes('مستحضر') ||
      c.includes('شامبو') ||
      c.includes('زيت') ||
      c.includes('كريم') ||
      c.includes('بشرة') ||
      c.includes('شعر') ||
      c.includes('غسول')
    ) {
      return 'cosmetics';
    }
    if (
      c === 'medicines' ||
      c === 'all_meds' ||
      c === 'syrup' ||
      c === 'antibiotic' ||
      c === 'pain' ||
      c === 'diabetes' ||
      c === 'hypertension' ||
      c === 'digestive' ||
      c === 'vitamins' ||
      c === 'cold_flu' ||
      c === 'otc' ||
      c.includes('دواء') ||
      c.includes('شراب') ||
      c.includes('مضاد') ||
      c.includes('سكر') ||
      c.includes('ضغط') ||
      c.includes('مسكن')
    ) {
      return 'medicines';
    }
  }

  const text = `${m.name || ''} ${m.nameAr || ''} ${m.nameEn || ''} ${m.active || ''} ${m.group || ''} ${m.dose || ''} ${m.details || ''}`.toLowerCase();

  // 3. Men's Vitality & Protection Keywords (Top priority check)
  const isCondomOrProtection =
    (text.includes('واقي') && !text.includes('واقي شمس') && !text.includes('شمس') && !text.includes('sunscreen')) ||
    text.includes('وافي') ||
    text.includes('كوندوم') ||
    text.includes('condom') ||
    text.includes('ديوركس') ||
    text.includes('durex') ||
    text.includes('مزلق حميمي');

  const mensVitalityKeywords = [
    'فياجرا',
    'viagra',
    'سياليس',
    'cialis',
    'سيلدينافيل',
    'sildenafil',
    'تادالافيل',
    'tadalafil',
    'فاردينافيل',
    'vardenafil',
    'ليفيترا',
    'levitra',
    'سنافي',
    'snafi',
    'اريك',
    'erec',
    'كاماجرا',
    'kamagra',
    'دابوكستين',
    'dapoxetine',
    'بريلجي',
    'priligy',
    'جويبوكس',
    'joypox',
    'فايركتا',
    'firecta',
    'نيرهاسيلدا',
    'nerhasilda',
    'تادالونج',
    'tadalong',
    'حيوية الرجل',
    'صحة الرجل'
  ];

  if (isCondomOrProtection || mensVitalityKeywords.some((kw) => text.includes(kw))) {
    return 'mens';
  }

  // 4. Check dose form or unit for cosmetics
  const dose = (m.dose || '').toLowerCase();
  const unit1 = (m.unit1 || '').toLowerCase();
  if (
    dose.includes('شامبو') ||
    dose.includes('زيت') ||
    dose.includes('كريم') ||
    dose.includes('لوشن') ||
    dose.includes('غسول') ||
    dose.includes('سيروم') ||
    dose.includes('shampoo') ||
    dose.includes('serum') ||
    dose.includes('lotion') ||
    dose.includes('cleanser') ||
    unit1.includes('شامبو') ||
    unit1.includes('زيت') ||
    unit1.includes('كريم')
  ) {
    return 'cosmetics';
  }

  // 5. Keyword scan for Cosmetics
  const cosmeticKeywords = [
    'شامبو',
    'shampoo',
    'زيت شعر',
    'زيت لوز',
    'زيت جوز',
    'زيت زيتون',
    'سيروم',
    'serum',
    'غسول',
    'cleanser',
    'face wash',
    'body wash',
    'سيرافيه',
    'cerave',
    'لاروش',
    'la roche',
    'بيبانثين',
    'bepanthen',
    'فازلين',
    'vaseline',
    'واقي شمس',
    'صن بلوك',
    'سان بلوك',
    'sunscreen',
    'sun block',
    'sunblock',
    'لوشن',
    'lotion',
    'مرطب',
    'تفتيح',
    'تجميل',
    'عناية بالبشرة',
    'عناية بالشعر',
    'مزيل عرق',
    'deodorant',
    'معجون اسنان',
    'toothpaste',
    'بلسم',
    'conditioner',
    'حمام كريم',
    'سكراب',
    'scrub',
    'سانوسان',
    'sanosan'
  ];

  for (const kw of cosmeticKeywords) {
    if (text.includes(kw)) {
      return 'cosmetics';
    }
  }

  // Fallback default: medicines
  return 'medicines';
}

/**
 * Determine precise category ID of a medicine
 */
export function getMedicineCategory(m: Medicine): string {
  const dept = getMedicineDepartment(m);

  // 1. Direct category match if set
  if (m.category) {
    const c = m.category.toLowerCase();
    // Men's Health matches
    if (c === 'mens_protection' || c.includes('واقي') || c.includes('وافي') || c.includes('condom') || c.includes('durex')) return 'mens_protection';
    if (c === 'mens_supplements' || c.includes('جنسنج') || c.includes('رويال') || c.includes('ginseng')) return 'mens_supplements';
    if (c === 'mens_vitality' || c.includes('مقوي') || c.includes('منشط') || c.includes('فياجرا') || c.includes('سياليس')) return 'mens_vitality';
    if (c === 'all_mens' || c.startsWith('mens')) return 'all_mens';

    // Cosmetics matches
    if (c === 'hair_shampoo' || c.includes('شامبو') || c.includes('shampoo')) return 'hair_shampoo';
    if (c === 'oils_serum' || c.includes('زيت') || c.includes('سيروم') || c.includes('oil') || c.includes('serum')) return 'oils_serum';
    if (c === 'creams_moisturizer' || c.includes('كريم') || c.includes('ترطيب') || c.includes('cream')) return 'creams_moisturizer';
    if (c === 'cleanser_face' || c.includes('غسول') || c.includes('cleanser')) return 'cleanser_face';
    if (c === 'sunscreen_beauty' || c.includes('واقي شمس') || c.includes('sunscreen')) return 'sunscreen_beauty';
    if (c === 'baby_care' || c.includes('أطفال') || c.includes('طفل') || c.includes('baby')) return 'baby_care';
    if (c === 'cosmetics' || c === 'all_cosmetics') return 'all_cosmetics';

    // Medicine matches
    if (c === 'syrup' || c.includes('شراب') || c.includes('syrup')) return 'syrup';
    if (c === 'antibiotic' || c.includes('مضاد') || c.includes('antibiotic')) return 'antibiotic';
    if (c === 'pain' || c.includes('مسكن') || c.includes('حرارة') || c.includes('pain')) return 'pain';
    if (c === 'diabetes' || c.includes('سكر') || c.includes('diabetes')) return 'diabetes';
    if (c === 'hypertension' || c.includes('ضغط') || c.includes('قلب') || c.includes('hypertension')) return 'hypertension';
    if (c === 'digestive' || c.includes('هضم') || c.includes('معدة') || c.includes('digestive')) return 'digestive';
    if (c === 'vitamins' || c.includes('فيتامين') || c.includes('مكمل') || c.includes('vitamin')) return 'vitamins';
    if (c === 'cold_flu' || c.includes('برد') || c.includes('إنفلونزا') || c.includes('flu') || c.includes('cold')) return 'cold_flu';
    if (c === 'otc' || c.includes('otc') || c.includes('بدون وصفة')) return 'otc';
  }

  const text = `${m.name || ''} ${m.nameAr || ''} ${m.nameEn || ''} ${m.active || ''} ${m.group || ''} ${m.dose || ''} ${m.details || ''}`.toLowerCase();

  // If department is Men's Health & Vitality
  if (dept === 'mens') {
    if (
      text.includes('واقي') ||
      text.includes('وافي') ||
      text.includes('كوندوم') ||
      text.includes('condom') ||
      text.includes('ديوركس') ||
      text.includes('durex') ||
      text.includes('مزلق') ||
      text.includes('حماية')
    ) {
      return 'mens_protection';
    }
    if (
      text.includes('جنسنج') ||
      text.includes('ginseng') ||
      text.includes('رويال جيلي') ||
      text.includes('royal jelly') ||
      text.includes('زنك') ||
      text.includes('zinc') ||
      text.includes('ماكا') ||
      text.includes('maca') ||
      text.includes('تريبولوس') ||
      text.includes('tribulus')
    ) {
      return 'mens_supplements';
    }
    return 'mens_vitality';
  }

  // If department is Cosmetics
  if (dept === 'cosmetics') {
    if (text.includes('شامبو') || text.includes('shampoo') || text.includes('بلسم') || text.includes('شعر')) {
      return 'hair_shampoo';
    }
    if (text.includes('زيت') || text.includes('oil') || text.includes('سيروم') || text.includes('serum')) {
      return 'oils_serum';
    }
    if (text.includes('غسول') || text.includes('cleanser') || text.includes('صابون') || text.includes('مزيل عرق')) {
      return 'cleanser_face';
    }
    if (text.includes('واقي شمس') || text.includes('sunscreen') || text.includes('sun block') || text.includes('مكياج')) {
      return 'sunscreen_beauty';
    }
    if (text.includes('طفل') || text.includes('اطفال') || text.includes('بيبي') || text.includes('حفاض')) {
      return 'baby_care';
    }
    if (text.includes('كريم') || text.includes('cream') || text.includes('ترطيب') || text.includes('مرطب') || text.includes('لوشن')) {
      return 'creams_moisturizer';
    }
    return 'all_cosmetics';
  }

  // If department is Medicines:
  // 1. Syrups & Liquids
  if (
    text.includes('شراب') ||
    text.includes('شرب') ||
    text.includes('syrup') ||
    /\bsyr\b/.test(text) ||
    /\bsusp\b/.test(text) ||
    text.includes('معلق') ||
    text.includes('suspension') ||
    text.includes('نقط فم') ||
    text.includes('نقط للرضع') ||
    text.includes('نقط للاطفال') ||
    text.includes('oral drops') ||
    text.includes('دروبس')
  ) {
    return 'syrup';
  }

  // 2. Antibiotics
  if (
    text.includes('مضاد حيوي') ||
    text.includes('مضادات حيوية') ||
    text.includes('antibiotic') ||
    text.includes('أوجمنتين') ||
    text.includes('اوجمنتين') ||
    text.includes('augmentin') ||
    text.includes('هاي بيوتك') ||
    text.includes('hibiotic') ||
    text.includes('كيورام') ||
    text.includes('curam') ||
    text.includes('فلوموكس') ||
    text.includes('flumox') ||
    text.includes('إيموكس') ||
    text.includes('ايموكس') ||
    text.includes('emox') ||
    text.includes('كلافولانات') ||
    text.includes('كلافولانيك') ||
    text.includes('clavulanic') ||
    text.includes('زيثروماكس') ||
    text.includes('zithromax') ||
    text.includes('أزيثروميسين') ||
    text.includes('ازيثروميسين') ||
    text.includes('azithromycin') ||
    text.includes('كيبوريكس') ||
    text.includes('ceporex') ||
    text.includes('سوبراكس') ||
    text.includes('suprax') ||
    text.includes('تاريفيد') ||
    text.includes('tarivid') ||
    text.includes('تافانيك') ||
    text.includes('tavanic') ||
    text.includes('فلوكسامو') ||
    text.includes('floxamo') ||
    text.includes('سيبروفلوكساسين') ||
    text.includes('ciprofloxacin') ||
    text.includes('سيفوتاكس') ||
    text.includes('cefotax') ||
    text.includes('أموكسيسيلين') ||
    text.includes('اموكسيسيلين') ||
    text.includes('amoxicillin') ||
    text.includes('ampicillin') ||
    text.includes('sulbactam') ||
    text.includes('cefixime') ||
    text.includes('ceftriaxone') ||
    text.includes('cefadroxil') ||
    text.includes('cephalexin') ||
    text.includes('cefdinir') ||
    text.includes('cefuroxime') ||
    text.includes('levofloxacin') ||
    text.includes('moxifloxacin') ||
    text.includes('ofloxacin') ||
    text.includes('doxycycline') ||
    text.includes('clarithromycin') ||
    text.includes('erythromycin') ||
    text.includes('clindamycin') ||
    text.includes('fusidic') ||
    text.includes('gentamicin') ||
    text.includes('lincomycin') ||
    text.includes('كلاسيد') ||
    text.includes('klacid')
  ) {
    return 'antibiotic';
  }

  // 3. Cold & Flu
  if (
    text.includes('كونجستال') ||
    text.includes('congestal') ||
    text.includes('123') ||
    text.includes('كومتركس') ||
    text.includes('comtrex') ||
    text.includes('فلو') ||
    text.includes('flu') ||
    text.includes('برد') ||
    text.includes('رشح') ||
    text.includes('احتقان') ||
    text.includes('كولد') ||
    text.includes('cold') ||
    text.includes('كحة') ||
    text.includes('كحه') ||
    text.includes('سعال') ||
    text.includes('cough') ||
    text.includes('أوبلكس') ||
    text.includes('اوبلكس') ||
    text.includes('oplex') ||
    text.includes('برونشيكم') ||
    text.includes('bronchicum') ||
    text.includes('تلفاست') ||
    text.includes('telfast') ||
    text.includes('زيرتك') ||
    text.includes('zyrtec') ||
    text.includes('كلاريتين') ||
    text.includes('claritine') ||
    text.includes('cetirizine') ||
    text.includes('levocetirizine') ||
    text.includes('loratadine') ||
    text.includes('desloratadine') ||
    text.includes('fexofenadine') ||
    text.includes('pseudoephedrine') ||
    text.includes('chlorpheniramine') ||
    text.includes('ambroxol') ||
    text.includes('bromhexine') ||
    text.includes('acetylcysteine') ||
    text.includes('carbocisteine') ||
    text.includes('montelukast') ||
    text.includes('salbutamol') ||
    text.includes('budesonide') ||
    text.includes('fluticasone') ||
    text.includes('oxymetazoline') ||
    text.includes('xylometazoline')
  ) {
    return 'cold_flu';
  }

  // 4. Diabetes
  if (
    text.includes('سكر') ||
    text.includes('سكري') ||
    text.includes('diabetes') ||
    text.includes('جلوكوفاج') ||
    text.includes('glucophage') ||
    text.includes('ميتفورمين') ||
    text.includes('metformin') ||
    text.includes('أماريل') ||
    text.includes('amaryl') ||
    text.includes('جليمبيريد') ||
    text.includes('جليميبيريد') ||
    text.includes('glimepiride') ||
    text.includes('gliclazide') ||
    text.includes('جانوفيا') ||
    text.includes('januvia') ||
    text.includes('سيتاجليبتين') ||
    text.includes('sitagliptin') ||
    text.includes('جالفس') ||
    text.includes('galvus') ||
    text.includes('فيلداجليبتين') ||
    text.includes('vildagliptin') ||
    text.includes('linagliptin') ||
    text.includes('empagliflozin') ||
    text.includes('dapagliflozin') ||
    text.includes('pioglitazone') ||
    text.includes('دايمكرون') ||
    text.includes('diamicron') ||
    text.includes('فورسيجا') ||
    text.includes('forxiga') ||
    text.includes('إنسولين') ||
    text.includes('insulin')
  ) {
    return 'diabetes';
  }

  // 5. Blood pressure & Heart
  if (
    text.includes('ضغط') ||
    text.includes('الضغط') ||
    text.includes('قلب') ||
    text.includes('hypertension') ||
    text.includes('blood pressure') ||
    text.includes('كونكور') ||
    text.includes('concor') ||
    text.includes('بيسوبرولول') ||
    text.includes('bisoprolol') ||
    text.includes('نورفاسك') ||
    text.includes('norvasc') ||
    text.includes('أملوديبين') ||
    text.includes('amlodipine') ||
    text.includes('كابوتين') ||
    text.includes('capoten') ||
    text.includes('كابوتريل') ||
    text.includes('captopril') ||
    text.includes('إكسفورج') ||
    text.includes('exforge') ||
    text.includes('فالسارتان') ||
    text.includes('valsartan') ||
    text.includes('losartan') ||
    text.includes('candesartan') ||
    text.includes('telmisartan') ||
    text.includes('irbesartan') ||
    text.includes('ramipril') ||
    text.includes('enalapril') ||
    text.includes('lisinopril') ||
    text.includes('nebivolol') ||
    text.includes('carvedilol') ||
    text.includes('atenolol') ||
    text.includes('atorvastatin') ||
    text.includes('rosuvastatin') ||
    text.includes('simvastatin') ||
    text.includes('furosemide') ||
    text.includes('spironolactone') ||
    text.includes('clopidogrel') ||
    text.includes('rivaroxaban') ||
    text.includes('apixaban') ||
    text.includes('ناتريليكس') ||
    text.includes('natrilix') ||
    text.includes('إنديرال') ||
    text.includes('inderal')
  ) {
    return 'hypertension';
  }

  // 6. Digestive & Stomach
  if (
    text.includes('هضم') ||
    text.includes('معدة') ||
    text.includes('حموضة') ||
    text.includes('إسهال') ||
    text.includes('امساك') ||
    text.includes('إمساك') ||
    text.includes('قولون') ||
    text.includes('digestive') ||
    text.includes('stomach') ||
    text.includes('antinal') ||
    text.includes('أنتينال') ||
    text.includes('نيفوروكسازيد') ||
    text.includes('nifuroxazide') ||
    text.includes('جاستروزول') ||
    text.includes('gastrozole') ||
    text.includes('أوميبرازول') ||
    text.includes('omeprazole') ||
    text.includes('esomeprazole') ||
    text.includes('lansoprazole') ||
    text.includes('rabeprazole') ||
    text.includes('famotidine') ||
    text.includes('كونترولوك') ||
    text.includes('controloc') ||
    text.includes('بانتوبرازول') ||
    text.includes('pantoprazole') ||
    text.includes('موتيليوم') ||
    text.includes('motilium') ||
    text.includes('domperidone') ||
    text.includes('itopride') ||
    text.includes('mebeverine') ||
    text.includes('trimebutine') ||
    text.includes('simethicone') ||
    text.includes('lactulose') ||
    text.includes('bisacodyl') ||
    text.includes('hyoscine') ||
    text.includes('silymarin') ||
    text.includes('مترونيدازول') ||
    text.includes('فلاجيل') ||
    text.includes('flagyl') ||
    text.includes('metronidazole')
  ) {
    return 'digestive';
  }

  // 7. Vitamins & Supplements
  if (
    text.includes('فيتامين') ||
    text.includes('مكمل') ||
    text.includes('vitamin') ||
    text.includes('أوميجا') ||
    text.includes('omega') ||
    text.includes('زنك') ||
    text.includes('zinc') ||
    text.includes('كالسيوم') ||
    text.includes('calcium') ||
    text.includes('حديد') ||
    text.includes('iron') ||
    text.includes('دافاليندي') ||
    text.includes('d3') ||
    text.includes('cholecalciferol') ||
    text.includes('folic') ||
    text.includes('cyanocobalamin') ||
    text.includes('methylcobalamin') ||
    text.includes('thiamine') ||
    text.includes('pyridoxine') ||
    text.includes('ascorbic') ||
    text.includes('biotin') ||
    text.includes('magnesium') ||
    text.includes('selenium') ||
    text.includes('multivitamin')
  ) {
    return 'vitamins';
  }

  // 8. Pain & Fever
  if (
    text.includes('مسكن') ||
    text.includes('حرارة') ||
    text.includes('صداع') ||
    text.includes('بانادول') ||
    text.includes('panadol') ||
    text.includes('باراسيتامول') ||
    text.includes('paracetamol') ||
    text.includes('acetaminophen') ||
    text.includes('بروفين') ||
    text.includes('brufen') ||
    text.includes('إيبوبروفين') ||
    text.includes('ibuprofen') ||
    text.includes('كيتوفان') ||
    text.includes('ketofan') ||
    text.includes('كتافلام') ||
    text.includes('cataflam') ||
    text.includes('diclofenac') ||
    text.includes('ketoprofen') ||
    text.includes('ketorolac') ||
    text.includes('meloxicam') ||
    text.includes('celecoxib') ||
    text.includes('etoricoxib') ||
    text.includes('naproxen') ||
    text.includes('piroxicam') ||
    text.includes('chymotrypsin') ||
    text.includes('سيتال') ||
    text.includes('cetal')
  ) {
    return 'pain';
  }

  // 9. OTC
  if (m.otc && m.otc.toLowerCase().includes('otc')) {
    return 'otc';
  }

  return 'other_meds';
}

export function getCategoryBadgeInfo(categoryId: string): {
  label: string;
  icon: string;
  className: string;
  dept: 'medicines' | 'cosmetics' | 'mens';
} {
  switch (categoryId) {
    // Men's Health & Vitality categories
    case 'mens_vitality':
      return { label: 'مقويات ونشاط', icon: '⚡', className: 'bg-blue-50 text-blue-900 border-blue-200', dept: 'mens' };
    case 'mens_protection':
      return { label: 'وقاية وعناية خاصة', icon: '🛡️', className: 'bg-slate-100 text-slate-800 border-slate-300', dept: 'mens' };
    case 'mens_supplements':
      return { label: 'مكملات للرجال', icon: '💪', className: 'bg-emerald-50 text-emerald-800 border-emerald-200', dept: 'mens' };
    case 'all_mens':
      return { label: 'صحة وحيوية الرجل', icon: '⚡', className: 'bg-indigo-50 text-indigo-900 border-indigo-200', dept: 'mens' };

    // Medicine categories
    case 'syrup':
      return { label: 'شراب وسوائل', icon: '🥄', className: 'bg-amber-50 text-amber-800 border-amber-200', dept: 'medicines' };
    case 'antibiotic':
      return { label: 'مضاد حيوي', icon: '💊', className: 'bg-rose-50 text-rose-800 border-rose-200', dept: 'medicines' };
    case 'pain':
      return { label: 'مسكن وحرارة', icon: '⚡', className: 'bg-orange-50 text-orange-800 border-orange-200', dept: 'medicines' };
    case 'diabetes':
      return { label: 'أدوية سكر', icon: '🩸', className: 'bg-purple-50 text-purple-800 border-purple-200', dept: 'medicines' };
    case 'hypertension':
      return { label: 'ضغط وقلب', icon: '🫀', className: 'bg-sky-50 text-sky-800 border-sky-200', dept: 'medicines' };
    case 'digestive':
      return { label: 'معدة وهضم', icon: '🍃', className: 'bg-emerald-50 text-emerald-800 border-emerald-200', dept: 'medicines' };
    case 'vitamins':
      return { label: 'فيتامينات ومناعة', icon: '🛡️', className: 'bg-yellow-50 text-yellow-900 border-yellow-200', dept: 'medicines' };
    case 'cold_flu':
      return { label: 'برد وإنفلونزا', icon: '🤧', className: 'bg-cyan-50 text-cyan-800 border-cyan-200', dept: 'medicines' };
    case 'otc':
      return { label: 'بدون وصفة OTC', icon: '🟢', className: 'bg-green-50 text-green-800 border-green-200', dept: 'medicines' };
    case 'all_meds':
    case 'other_meds':
      return { label: 'أدوية علاجية', icon: '🩺', className: 'bg-blue-50 text-blue-800 border-blue-200', dept: 'medicines' };

    // Cosmetics categories
    case 'hair_shampoo':
      return { label: 'شامبو وشعر', icon: '🧴', className: 'bg-pink-50 text-pink-800 border-pink-200', dept: 'cosmetics' };
    case 'oils_serum':
      return { label: 'زيوت وسيروم', icon: '🫒', className: 'bg-amber-50 text-amber-900 border-amber-200', dept: 'cosmetics' };
    case 'creams_moisturizer':
      return { label: 'كريمات وترطيب', icon: '💆', className: 'bg-rose-50 text-rose-800 border-rose-200', dept: 'cosmetics' };
    case 'cleanser_face':
      return { label: 'غسول وعناية', icon: '🧼', className: 'bg-teal-50 text-teal-800 border-teal-200', dept: 'cosmetics' };
    case 'sunscreen_beauty':
      return { label: 'واقي شمس وتجميل', icon: '☀️', className: 'bg-red-50 text-red-800 border-red-200', dept: 'cosmetics' };
    case 'baby_care':
      return { label: 'عناية بالأطفال', icon: '🍼', className: 'bg-violet-50 text-violet-800 border-violet-200', dept: 'cosmetics' };
    case 'cosmetics':
    case 'all_cosmetics':
      return { label: 'مستحضرات وتجميل', icon: '✨', className: 'bg-pink-50 text-pink-800 border-pink-200', dept: 'cosmetics' };

    default:
      return { label: 'صنف متوفر', icon: '✓', className: 'bg-blue-50 text-blue-800 border-blue-200', dept: 'medicines' };
  }
}

/**
 * Automatically detect the most accurate department and category from medicine properties
 * (name, active ingredient, dosage form, unit, details) without being stuck on old/generic labels.
 */
export function detectSmartDepartmentAndCategory(m: Partial<Medicine>): {
  department: 'medicines' | 'cosmetics' | 'mens';
  category: string;
} {
  const probe = {
    ...m,
    department: undefined,
    category: undefined
  } as Medicine;

  const department = getMedicineDepartment(probe);
  const category = getMedicineCategory({
    ...probe,
    department
  });

  return { department, category };
}

/**
 * Auto-classify a full list of medicines into their accurate departments & categories.
 */
export function autoClassifyInventoryList(medicines: Medicine[]): {
  updatedMedicines: Medicine[];
  changedCount: number;
} {
  let changedCount = 0;
  const updatedMedicines = medicines.map((med) => {
    const detected = detectSmartDepartmentAndCategory(med);
    if (med.department !== detected.department || med.category !== detected.category) {
      changedCount++;
      return {
        ...med,
        department: detected.department,
        category: detected.category
      };
    }
    return med;
  });

  return { updatedMedicines, changedCount };
}
