# swainOffice

> **Free web-based office** — Word, Excel, and PowerPoint in your browser and as standalone no-auth Windows desktop apps.

swainOffice is a modern, full-featured productivity suite built with React, TypeScript, and Vite, backed by Firebase Auth & Firestore for cloud workspaces—plus standalone **Windows `.exe` desktop apps** and a **Windows Setup Installer** powered by Microsoft Edge WebView2 that run completely without sign-in.

---

## Screenshots

### Landing Page
![swainOffice Landing Page](docs/screenshots/landing-hero.png)

### Download for PC (Windows Setup Installer & Standalone `.exe`s)
![Download swainOffice for PC](docs/screenshots/download-pc.png)

### Word Editor
![swainOffice Word Editor](docs/screenshots/word-editor.png)

### Excel Spreadsheet Editor
![swainOffice Excel Editor](docs/screenshots/excel-editor.png)

### PowerPoint Slide Editor
![swainOffice PowerPoint Editor](docs/screenshots/ppt-editor.png)

---

## Features

### 1. Core Office Suite
- **Word (`DocEditorPage`)** — Powered by **TipTap** with an MS Word-style Ribbon toolbar, headings, font family & size, bold/italic/underline/strikethrough, text color & highlight, subscript/superscript, alignments, bullet/numbered/task lists, tables, images, links, character/word count, confirmation dialogs, and toast notifications.
- **Excel (`SheetEditorPage`)** — Powered by **UniverJS (`@univerjs/preset-sheets-core`)** with multi-sheet workbooks, formulas, cell formatting, and spreadsheet editing.
- **PowerPoint (`SlidesEditorPage`)** — Powered by **Konva (`react-konva`)** with multi-slide decks, shapes, text boxes, slide navigation, and presentation workflows.

### 2. Cloud Dashboard & Authentication
- **SaaS-style Animated Dashboard (`/dashboard`)** — Greeting header, suite usage breakdown, file-type filtering, Grid/List layout toggle, and Quick Command palette (`Ctrl+K`).
- **Firebase Auth & Firestore** — Email/password login, signup, forgot password, and Google/Gmail signup prompt for new visitors, with Firestore security rules (`firestore.rules`) and chunked/manual save support.
- **Settings (`/settings`)** — User workspace and account preferences.

### 3. Landing Page & Public Pages
- **Interactive Landing Page (`/`)** — Live interactive editor previews, animated sections (`motion`), promotional popups, *Made in India* badge, and a **Download for PC** section.
- **PC Download Selector** — Choose between **Suite Installer (`swainOffice-Setup.exe`)**, **Word (`swainOffice-Word.exe`)**, **Excel (`swainOffice-Excel.exe`)**, **PowerPoint (`swainOffice-PowerPoint.exe`)**, or **All 3 Apps**, plus macOS (`.webloc`) and Linux (`.desktop`) shortcuts and PWA install support.
- **Info Pages** — `/about`, `/privacy`, `/terms`, and `/contact`.

### 4. Standalone Windows Desktop Apps & Installer (No Sign-In Required)
- **No-Auth Local Mode (`/standalone/word`, `/standalone/excel`, `/standalone/ppt`)** — Persists documents locally via `localStorage` (`src/features/files/localFileService.ts`) without requiring Firebase Auth.
- **Native WebView2 Host (`scripts/native/SwainNativeHost.cs`)** — Self-contained Windows `.exe` wrapper that extracts the built `dist/` bundle and WebView2 runtime DLLs to `%LOCALAPPDATA%\swainOffice\`, serves assets locally on `127.0.0.1`, and renders the app inside a native Windows window (no browser tabs or URL bar).
- **Windows Setup Installer (`scripts/native/SwainInstaller.cs`)** — `swainOffice-Setup.exe` wizard that lets users choose which apps to install, pick an install directory, create Desktop & Start Menu shortcuts, and register an uninstaller in Windows Apps & Features.

---

## Tech Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 19, TypeScript, Vite 8, React Router 8 |
| **Styling & UI** | Tailwind CSS v4, shadcn/ui, Radix UI, Lucide Icons, Motion, Sonner |
| **Editors** | TipTap 3 (Word), UniverJS Sheets Core (Excel), Konva / React Konva (PowerPoint) |
| **State & Backend** | Zustand, Firebase Auth, Cloud Firestore |
| **Desktop Packaging** | .NET Framework 4.x (`csc.exe`), WinForms, Microsoft Edge WebView2 |
| **Quality & Testing** | Vitest, React Testing Library, Oxlint |

---

## Project Structure

```text
swainoffice/
├── exefiles/                  # Built Windows executables & Setup Installer
│   ├── swainOffice-Setup.exe
│   ├── swainOffice-Word.exe
│   ├── swainOffice-Excel.exe
│   └── swainOffice-PowerPoint.exe
├── public/                    # Static icons & web manifest
├── scripts/
│   ├── build-exes.ps1         # Compiles native WebView2 EXEs & Setup Installer
│   └── native/
│       ├── SwainNativeHost.cs # Native WebView2 Windows host
│       └── SwainInstaller.cs  # Windows Setup Wizard installer
├── src/
│   ├── app/                   # Router & app shell
│   ├── components/            # Shared & shadcn/ui components
│   ├── features/
│   │   ├── auth/              # Login, Signup, Forgot Password, RouteGuards
│   │   ├── dashboard/         # SaaS Dashboard UI & Quick Command palette
│   │   ├── editors/           # Word (doc), Excel (sheet), PowerPoint (slides)
│   │   ├── files/             # Firestore & local standalone file services
│   │   ├── landing/           # Landing sections, DownloadSection, info pages
│   │   └── settings/          # User settings page
│   └── test/                  # Vitest unit & component test suites
├── firebase.json              # Firebase Hosting & Firestore config
├── firestore.rules            # Firestore security rules
├── vite.config.ts             # Vite config + /exefiles/ static middleware
└── vitest.config.ts           # Vitest configuration
```

---

## Routes

| Path | Access | Description |
| --- | --- | --- |
| `/` | Public | Landing page with live previews & PC download section |
| `/about`, `/privacy`, `/terms`, `/contact` | Public | Informational & legal pages |
| `/standalone/word` | Public (No Auth) | Standalone Word editor backed by `localStorage` |
| `/standalone/excel` | Public (No Auth) | Standalone Excel editor backed by `localStorage` |
| `/standalone/ppt` | Public (No Auth) | Standalone PowerPoint editor backed by `localStorage` |
| `/login`, `/signup`, `/forgot-password` | Public Only | Firebase authentication pages |
| `/dashboard` | Protected | Cloud workspace dashboard |
| `/settings` | Protected | Account & workspace settings |
| `/doc/:id`, `/sheet/:id`, `/slides/:id` | Protected | Cloud-synced document, spreadsheet, and slide editors |

---

## Getting Started

### Prerequisites
- **Node.js** (v18+ recommended) and **npm**
- **Windows 10 / 11** with **.NET Framework 4.x** (`C:\Windows\Microsoft.NET\Framework64\v4.0.30319\csc.exe`) and **Microsoft Edge WebView2 Runtime** (only required if rebuilding Windows `.exe` files)

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Environment Variables
Copy `.env.example` to `.env.local` and fill in your Firebase project credentials:

```env
VITE_FIREBASE_API_KEY=
VITE_FIREBASE_AUTH_DOMAIN=
VITE_FIREBASE_PROJECT_ID=
VITE_FIREBASE_STORAGE_BUCKET=
VITE_FIREBASE_MESSAGING_SENDER_ID=
VITE_FIREBASE_APP_ID=
```

### 3. Run Development Server
```bash
npm run dev
```

---

## Available Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start Vite development server (also serves `/exefiles/*.exe` locally) |
| `npm run build` | Type-check (`tsc -b`) and build production bundle into `dist/` |
| `npm run preview` | Preview production `dist/` build locally |
| `npm run lint` | Run `oxlint` across the codebase |
| `npm test` | Run all Vitest test suites |
| `npm run build:exe` | Build `dist/`, compile all 3 native WebView2 `.exe` apps + `swainOffice-Setup.exe` into `exefiles/`, and copy them to `dist/exefiles/` |

---

## Building Windows Executables & Installer

To rebuild the standalone Windows apps and installer from source:

```bash
npm run build:exe
```

This generates the following binaries in `exefiles/` (and `dist/exefiles/`):
- `swainOffice-Setup.exe` — Interactive Windows Setup Wizard
- `swainOffice-Word.exe` — Standalone Word app (no sign-in)
- `swainOffice-Excel.exe` — Standalone Excel app (no sign-in)
- `swainOffice-PowerPoint.exe` — Standalone PowerPoint app (no sign-in)

---

## Testing & Verification

Run the automated test suite and linter:

```bash
npm test -- --run
npm run lint
```

---

## Deployment

The project includes `firebase.json` and `firestore.rules` for deploying to Firebase Hosting and updating Firestore security rules:

```bash
npm run build
firebase deploy
```
