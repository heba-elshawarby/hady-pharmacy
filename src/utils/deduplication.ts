import { Medicine } from '../types';
import { norm } from '../services/api';

export interface DuplicateGroup {
  id: string;
  matchType: 'barcode' | 'name' | 'code';
  matchValue: string;
  title: string;
  primaryItem: Medicine;
  duplicates: Medicine[];
  allItems: Medicine[];
}

/**
 * Normalizes a medicine name for duplicate detection.
 * Strips bracketed English/notes (e.g. "بانادول اكسترا (Panadol Extra)" -> "بانادول اكسترا"),
 * unifies Arabic forms, and collapses whitespace.
 */
export function normalizeNameForDeduplication(rawName: string): string {
  if (!rawName) return '';
  // 1. Remove bracketed parts like (Augmentin 1g) or [1000mg]
  let cleaned = rawName
    .replace(/\([^)]*\)/g, ' ')
    .replace(/\[[^\]]*\]/g, ' ')
    .replace(/\{[^}]*\}/g, ' ');

  // 2. Use common Arabic normalization (removes tashkeel, standardizes hamzas and taa marbuta)
  cleaned = norm(cleaned);

  // 3. Unify common dosage text e.g. "1جم" -> "1 جم"
  cleaned = cleaned
    .replace(/([0-9]+)\s*(جم|جرام|ملجم|مجم|مل|سم|mg|g|ml)/gi, '$1 $2')
    .replace(/\s+/g, ' ')
    .trim();

  return cleaned;
}

/**
 * Cleans a barcode string for matching (must be at least 5 alphanumeric characters and not all zeros)
 */
export function cleanBarcode(barcode: any): string | null {
  if (!barcode) return null;
  const s = String(barcode).trim();
  if (s.length < 5) return null;
  if (/^0+$/.test(s)) return null;
  return s;
}

/**
 * Cleans an item code for matching
 */
export function cleanCode(code: any): string | null {
  if (!code) return null;
  const s = String(code).trim();
  if (s.length < 2) return null;
  if (s === '0' || s === '-' || s === 'null' || s === 'undefined') return null;
  return s;
}

/**
 * Calculates a completeness score for a medicine record to pick the best one to keep.
 */
export function calculateMedicineScore(m: Medicine): number {
  let score = 0;

  // Has valid custom image (not generic placeholder)
  if (m.img && m.img.trim().length > 15) {
    if (m.img.startsWith('data:') || m.img.includes('supabase') || m.img.includes('storage') || m.img.includes('images.unsplash.com')) {
      score += 40;
    } else {
      score += 20;
    }
  }

  // Stock available
  const totalStock = (m.qty1 || 0) + (m.qty2 || 0) || m.qty || 0;
  if (totalStock > 0) {
    score += 25;
    score += Math.min(totalStock, 20); // up to 20 bonus for higher stock
  }

  // Valid barcode
  if (cleanBarcode(m.barcode)) {
    score += 20;
  }

  // Active ingredient
  if (m.active && m.active.trim().length > 2) {
    score += 15;
  }

  // Item code
  if (cleanCode(m.code)) {
    score += 10;
  }

  // Price set
  if (m.price && m.price > 0) {
    score += 10;
  }

  // Details or dosage
  if (m.details && m.details.trim().length > 5) score += 5;
  if (m.dose && m.dose.trim().length > 0) score += 5;
  if (m.manufacturer && m.manufacturer.trim().length > 0) score += 5;

  return score;
}

/**
 * Scans a list of medicines and detects duplicate records grouped by barcode or normalized name.
 */
export function detectDuplicateMedicines(medicines: Medicine[]): DuplicateGroup[] {
  const groups: DuplicateGroup[] = [];
  const processedIds = new Set<string>();

  // 1. Group by valid barcode
  const barcodeBuckets = new Map<string, Medicine[]>();
  medicines.forEach((m) => {
    const b = cleanBarcode(m.barcode);
    if (b) {
      const list = barcodeBuckets.get(b) || [];
      list.push(m);
      barcodeBuckets.set(b, list);
    }
  });

  barcodeBuckets.forEach((bucket, barcode) => {
    if (bucket.length > 1) {
      // Sort so highest score is first (primary)
      const sorted = [...bucket].sort((a, b) => calculateMedicineScore(b) - calculateMedicineScore(a));
      const primary = sorted[0];
      const duplicates = sorted.slice(1);

      groups.push({
        id: `dup-barcode-${barcode}`,
        matchType: 'barcode',
        matchValue: barcode,
        title: `تطابق الباركود: ${barcode}`,
        primaryItem: primary,
        duplicates,
        allItems: sorted
      });

      sorted.forEach((item) => processedIds.add(String(item.id)));
    }
  });

  // 2. Group remaining items by normalized name
  const nameBuckets = new Map<string, Medicine[]>();
  medicines.forEach((m) => {
    // Only group items that haven't already been grouped by barcode
    if (processedIds.has(String(m.id))) return;

    const normName = normalizeNameForDeduplication(m.nameAr || m.name);
    if (normName && normName.length >= 3) {
      const list = nameBuckets.get(normName) || [];
      list.push(m);
      nameBuckets.set(normName, list);
    }
  });

  nameBuckets.forEach((bucket, normName) => {
    if (bucket.length > 1) {
      const sorted = [...bucket].sort((a, b) => calculateMedicineScore(b) - calculateMedicineScore(a));
      const primary = sorted[0];
      const duplicates = sorted.slice(1);

      groups.push({
        id: `dup-name-${encodeURIComponent(normName).slice(0, 30)}`,
        matchType: 'name',
        matchValue: normName,
        title: `تطابق الاسم: ${primary.nameAr || primary.name}`,
        primaryItem: primary,
        duplicates,
        allItems: sorted
      });

      sorted.forEach((item) => processedIds.add(String(item.id)));
    }
  });

  // 3. Group remaining items by item code (if code exists and > 2 chars)
  const codeBuckets = new Map<string, Medicine[]>();
  medicines.forEach((m) => {
    if (processedIds.has(String(m.id))) return;

    const c = cleanCode(m.code);
    if (c) {
      const list = codeBuckets.get(c) || [];
      list.push(m);
      codeBuckets.set(c, list);
    }
  });

  codeBuckets.forEach((bucket, code) => {
    if (bucket.length > 1) {
      const sorted = [...bucket].sort((a, b) => calculateMedicineScore(b) - calculateMedicineScore(a));
      const primary = sorted[0];
      const duplicates = sorted.slice(1);

      groups.push({
        id: `dup-code-${code}`,
        matchType: 'code',
        matchValue: code,
        title: `تطابق كود الصنف: ${code}`,
        primaryItem: primary,
        duplicates,
        allItems: sorted
      });

      sorted.forEach((item) => processedIds.add(String(item.id)));
    }
  });

  return groups;
}

/**
 * Merges a primary item with its duplicate items so that:
 * - Stocks are combined (summing qty1 and qty2) so inventory isn't lost.
 * - Missing fields (image, barcode, active ingredient) on primary are populated from duplicates.
 * Returns the updated primary item and list of redundant IDs to delete.
 */
export function mergeDuplicateItem(primary: Medicine, duplicates: Medicine[]): {
  mergedPrimary: Medicine;
  deletedIds: (string | number)[];
} {
  let combinedQty1 = primary.qty1 || 0;
  let combinedQty2 = primary.qty2 || 0;
  let combinedQty = primary.qty || 0;

  duplicates.forEach((d) => {
    combinedQty1 += (d.qty1 || 0);
    combinedQty2 += (d.qty2 || 0);
    combinedQty += (d.qty || 0);
  });

  // Pick best image
  let bestImg = primary.img;
  if (!bestImg || bestImg.trim().length <= 15) {
    for (const d of duplicates) {
      if (d.img && d.img.trim().length > 15) {
        bestImg = d.img;
        break;
      }
    }
  }

  // Pick best active ingredient
  let bestActive = primary.active;
  if (!bestActive || !bestActive.trim()) {
    for (const d of duplicates) {
      if (d.active && d.active.trim()) {
        bestActive = d.active.trim();
        break;
      }
    }
  }

  // Pick best barcode
  let bestBarcode = primary.barcode;
  if (!cleanBarcode(bestBarcode)) {
    for (const d of duplicates) {
      if (cleanBarcode(d.barcode)) {
        bestBarcode = d.barcode;
        break;
      }
    }
  }

  // Pick best code
  let bestCode = primary.code;
  if (!cleanCode(bestCode)) {
    for (const d of duplicates) {
      if (cleanCode(d.code)) {
        bestCode = d.code;
        break;
      }
    }
  }

  // Pick best price
  let bestPrice = primary.price || 0;
  if (bestPrice <= 0) {
    for (const d of duplicates) {
      if (d.price && d.price > 0) {
        bestPrice = d.price;
        break;
      }
    }
  }

  const mergedPrimary: Medicine = {
    ...primary,
    qty1: combinedQty1,
    boxStock: combinedQty1,
    qty2: combinedQty2,
    stripStock: combinedQty2,
    qty: combinedQty1 + combinedQty2 > 0 ? combinedQty1 + combinedQty2 : combinedQty,
    img: bestImg,
    active: bestActive,
    barcode: bestBarcode,
    code: bestCode,
    price: bestPrice,
    price1: bestPrice,
    boxPrice: bestPrice
  };

  const deletedIds = duplicates.map((d) => d.id);

  return {
    mergedPrimary,
    deletedIds
  };
}

/**
 * Deduplicates an entire medicine catalog:
 * Returns the clean unique list, list of deleted IDs, merged count, and the detected groups.
 */
export function deduplicateMedicinesList(
  medicines: Medicine[],
  targetGroupIds?: string[]
): {
  cleanedMedicines: Medicine[];
  deletedIds: (string | number)[];
  updatedPrimaries: Medicine[];
  removedDuplicatesCount: number;
} {
  const groups = detectDuplicateMedicines(medicines);
  const groupsToProcess = targetGroupIds
    ? groups.filter((g) => targetGroupIds.includes(g.id))
    : groups;

  const deletedIdsSet = new Set<string>();
  const updatedPrimariesMap = new Map<string, Medicine>();

  groupsToProcess.forEach((group) => {
    const { mergedPrimary, deletedIds } = mergeDuplicateItem(group.primaryItem, group.duplicates);
    deletedIds.forEach((id) => deletedIdsSet.add(String(id)));
    updatedPrimariesMap.set(String(mergedPrimary.id), mergedPrimary);
  });

  const cleanedMedicines: Medicine[] = [];
  medicines.forEach((item) => {
    const idStr = String(item.id);
    if (deletedIdsSet.has(idStr)) {
      // Discard duplicate
      return;
    }
    if (updatedPrimariesMap.has(idStr)) {
      // Retain merged primary with combined stock and complete metadata
      cleanedMedicines.push(updatedPrimariesMap.get(idStr)!);
    } else {
      cleanedMedicines.push(item);
    }
  });

  return {
    cleanedMedicines,
    deletedIds: Array.from(deletedIdsSet),
    updatedPrimaries: Array.from(updatedPrimariesMap.values()),
    removedDuplicatesCount: deletedIdsSet.size
  };
}
