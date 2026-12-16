import { doc, getDoc, setDoc } from 'firebase/firestore';
import { db } from '../firebase';

export interface AdminAuthConfig {
  initialized: boolean;
  ownerSalt: string;
  ownerHash: string;
  pharmacistSalt?: string;
  pharmacistHash?: string;
  updatedAt: string;
}

const LOCAL_AUTH_KEY = 'shawarbi_admin_auth_v1';

function toHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function generateSalt(): string {
  const bytes = new Uint8Array(16);
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i++) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  return toHex(bytes);
}

// Pure-JS fallback hash only if WebCrypto subtle is unavailable (e.g. non-secure context)
function fallbackDigest(input: string): string {
  let h1 = 0x811c9dc5;
  let h2 = 0x01000193;
  for (let i = 0; i < input.length; i++) {
    const ch = input.charCodeAt(i);
    h1 ^= ch;
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= ch + i;
    h2 = Math.imul(h2, 0x85ebca6b);
  }
  return (h1 >>> 0).toString(16).padStart(8, '0') + (h2 >>> 0).toString(16).padStart(8, '0');
}

async function hashPassword(password: string, salt: string): Promise<string> {
  const normalized = password.trim();
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const encoder = new TextEncoder();
    const keyMaterial = await crypto.subtle.importKey(
      'raw',
      encoder.encode(normalized),
      { name: 'PBKDF2' },
      false,
      ['deriveBits']
    );
    const derived = await crypto.subtle.deriveBits(
      {
        name: 'PBKDF2',
        salt: encoder.encode(salt),
        iterations: 100000,
        hash: 'SHA-256',
      },
      keyMaterial,
      256
    );
    return `pbkdf2:${toHex(new Uint8Array(derived))}`;
  }
  let acc = `${salt}:${normalized}`;
  for (let i = 0; i < 1000; i++) {
    acc = fallbackDigest(acc);
  }
  return `fb:${acc}`;
}

function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

export function getCachedAdminAuthConfig(): AdminAuthConfig | null {
  try {
    const raw = localStorage.getItem(LOCAL_AUTH_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as AdminAuthConfig;
    if (parsed && parsed.initialized && parsed.ownerHash && parsed.ownerSalt) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

export async function fetchAdminAuthConfig(): Promise<AdminAuthConfig | null> {
  try {
    const ref = doc(db, 'pharmacy_settings', 'admin_auth');
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const data = snap.data() as Partial<AdminAuthConfig>;
      if (data.initialized && data.ownerHash && data.ownerSalt) {
        const config: AdminAuthConfig = {
          initialized: true,
          ownerSalt: String(data.ownerSalt),
          ownerHash: String(data.ownerHash),
          pharmacistSalt: data.pharmacistSalt ? String(data.pharmacistSalt) : undefined,
          pharmacistHash: data.pharmacistHash ? String(data.pharmacistHash) : undefined,
          updatedAt: String(data.updatedAt || new Date().toISOString()),
        };
        try {
          localStorage.setItem(LOCAL_AUTH_KEY, JSON.stringify(config));
        } catch {}
        return config;
      }
    }
  } catch (err) {
    console.warn('Could not read admin auth config from Firestore, checking local cache:', err);
  }

  return getCachedAdminAuthConfig();
}

export async function saveAdminPasswords(
  ownerPassword: string,
  pharmacistPassword?: string
): Promise<AdminAuthConfig> {
  const cleanOwner = ownerPassword.trim();
  const cleanPharmacist = (pharmacistPassword || '').trim();

  if (cleanOwner.length < 4) {
    throw new Error('كلمة مرور صاحب الصيدلية يجب أن لا تقل عن 4 أحرف أو أرقام.');
  }
  if (cleanPharmacist && cleanPharmacist === cleanOwner) {
    throw new Error('كلمة مرور الصيدلي يجب أن تكون مختلفة عن كلمة مرور صاحب الصيدلية.');
  }

  const ownerSalt = generateSalt();
  const ownerHash = await hashPassword(cleanOwner, ownerSalt);

  const config: AdminAuthConfig = {
    initialized: true,
    ownerSalt,
    ownerHash,
    updatedAt: new Date().toISOString(),
  };

  if (cleanPharmacist) {
    if (cleanPharmacist.length < 4) {
      throw new Error('كلمة مرور الصيدلي يجب أن لا تقل عن 4 أحرف أو أرقام.');
    }
    const pharmacistSalt = generateSalt();
    const pharmacistHash = await hashPassword(cleanPharmacist, pharmacistSalt);
    config.pharmacistSalt = pharmacistSalt;
    config.pharmacistHash = pharmacistHash;
  }

  try {
    localStorage.setItem(LOCAL_AUTH_KEY, JSON.stringify(config));
    // Remove legacy insecure plaintext keys if any existed
    localStorage.removeItem('pharmacy_owner_pin');
    localStorage.removeItem('pharmacy_pharmacist_pin');
  } catch {}

  try {
    const ref = doc(db, 'pharmacy_settings', 'admin_auth');
    await setDoc(ref, config);
  } catch (err) {
    console.warn('Failed to sync admin auth config to Firestore (saved locally):', err);
  }

  return config;
}

export async function verifyAdminPassword(
  input: string,
  config: AdminAuthConfig
): Promise<'owner' | 'pharmacist' | null> {
  const candidate = input.trim();
  if (!candidate || !config.initialized || !config.ownerHash || !config.ownerSalt) {
    return null;
  }

  const candidateOwnerHash = await hashPassword(candidate, config.ownerSalt);
  if (timingSafeEqual(candidateOwnerHash, config.ownerHash)) {
    return 'owner';
  }

  if (config.pharmacistHash && config.pharmacistSalt) {
    const candidatePharmHash = await hashPassword(candidate, config.pharmacistSalt);
    if (timingSafeEqual(candidatePharmHash, config.pharmacistHash)) {
      return 'pharmacist';
    }
  }

  return null;
}
