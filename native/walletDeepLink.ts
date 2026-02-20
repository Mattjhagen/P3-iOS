import { Capacitor } from '@capacitor/core';

export type WalletDeepLinkTarget = 'metamask' | 'coinbase' | 'generic';

const SCHEMES: Record<WalletDeepLinkTarget, (uri: string) => string> = {
  metamask: (uri) => `metamask://wc?uri=${encodeURIComponent(uri)}`,
  coinbase: (uri) => `cbwallet://wc?uri=${encodeURIComponent(uri)}`,
  generic: (uri) => (uri.startsWith('wc:') ? uri : `wc://wc?uri=${encodeURIComponent(uri)}`),
};

/**
 * Opens a WalletConnect URI in the appropriate wallet app on native (Capacitor).
 * On web this is a no-op; the QR modal is used instead.
 * Use 'generic' when the user didn't pick a specific wallet (opens system handler for wc:).
 */
export async function openWalletDeepLink(
  wallet: WalletDeepLinkTarget,
  wcUri: string
): Promise<{ opened: boolean; error?: string }> {
  if (Capacitor.getPlatform() === 'web') {
    return { opened: false };
  }
  if (!wcUri || typeof wcUri !== 'string') {
    return { opened: false, error: 'No connection URI' };
  }
  const url = SCHEMES[wallet](wcUri);
  try {
    const { Browser } = await import('@capacitor/browser');
    await Browser.open({ url });
    return { opened: true };
  } catch (e) {
    const message = e instanceof Error ? e.message : String(e);
    return { opened: false, error: message };
  }
}
