# NTK CallShield

**NTK CallShield** is an offline-first Caller ID, spam call blocker, reverse phone lookup, and SMS phishing scanner built with React, TypeScript, Vite, and Tailwind CSS. **Know before you answer.**

---

## Key Features

- **Local Call Screening Engine:** Screens phone numbers locally using E.164 normalization, Bloom-filter fast indexing, safe/block list precedence, repeated-caller bypass, hidden/VoIP blocking, and custom prefix/area-code rules.
- **Reverse Lookup, Link Scanner & Smart SMS Inbox:** Inspect unknown phone numbers with simulated carrier intelligence, analyze suspicious URLs and message text for phishing indicators, and auto-categorize SMS messages with one-click OTP code extraction.
- **Contacts, Duplicate Merger & Caller Card:** Manage on-device contacts in list or visual grid mode, merge duplicate numbers, export/restore JSON backups, and customize your personal Caller Card.
- **Test Lab & Floating Caller ID Preview:** Simulate realistic scam, bank, delivery, hidden, and repeat-caller scenarios with `<500ms` latency metrics, customizable floating Caller ID styles, and post-call summary modals.
- **Privacy & Security Controls:** Toggle Private Offline Mode, manage regional delta update packs, inspect the on-device privacy audit log, and lock the app with a 4-digit PIN.
- **Browser Simulation of OS Telecom Permissions:** Android-specific OS permissions (Call Screening Role, Overlay, Contacts, Call Log, SMS, Notifications) are modeled interactively in the browser and persisted in `localStorage`.

---

## Development & Verification

Install dependencies:

```bash
npm install
```

Start the development server on `http://localhost:3000`:

```bash
npm run dev
```

Type-check and build for production:

```bash
npm run lint
npm run build
```

---

## Building & Installing the Android App (`com.ntk.callshield`)

This project includes a native Android Studio project in `android/` powered by Capacitor (`minSdk 29` / Android 10+ through `targetSdk 36`), complete with a real `NtkCallScreeningService` (`android.telecom.CallScreeningService`) and native permission bridge (`RoleManager.ROLE_CALL_SCREENING`, `SYSTEM_ALERT_WINDOW`, `POST_NOTIFICATIONS`).

### Option 1: Build APK Automatically in GitHub Actions (No Local Android Studio Needed)
1. Push or export this project to a GitHub repository.
2. Open the **Actions** tab and run **Build Android APK (NTK CallShield)**.
3. Download the **`NTK-CallShield-Android-APK`** artifact (`app-debug.apk`) and install it on your Android phone.

### Option 2: Build & Install with Android Studio (USB or APK)
1. Sync the latest bundle into the Android project:
   ```bash
   npm install
   npm run android:sync
   ```
2. Open `android/` in **Android Studio** (or run `npm run android:open`).
3. Connect your Android phone with USB Debugging enabled and press **Run**, or choose **Build → Build Bundle(s) / APK(s) → Build APK(s)** to generate `android/app/build/outputs/apk/debug/app-debug.apk`.

### Option 3: Build APK from Command Line (Requires Java 21 + Android SDK)
```bash
npm run android:sync
cd android && ./gradlew assembleDebug
```

