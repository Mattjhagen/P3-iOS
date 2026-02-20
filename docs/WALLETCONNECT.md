# WalletConnect v2 & Reown (Web3Modal + wagmi)

## Overview

- **When `VITE_WALLETCONNECT_PROJECT_ID` is set**: The app uses **Reown** (WalletConnect v2) via **Web3Modal** and **wagmi**. You only need the Reown **project ID**; you do **not** need to register wallet types in Reown “Add wallet types” (that screen is for wallet apps).
- **Desktop**: WalletConnect uses the **QR modal** so users can scan with a mobile wallet.
- **Mobile (Capacitor)**: Deep link to installed wallets (MetaMask, Coinbase Wallet, etc.); optional App Store fallback if no wallet is installed.
- **Metadata URL** is always **https://p3lending.space** in code (never `capacitor://localhost` or dev origin) so Reown and wallets identify the dApp consistently.
- **When project ID is not set**: The app falls back to the legacy **WalletConnectModal** (MetaMask and Coinbase only; WalletConnect option disabled).

## Reown Cloud: Redirect URLs

In [Reown Cloud](https://cloud.reown.com) (or WalletConnect Cloud) → your project → **Redirect URLs**, add:

- `https://p3lending.space/*`
- `capacitor://localhost/*`

This allows both web and Capacitor (iOS/Android) builds to complete the WalletConnect redirect after the user approves in their wallet.

## Environment variables

| Variable | Required | Description |
|----------|----------|-------------|
| `VITE_WALLETCONNECT_PROJECT_ID` | For WalletConnect only | Reown project ID. If unset, the WalletConnect button is disabled. |
| `VITE_PUBLIC_APP_URL` | No | Not used for WalletConnect metadata (metadata URL is fixed to `https://p3lending.space`). Optional for other app concerns. |

## Local development

1. Create or edit `.env` in the **project root** (same folder as `package.json`):

   ```env
   VITE_WALLETCONNECT_PROJECT_ID=your_project_id_from_walletconnect_cloud
   VITE_PUBLIC_APP_URL=https://localhost:5173
   ```

2. Get a project ID: [Reown Cloud](https://cloud.reown.com) (or WalletConnect Cloud) → create a project → copy the Project ID. Do **not** register “Add wallet types”; that is for wallet apps.

3. Restart the dev server after changing env vars (`npm run dev` or `just dev`).

## Production (Render / Netlify)

- **Render**: In the service’s **Environment** tab, add:
  - `VITE_WALLETCONNECT_PROJECT_ID` = your WalletConnect Cloud project ID
  - `VITE_PUBLIC_APP_URL` = your public URL (e.g. `https://p3lending.space`)
- **Netlify**: In **Site settings → Environment variables**, add the same two variables. Redeploy after adding.

Vite embeds these at build time; they must be set before `npm run build`.

## Files changed (Web3Modal + wagmi integration)

| File | Change |
|------|--------|
| `wallet/wagmi.ts` | Chains (mainnet, sepolia), `defaultWagmiConfig`, `createWeb3Modal`, metadata URL fixed to `https://p3lending.space`; `getConfig()`, `initWeb3Modal()`, `isWeb3ModalConfigured()`. |
| `wallet/WalletContext.tsx` | **New.** `WalletStateBridge` provides wallet state from `useAccount`/`useBalance` and `openConnectModal` from `useWeb3Modal`. |
| `index.tsx` | Wraps app in `QueryClientProvider` + `WagmiProvider` + `WalletStateBridge` when project ID is set; calls `initWeb3Modal()`. |
| `App.tsx` | Uses `useWalletContext()`; when non-null, "Connect Wallet" calls `openConnectModal()` (Web3Modal) and wallet state comes from wagmi; when null, uses legacy `WalletConnectModal` and local state. |
| `wallet/walletConnect.ts` | WalletConnect v2 via `@walletconnect/ethereum-provider`: `getWalletConnectProjectId()`, `getWalletConnectMetadata()`, `initWalletConnectProvider()`, `connectWithWalletConnect({ showQr, onDisplayUri })`. Metadata URL from `VITE_PUBLIC_APP_URL` or `https://p3lending.space`. |
| `native/appStoreLinks.ts` | `openWalletAppStore('metamask' | 'coinbase')` opens App Store / Play Store via `@capacitor/browser`. |
| `services/env.ts` | Optional `VITE_WALLETCONNECT_PROJECT_ID`, `VITE_PUBLIC_APP_URL`, `VITE_PUBLIC_APP_ICON_URL`. |
| `package.json` | Dependencies: `wagmi`, `viem`, `@tanstack/react-query`, `@web3modal/wagmi` (plus existing `@walletconnect/ethereum-provider`, `@walletconnect/modal` for legacy path). |

## Mobile (iOS/Android)

Web3Modal (and the legacy `WalletConnectModal` when used) deep-links to MetaMask, Coinbase Wallet, or a generic wallet handler when the user taps “Open in MetaMask” / “Open in Coinbase Wallet”. QR modal is disabled on native (`showQrModal = false`); the connection URI is shown via deep link. For users without a wallet installed, link to App Store / Play Store for MetaMask or Coinbase Wallet as needed.

## Error handling

- Missing project ID: A **“WalletConnect not configured”** banner appears at the top of the app, and the WalletConnect option in the connect modal is disabled with an explanatory message.
- Connection/approval errors are shown in the modal’s error area (red box) and in the console.

## Acceptance / verification steps

- **Web desktop:** Open Connect Wallet → tap WalletConnect → QR modal appears; scan with a mobile wallet and approve; connection succeeds.
- **iOS (simulator or device):** Open Connect Wallet → tap WalletConnect → “Open in MetaMask” / “Open in Coinbase Wallet” / “Open in any wallet” appear; tap one to open the wallet app (or App Store if not installed). Alternatively tap MetaMask or Coinbase directly to start WalletConnect and deep link; “Install from App Store” opens the store if the wallet is not installed.
- **Android:** Same as iOS with “Install from Play Store” where applicable.
- **Metadata:** No `capacitor://localhost` in WalletConnect metadata; metadata URL is `VITE_PUBLIC_APP_URL` or `https://p3lending.space`.
- **Project ID missing:** With `VITE_WALLETCONNECT_PROJECT_ID` unset, the app shows the “WalletConnect not configured” banner and the WalletConnect button is disabled in the modal.
