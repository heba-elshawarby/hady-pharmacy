import { Medicine } from '../types';
import { norm, isAvailable, getUnitOptions } from '../services/api';

/**
 * Comprehensive dictionary of active ingredient synonyms (Arabic & English)
 * mapped to a canonical key.
 */
export const ACTIVE_INGREDIENT_CANONICAL_MAP: Record<string, {
  canonicalKey: string;
  nameAr: string;
  nameEn: string;
}> = {
  // Paracetamol / Acetaminophen
  paracetamol: { canonicalKey: 'paracetamol', nameAr: 'باراسيتامول', nameEn: 'Paracetamol' },
  acetaminophen: { canonicalKey: 'paracetamol', nameAr: 'باراسيتامول', nameEn: 'Paracetamol' },
  apap: { canonicalKey: 'paracetamol', nameAr: 'باراسيتامول', nameEn: 'Paracetamol' },
  باراسيتامول: { canonicalKey: 'paracetamol', nameAr: 'باراسيتامول', nameEn: 'Paracetamol' },
  باراسيتمال: { canonicalKey: 'paracetamol', nameAr: 'باراسيتامول', nameEn: 'Paracetamol' },
  بارسيتامول: { canonicalKey: 'paracetamol', nameAr: 'باراسيتامول', nameEn: 'Paracetamol' },
  باراسيتامولل: { canonicalKey: 'paracetamol', nameAr: 'باراسيتامول', nameEn: 'Paracetamol' },
  اسيتامينوفين: { canonicalKey: 'paracetamol', nameAr: 'باراسيتامول', nameEn: 'Paracetamol' },
  اسيتامينوفينن: { canonicalKey: 'paracetamol', nameAr: 'باراسيتامول', nameEn: 'Paracetamol' },
  استامينوفين: { canonicalKey: 'paracetamol', nameAr: 'باراسيتامول', nameEn: 'Paracetamol' },

  // Caffeine
  caffeine: { canonicalKey: 'caffeine', nameAr: 'كافيين', nameEn: 'Caffeine' },
  caffein: { canonicalKey: 'caffeine', nameAr: 'كافيين', nameEn: 'Caffeine' },
  كافيين: { canonicalKey: 'caffeine', nameAr: 'كافيين', nameEn: 'Caffeine' },
  كافين: { canonicalKey: 'caffeine', nameAr: 'كافيين', nameEn: 'Caffeine' },

  // Ibuprofen
  ibuprofen: { canonicalKey: 'ibuprofen', nameAr: 'إيبوبروفين', nameEn: 'Ibuprofen' },
  ibuprofene: { canonicalKey: 'ibuprofen', nameAr: 'إيبوبروفين', nameEn: 'Ibuprofen' },
  ايبوبروفين: { canonicalKey: 'ibuprofen', nameAr: 'إيبوبروفين', nameEn: 'Ibuprofen' },
  ابوبروفين: { canonicalKey: 'ibuprofen', nameAr: 'إيبوبروفين', nameEn: 'Ibuprofen' },
  بروفين: { canonicalKey: 'ibuprofen', nameAr: 'إيبوبروفين', nameEn: 'Ibuprofen' },

  // Ketoprofen
  ketoprofen: { canonicalKey: 'ketoprofen', nameAr: 'كيتوبروفين', nameEn: 'Ketoprofen' },
  كيتوبروفين: { canonicalKey: 'ketoprofen', nameAr: 'كيتوبروفين', nameEn: 'Ketoprofen' },
  كيتوبروفينن: { canonicalKey: 'ketoprofen', nameAr: 'كيتوبروفين', nameEn: 'Ketoprofen' },

  // Diclofenac (Sodium & Potassium)
  diclofenac: { canonicalKey: 'diclofenac', nameAr: 'ديكلوفيناك', nameEn: 'Diclofenac' },
  'diclofenac sodium': { canonicalKey: 'diclofenac', nameAr: 'ديكلوفيناك', nameEn: 'Diclofenac' },
  'diclofenac potassium': { canonicalKey: 'diclofenac', nameAr: 'ديكلوفيناك', nameEn: 'Diclofenac' },
  'diclofenac diethylamine': { canonicalKey: 'diclofenac', nameAr: 'ديكلوفيناك', nameEn: 'Diclofenac' },
  ديكلوفيناك: { canonicalKey: 'diclofenac', nameAr: 'ديكلوفيناك', nameEn: 'Diclofenac' },
  'ديكلوفيناك صوديوم': { canonicalKey: 'diclofenac', nameAr: 'ديكلوفيناك', nameEn: 'Diclofenac' },
  'ديكلوفيناك بوتاسيوم': { canonicalKey: 'diclofenac', nameAr: 'ديكلوفيناك', nameEn: 'Diclofenac' },

  // Amoxicillin & Clavulanic acid
  amoxicillin: { canonicalKey: 'amoxicillin', nameAr: 'أموكسيسيلين', nameEn: 'Amoxicillin' },
  amoxycillin: { canonicalKey: 'amoxicillin', nameAr: 'أموكسيسيلين', nameEn: 'Amoxicillin' },
  اموكسيسيلين: { canonicalKey: 'amoxicillin', nameAr: 'أموكسيسيلين', nameEn: 'Amoxicillin' },
  اموكسيسيللين: { canonicalKey: 'amoxicillin', nameAr: 'أموكسيسيلين', nameEn: 'Amoxicillin' },
  اموكسيلين: { canonicalKey: 'amoxicillin', nameAr: 'أموكسيسيلين', nameEn: 'Amoxicillin' },
  clavulanic: { canonicalKey: 'clavulanic_acid', nameAr: 'حمض الكلافولانيك', nameEn: 'Clavulanic Acid' },
  clavulanate: { canonicalKey: 'clavulanic_acid', nameAr: 'حمض الكلافولانيك', nameEn: 'Clavulanic Acid' },
  'clavulanic acid': { canonicalKey: 'clavulanic_acid', nameAr: 'حمض الكلافولانيك', nameEn: 'Clavulanic Acid' },
  كلافولانات: { canonicalKey: 'clavulanic_acid', nameAr: 'حمض الكلافولانيك', nameEn: 'Clavulanic Acid' },
  كلافولانيك: { canonicalKey: 'clavulanic_acid', nameAr: 'حمض الكلافولانيك', nameEn: 'Clavulanic Acid' },
  'حمض الكلافولانيك': { canonicalKey: 'clavulanic_acid', nameAr: 'حمض الكلافولانيك', nameEn: 'Clavulanic Acid' },

  // Pseudoephedrine
  pseudoephedrine: { canonicalKey: 'pseudoephedrine', nameAr: 'سودوإيفيدرين', nameEn: 'Pseudoephedrine' },
  بسودوايفيدرين: { canonicalKey: 'pseudoephedrine', nameAr: 'سودوإيفيدرين', nameEn: 'Pseudoephedrine' },
  سودوايفيدرين: { canonicalKey: 'pseudoephedrine', nameAr: 'سودوإيفيدرين', nameEn: 'Pseudoephedrine' },
  بسودوإيفيدرين: { canonicalKey: 'pseudoephedrine', nameAr: 'سودوإيفيدرين', nameEn: 'Pseudoephedrine' },

  // Chlorpheniramine
  chlorpheniramine: { canonicalKey: 'chlorpheniramine', nameAr: 'كلورفينيرامين', nameEn: 'Chlorpheniramine' },
  chlorphenamine: { canonicalKey: 'chlorpheniramine', nameAr: 'كلورفينيرامين', nameEn: 'Chlorpheniramine' },
  كلورفينيرامين: { canonicalKey: 'chlorpheniramine', nameAr: 'كلورفينيرامين', nameEn: 'Chlorpheniramine' },
  كلورفينامين: { canonicalKey: 'chlorpheniramine', nameAr: 'كلورفينيرامين', nameEn: 'Chlorpheniramine' },

  // Nifuroxazide
  nifuroxazide: { canonicalKey: 'nifuroxazide', nameAr: 'نيفوروكسازيد', nameEn: 'Nifuroxazide' },
  نيفوروكسازيد: { canonicalKey: 'nifuroxazide', nameAr: 'نيفوروكسازيد', nameEn: 'Nifuroxazide' },
  نيفروكسازيد: { canonicalKey: 'nifuroxazide', nameAr: 'نيفوروكسازيد', nameEn: 'Nifuroxazide' },

  // Metronidazole
  metronidazole: { canonicalKey: 'metronidazole', nameAr: 'ميترونيدازول', nameEn: 'Metronidazole' },
  ميترونيدازول: { canonicalKey: 'metronidazole', nameAr: 'ميترونيدازول', nameEn: 'Metronidazole' },
  مترونيدازول: { canonicalKey: 'metronidazole', nameAr: 'ميترونيدازول', nameEn: 'Metronidazole' },

  // Bisoprolol
  bisoprolol: { canonicalKey: 'bisoprolol', nameAr: 'بيسوبرولول', nameEn: 'Bisoprolol' },
  بيسوبرولول: { canonicalKey: 'bisoprolol', nameAr: 'بيسوبرولول', nameEn: 'Bisoprolol' },
  بايسوبرولول: { canonicalKey: 'bisoprolol', nameAr: 'بيسوبرولول', nameEn: 'Bisoprolol' },

  // Omeprazole
  omeprazole: { canonicalKey: 'omeprazole', nameAr: 'أوميبرازول', nameEn: 'Omeprazole' },
  اوميبرازول: { canonicalKey: 'omeprazole', nameAr: 'أوميبرازول', nameEn: 'Omeprazole' },

  // Esomeprazole
  esomeprazole: { canonicalKey: 'esomeprazole', nameAr: 'إيزوميبرازول', nameEn: 'Esomeprazole' },
  ايزوميبرازول: { canonicalKey: 'esomeprazole', nameAr: 'إيزوميبرازول', nameEn: 'Esomeprazole' },

  // Pantoprazole
  pantoprazole: { canonicalKey: 'pantoprazole', nameAr: 'بانتوبرازول', nameEn: 'Pantoprazole' },
  بانتوبرازول: { canonicalKey: 'pantoprazole', nameAr: 'بانتوبرازول', nameEn: 'Pantoprazole' },

  // Azithromycin
  azithromycin: { canonicalKey: 'azithromycin', nameAr: 'أزيثرومايسين', nameEn: 'Azithromycin' },
  ازيثرومايسين: { canonicalKey: 'azithromycin', nameAr: 'أزيثرومايسين', nameEn: 'Azithromycin' },
  ازيثرومايسينن: { canonicalKey: 'azithromycin', nameAr: 'أزيثرومايسين', nameEn: 'Azithromycin' },

  // Ciprofloxacin
  ciprofloxacin: { canonicalKey: 'ciprofloxacin', nameAr: 'سيبروفلوكساسين', nameEn: 'Ciprofloxacin' },
  سيبروفلوكساسين: { canonicalKey: 'ciprofloxacin', nameAr: 'سيبروفلوكساسين', nameEn: 'Ciprofloxacin' },

  // Cetirizine
  cetirizine: { canonicalKey: 'cetirizine', nameAr: 'سيتريزين', nameEn: 'Cetirizine' },
  سيتريزين: { canonicalKey: 'cetirizine', nameAr: 'سيتريزين', nameEn: 'Cetirizine' },

  // Loratadine
  loratadine: { canonicalKey: 'loratadine', nameAr: 'لوراتادين', nameEn: 'Loratadine' },
  لوراتادين: { canonicalKey: 'loratadine', nameAr: 'لوراتادين', nameEn: 'Loratadine' },

  // Metformin
  metformin: { canonicalKey: 'metformin', nameAr: 'ميتفورمين', nameEn: 'Metformin' },
  ميتفورمين: { canonicalKey: 'metformin', nameAr: 'ميتفورمين', nameEn: 'Metformin' },

  // Amlodipine
  amlodipine: { canonicalKey: 'amlodipine', nameAr: 'أملوديبين', nameEn: 'Amlodipine' },
  املوديبين: { canonicalKey: 'amlodipine', nameAr: 'أملوديبين', nameEn: 'Amlodipine' },

  // Atorvastatin
  atorvastatin: { canonicalKey: 'atorvastatin', nameAr: 'أتورفاستاتين', nameEn: 'Atorvastatin' },
  اتورفاستاتين: { canonicalKey: 'atorvastatin', nameAr: 'أتورفاستاتين', nameEn: 'Atorvastatin' },

  // Aspirin / Acetylsalicylic acid
  aspirin: { canonicalKey: 'aspirin', nameAr: 'حمض أسيتيل ساليسيليك (أسبرين)', nameEn: 'Aspirin' },
  'acetylsalicylic acid': { canonicalKey: 'aspirin', nameAr: 'حمض أسيتيل ساليسيليك (أسبرين)', nameEn: 'Aspirin' },
  اسبرين: { canonicalKey: 'aspirin', nameAr: 'حمض أسيتيل ساليسيليك (أسبرين)', nameEn: 'Aspirin' },
  'حمض اسيتيل ساليسيليك': { canonicalKey: 'aspirin', nameAr: 'حمض أسيتيل ساليسيليك (أسبرين)', nameEn: 'Aspirin' }
};

/**
 * Egyptian Brand Names mapped to their primary active ingredient structure.
 * This guarantees that even if a specific brand is not in the pharmacy or out of stock,
 * searching for it immediately finds in-stock substitutes with identical active ingredients!
 */
export const POPULAR_EGYPTIAN_BRAND_ACTIVE_MAP: Record<string, {
  canonicalKeys: string[];
  activeLabelAr: string;
  activeLabelEn: string;
  genericNote?: string;
}> = {
  // Paracetamol Single-Ingredient Brands
  بانادول: {
    canonicalKeys: ['paracetamol'],
    activeLabelAr: 'باراسيتامول 500 مجم (Paracetamol)',
    activeLabelEn: 'Paracetamol 500mg',
    genericNote: 'مسكن آمن وخافض للحرارة'
  },
  'بانادول ازرق': {
    canonicalKeys: ['paracetamol'],
    activeLabelAr: 'باراسيتامول 500 مجم (Paracetamol)',
    activeLabelEn: 'Paracetamol 500mg'
  },
  'بانادول ادفانس': {
    canonicalKeys: ['paracetamol'],
    activeLabelAr: 'باراسيتامول 500 مجم (Paracetamol)',
    activeLabelEn: 'Paracetamol 500mg'
  },
  panadol: {
    canonicalKeys: ['paracetamol'],
    activeLabelAr: 'باراسيتامول 500 مجم (Paracetamol)',
    activeLabelEn: 'Paracetamol 500mg'
  },
  سيتال: {
    canonicalKeys: ['paracetamol'],
    activeLabelAr: 'باراسيتامول (Paracetamol)',
    activeLabelEn: 'Paracetamol'
  },
  cetal: {
    canonicalKeys: ['paracetamol'],
    activeLabelAr: 'باراسيتامول (Paracetamol)',
    activeLabelEn: 'Paracetamol'
  },
  بارامول: {
    canonicalKeys: ['paracetamol'],
    activeLabelAr: 'باراسيتامول (Paracetamol)',
    activeLabelEn: 'Paracetamol'
  },
  paramol: {
    canonicalKeys: ['paracetamol'],
    activeLabelAr: 'باراسيتامول (Paracetamol)',
    activeLabelEn: 'Paracetamol'
  },
  ابيمول: {
    canonicalKeys: ['paracetamol'],
    activeLabelAr: 'باراسيتامول (Paracetamol)',
    activeLabelEn: 'Paracetamol'
  },
  abimol: {
    canonicalKeys: ['paracetamol'],
    activeLabelAr: 'باراسيتامول (Paracetamol)',
    activeLabelEn: 'Paracetamol'
  },
  ادول: {
    canonicalKeys: ['paracetamol'],
    activeLabelAr: 'باراسيتامول (Paracetamol)',
    activeLabelEn: 'Paracetamol'
  },
  adol: {
    canonicalKeys: ['paracetamol'],
    activeLabelAr: 'باراسيتامول (Paracetamol)',
    activeLabelEn: 'Paracetamol'
  },
  بيرال: {
    canonicalKeys: ['paracetamol'],
    activeLabelAr: 'باراسيتامول (Paracetamol)',
    activeLabelEn: 'Paracetamol'
  },
  pyral: {
    canonicalKeys: ['paracetamol'],
    activeLabelAr: 'باراسيتامول (Paracetamol)',
    activeLabelEn: 'Paracetamol'
  },

  // Paracetamol + Caffeine Combos
  'بانادول اكسترا': {
    canonicalKeys: ['caffeine', 'paracetamol'],
    activeLabelAr: 'باراسيتامول + كافيين (Paracetamol + Caffeine)',
    activeLabelEn: 'Paracetamol + Caffeine'
  },
  'panadol extra': {
    canonicalKeys: ['caffeine', 'paracetamol'],
    activeLabelAr: 'باراسيتامول + كافيين (Paracetamol + Caffeine)',
    activeLabelEn: 'Paracetamol + Caffeine'
  },
  'سيتال بلس': {
    canonicalKeys: ['caffeine', 'paracetamol'],
    activeLabelAr: 'باراسيتامول + كافيين (Paracetamol + Caffeine)',
    activeLabelEn: 'Paracetamol + Caffeine'
  },

  // Ibuprofen Brands
  بروفين: {
    canonicalKeys: ['ibuprofen'],
    activeLabelAr: 'إيبوبروفين (Ibuprofen)',
    activeLabelEn: 'Ibuprofen'
  },
  brufen: {
    canonicalKeys: ['ibuprofen'],
    activeLabelAr: 'إيبوبروفين (Ibuprofen)',
    activeLabelEn: 'Ibuprofen'
  },
  ماركوفين: {
    canonicalKeys: ['ibuprofen'],
    activeLabelAr: 'إيبوبروفين (Ibuprofen)',
    activeLabelEn: 'Ibuprofen'
  },
  الترافلام: {
    canonicalKeys: ['ibuprofen'],
    activeLabelAr: 'إيبوبروفين (Ibuprofen)',
    activeLabelEn: 'Ibuprofen'
  },

  // Ketoprofen Brands
  كيتوفان: {
    canonicalKeys: ['ketoprofen'],
    activeLabelAr: 'كيتوبروفين (Ketoprofen)',
    activeLabelEn: 'Ketoprofen'
  },
  ketofan: {
    canonicalKeys: ['ketoprofen'],
    activeLabelAr: 'كيتوبروفين (Ketoprofen)',
    activeLabelEn: 'Ketoprofen'
  },
  بروفينيد: {
    canonicalKeys: ['ketoprofen'],
    activeLabelAr: 'كيتوبروفين (Ketoprofen)',
    activeLabelEn: 'Ketoprofen'
  },
  'باي بروفينيد': {
    canonicalKeys: ['ketoprofen'],
    activeLabelAr: 'كيتوبروفين (Ketoprofen)',
    activeLabelEn: 'Ketoprofen'
  },
  'bi-profenid': {
    canonicalKeys: ['ketoprofen'],
    activeLabelAr: 'كيتوبروفين (Ketoprofen)',
    activeLabelEn: 'Ketoprofen'
  },

  // Diclofenac Brands
  فولتارين: {
    canonicalKeys: ['diclofenac'],
    activeLabelAr: 'ديكلوفيناك (Diclofenac)',
    activeLabelEn: 'Diclofenac'
  },
  voltaren: {
    canonicalKeys: ['diclofenac'],
    activeLabelAr: 'ديكلوفيناك (Diclofenac)',
    activeLabelEn: 'Diclofenac'
  },
  كتفلام: {
    canonicalKeys: ['diclofenac'],
    activeLabelAr: 'ديكلوفيناك بوتاسيوم (Diclofenac Potassium)',
    activeLabelEn: 'Diclofenac Potassium'
  },
  cataflam: {
    canonicalKeys: ['diclofenac'],
    activeLabelAr: 'ديكلوفيناك بوتاسيوم (Diclofenac Potassium)',
    activeLabelEn: 'Diclofenac Potassium'
  },
  كتافست: {
    canonicalKeys: ['diclofenac'],
    activeLabelAr: 'ديكلوفيناك بوتاسيوم فوار (Catafast)',
    activeLabelEn: 'Diclofenac Potassium'
  },
  catafast: {
    canonicalKeys: ['diclofenac'],
    activeLabelAr: 'ديكلوفيناك بوتاسيوم (Diclofenac Potassium)',
    activeLabelEn: 'Diclofenac Potassium'
  },
  ديكلوفين: {
    canonicalKeys: ['diclofenac'],
    activeLabelAr: 'ديكلوفيناك (Diclofenac)',
    activeLabelEn: 'Diclofenac'
  },
  declophen: {
    canonicalKeys: ['diclofenac'],
    activeLabelAr: 'ديكلوفيناك (Diclofenac)',
    activeLabelEn: 'Diclofenac'
  },
  دولفين: {
    canonicalKeys: ['diclofenac'],
    activeLabelAr: 'ديكلوفيناك (Diclofenac)',
    activeLabelEn: 'Diclofenac'
  },

  // Amoxicillin + Clavulanic Acid Brands
  اوجمنتين: {
    canonicalKeys: ['amoxicillin', 'clavulanic_acid'],
    activeLabelAr: 'أموكسيسيلين + حمض الكلافولانيك (Amoxicillin + Clavulanic Acid)',
    activeLabelEn: 'Amoxicillin + Clavulanic Acid'
  },
  augmentin: {
    canonicalKeys: ['amoxicillin', 'clavulanic_acid'],
    activeLabelAr: 'أموكسيسيلين + حمض الكلافولانيك (Amoxicillin + Clavulanic Acid)',
    activeLabelEn: 'Amoxicillin + Clavulanic Acid'
  },
  'هاي بيوتك': {
    canonicalKeys: ['amoxicillin', 'clavulanic_acid'],
    activeLabelAr: 'أموكسيسيلين + حمض الكلافولانيك (Amoxicillin + Clavulanic Acid)',
    activeLabelEn: 'Amoxicillin + Clavulanic Acid'
  },
  hibiotic: {
    canonicalKeys: ['amoxicillin', 'clavulanic_acid'],
    activeLabelAr: 'أموكسيسيلين + حمض الكلافولانيك (Amoxicillin + Clavulanic Acid)',
    activeLabelEn: 'Amoxicillin + Clavulanic Acid'
  },
  كيورام: {
    canonicalKeys: ['amoxicillin', 'clavulanic_acid'],
    activeLabelAr: 'أموكسيسيلين + حمض الكلافولانيك (Amoxicillin + Clavulanic Acid)',
    activeLabelEn: 'Amoxicillin + Clavulanic Acid'
  },
  curam: {
    canonicalKeys: ['amoxicillin', 'clavulanic_acid'],
    activeLabelAr: 'أموكسيسيلين + حمض الكلافولانيك (Amoxicillin + Clavulanic Acid)',
    activeLabelEn: 'Amoxicillin + Clavulanic Acid'
  },
  ميجاموكس: {
    canonicalKeys: ['amoxicillin', 'clavulanic_acid'],
    activeLabelAr: 'أموكسيسيلين + حمض الكلافولانيك (Amoxicillin + Clavulanic Acid)',
    activeLabelEn: 'Amoxicillin + Clavulanic Acid'
  },
  megamox: {
    canonicalKeys: ['amoxicillin', 'clavulanic_acid'],
    activeLabelAr: 'أموكسيسيلين + حمض الكلافولانيك (Amoxicillin + Clavulanic Acid)',
    activeLabelEn: 'Amoxicillin + Clavulanic Acid'
  },

  // Cold Combo Brands (Paracetamol + Pseudoephedrine + Chlorpheniramine)
  كونجستال: {
    canonicalKeys: ['chlorpheniramine', 'paracetamol', 'pseudoephedrine'],
    activeLabelAr: 'باراسيتامول + سودوإيفيدرين + كلورفينيرامين (Congestal Combo)',
    activeLabelEn: 'Paracetamol + Pseudoephedrine + Chlorpheniramine'
  },
  congestal: {
    canonicalKeys: ['chlorpheniramine', 'paracetamol', 'pseudoephedrine'],
    activeLabelAr: 'باراسيتامول + سودوإيفيدرين + كلورفينيرامين (Congestal Combo)',
    activeLabelEn: 'Paracetamol + Pseudoephedrine + Chlorpheniramine'
  },
  كومتركس: {
    canonicalKeys: ['chlorpheniramine', 'paracetamol', 'pseudoephedrine'],
    activeLabelAr: 'باراسيتامول + سودوإيفيدرين + كلورفينيرامين',
    activeLabelEn: 'Paracetamol + Pseudoephedrine + Chlorpheniramine'
  },
  comtrex: {
    canonicalKeys: ['chlorpheniramine', 'paracetamol', 'pseudoephedrine'],
    activeLabelAr: 'باراسيتامول + سودوإيفيدرين + كلورفينيرامين',
    activeLabelEn: 'Paracetamol + Pseudoephedrine + Chlorpheniramine'
  },
  '123': {
    canonicalKeys: ['chlorpheniramine', 'paracetamol', 'pseudoephedrine'],
    activeLabelAr: 'باراسيتامول + سودوإيفيدرين + كلورفينيرامين (1, 2, 3)',
    activeLabelEn: 'Paracetamol + Pseudoephedrine + Chlorpheniramine'
  },
  فلورست: {
    canonicalKeys: ['chlorpheniramine', 'paracetamol', 'pseudoephedrine'],
    activeLabelAr: 'باراسيتامول + سودوإيفيدرين + كلورفينيرامين',
    activeLabelEn: 'Paracetamol + Pseudoephedrine + Chlorpheniramine'
  },

  // Antinal / Nifuroxazide
  انتينال: {
    canonicalKeys: ['nifuroxazide'],
    activeLabelAr: 'نيفوروكسازيد 200 مجم (Nifuroxazide)',
    activeLabelEn: 'Nifuroxazide 200mg'
  },
  antinal: {
    canonicalKeys: ['nifuroxazide'],
    activeLabelAr: 'نيفوروكسازيد 200 مجم (Nifuroxazide)',
    activeLabelEn: 'Nifuroxazide 200mg'
  },
  دروتازيد: {
    canonicalKeys: ['nifuroxazide'],
    activeLabelAr: 'نيفوروكسازيد (Nifuroxazide)',
    activeLabelEn: 'Nifuroxazide'
  },
  drotazide: {
    canonicalKeys: ['nifuroxazide'],
    activeLabelAr: 'نيفوروكسازيد (Nifuroxazide)',
    activeLabelEn: 'Nifuroxazide'
  },

  // Metronidazole / Flagyl
  فلاجيل: {
    canonicalKeys: ['metronidazole'],
    activeLabelAr: 'ميترونيدازول (Metronidazole)',
    activeLabelEn: 'Metronidazole'
  },
  flagyl: {
    canonicalKeys: ['metronidazole'],
    activeLabelAr: 'ميترونيدازول (Metronidazole)',
    activeLabelEn: 'Metronidazole'
  },
  امريزول: {
    canonicalKeys: ['metronidazole'],
    activeLabelAr: 'ميترونيدازول (Metronidazole)',
    activeLabelEn: 'Metronidazole'
  },
  amrizole: {
    canonicalKeys: ['metronidazole'],
    activeLabelAr: 'ميترونيدازول (Metronidazole)',
    activeLabelEn: 'Metronidazole'
  },

  // Bisoprolol / Concor
  كونكور: {
    canonicalKeys: ['bisoprolol'],
    activeLabelAr: 'بيسوبرولول فيومارات (Bisoprolol)',
    activeLabelEn: 'Bisoprolol Fumarate'
  },
  concor: {
    canonicalKeys: ['bisoprolol'],
    activeLabelAr: 'بيسوبرولول فيومارات (Bisoprolol)',
    activeLabelEn: 'Bisoprolol Fumarate'
  },
  بيسوكارد: {
    canonicalKeys: ['bisoprolol'],
    activeLabelAr: 'بيسوبرولول (Bisoprolol)',
    activeLabelEn: 'Bisoprolol'
  },

  // Omeprazole / Gastrozole
  جاستروزول: {
    canonicalKeys: ['omeprazole'],
    activeLabelAr: 'أوميبرازول (Omeprazole)',
    activeLabelEn: 'Omeprazole'
  },
  gastrozole: {
    canonicalKeys: ['omeprazole'],
    activeLabelAr: 'أوميبرازول (Omeprazole)',
    activeLabelEn: 'Omeprazole'
  },
  اوميز: {
    canonicalKeys: ['omeprazole'],
    activeLabelAr: 'أوميبرازول (Omeprazole)',
    activeLabelEn: 'Omeprazole'
  },
  omez: {
    canonicalKeys: ['omeprazole'],
    activeLabelAr: 'أوميبرازول (Omeprazole)',
    activeLabelEn: 'Omeprazole'
  },

  // Esomeprazole / Nexium
  نيكسيوم: {
    canonicalKeys: ['esomeprazole'],
    activeLabelAr: 'إيزوميبرازول (Esomeprazole)',
    activeLabelEn: 'Esomeprazole'
  },
  nexium: {
    canonicalKeys: ['esomeprazole'],
    activeLabelAr: 'إيزوميبرازول (Esomeprazole)',
    activeLabelEn: 'Esomeprazole'
  },

  // Azithromycin
  زيثروكان: {
    canonicalKeys: ['azithromycin'],
    activeLabelAr: 'أزيثرومايسين (Azithromycin)',
    activeLabelEn: 'Azithromycin'
  },
  zithrokan: {
    canonicalKeys: ['azithromycin'],
    activeLabelAr: 'أزيثرومايسين (Azithromycin)',
    activeLabelEn: 'Azithromycin'
  },
  زيثروماكس: {
    canonicalKeys: ['azithromycin'],
    activeLabelAr: 'أزيثرومايسين (Azithromycin)',
    activeLabelEn: 'Azithromycin'
  },
  zithromax: {
    canonicalKeys: ['azithromycin'],
    activeLabelAr: 'أزيثرومايسين (Azithromycin)',
    activeLabelEn: 'Azithromycin'
  },

  // Cetirizine / Zyrtec
  زيرتك: {
    canonicalKeys: ['cetirizine'],
    activeLabelAr: 'سيتريزين (Cetirizine)',
    activeLabelEn: 'Cetirizine'
  },
  zyrtec: {
    canonicalKeys: ['cetirizine'],
    activeLabelAr: 'سيتريزين (Cetirizine)',
    activeLabelEn: 'Cetirizine'
  }
};

/**
 * Parses and extracts canonical active ingredient keys from an active ingredient string.
 * Example inputs:
 *  "باراسيتامول 500 مجم + كافيين 65 مجم (Paracetamol + Caffeine)" -> ['caffeine', 'paracetamol']
 *  "Paracetamol 500mg" -> ['paracetamol']
 *  "بيسوبرولول فيومارات (Bisoprolol Fumarate)" -> ['bisoprolol']
 *  "أموكسيسيلين + كلافولانات البوتاسيوم (Amoxicillin + Clavulanic Acid)" -> ['amoxicillin', 'clavulanic_acid']
 */
export function extractCanonicalActiveKeys(rawActive: string): string[] {
  if (!rawActive || typeof rawActive !== 'string') return [];

  const text = norm(rawActive);
  const foundKeys = new Set<string>();

  // Check known active ingredient map
  for (const [term, info] of Object.entries(ACTIVE_INGREDIENT_CANONICAL_MAP)) {
    const normTerm = norm(term);
    if (text.includes(normTerm)) {
      foundKeys.add(info.canonicalKey);
    }
  }

  // Fallback: If no known key was found from dictionary, extract words longer than 4 chars
  if (foundKeys.size === 0) {
    const words = text
      .replace(/[\d\.]+(mg|g|mcg|ml|مجم|جم|ملغ|مل)/g, ' ')
      .replace(/[+&/,]/g, ' ')
      .split(/\s+/)
      .filter((w) => w.length >= 4 && !['tablets', 'capsules', 'suspension', 'drops', 'اقراص', 'كبسولات', 'شراب', 'نقط', 'صوديوم', 'بوتاسيوم', 'sodium', 'potassium'].includes(w));

    if (words.length > 0) {
      // Pick top 2 distinctive tokens
      words.slice(0, 2).forEach((w) => foundKeys.add(w));
    }
  }

  return Array.from(foundKeys).sort();
}

/**
 * Checks whether two medicines share the EXACT same active ingredient profile.
 * - Strict exact molecule match prevents mixing up e.g. Paracetamol with Paracetamol+Caffeine or Ibuprofen.
 */
export function areMedicinesActiveEquivalent(medA: Medicine, medB: Medicine): boolean {
  if (medA.id === medB.id) return false;

  const keysA = extractCanonicalActiveKeys(medA.active || medA.name);
  const keysB = extractCanonicalActiveKeys(medB.active || medB.name);

  if (keysA.length === 0 || keysB.length === 0) {
    // If neither has parsed canonical keys, check direct normalized string equality
    const normA = norm(medA.active);
    const normB = norm(medB.active);
    if (normA && normB && normA.length >= 4 && normB.length >= 4) {
      return normA === normB;
    }
    return false;
  }

  // Exact set match: e.g. ['paracetamol'] === ['paracetamol']
  if (keysA.length === keysB.length) {
    return keysA.every((k, idx) => k === keysB[idx]);
  }

  return false;
}

/**
 * Finds all available (in-stock) substitutes for a given medicine.
 * Only returns items where:
 * 1. Different item ID
 * 2. Exact same active ingredient profile
 * 3. Currently in stock in the pharmacy (isAvailable(m) === true)
 */
export function getInStockAlternatives(
  targetMedicine: Medicine,
  allMedicines: Medicine[]
): Medicine[] {
  const targetKeys = extractCanonicalActiveKeys(targetMedicine.active || targetMedicine.name);

  return allMedicines.filter((candidate) => {
    if (candidate.id === targetMedicine.id) return false;
    if (!isAvailable(candidate)) return false;

    if (targetKeys.length > 0) {
      const candidateKeys = extractCanonicalActiveKeys(candidate.active || candidate.name);
      if (candidateKeys.length === targetKeys.length && targetKeys.every((k, i) => k === candidateKeys[i])) {
        return true;
      }
    } else {
      // Fallback to active text match
      const normTarget = norm(targetMedicine.active);
      const normCand = norm(candidate.active);
      if (normTarget && normCand && normTarget.length >= 4 && normTarget === normCand) {
        return true;
      }
    }

    return false;
  });
}

/**
 * Finds all substitutes for a given medicine (both in-stock and out-of-stock),
 * partitioned cleanly so in-stock items are highlighted first.
 */
export function getAllAlternatives(
  targetMedicine: Medicine,
  allMedicines: Medicine[]
): {
  inStock: Medicine[];
  outOfStock: Medicine[];
  activeTitle: string;
} {
  const targetKeys = extractCanonicalActiveKeys(targetMedicine.active || targetMedicine.name);
  const inStock: Medicine[] = [];
  const outOfStock: Medicine[] = [];

  for (const candidate of allMedicines) {
    if (candidate.id === targetMedicine.id) continue;

    let isMatch = false;
    if (targetKeys.length > 0) {
      const candidateKeys = extractCanonicalActiveKeys(candidate.active || candidate.name);
      if (candidateKeys.length === targetKeys.length && targetKeys.every((k, i) => k === candidateKeys[i])) {
        isMatch = true;
      }
    } else {
      const normTarget = norm(targetMedicine.active);
      const normCand = norm(candidate.active);
      if (normTarget && normCand && normTarget.length >= 4 && normTarget === normCand) {
        isMatch = true;
      }
    }

    if (isMatch) {
      if (isAvailable(candidate)) {
        inStock.push(candidate);
      } else {
        outOfStock.push(candidate);
      }
    }
  }

  // Derive human-readable active title
  let activeTitle = targetMedicine.active || '';
  if (targetKeys.length > 0) {
    const labels = targetKeys.map((k) => {
      const entry = Object.values(ACTIVE_INGREDIENT_CANONICAL_MAP).find((e) => e.canonicalKey === k);
      return entry ? entry.nameAr : k;
    });
    activeTitle = labels.join(' + ');
  }

  return { inStock, outOfStock, activeTitle };
}

export interface SearchAlternativesResult {
  hasAlternatives: boolean;
  searchedTerm: string;
  matchedActiveName: string;
  matchedBrandName?: string;
  originalMedicine?: Medicine;
  inStockAlternatives: Medicine[];
  outOfStockAlternatives: Medicine[];
}

/**
 * When a user searches for an unavailable or missing medicine (e.g. "باراسيتمال", "بانادول", "كتفلام", "أوجمنتين"),
 * this intelligent matcher resolves the active ingredient and retrieves ALL in-stock equivalents!
 */
export function resolveSubstitutesForSearchQuery(
  rawQuery: string,
  allMedicines: Medicine[]
): SearchAlternativesResult | null {
  if (!rawQuery || !rawQuery.trim()) return null;

  const query = norm(rawQuery).trim();
  if (query.length < 2) return null;

  // 1. Check if the query matches a known active ingredient term (e.g. "باراسيتمال", "paracetamol", "ايبوبروفين")
  let targetCanonicalKeys: string[] = [];
  let detectedActiveName = '';

  for (const [term, info] of Object.entries(ACTIVE_INGREDIENT_CANONICAL_MAP)) {
    const normTerm = norm(term);
    if (query === normTerm || query.includes(normTerm) || normTerm.includes(query)) {
      targetCanonicalKeys = [info.canonicalKey];
      detectedActiveName = `${info.nameAr} (${info.nameEn})`;
      break;
    }
  }

  // 2. Check if the query matches a known brand name in our Egyptian pharmacy knowledge base
  let detectedBrandName: string | undefined = undefined;
  if (targetCanonicalKeys.length === 0) {
    for (const [brand, info] of Object.entries(POPULAR_EGYPTIAN_BRAND_ACTIVE_MAP)) {
      const normBrand = norm(brand);
      if (query === normBrand || query.includes(normBrand) || normBrand.includes(query)) {
        targetCanonicalKeys = info.canonicalKeys;
        detectedActiveName = info.activeLabelAr;
        detectedBrandName = brand;
        break;
      }
    }
  }

  // 3. Check if the query matches any medicine in our inventory (even if out of stock!)
  let originalMed: Medicine | undefined = undefined;
  if (targetCanonicalKeys.length === 0 || !originalMed) {
    const candidateInCatalog = allMedicines.find((m) => {
      const nameNorm = norm(m.name);
      const nameAr = norm(m.nameAr || '');
      const nameEn = norm(m.nameEn || '');
      return (
        nameNorm.includes(query) ||
        nameAr.includes(query) ||
        nameEn.includes(query) ||
        query.includes(nameNorm)
      );
    });

    if (candidateInCatalog) {
      originalMed = candidateInCatalog;
      detectedBrandName = candidateInCatalog.name;
      if (candidateInCatalog.active) {
        const parsed = extractCanonicalActiveKeys(candidateInCatalog.active);
        if (parsed.length > 0) {
          targetCanonicalKeys = parsed;
          detectedActiveName = candidateInCatalog.active;
        }
      }
    }
  }

  // If we couldn't resolve any active ingredient, return null
  if (targetCanonicalKeys.length === 0) {
    return null;
  }

  // Find all medicines in inventory matching this exact active ingredient profile
  const inStockAlternatives: Medicine[] = [];
  const outOfStockAlternatives: Medicine[] = [];

  for (const m of allMedicines) {
    // Skip if it's the exact same out-of-stock item being searched
    if (originalMed && m.id === originalMed.id) continue;

    const medKeys = extractCanonicalActiveKeys(m.active || m.name);
    const isExactMatch =
      medKeys.length === targetCanonicalKeys.length &&
      targetCanonicalKeys.every((k, i) => k === medKeys[i]);

    if (isExactMatch) {
      if (isAvailable(m)) {
        inStockAlternatives.push(m);
      } else {
        outOfStockAlternatives.push(m);
      }
    }
  }

  if (inStockAlternatives.length === 0 && outOfStockAlternatives.length === 0) {
    return null;
  }

  return {
    hasAlternatives: inStockAlternatives.length > 0 || outOfStockAlternatives.length > 0,
    searchedTerm: rawQuery.trim(),
    matchedActiveName: detectedActiveName || targetCanonicalKeys.join(' + '),
    matchedBrandName: detectedBrandName,
    originalMedicine: originalMed,
    inStockAlternatives,
    outOfStockAlternatives
  };
}
