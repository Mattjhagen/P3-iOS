import { mainnet, sepolia } from 'viem/chains';
import { createWeb3Modal, defaultWagmiConfig } from '@web3modal/wagmi/react';
import type { Config } from 'wagmi';

/**
 * Reown/WalletConnect: use only projectId (VITE_WALLETCONNECT_PROJECT_ID).
 * Do NOT register "Add wallet types" in Reown — that screen is for wallet apps.
 *
 * Metadata URL is always this origin (never capacitor://localhost).
 * In Reown Cloud → Project → Redirect URLs, add:
 *   - https://p3lending.space/*
 *   - capacitor://localhost/*
 */
const WALLETCONNECT_METADATA_URL = 'https://p3lending.space';

const projectId =
  (typeof import.meta !== 'undefined' && (import.meta as any).env?.VITE_WALLETCONNECT_PROJECT_ID) ||
  '';

export const chains = [mainnet, sepolia] as const;

export const metadata = {
  name: 'P3 Lending',
  description: 'P3 Lending Protocol',
  url: WALLETCONNECT_METADATA_URL,
  icons: [`${WALLETCONNECT_METADATA_URL}/logo.svg`],
};

let wagmiConfig: Config | null = null;
let modalInitialized = false;

function getWagmiConfig(): Config {
  if (wagmiConfig) return wagmiConfig;
  if (!projectId) {
    throw new Error(
      'VITE_WALLETCONNECT_PROJECT_ID is required for Web3Modal. Get one at https://cloud.walletconnect.com'
    );
  }
  wagmiConfig = defaultWagmiConfig({
    chains,
    projectId,
    metadata,
    enableCoinbase: true,
    enableInjected: true,
    enableWalletConnect: true,
  });
  return wagmiConfig;
}

export function getConfig(): Config | null {
  if (!projectId) return null;
  try {
    return getWagmiConfig();
  } catch {
    return null;
  }
}

export function initWeb3Modal(): void {
  if (modalInitialized || !projectId) return;
  try {
    const config = getWagmiConfig();
    createWeb3Modal({
      wagmiConfig: config,
      projectId,
      themeMode: 'dark',
      themeVariables: {
        '--w3m-accent': '#00e599',
      },
    });
    modalInitialized = true;
  } catch (e) {
    console.warn('[Web3Modal] init failed', e);
  }
}

export function isWeb3ModalConfigured(): boolean {
  return Boolean(projectId && projectId.trim().length > 0);
}
