# Mobile / Native-Feel QA Checklist

## Web (mobile preview)

- [ ] Open app in browser; add `?mobile=1` to URL to force mobile layout on desktop.
- [ ] Resize viewport to 320px (iPhone SE) and 375px; confirm no horizontal scroll.
- [ ] Login → onboarding (if first time) → complete or skip → dashboard.
- [ ] All 4 bottom tabs (Borrow, Marketplace, Trade, Profile) switch views; header title updates.
- [ ] Menu (⋯) opens: Knowledge Base, Mentorship, Risk Profile, Referral, Log out work.
- [ ] Borrow: New Request form (amount, Personal/Microloan, purpose); Post Request; Marketplace list below.
- [ ] Pull down at top of feed → release; data refreshes (no hard refresh required).
- [ ] Connect Wallet (header): on desktop = centered modal; with `?mobile=1` = bottom sheet.
- [ ] Profile: view and save; Deposit/Withdraw flows.
- [ ] No "View Investor Deck" button visible (pitch deck disabled).

## iOS

- [ ] `npm run build && npx cap sync ios`; open `ios/App/App.xcworkspace` in Xcode.
- [ ] Run on simulator (e.g. iPhone SE); repeat flows above.
- [ ] Status bar: dark background, light text; no overlap with header.
- [ ] Bottom tab bar sits above home indicator (safe area).
- [ ] Haptics: light tap on tab change; medium on Post Request, Fund, Repay, Save Profile, Connect Wallet (device only).
- [ ] Run on device if available; confirm haptics and safe areas.

## Android

- [ ] `npm run build && npx cap sync android`; open Android project and build.
- [ ] Run on emulator or device; same flows as web.
- [ ] Back button closes modal/sheet where appropriate.
- [ ] Status bar and bottom nav respect system UI.

## Regression

- [ ] Desktop (no `?mobile=1`, width ≥768px): sidebar, same views, no bottom tabs; all modals unchanged.
- [ ] Supabase auth and profile load unchanged; 15s profile load timeout shows Retry if stuck.
