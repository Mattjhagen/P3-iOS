/**
 * App-level lock: PIN + optional biometrics.
 * Native: secure storage (Keychain/Keystore); Web: localStorage fallback.
 * PIN is never stored raw; only salted SHA-256 hash.
 */
import { Capacitor } from '@capacitor/core';
import { SecureStoragePlugin } from 'capacitor-secure-storage-plugin';

const PREFIX = 'p3_lock_';
const KEY_ENABLED = `${PREFIX}enabled`;
const KEY_BIOMETRICS = `${PREFIX}biometrics`;
const KEY_PIN_SALT = `${PREFIX}pin_salt`;
const KEY_PIN_HASH = `${PREFIX}pin_hash`;
const KEY_LAST_UNLOCK = `${PREFIX}last_unlock`;

export interface LockState {
  enabled: boolean;
  biometricsEnabled: boolean;
}

function isNativePlatform(): boolean {
  return Capacitor.getPlatform() !== 'web';
}

async function getSecure(key: string): Promise<string | null> {
  try {
    if (isNativePlatform()) {
      const { value } = await SecureStoragePlugin.get({ key });
      return value ?? null;
    }
    if (typeof localStorage === 'undefined') return null;
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

async function setSecure(key: string, value: string): Promise<boolean> {
  try {
    if (isNativePlatform()) {
      await SecureStoragePlugin.set({ key, value });
      return true;
    }
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(key, value);
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

async function removeSecure(key: string): Promise<void> {
  try {
    if (isNativePlatform()) {
      await SecureStoragePlugin.remove({ key });
    } else if (typeof localStorage !== 'undefined') {
      localStorage.removeItem(key);
    }
  } catch {
    // ignore
  }
}

async function clearAllLockKeys(): Promise<void> {
  const keys = [KEY_ENABLED, KEY_BIOMETRICS, KEY_PIN_SALT, KEY_PIN_HASH, KEY_LAST_UNLOCK];
  for (const key of keys) {
    await removeSecure(key);
  }
}

function toBase64(bytes: ArrayBuffer): string {
  const b = new Uint8Array(bytes);
  let binary = '';
  for (let i = 0; i < b.length; i++) binary += String.fromCharCode(b[i]);
  return btoa(binary);
}

function fromBase64(str: string): Uint8Array {
  const binary = atob(str);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

async function sha256(data: Uint8Array): Promise<ArrayBuffer> {
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    return crypto.subtle.digest('SHA-256', data);
  }
  throw new Error('Web Crypto not available');
}

function randomBytes(length: number): Uint8Array {
  const arr = new Uint8Array(length);
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    crypto.getRandomValues(arr);
    return arr;
  }
  for (let i = 0; i < length; i++) arr[i] = Math.floor(Math.random() * 256);
  return arr;
}

export { isNativePlatform };

export async function getLockState(): Promise<LockState> {
  const enabledRaw = await getSecure(KEY_ENABLED);
  const bioRaw = await getSecure(KEY_BIOMETRICS);
  return {
    enabled: enabledRaw === 'true',
    biometricsEnabled: bioRaw === 'true',
  };
}

export async function setPin(pin: string): Promise<boolean> {
  if (!pin || pin.length !== 6) return false;
  const salt = randomBytes(16);
  const encoder = new TextEncoder();
  const combined = new Uint8Array(salt.length + encoder.encode(pin).length);
  combined.set(salt);
  combined.set(encoder.encode(pin), salt.length);
  const hashBuffer = await sha256(combined);
  const hashB64 = toBase64(hashBuffer);
  const saltB64 = toBase64(salt.buffer);
  const okSalt = await setSecure(KEY_PIN_SALT, saltB64);
  const okHash = await setSecure(KEY_PIN_HASH, hashB64);
  const okEnabled = await setSecure(KEY_ENABLED, 'true');
  return okSalt && okHash && okEnabled;
}

export async function verifyPin(pin: string): Promise<boolean> {
  const saltB64 = await getSecure(KEY_PIN_SALT);
  const hashB64 = await getSecure(KEY_PIN_HASH);
  if (!saltB64 || !hashB64) return false;
  const salt = fromBase64(saltB64);
  const encoder = new TextEncoder();
  const combined = new Uint8Array(salt.length + encoder.encode(pin).length);
  combined.set(salt);
  combined.set(encoder.encode(pin), salt.length);
  const hashBuffer = await sha256(combined);
  const computedB64 = toBase64(hashBuffer);
  const match = computedB64 === hashB64;
  if (match) {
    await setSecure(KEY_LAST_UNLOCK, String(Date.now()));
  }
  return match;
}

export async function enableBiometrics(): Promise<boolean> {
  if (!isNativePlatform()) return false;
  try {
    const { NativeBiometric } = await import('@capgo/capacitor-native-biometric');
    const result = await NativeBiometric.isAvailable();
    if (!result.isAvailable) return false;
    await setSecure(KEY_BIOMETRICS, 'true');
    return true;
  } catch {
    return false;
  }
}

export async function disableBiometrics(): Promise<void> {
  await removeSecure(KEY_BIOMETRICS);
}

export async function isBiometricAvailable(): Promise<boolean> {
  if (!isNativePlatform()) return false;
  try {
    const { NativeBiometric } = await import('@capgo/capacitor-native-biometric');
    const result = await NativeBiometric.isAvailable();
    return result.isAvailable;
  } catch {
    return false;
  }
}

export async function biometricUnlock(): Promise<boolean> {
  if (!isNativePlatform()) return false;
  try {
    const { NativeBiometric } = await import('@capgo/capacitor-native-biometric');
    await NativeBiometric.verifyIdentity({
      reason: 'Unlock P3 Lending',
      title: 'Unlock',
    });
    await setSecure(KEY_LAST_UNLOCK, String(Date.now()));
    return true;
  } catch {
    return false;
  }
}

export function shouldLockNow(lastUnlockAt: number | null, timeoutMinutes: number): boolean {
  if (timeoutMinutes <= 0) return false;
  if (lastUnlockAt == null) return true;
  const elapsed = (Date.now() - lastUnlockAt) / (60 * 1000);
  return elapsed >= timeoutMinutes;
}

export async function getLastUnlockAt(): Promise<number | null> {
  const raw = await getSecure(KEY_LAST_UNLOCK);
  if (!raw) return null;
  const n = parseInt(raw, 10);
  return Number.isFinite(n) ? n : null;
}

export async function setLastUnlockAt(): Promise<void> {
  await setSecure(KEY_LAST_UNLOCK, String(Date.now()));
}

export async function forgetPinAndLockState(): Promise<void> {
  await clearAllLockKeys();
}

export async function isLockEnabled(): Promise<boolean> {
  const state = await getLockState();
  return state.enabled;
}
