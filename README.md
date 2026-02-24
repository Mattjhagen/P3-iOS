# P3-iOS — Bitstamp-backed pricing integration

iOS app (Swift/SwiftUI) that fetches crypto prices from the P3 backend (`/api/prices`).

## Build and test

```bash
cd P3-iOS
swift build
swift test
```

In Xcode: open the `P3-iOS` folder (File → Open → select this folder), then ⌘B to build, ⌘U to test.

## Configuration

Set `P3_BASE_URL` in your app's Info.plist (e.g. from xcconfig). Default: `https://p3lending.space`.
