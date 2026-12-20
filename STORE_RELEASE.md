# LumaLink — App Store & Google Play Release Guide

## 1. App Identity (Trademark-Safe & Asset-Free)
- **App Name**: `LumaLink`
- **Bundle / Application ID**: `app.onderwijstools.lumalink`
- **Version**: `3.0.0` (Build / Version Code `3`)
- **Languages**: 20 languages (`NL`, `EN`, `DE`, `FR`, `ES`, `IT`, `PT`, `PL`, `TR`, `SV`, `DA`, `NB`, `FI`, `CS`, `EL`, `RU`, `ZH-Hans`, `ZH-Hant`, `JA`, `KO`)
- **Third-Party Assets**: **None** — 100% self-authored UI, icons, protocol implementation, and text. Zero bundled third-party audio or copyrighted graphics.

### Store Listing Disclaimer (Recommended in Description)
> LumaLink is an independent third-party Bluetooth remote control app for compatible bedtime sleep trainers and soothers. It is not affiliated with, endorsed by, or sponsored by Mattel or Fisher-Price. All product names are trademarks of their respective owners.

## 2. Monetization — 100% Free + Voluntary Tip Jar (Direct StoreKit 2, Google Play Billing & Stripe)
All features in LumaLink are 100% free with zero ads and zero subscriptions. An occasional friendly donation prompt appears until the parent donates (or restores a previous tip).

### Native iOS (Apple StoreKit 2) & Android (Google Play Billing)
Uses `@capgo/native-purchases` directly against Apple **StoreKit 2** (iOS 15+) and **Google Play Billing** (Android) — **no third-party billing SDK or API key required**.
1. In **App Store Connect** & **Google Play Console**, create 3 **Non-Consumable** In-App Purchase products (so previous supporters can always restore their status after reinstalling):
   - `lumalink_tip_small` (€ 1,99)
   - `lumalink_tip_medium` (€ 4,99)
   - `lumalink_tip_large` (€ 9,99)
2. Local iOS Simulator testing: in Xcode → **Product → Scheme → Edit Scheme → Run → Options → StoreKit Configuration**, select `ios/App/App/LumaLink.storekit` to test StoreKit 2 purchases and restore immediately without App Store Connect.
3. Native builds NEVER show or open external Stripe links (fully compliant with Apple App Store Guideline 3.1.1 & Google Play Billing Policy).

### Web PWA (Stripe Payment Links)
Live Stripe Payment Links (`Xi Webdesign`, `automatic_tax: enabled`, `tax_code: txcd_90000001`, `tax_behavior: inclusive`) redirect back to `https://lumalou.onderwijstools.app/?donated=1` so the donation prompt automatically stops forever:
- Small (€ 1,99): `https://donate.stripe.com/aFa4gzef0gLy1t4gQA5sA03`
- Medium (€ 4,99): `https://donate.stripe.com/fZu14n3Ambre0p0fMw5sA04`
- Large (€ 9,99): `https://donate.stripe.com/dRmeVdfj41QEgnYasc5sA05`

## 3. Privacy Policy & Data Safety (Google Play & Apple App Store)
- **Data Collected**: None.
- **Data Shared**: None.
- **Accounts / Cloud**: None — 100% local & offline.
- **Permissions**:
  - **Android (`BLUETOOTH_SCAN` with `neverForLocation`, `BLUETOOTH_CONNECT`)**: Used strictly to discover and control nearby Bluetooth Low Energy sleep trainers and soothers. No location data is collected.
  - **iOS (`NSBluetoothAlwaysUsageDescription`)**: Used strictly to discover and communicate with nearby Bluetooth Low Energy sleep trainers and soothers.

## 3. Building & Signing for Google Play Store (Android)

### Installable APK (Sideload / Testing)
Built directly to `dist/LumaLink-v3.0.0.apk` via:
```bash
npm run sync:web && npx cap sync android
JAVA_HOME=/opt/homebrew/opt/openjdk@21 ./android/gradlew -p android assembleDebug
```

### Signed Release AAB (Google Play Console Upload)
1. Generate an upload keystore once (keep it backed up safely outside Git):
   ```bash
   keytool -genkeypair -v -keystore lumalink-upload.jks -keyalg RSA -keysize 2048 -validity 10000 -alias lumalink
   ```
2. Build the release Android App Bundle (`.aab`):
   ```bash
   JAVA_HOME=/opt/homebrew/opt/openjdk@21 ./android/gradlew -p android bundleRelease
   ```
3. Sign the `.aab` with `jarsigner` (or configure `signingConfigs` in `android/app/build.gradle`) and upload `android/app/build/outputs/bundle/release/app-release.aab` in Google Play Console.

## 4. Building & Submitting for Apple App Store (iOS)
1. Open the prepared Xcode workspace:
   ```bash
   npx cap open ios
   ```
   (Opens `ios/App/App.xcworkspace`.)
2. In Xcode → **Signing & Capabilities**:
   - Select your Apple Developer Team.
   - Verify Bundle Identifier is `app.onderwijstools.lumalink`.
3. Select **Any iOS Device (arm64)** → **Product → Archive** → **Distribute App → App Store Connect**.
4. In **App Store Connect**, when asked about Export Compliance (`ITSAppUsesNonExemptEncryption`), note that Bluetooth Low Energy peripheral authentication uses standard hardware accessory encryption; verify the declaration according to Apple’s current export compliance questionnaire.
