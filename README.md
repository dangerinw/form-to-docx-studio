<div align="center">

<img src="docs/screenshots/cover-banner.jpg" alt="Form-to-Docx Studio Banner" width="100%" />

# Form-to-Docx Studio

**Single-entry Web Form to Multi-Document `.docx` Generator, Real-Time Word Live Preview & Case To-Do Tracker**

[![Live Demo](https://img.shields.io/badge/Live%20Demo-GitHub%20Pages-2563EB?style=for-the-badge&logo=githubpages&logoColor=white)](https://dangerinw.github.io/form-to-docx-studio/)
[![React](https://img.shields.io/badge/React-19-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-Strict-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-8-646CFF?style=for-the-badge&logo=vite&logoColor=white)](https://vitejs.dev/)
[![OOXML](https://img.shields.io/badge/Word-.docx%20OOXML-2B579A?style=for-the-badge&logo=microsoftword&logoColor=white)](#)
[![License: MIT](https://img.shields.io/badge/License-MIT-10B981?style=for-the-badge)](LICENSE)

*เว็บแอปพลิเคชันสำหรับกรอกข้อมูลครั้งเดียว แล้วสร้างเอกสาร Word (`.docx`) ได้หลายฉบับพร้อมกันแบบ 100% Client-side พร้อมระบบแสดงตัวอย่างเอกสารจริง (Live Preview), ระบบแทรกรูปภาพ/จัดแนวลายเซ็นหลายคนอัตโนมัติ และระบบติดตามงาน To-Do + ส่งออก Excel (`.xlsx`)*

</div>

---

## Key Highlights

- **Single Entry → Multi-Document `.docx` Export:** Fill out one structured form and export 3 separate Word documents (`Arrest Record`, `Incident Scene Map`, `Bail Request & Contract`) built directly from customizable `.docx` templates.
- **100% Client-Side OOXML Engine:** Zero backend required. Runs entirely in the browser using `PizZip`, `docxtemplater`, and `@xmldom/xmldom` — keeping sensitive data local while allowing zero-cost static hosting.
- **Dynamic Signature Alignment & Unlimited Signers:** Automatically injects 1–N officer/witness signature rows into Word XML using tab-stop geometry and canvas font-width measurement (`measureTextDxa`) — avoiding fragile floating Word textboxes while aligning names cleanly under dotted signature lines.
- **Real-Time Word Live Preview & Fullscreen Inspector:** Powered by `docx-preview` with an offscreen 1:1 staging pass so Word tab stops calculate accurately at any zoom level (`45%–125%` or auto-fit split view), plus A4 print support.
- **Embedded Image Replacement:** Upload JPEG/PNG evidence photos that automatically resize/convert and replace target media slots inside `.docx` tables.
- **Case Management, 16-Step To-Do Tracker & Excel Export:** Save cases to `localStorage`, track customizable multi-step checklists, print A4 To-Do sheets, and export case registers to `.xlsx` via SheetJS (`xlsx`).
- **Thai Domain Utilities:** Automatic Buddhist Era (`พ.ศ.`) date formatting and numeric-to-Thai-Baht text conversion (`thaiBaht.ts`).

---

## Screenshots

### 1. Case Form + Real-Time Word Live Preview (Split View)
<img src="docs/screenshots/form-live-preview.png" alt="Form and Live Preview" width="100%" />

### 2. Multi-Document Fullscreen Word Preview (Scene Diagram & Dynamic Signatures)
<img src="docs/screenshots/map-preview.png" alt="Scene Map Word Preview" width="100%" />

### 3. Case File Manager & Customizable 16-Step To-Do Tracker
<img src="docs/screenshots/case-todo-tracker.png" alt="Case Tracker and To-Do List" width="100%" />

---

## Architecture

```mermaid
flowchart LR
    UI["React 19 + TypeScript Form<br/>(CaseFormView / TodoTrackerView)"] --> XML["OOXML Processor<br/>(docxGenerator.ts)"]
    TPL["Editable .docx Templates<br/>(public/templates/*.docx)"] --> XML
    IMG["Uploaded Photos<br/>(Canvas JPEG Converter)"] --> XML
    XML --> PREV["DocxPreviewPane<br/>(1:1 Offscreen Staging + Zoom)"]
    XML --> DOCX["Download Real .docx<br/>(FileSaver)"]
    UI --> STORE["localStorage Persistence<br/>+ Excel Register (.xlsx)"]
```

---

## Tech Stack

| Layer | Technology |
| :--- | :--- |
| **Frontend Framework** | React 19, TypeScript, Vite 8 |
| **Word Generation & XML** | `docxtemplater`, `pizzip`, `@xmldom/xmldom` |
| **In-Browser Word Rendering** | `docx-preview` |
| **Excel Export** | `xlsx` (SheetJS) |
| **File Download & Icons** | `file-saver`, `lucide-react` |
| **Hosting / SPA Routing** | Static build (`dist/`) ready for Netlify (`netlify.toml`), Vercel, or Nginx/IIS |

---

## Project Structure

```text
form-to-docx-studio/
├── public/
│   └── templates/
│       ├── arrest-template.docx    # Main 6-page record template (sanitized demo)
│       ├── map-template.docx       # Incident scene diagram template
│       └── bail-template.docx      # Request & bail contract template
├── src/
│   ├── components/
│   │   ├── CaseFormView.tsx        # 6-section form + sticky export bar + live preview
│   │   ├── DocxPreviewPane.tsx     # docx-preview renderer with 1:1 tab stabilization
│   │   ├── DocumentPreviewModal.tsx# Fullscreen Word viewer with zoom & A4 print
│   │   └── TodoTrackerView.tsx     # Multi-case sidebar, 16-step checklist & Excel export
│   ├── data/
│   │   └── todoChecklist.ts        # Configurable checklist workflow steps
│   ├── types/
│   │   └── case.ts                 # TypeScript interfaces for case, officer & bail models
│   ├── utils/
│   │   ├── docxGenerator.ts        # OOXML manipulation, tab alignment & photo injection
│   │   ├── excelHelper.ts          # Register export (.xlsx)
│   │   └── thaiBaht.ts             # Thai Baht text formatter
│   ├── App.tsx
│   └── main.tsx
├── docs/screenshots/               # Portfolio screenshots & banner
├── netlify.toml
├── package.json
└── vite.config.ts
```

---

## Getting Started

```bash
# 1. Clone the repository
git clone https://github.com/dangerinw/form-to-docx-studio.git
cd form-to-docx-studio

# 2. Install dependencies
npm install

# 3. Start local development server
npm run dev

# 4. Build for production
npm run build
```

> **Typography Note:** Templates use the Thai official standard font **`TH SarabunPSK`**. For identical pagination and signature spacing in both Live Preview and Microsoft Word, install `TH SarabunPSK` on Windows/macOS.
>
> **Privacy Notice:** All embedded sample templates, images, and case presets in this public repository have been sanitized with placeholder graphics and fictional demo data.

---

## License

Released under the [MIT License](LICENSE). Built by [FreedyZ (`dangerinw`)](https://github.com/dangerinw).
