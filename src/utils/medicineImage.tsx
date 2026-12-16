import React, { useState } from 'react';
import { Medicine } from '../types';

// Curated high quality authentic pharmaceutical images for Egyptian & international pharmacy products
const MEDICINE_PRESET_IMAGES: Record<string, string> = {
  // Paracetamol & Pain killers
  panadol: 'https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?w=500&auto=format&fit=crop&q=80',
  بانادول: 'https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?w=500&auto=format&fit=crop&q=80',
  بنادول: 'https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?w=500&auto=format&fit=crop&q=80',
  paracetamol: 'https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?w=500&auto=format&fit=crop&q=80',
  باراسيتامول: 'https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?w=500&auto=format&fit=crop&q=80',
  cetal: 'https://images.unsplash.com/photo-1550572017-edd951aa8f72?w=500&auto=format&fit=crop&q=80',
  سيتال: 'https://images.unsplash.com/photo-1550572017-edd951aa8f72?w=500&auto=format&fit=crop&q=80',
  brufen: 'https://images.unsplash.com/photo-1585435557343-3b092031a831?w=500&auto=format&fit=crop&q=80',
  بروفين: 'https://images.unsplash.com/photo-1585435557343-3b092031a831?w=500&auto=format&fit=crop&q=80',
  ibuprofen: 'https://images.unsplash.com/photo-1585435557343-3b092031a831?w=500&auto=format&fit=crop&q=80',
  إيبوبروفين: 'https://images.unsplash.com/photo-1585435557343-3b092031a831?w=500&auto=format&fit=crop&q=80',
  cataflam: 'https://images.unsplash.com/photo-1628771065518-0d82f1938462?w=500&auto=format&fit=crop&q=80',
  كتافلام: 'https://images.unsplash.com/photo-1628771065518-0d82f1938462?w=500&auto=format&fit=crop&q=80',
  catafast: 'https://images.unsplash.com/photo-1584017911766-d451b3d0e843?w=500&auto=format&fit=crop&q=80',
  كتافاست: 'https://images.unsplash.com/photo-1584017911766-d451b3d0e843?w=500&auto=format&fit=crop&q=80',
  ketofan: 'https://images.unsplash.com/photo-1628771065518-0d82f1938462?w=500&auto=format&fit=crop&q=80',
  كيتوفان: 'https://images.unsplash.com/photo-1628771065518-0d82f1938462?w=500&auto=format&fit=crop&q=80',
  voltaren: 'https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?w=500&auto=format&fit=crop&q=80',
  فولتارين: 'https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?w=500&auto=format&fit=crop&q=80',
  aspirin: 'https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?w=500&auto=format&fit=crop&q=80',
  أسبرين: 'https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?w=500&auto=format&fit=crop&q=80',
  alphintern: 'https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?w=500&auto=format&fit=crop&q=80',
  ألفنترن: 'https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?w=500&auto=format&fit=crop&q=80',
  الفنترن: 'https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?w=500&auto=format&fit=crop&q=80',

  // Antibiotics
  augmentin: 'https://images.unsplash.com/photo-1587854692152-cbe660dbde88?w=500&auto=format&fit=crop&q=80',
  أوجمنتين: 'https://images.unsplash.com/photo-1587854692152-cbe660dbde88?w=500&auto=format&fit=crop&q=80',
  اوجمنتين: 'https://images.unsplash.com/photo-1587854692152-cbe660dbde88?w=500&auto=format&fit=crop&q=80',
  hibiotic: 'https://images.unsplash.com/photo-1576602976047-174e57a47881?w=500&auto=format&fit=crop&q=80',
  'هاي بيوتك': 'https://images.unsplash.com/photo-1576602976047-174e57a47881?w=500&auto=format&fit=crop&q=80',
  هايبيوتك: 'https://images.unsplash.com/photo-1576602976047-174e57a47881?w=500&auto=format&fit=crop&q=80',
  amoxicillin: 'https://images.unsplash.com/photo-1587854692152-cbe660dbde88?w=500&auto=format&fit=crop&q=80',
  أموكسيسيلين: 'https://images.unsplash.com/photo-1587854692152-cbe660dbde88?w=500&auto=format&fit=crop&q=80',
  flagyl: 'https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?w=500&auto=format&fit=crop&q=80',
  فلاجيل: 'https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?w=500&auto=format&fit=crop&q=80',
  curam: 'https://images.unsplash.com/photo-1587854692152-cbe660dbde88?w=500&auto=format&fit=crop&q=80',
  كيورام: 'https://images.unsplash.com/photo-1587854692152-cbe660dbde88?w=500&auto=format&fit=crop&q=80',
  zithromax: 'https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?w=500&auto=format&fit=crop&q=80',
  زيثروماكس: 'https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?w=500&auto=format&fit=crop&q=80',
  cipro: 'https://images.unsplash.com/photo-1587854692152-cbe660dbde88?w=500&auto=format&fit=crop&q=80',
  سيبرو: 'https://images.unsplash.com/photo-1587854692152-cbe660dbde88?w=500&auto=format&fit=crop&q=80',

  // Heart & Blood pressure & Diabetes
  concor: 'https://images.unsplash.com/photo-1471864190281-a93a3070b6de?w=500&auto=format&fit=crop&q=80',
  كونكور: 'https://images.unsplash.com/photo-1471864190281-a93a3070b6de?w=500&auto=format&fit=crop&q=80',
  bisoprolol: 'https://images.unsplash.com/photo-1471864190281-a93a3070b6de?w=500&auto=format&fit=crop&q=80',
  بيسوبرولول: 'https://images.unsplash.com/photo-1471864190281-a93a3070b6de?w=500&auto=format&fit=crop&q=80',
  glucophage: 'https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?w=500&auto=format&fit=crop&q=80',
  جلوكوفاج: 'https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?w=500&auto=format&fit=crop&q=80',
  سيدوفاج: 'https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?w=500&auto=format&fit=crop&q=80',
  lipitor: 'https://images.unsplash.com/photo-1471864190281-a93a3070b6de?w=500&auto=format&fit=crop&q=80',
  ليبيتور: 'https://images.unsplash.com/photo-1471864190281-a93a3070b6de?w=500&auto=format&fit=crop&q=80',
  ator: 'https://images.unsplash.com/photo-1471864190281-a93a3070b6de?w=500&auto=format&fit=crop&q=80',
  أتور: 'https://images.unsplash.com/photo-1471864190281-a93a3070b6de?w=500&auto=format&fit=crop&q=80',
  اتور: 'https://images.unsplash.com/photo-1471864190281-a93a3070b6de?w=500&auto=format&fit=crop&q=80',
  amaryl: 'https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?w=500&auto=format&fit=crop&q=80',
  أمريل: 'https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?w=500&auto=format&fit=crop&q=80',

  // Cold, Flu & Respiratory
  congestal: 'https://images.unsplash.com/photo-1584017911766-d451b3d0e843?w=500&auto=format&fit=crop&q=80',
  كونجستال: 'https://images.unsplash.com/photo-1584017911766-d451b3d0e843?w=500&auto=format&fit=crop&q=80',
  flutab: 'https://images.unsplash.com/photo-1584017911766-d451b3d0e843?w=500&auto=format&fit=crop&q=80',
  فلوتاب: 'https://images.unsplash.com/photo-1584017911766-d451b3d0e843?w=500&auto=format&fit=crop&q=80',
  otrivin: 'https://images.unsplash.com/photo-1607613009820-a29f7bb81c04?w=500&auto=format&fit=crop&q=80',
  أوتريفين: 'https://images.unsplash.com/photo-1607613009820-a29f7bb81c04?w=500&auto=format&fit=crop&q=80',
  اوترفين: 'https://images.unsplash.com/photo-1607613009820-a29f7bb81c04?w=500&auto=format&fit=crop&q=80',
  strepsils: 'https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?w=500&auto=format&fit=crop&q=80',
  ستربسلز: 'https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?w=500&auto=format&fit=crop&q=80',
  bronchicum: 'https://images.unsplash.com/photo-1512069772995-ec65ed45afd6?w=500&auto=format&fit=crop&q=80',
  برونشيكم: 'https://images.unsplash.com/photo-1512069772995-ec65ed45afd6?w=500&auto=format&fit=crop&q=80',

  // Digestive & Antacid
  antinal: 'https://images.unsplash.com/photo-1563213126-a4273aed2016?w=500&auto=format&fit=crop&q=80',
  أنتينال: 'https://images.unsplash.com/photo-1563213126-a4273aed2016?w=500&auto=format&fit=crop&q=80',
  انتينال: 'https://images.unsplash.com/photo-1563213126-a4273aed2016?w=500&auto=format&fit=crop&q=80',
  gastrozole: 'https://images.unsplash.com/photo-1584362917165-526a968579e8?w=500&auto=format&fit=crop&q=80',
  جاستروزول: 'https://images.unsplash.com/photo-1584362917165-526a968579e8?w=500&auto=format&fit=crop&q=80',
  omeprazole: 'https://images.unsplash.com/photo-1584362917165-526a968579e8?w=500&auto=format&fit=crop&q=80',
  أوميبرازول: 'https://images.unsplash.com/photo-1584362917165-526a968579e8?w=500&auto=format&fit=crop&q=80',
  ezomeprazole: 'https://images.unsplash.com/photo-1584362917165-526a968579e8?w=500&auto=format&fit=crop&q=80',
  nexium: 'https://images.unsplash.com/photo-1584362917165-526a968579e8?w=500&auto=format&fit=crop&q=80',
  نيكسيوم: 'https://images.unsplash.com/photo-1584362917165-526a968579e8?w=500&auto=format&fit=crop&q=80',
  controloc: 'https://images.unsplash.com/photo-1584362917165-526a968579e8?w=500&auto=format&fit=crop&q=80',
  كنترولوك: 'https://images.unsplash.com/photo-1584362917165-526a968579e8?w=500&auto=format&fit=crop&q=80',
  spasmo: 'https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?w=500&auto=format&fit=crop&q=80',
  سبازمو: 'https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?w=500&auto=format&fit=crop&q=80',

  // Skin, Creams & Ointments
  panthenol: 'https://images.unsplash.com/photo-1556228720-195a672e8a03?w=500&auto=format&fit=crop&q=80',
  بانثينول: 'https://images.unsplash.com/photo-1556228720-195a672e8a03?w=500&auto=format&fit=crop&q=80',
  bepanthen: 'https://images.unsplash.com/photo-1556228720-195a672e8a03?w=500&auto=format&fit=crop&q=80',
  بيبانثين: 'https://images.unsplash.com/photo-1556228720-195a672e8a03?w=500&auto=format&fit=crop&q=80',
  fucidin: 'https://images.unsplash.com/photo-1556228720-195a672e8a03?w=500&auto=format&fit=crop&q=80',
  فيوسيدين: 'https://images.unsplash.com/photo-1556228720-195a672e8a03?w=500&auto=format&fit=crop&q=80',
  kenacomb: 'https://images.unsplash.com/photo-1556228720-195a672e8a03?w=500&auto=format&fit=crop&q=80',
  كيناكومب: 'https://images.unsplash.com/photo-1556228720-195a672e8a03?w=500&auto=format&fit=crop&q=80',
  mebo: 'https://images.unsplash.com/photo-1556228720-195a672e8a03?w=500&auto=format&fit=crop&q=80',
  ميبو: 'https://images.unsplash.com/photo-1556228720-195a672e8a03?w=500&auto=format&fit=crop&q=80',

  // Vitamins & Supplements
  omega: 'https://images.unsplash.com/photo-1550572017-edd951b55104?w=500&auto=format&fit=crop&q=80',
  أوميجا: 'https://images.unsplash.com/photo-1550572017-edd951b55104?w=500&auto=format&fit=crop&q=80',
  اوميجا: 'https://images.unsplash.com/photo-1550572017-edd951b55104?w=500&auto=format&fit=crop&q=80',
  vitamin: 'https://images.unsplash.com/photo-1550572017-edd951b55104?w=500&auto=format&fit=crop&q=80',
  فيتامين: 'https://images.unsplash.com/photo-1550572017-edd951b55104?w=500&auto=format&fit=crop&q=80',
  calcium: 'https://images.unsplash.com/photo-1550572017-edd951b55104?w=500&auto=format&fit=crop&q=80',
  كالسيوم: 'https://images.unsplash.com/photo-1550572017-edd951b55104?w=500&auto=format&fit=crop&q=80',
  zinc: 'https://images.unsplash.com/photo-1550572017-edd951b55104?w=500&auto=format&fit=crop&q=80',
  زنك: 'https://images.unsplash.com/photo-1550572017-edd951b55104?w=500&auto=format&fit=crop&q=80'
};

// Distinct authentic fallback images based on dosage form
export const DOSAGE_FORM_IMAGES = {
  syrup: 'https://images.unsplash.com/photo-1512069772995-ec65ed45afd6?w=500&auto=format&fit=crop&q=80',
  drops: 'https://images.unsplash.com/photo-1607613009820-a29f7bb81c04?w=500&auto=format&fit=crop&q=80',
  cream: 'https://images.unsplash.com/photo-1556228720-195a672e8a03?w=500&auto=format&fit=crop&q=80',
  capsule: 'https://images.unsplash.com/photo-1471864190281-a93a3070b6de?w=500&auto=format&fit=crop&q=80',
  tablet: 'https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?w=500&auto=format&fit=crop&q=80',
  oil: 'https://images.unsplash.com/photo-1608248597359-24765d70be52?w=500&auto=format&fit=crop&q=80',
  shampoo: 'https://images.unsplash.com/photo-1535585209827-a15fcdbc4c2d?w=500&auto=format&fit=crop&q=80',
  injection: 'https://images.unsplash.com/photo-1583912267670-6575ad472688?w=500&auto=format&fit=crop&q=80',
  spray: 'https://images.unsplash.com/photo-1607613009820-a29f7bb81c04?w=500&auto=format&fit=crop&q=80',
  sachet: 'https://images.unsplash.com/photo-1584017911766-d451b3d0e843?w=500&auto=format&fit=crop&q=80',
  vitamin: 'https://images.unsplash.com/photo-1550572017-edd951b55104?w=500&auto=format&fit=crop&q=80',
  suppository: 'https://images.unsplash.com/photo-1576602976047-174e57a47881?w=500&auto=format&fit=crop&q=80',
  pack: 'https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?w=500&auto=format&fit=crop&q=80'
};

/**
 * Checks whether an image URL is the generic placeholder.
 */
export function isPlaceholderOrGenericImage(imgUrl?: string): boolean {
  if (!imgUrl || typeof imgUrl !== 'string' || imgUrl.trim().length < 10) return true;
  // If it's the generic tablet default photo
  if (imgUrl.includes('1584308666744-24d5c474f2ae')) return true;
  return false;
}

/**
 * Returns a valid, appealing image URL for any medicine.
 * Checks:
 * 1. Explicit medicine.img (if not forcing preset reassign)
 * 2. Keyword matches in medicine name or active ingredient
 * 3. Dosage form detection (syrup, drops, cream, capsule, tablet, oil, shampoo, injection, spray, pack)
 * 4. Default clean pharmaceutical packaging photo
 */
export function getMedicineImageUrl(
  medicine: Partial<Medicine> | null | undefined,
  ignoreGenericImg = false
): string {
  if (!medicine) return DOSAGE_FORM_IMAGES.tablet;

  // 1. If explicit valid custom image is provided (e.g. data:image/ or custom non-generic url)
  if (
    medicine.img &&
    typeof medicine.img === 'string' &&
    medicine.img.trim().length > 10 &&
    (!ignoreGenericImg || !isPlaceholderOrGenericImage(medicine.img))
  ) {
    return medicine.img.trim();
  }

  const nameText = `${medicine.name || ''} ${medicine.nameAr || ''} ${medicine.nameEn || ''} ${medicine.active || ''}`.toLowerCase();

  // 2. Check preset medicines by Arabic or English name
  for (const [key, url] of Object.entries(MEDICINE_PRESET_IMAGES)) {
    if (nameText.includes(key.toLowerCase())) {
      return url;
    }
  }

  // 3. Check dosage form
  const doseText = `${medicine.dose || ''} ${medicine.conc || ''} ${nameText} ${medicine.unit1 || ''} ${medicine.unit2 || ''} ${medicine.category || ''}`.toLowerCase();
  if (doseText.includes('زيت') || doseText.includes('oil')) {
    return DOSAGE_FORM_IMAGES.oil;
  }
  if (doseText.includes('شامبو') || doseText.includes('shampoo')) {
    return DOSAGE_FORM_IMAGES.shampoo;
  }
  if (
    doseText.includes('حقن') ||
    doseText.includes('أمبول') ||
    doseText.includes('امبول') ||
    doseText.includes('amp') ||
    doseText.includes('vial') ||
    doseText.includes('inj')
  ) {
    return DOSAGE_FORM_IMAGES.injection;
  }
  if (doseText.includes('بخاخ') || doseText.includes('spray') || doseText.includes('inhaler')) {
    return DOSAGE_FORM_IMAGES.spray;
  }
  if (
    doseText.includes('فوار') ||
    doseText.includes('أكياس') ||
    doseText.includes('كيس') ||
    doseText.includes('sachet') ||
    doseText.includes('eff')
  ) {
    return DOSAGE_FORM_IMAGES.sachet;
  }
  if (
    doseText.includes('كريم') ||
    doseText.includes('cream') ||
    doseText.includes('مرهم') ||
    doseText.includes('ointment') ||
    doseText.includes('جل') ||
    doseText.includes('gel') ||
    doseText.includes('لوشن') ||
    doseText.includes('lotion')
  ) {
    return DOSAGE_FORM_IMAGES.cream;
  }
  if (
    doseText.includes('شراب') ||
    doseText.includes('syrup') ||
    doseText.includes('suspension') ||
    doseText.includes('معلق') ||
    doseText.includes('زجاجة')
  ) {
    return DOSAGE_FORM_IMAGES.syrup;
  }
  if (doseText.includes('قطرة') || doseText.includes('نقط') || doseText.includes('drops')) {
    return DOSAGE_FORM_IMAGES.drops;
  }
  if (doseText.includes('كبسول') || doseText.includes('capsule')) {
    return DOSAGE_FORM_IMAGES.capsule;
  }
  if (doseText.includes('فيتامين') || doseText.includes('vitamin') || doseText.includes('مكمل')) {
    return DOSAGE_FORM_IMAGES.vitamin;
  }
  if (doseText.includes('لبوس') || doseText.includes('تحاميل') || doseText.includes('suppository')) {
    return DOSAGE_FORM_IMAGES.suppository;
  }
  if (doseText.includes('عبوة') || doseText.includes('pack') || doseText.includes('box')) {
    return DOSAGE_FORM_IMAGES.pack;
  }

  // 4. If medicine has explicit img, keep it
  if (medicine.img && typeof medicine.img === 'string' && medicine.img.trim().length > 10) {
    return medicine.img.trim();
  }

  // 5. Default pharmaceutical packaging
  return DOSAGE_FORM_IMAGES.tablet;
}

interface MedicineThumbnailProps {
  medicine: Partial<Medicine>;
  className?: string;
  imageClassName?: string;
  showBadge?: boolean;
}

export const MedicineThumbnail: React.FC<MedicineThumbnailProps> = ({
  medicine,
  className = 'w-full h-32 sm:h-36',
  imageClassName = 'w-full h-full object-cover',
  showBadge = true
}) => {
  const [hasError, setHasError] = useState(false);
  const imageUrl = getMedicineImageUrl(medicine);

  React.useEffect(() => {
    setHasError(false);
  }, [imageUrl]);

  return (
    <div
      className={`relative bg-gradient-to-br from-[#f8fbff] to-[#edf4fc] border border-[#e2edf8] rounded-xl overflow-hidden flex items-center justify-center ${className}`}
    >
      {!hasError ? (
        <img
          src={imageUrl}
          alt={medicine.name || 'دواء'}
          loading="lazy"
          className={`${imageClassName} transition-transform duration-300 hover:scale-105`}
          onError={() => setHasError(true)}
        />
      ) : (
        <div className="flex flex-col items-center justify-center p-3 text-center">
          <div className="w-12 h-12 rounded-2xl bg-blue-50 border border-blue-200 text-[#0755b8] flex items-center justify-center text-xl font-bold shadow-2xs mb-1">
            💊
          </div>
          <span className="text-[11px] font-bold text-[#15345b] line-clamp-1 max-w-[120px]">
            {medicine.name || 'دواء'}
          </span>
        </div>
      )}

      {/* Optional OTC or Dose Tag */}
      {showBadge && medicine.dose && (
        <span className="absolute bottom-1.5 right-1.5 bg-black/60 backdrop-blur-xs text-white text-[10px] font-bold px-2 py-0.5 rounded-md shadow-xs">
          {medicine.dose.split(' ')[0]}
        </span>
      )}
    </div>
  );
};
