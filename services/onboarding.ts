/**
 * Onboarding completion state: once per device per user.
 * Key format: p3:onboarding:v1:<userId> (versioned for future resets).
 */
import { Capacitor } from '@capacitor/core';
import { Preferences } from '@capacitor/preferences';

const PREFIX = 'p3:onboarding:v1:';

export function getOnboardingKey(userId: string): string {
  return `${PREFIX}${userId}`;
}

async function getStored(key: string): Promise<string | null> {
  if (Capacitor.getPlatform() === 'web') {
    if (typeof localStorage === 'undefined') return null;
    return localStorage.getItem(key);
  }
  const { value } = await Preferences.get({ key });
  return value;
}

async function setStored(key: string, value: string): Promise<void> {
  if (Capacitor.getPlatform() === 'web') {
    if (typeof localStorage !== 'undefined') localStorage.setItem(key, value);
    return;
  }
  await Preferences.set({ key, value });
}

async function removeStored(key: string): Promise<void> {
  if (Capacitor.getPlatform() === 'web') {
    if (typeof localStorage !== 'undefined') localStorage.removeItem(key);
    return;
  }
  await Preferences.remove({ key });
}

export async function hasCompletedOnboarding(userId: string): Promise<boolean> {
  const key = getOnboardingKey(userId);
  const value = await getStored(key);
  return value === 'true';
}

export async function markOnboardingComplete(userId: string): Promise<void> {
  const key = getOnboardingKey(userId);
  await setStored(key, 'true');
}

export async function resetOnboarding(userId: string): Promise<void> {
  const key = getOnboardingKey(userId);
  await removeStored(key);
}
