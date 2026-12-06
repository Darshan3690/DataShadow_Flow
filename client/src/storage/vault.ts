import { openDB, type DBSchema } from 'idb';
import type { RawProfile } from '../types/datashadow';

interface VaultDB extends DBSchema {
  keys: {
    key: string;
    value: CryptoKey;
  };
  profiles: {
    key: string;
    value: {
      id: string;
      iv: number[];
      ciphertext: number[];
      updatedAt: string;
    };
  };
  sessions: {
    key: string;
    value: {
      sessionToken: string;
      greetingName: string;
      createdAt: string;
    };
  };
}

const DB_NAME = 'datashadow-vault';
const DB_VERSION = 1;

async function getDb() {
  return openDB<VaultDB>(DB_NAME, DB_VERSION, {
    upgrade(db) {
      if (!db.objectStoreNames.contains('keys')) {
        db.createObjectStore('keys');
      }
      if (!db.objectStoreNames.contains('profiles')) {
        db.createObjectStore('profiles', { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains('sessions')) {
        db.createObjectStore('sessions', { keyPath: 'sessionToken' });
      }
    },
  });
}

async function getOrCreateVaultKey(): Promise<CryptoKey> {
  const db = await getDb();
  const existing = await db.get('keys', 'aes-gcm-master');
  if (existing) return existing;

  const key = await crypto.subtle.generateKey(
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  );
  await db.put('keys', key, 'aes-gcm-master');
  return key;
}

/**
 * Encrypts sensitive profile data locally with AES-GCM 256-bit WebCrypto
 * before persisting in IndexedDB.
 */
export async function saveEncryptedProfile(
  profile: RawProfile,
  sessionToken: string,
): Promise<string> {
  const updatedAt = new Date().toISOString();
  try {
    const db = await getDb();
    const key = await getOrCreateVaultKey();
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const encoded = new TextEncoder().encode(JSON.stringify(profile));
    const encrypted = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, encoded);

    await db.put('profiles', {
      id: 'active-profile',
      iv: Array.from(iv),
      ciphertext: Array.from(new Uint8Array(encrypted)),
      updatedAt,
    });

    await db.put('sessions', {
      sessionToken,
      greetingName: profile.fullName || 'Private User',
      createdAt: updatedAt,
    });
  } catch {
    // Graceful fallback if IndexedDB/WebCrypto restricted in private browsing
  }

  return updatedAt;
}

export async function loadEncryptedProfile(): Promise<RawProfile | null> {
  try {
    const db = await getDb();
    const record = await db.get('profiles', 'active-profile');
    if (!record) return null;
    const key = await getOrCreateVaultKey();
    const decrypted = await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: new Uint8Array(record.iv) },
      key,
      new Uint8Array(record.ciphertext),
    );
    return JSON.parse(new TextDecoder().decode(decrypted)) as RawProfile;
  } catch {
    return null;
  }
}

export async function clearEncryptedVault(): Promise<void> {
  try {
    const db = await getDb();
    await db.delete('profiles', 'active-profile');
    await db.clear('sessions');
  } catch {
    // Ignore if storage unavailable
  }
}
