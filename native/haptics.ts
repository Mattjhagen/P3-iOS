import { Capacitor } from '@capacitor/core';

function isNative(): boolean {
  return Capacitor.getPlatform() !== 'web';
}

export async function triggerLight(): Promise<void> {
  if (!isNative()) return;
  try {
    const { Haptics } = await import('@capacitor/haptics');
    await Haptics.impact({ style: 'LIGHT' });
  } catch {
    // no-op if plugin unavailable
  }
}

export async function triggerMedium(): Promise<void> {
  if (!isNative()) return;
  try {
    const { Haptics } = await import('@capacitor/haptics');
    await Haptics.impact({ style: 'MEDIUM' });
  } catch {
    // no-op
  }
}

export async function impact(): Promise<void> {
  return triggerLight();
}
