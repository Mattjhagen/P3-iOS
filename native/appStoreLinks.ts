/**
 * App Store / Play Store links for wallet apps.
 * Used when deep link fails (wallet not installed) — open store via @capacitor/browser.
 */
import { Capacitor } from '@capacitor/core';

export type WalletApp = 'metamask' | 'coinbase';

// iOS: itms-apps opens App Store app. Fallback to https for cross-platform.
const IOS_METAMASK = 'https://apps.apple.com/app/metamask/id1434434202';
const IOS_COINBASE = 'https://apps.apple.com/app/coinbase-wallet-nfts-crypto/id1278383455';

// Android package IDs
const ANDROID_METAMASK = 'https://play.google.com/store/apps/details?id=io.metamask';
const ANDROID_COINBASE = 'https://play.google.com/store/apps/details?id=org.toshi';

export function getWalletStoreUrl(wallet: WalletApp): string {
  const platform = Capacitor.getPlatform();
  if (platform === 'ios') {
    return wallet === 'metamask' ? IOS_METAMASK : IOS_COINBASE;
  }
  if (platform === 'android') {
    return wallet === 'metamask' ? ANDROID_METAMASK : ANDROID_COINBASE;
  }
  // Web: generic download page
  return wallet === 'metamask' ? 'https://metamask.io/download/' : 'https://www.coinbase.com/wallet/downloads';
}

/**
 * Open the App Store / Play Store (or download page on web) for the given wallet.
 * Uses @capacitor/browser so Capacitor allows opening external URLs.
 */
export async function openWalletAppStore(wallet: WalletApp): Promise<{ opened: boolean; error?: string }> {
  const url = getWalletStoreUrl(wallet);
  try {
    const { Browser } = await import('@capacitor/browser');
    await Browser.open({ url });
    return { opened: true };
  } catch (e) {
    const message = e instanceof Error ? e.message : String(e);
    return { opened: false, error: message };
  }
}
