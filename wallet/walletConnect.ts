/**
 * WalletConnect v2 (Reown) integration.
 * Uses VITE_WALLETCONNECT_PROJECT_ID and stable metadata URL (never capacitor://localhost).
 */
import { BrowserProvider, formatEther } from 'ethers';
import { Capacitor } from '@capacitor/core';
import { frontendEnv } from '../services/env';
import { authenticateWithBackend } from '../services/walletService';
import type { WalletState, WalletProvider } from '../types';

const DEFAULT_APP_URL = 'https://p3lending.space';

function getMetadataUrl(): string {
  const url =
    (typeof frontendEnv?.VITE_PUBLIC_APP_URL === 'string' && frontendEnv.VITE_PUBLIC_APP_URL.trim()) ||
    DEFAULT_APP_URL;
  return url.replace(/\/+$/, '') || DEFAULT_APP_URL;
}

function getIconUrl(): string {
  const base = getMetadataUrl();
  const icon =
    (typeof frontendEnv?.VITE_PUBLIC_APP_ICON_URL === 'string' &&
      frontendEnv.VITE_PUBLIC_APP_ICON_URL.trim()) ||
    `${base}/favicon.png`;
  return icon;
}

/** Project ID from env. Empty string if not set. */
export function getWalletConnectProjectId(): string {
  const id =
    (typeof frontendEnv?.VITE_WALLETCONNECT_PROJECT_ID === 'string' &&
      frontendEnv.VITE_WALLETCONNECT_PROJECT_ID.trim()) ||
    '';
  return id;
}

/** Metadata for WalletConnect (stable https URL, never capacitor://localhost). */
export function getWalletConnectMetadata() {
  const url = getMetadataUrl();
  return {
    name: 'P3 Lending',
    description: 'P3 Lending Protocol',
    url,
    icons: [getIconUrl()],
  };
}

const REQUIRED_CHAINS = [1] as const;
const OPTIONAL_CHAINS = [1, 10, 42161, 8453] as const; // Ethereum, Optimism, Arbitrum, Base

let cachedProvider: Awaited<ReturnType<typeof createProvider>> | null = null;

async function createProvider(projectId: string, showQrModal: boolean) {
  const { EthereumProvider } = await import('@walletconnect/ethereum-provider');
  return EthereumProvider.init({
    projectId,
    chains: [...REQUIRED_CHAINS],
    optionalChains: [...OPTIONAL_CHAINS],
    showQrModal,
    metadata: getWalletConnectMetadata(),
    rpcMap: {
      1: 'https://mainnet.infura.io/v3/6b945ed6e0494a1c9ce16b118cd60aac',
    },
  });
}

/**
 * Initialize or return cached WalletConnect provider.
 * Call this before connectWithWalletConnect (or connect will init internally).
 */
export async function initWalletConnectProvider(options?: { showQr?: boolean }): Promise<unknown> {
  const projectId = getWalletConnectProjectId();
  if (!projectId) {
    throw new Error('WalletConnect not configured. Set VITE_WALLETCONNECT_PROJECT_ID.');
  }
  const isNative = Capacitor.getPlatform() !== 'web';
  const showQr = options?.showQr ?? !isNative;
  if (!cachedProvider) {
    cachedProvider = await createProvider(projectId, showQr);
  }
  return cachedProvider;
}

export interface ConnectWithWalletConnectOptions {
  /** Show QR modal (desktop: true, mobile: false by default). */
  showQr?: boolean;
  /** Called when URI is ready (e.g. to open "Open in MetaMask" on native). */
  onDisplayUri?: (uri: string) => void;
}

/**
 * Connect via WalletConnect v2.
 * Desktop: QR modal. Mobile: deep link (use onDisplayUri to open wallet app).
 */
export async function connectWithWalletConnect(
  options: ConnectWithWalletConnectOptions = {}
): Promise<WalletState> {
  const projectId = getWalletConnectProjectId();
  if (!projectId) {
    throw new Error('WalletConnect not configured. Set VITE_WALLETCONNECT_PROJECT_ID.');
  }

  const isNative = Capacitor.getPlatform() !== 'web';
  const showQrModal = options.showQr ?? !isNative;

  if (!cachedProvider) {
    cachedProvider = await createProvider(projectId, showQrModal);
  }

  const provider = cachedProvider;

  return new Promise((resolve, reject) => {
    const onDisplayUri = options.onDisplayUri;
    provider.on('display_uri', (uri: string) => {
      onDisplayUri?.(uri);
    });

    provider
      .connect()
      .then(() => {
        const ethersProvider = new BrowserProvider(provider as any);
        return ethersProvider.getSigner().then((signer) => ({ signer, ethersProvider }));
      })
      .then(async ({ signer, ethersProvider }) => {
        const address = await signer.getAddress();
        const network = await ethersProvider.getNetwork();
        const balance = await ethersProvider.getBalance(address);
        await authenticateWithBackend(signer, address, Number(network.chainId));
        return {
          isConnected: true,
          address,
          provider: 'WALLETCONNECT' as WalletProvider,
          chainId: Number(network.chainId),
          balance: parseFloat(formatEther(balance)).toFixed(4),
        };
      })
      .then(resolve)
      .catch((err) => {
        reject(err?.message ? new Error(String(err.message)) : err);
      });
  });
}

export function isWalletConnectConfigured(): boolean {
  return getWalletConnectProjectId().length > 0;
}
