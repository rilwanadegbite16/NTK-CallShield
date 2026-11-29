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
