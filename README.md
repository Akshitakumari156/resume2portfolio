# Resume2Portfolio — Build Your Digital Identity

> Upload a PDF resume → get a professional, responsive portfolio website. Automatically, with **zero manual data entry**.

### 🌐 Live demo: **[resume2portfolio-cy2u.onrender.com](https://resume2portfolio-cy2u.onrender.com/)**

> Hosted on Render's free plan: if the app has been idle, the first load can take ~30–50 s while the server wakes up. No resume handy? Click **"Try a sample resume"** on the page.

Resume2Portfolio is a full-stack web application built for the **Work2Hire Full Stack Engineering technical assessment**. A user uploads their resume as a PDF; the backend extracts and structures the information (education, experience, skills, projects, certifications, achievements, contact details) and generates a polished, **static, self-contained portfolio website** that can be previewed in the app and downloaded as a single `index.html`.

<p align="center">
  <img src="docs/screenshots/01-landing.png" alt="Landing page" width="49%">
  <img src="docs/screenshots/03-result-preview.png" alt="Generated portfolio preview" width="49%">
</p>

---

## Table of contents

1. [Features](#features)
2. [Quick start](#quick-start) (incl. deployment)
3. [Tech stack](#tech-stack)
4. [How it works (implementation approach)](#how-it-works-implementation-approach)
5. [API configuration (optional AI parsing)](#api-configuration-optional-ai-parsing)
6. [API reference](#api-reference)
7. [Error handling](#error-handling)
8. [Project structure](#project-structure)
9. [Testing](#testing)
10. [Screenshots](#screenshots)
11. [Design decisions & trade-offs](#design-decisions--trade-offs)
12. [Limitations & future work](#limitations--future-work)

---

## Features

| Requirement | How it's met |
| --- | --- |
| **Resume upload** | Drag-and-drop or file picker, real upload progress bar, one-click synthetic sample resumes for quick demos |
| **Resume parsing** | Text + embedded hyperlinks extracted from the PDF. Structured by **Claude AI** (if an API key is set) or by a **built-in offline rule-based parser** (no key needed) |
| **Backend processing** | Validation → extraction → parsing → normalisation/sanitisation → HTML generation, all in one stateless request |
| **Portfolio generation** | A single static HTML file (inline CSS/JS) with hero, About, Experience timeline, Projects, Skills, Education, Certifications & Achievements, and Contact |
| **UI** | Clean, modern dark UI; step-by-step processing view; live preview inside a browser frame; desktop / tablet / mobile preview switch; 6 accent colours; "Extracted data" tab to check what was parsed |
| **Responsiveness** | Portfolio and app are fully responsive (verified at 390 px, 820 px and 1366 px with no horizontal scroll); mobile hamburger menu; light **and** dark mode |
| **Error handling** | Wrong file type, fake PDFs (magic-byte check), empty/corrupted/password-protected/scanned PDFs, oversized files, too many pages, non-resume PDFs, AI outages (automatic fallback), network errors, timeouts, cancel |
| **No invented data** | Sections without data are **not rendered** and are left out of the nav. The parsers are told never to make up content, and placeholders like "N/A" are removed |

**Extras:** download as HTML, open in new tab, accent colour re-theming without re-uploading, dark/light toggle remembered per visitor, scroll-reveal animations (respecting `prefers-reduced-motion`), SEO/OpenGraph meta tags, generated favicon with initials, print styles, XSS-safe output, 22 automated tests.

---

## Quick start

**Prerequisites:** Node.js **20+** (developed on Node 22) and npm.

```bash
# 0. Clone the repository
git clone https://github.com/Akshitakumari156/resume2portfolio.git
cd resume2portfolio

# 1. Install all dependencies (root, server, client)
npm run install:all

# 2a. Development mode: API on :5000 + React dev server on :5173 (hot reload)
npm run dev
#     → open http://localhost:5173

# 2b. OR production mode: build the frontend and serve everything from one server
npm run build
npm start
#     → open http://localhost:5000
```

That's it. **No API key or database is required.** The app runs out of the box with the offline parser. To enable AI parsing, see [API configuration](#api-configuration-optional-ai-parsing).

Try it with the synthetic resumes in [`samples/`](samples/) (or click **"Try a sample resume"** in the app). Regenerate them with `npm run samples`.

| Command | What it does |
| --- | --- |
| `npm run install:all` | Install root, `server/` and `client/` dependencies |
| `npm run dev` | Run API + frontend together with hot reload |
| `npm run build` | Build the React app into `client/dist` |
| `npm start` | Serve API + built frontend on one port (`PORT`, default 5000) |
| `npm test` | Run the backend test suite (unit + API integration) |
| `npm run samples` | Regenerate the synthetic sample resume PDFs |

### Deployment

The app is **live at <https://resume2portfolio-cy2u.onrender.com/>** (Render, free plan, Singapore region). Health check: [`/api/health`](https://resume2portfolio-cy2u.onrender.com/api/health). Every push to `main` redeploys automatically.

It runs as **one Node web service**: the Express server serves both the API and the built React app, so there are no CORS issues and only one URL. To deploy your own copy, click the button below (a [`render.yaml`](render.yaml) blueprint is included) or create a Render **Web Service** with these settings:

[![Deploy to Render](https://render.com/images/deploy-to-render-button.svg)](https://render.com/deploy?repo=https://github.com/Akshitakumari156/resume2portfolio)


| Setting | Value |
| --- | --- |
| Build command | `npm run install:all && npm run build` |
| Start command | `npm start` |
| Health check | `/api/health` |
| Environment | `NODE_VERSION=22`; optional `ANTHROPIC_API_KEY` (set in the dashboard, never in the repo) |

Any host that runs Node works the same way (Railway, Fly.io, a VPS): build, then `npm start`, which listens on `PORT`.

---

## Tech stack

| Layer | Technology | Why |
| --- | --- | --- |
| Frontend | **React 18 + Vite 6**, plain CSS (no UI kit) | Fast dev loop, tiny bundle (~53 KB gzipped JS), full design control |
| Backend | **Node.js + Express 5** (ES modules) | Simple, well known; Express 5 forwards async errors to the error handler natively |
| Upload | **Multer** (memory storage) | Files never touch disk, so no personal data is stored |
| PDF extraction | **pdf-parse v2** (pdf.js) | Reliable text extraction **plus** hyperlink annotations (real LinkedIn/GitHub URLs hidden behind link text) |
| AI parsing (optional) | **Anthropic Claude** via `@anthropic-ai/sdk` with **structured outputs** | Reads the PDF *visually* (columns, bold titles) and returns JSON guaranteed to match the schema |
| Validation | **Zod** | One schema shared by the AI output format, the normaliser, and the API validation |
| Offline parsing | Custom rule-based parser | Works with no key, no network, no cost |
| Testing | Node's built-in `node:test` | Zero extra dependencies |
| Sample data | **PDFKit** (dev only) | Generates synthetic, anonymised resumes |

No database is used (allowed by the brief). Every request is stateless.

---

## How it works (implementation approach)

```
 ┌──────────────┐  multipart/form-data   ┌──────────────────────────── Express API ─────────────────────────────┐
 │ React client │ ─────────────────────▶ │ 1. Upload guard   type/size checks (multer)                          │
 │  (Vite)      │                        │ 2. PDF service    magic bytes, page limit, text + hyperlinks         │
 │              │                        │ 3. Parser         Claude (PDF + text) ──fail──▶ heuristic parser     │
 │  preview in  │ ◀───────────────────── │ 4. Normaliser     clean, dedupe, safe URLs, drop empty sections      │
 │  sandboxed   │  { profile, html,      │ 5. Template       profile JSON ──▶ static, self-contained HTML       │
 │  iframe      │    meta }              └──────────────────────────────────────────────────────────────────────┘
 └──────────────┘
```

1. **Upload & validation.** The client checks type and size for instant feedback. The server checks again: Multer limits size and type, then the **file's actual bytes** are checked for the `%PDF-` header, so a renamed `.docx` is rejected.
2. **Extraction** ([`pdf.service.js`](server/src/services/pdf.service.js)). Text is extracted page by page and cleaned up. Hyperlink annotations are collected separately, because many resumes show the word "LinkedIn" while the real URL lives only in the link. Scanned/image-only PDFs (no text layer), encrypted PDFs and corrupt files produce specific, friendly errors.
3. **Parsing** ([`services/parser/`](server/src/services/parser/)). Two interchangeable strategies produce the **same Zod-defined profile shape** ([`schema.js`](server/src/services/parser/schema.js)):
   - **AI parser** ([`ai.parser.js`](server/src/services/parser/ai.parser.js)): sends the PDF itself *plus* the extracted text and links to Claude, using **structured outputs** (`output_config.format` built from the Zod schema), so the response is guaranteed to be valid JSON in the expected shape. The system prompt forbids inventing data. Low effort keeps it fast and cheap. Typed SDK errors, refusals and truncation are all handled.
   - **Heuristic parser** ([`heuristic.parser.js`](server/src/services/parser/heuristic.parser.js)): fully offline. It recognises 100+ heading variants (including inline `Skills: React, Node`), re-joins lines that wrapped in the PDF, detects bullets, date ranges (`Jun 2024 – Present`, `03/2023`, `2019 - 2023`…), GPA/percentages, degrees, institutions and role keywords, and pulls contact details out with regexes. When unsure, it leaves a field empty instead of guessing.
   - **Orchestration** ([`parser/index.js`](server/src/services/parser/index.js)): `PARSER_MODE=auto` uses Claude when a key is configured and **automatically falls back** to the heuristic parser if the AI call fails. The response says which parser was used, plus any warnings.
4. **Normalisation** ([`normalize.js`](server/src/services/parser/normalize.js)). Both parsers' output goes through one cleanup step: trimming, turning `"N/A"` into `null`, removing empty entries, de-duplicating skills (case-insensitive, across groups), and making every link an absolute `http(s)` URL (rejecting `javascript:`/`data:`). LinkedIn/GitHub are recovered from PDF link annotations, and the result is validated against the schema. This is what guarantees "no empty sections, no made-up details".
5. **Portfolio generation** ([`services/portfolio/`](server/src/services/portfolio/)). A small, dependency-free template engine renders the profile to a **single static HTML file**: inline CSS, a few lines of vanilla JS (theme toggle, mobile menu, scroll-reveal, active-section highlighting), inline SVG icons. All resume text is HTML-escaped. Each section is declared with a `has(profile)` check, so the page and its nav only include sections with data.
6. **Presentation** ([`client/src`](client/src)). The client shows real upload progress, then the processing steps. The result is rendered in a **sandboxed iframe** (`srcdoc`, no same-origin access) inside a browser frame with device-width switching. The accent colour can be changed: the client sends the already-parsed profile to `POST /api/portfolio/render`, so nothing is re-uploaded or re-parsed. Download uses a `Blob` URL.

---

## API configuration (optional AI parsing)

The app works without any configuration. To enable Claude-powered parsing (better for multi-column or unusual layouts):

1. Get an API key from the [Anthropic Console](https://console.anthropic.com/).
2. Create `server/.env` from the template:
   ```bash
   cp server/.env.example server/.env
   ```
3. Set your key:
   ```env
   ANTHROPIC_API_KEY=your-key-here
   ```
4. Restart the server. The startup log and the badge in the app header show **"AI parser active"**.

All environment variables (see [`server/.env.example`](server/.env.example)):

| Variable | Default | Description |
| --- | --- | --- |
| `PORT` | `5000` | API / app port |
| `ANTHROPIC_API_KEY` | *(empty)* | Enables AI parsing when set |
| `ANTHROPIC_MODEL` | `claude-opus-5-5` | Claude model used for parsing |
| `ANTHROPIC_TIMEOUT_MS` | `90000` | Per-request timeout for the AI call |
| `PARSER_MODE` | `auto` | `auto` (AI if key present), `ai` (prefer AI), `heuristic` (never call external APIs) |
| `MAX_FILE_SIZE_MB` | `5` | Upload size limit |
| `MAX_PAGES` | `10` | Reject PDFs longer than this |
| `CORS_ORIGIN` | `*` | Allowed origin if the frontend is hosted separately |

> 🔒 `.env` is git-ignored. **No keys or credentials are committed.**

---

## API reference

All responses follow `{ "success": true, "data": … }` or `{ "success": false, "error": { "code", "message" } }`.

### `POST /api/resume/parse`
`multipart/form-data` with field **`resume`** (PDF) and optional `accent` (`indigo` | `blue` | `emerald` | `rose` | `amber` | `violet`).

```bash
curl -F "resume=@samples/sample-resume-full.pdf" http://localhost:5000/api/resume/parse
```

```jsonc
{
  "success": true,
  "data": {
    "profile": {
      "name": "Aarav Mehta",
      "headline": "Full Stack Developer",
      "summary": "Final-year Computer Science undergraduate…",
      "contact": { "email": "…", "phone": "…", "location": "Jaipur, India", "website": "…", "linkedin": "…", "github": "…", "others": [] },
      "education":      [{ "institution": "…", "degree": "B.Tech", "field": "…", "startDate": "Aug 2022", "endDate": "May 2026", "score": "CGPA: 8.7/10", "location": null, "highlights": [] }],
      "experience":     [{ "role": "…", "company": "…", "employmentType": "Internship", "location": "…", "startDate": "…", "endDate": "…", "highlights": ["…"] }],
      "skills":         [{ "category": "Languages", "items": ["JavaScript", "TypeScript"] }],
      "projects":       [{ "name": "DevCollab", "description": "…", "technologies": ["React"], "link": "https://…", "date": "Mar 2025", "highlights": ["…"] }],
      "certifications": [{ "name": "…", "issuer": "…", "date": "2025", "link": null }],
      "achievements":   ["…"]
    },
    "html": "<!doctype html>…",          // the complete static portfolio
    "meta": { "parser": "heuristic", "accent": "indigo", "pages": 1, "fileName": "…", "processingMs": 412, "warnings": [] }
  }
}
```

### `POST /api/portfolio/render`
JSON `{ "profile": {…}, "accent": "rose" }` → `{ profile, html, meta }`. Re-renders an existing profile (validated and normalised again on the server).

### `GET /api/health`
Returns status, the active parser (`ai`/`heuristic`), the upload limit and the available accent colours.

---

## Error handling

| Situation | HTTP | `error.code` | What the user sees |
| --- | --- | --- | --- |
| No file attached | 400 | `NO_FILE` | Ask to attach a PDF |
| Not a PDF (by type/extension) | 415 | `UNSUPPORTED_FILE_TYPE` | Shown instantly by the client, enforced by the server |
| Renamed/fake PDF (bad magic bytes) | 415 | `INVALID_PDF` | "This file is not a valid PDF…" |
| File > limit | 413 | `FILE_TOO_LARGE` | Size limit message |
| Empty file | 400 | `EMPTY_FILE` | |
| Corrupted PDF | 422 | `PDF_UNREADABLE` | Suggest re-exporting |
| Password-protected PDF | 422 | `PDF_ENCRYPTED` | Ask for an unlocked copy |
| Scanned / image-only PDF | 422 | `NO_TEXT_FOUND` | Explain that a text-based PDF is needed |
| Too many pages | 422 | `TOO_MANY_PAGES` | |
| PDF isn't a resume | 422 | `NOT_A_RESUME` | |
| AI error / rate limit / outage | — | — | **Automatic fallback** to the offline parser + warning banner |
| Server unreachable / timeout | — | `NETWORK` / `TIMEOUT` | Friendly message; user can retry |
| Unexpected server error | 500 | `INTERNAL_ERROR` | Generic message (details only in server logs) |

---

## Project structure

```
.
├── package.json                 # root scripts (install:all, dev, build, start, test)
├── client/                      # React + Vite frontend
│   ├── public/samples/          # synthetic resumes for the "Try a sample" buttons
│   └── src/
│       ├── App.jsx              # app state machine: idle → processing → done
│       ├── api.js               # API client (XHR upload with progress, validation)
│       ├── styles.css
│       └── components/
│           ├── UploadZone.jsx       # drag & drop picker
│           ├── ProcessingView.jsx   # step-by-step progress
│           ├── ResultView.jsx       # preview iframe, device switch, accents, download
│           ├── ExtractedData.jsx    # what the parser found + raw JSON
│           └── Icon.jsx
├── server/                      # Express API
│   ├── .env.example
│   ├── scripts/generate-samples.js
│   ├── src/
│   │   ├── index.js             # entry point
│   │   ├── app.js               # express app (also serves client/dist in production)
│   │   ├── config.js            # env-driven configuration
│   │   ├── routes/api.routes.js
│   │   ├── controllers/resume.controller.js
│   │   ├── middleware/          # upload guard, error handler
│   │   ├── services/
│   │   │   ├── pdf.service.js           # validation + text/link extraction
│   │   │   ├── parser/
│   │   │   │   ├── schema.js            # Zod profile schema (single source of truth)
│   │   │   │   ├── ai.parser.js         # Claude structured-output parser
│   │   │   │   ├── heuristic.parser.js  # offline rule-based parser
│   │   │   │   ├── normalize.js         # cleanup, safe URLs, no-empty guarantee
│   │   │   │   └── index.js             # strategy selection + fallback
│   │   │   └── portfolio/
│   │   │       ├── template.js          # profile → static HTML
│   │   │       └── styles.js            # portfolio CSS
│   │   └── utils/               # AppError, HTML escaping
│   └── tests/                   # node:test unit + integration tests
├── samples/                     # synthetic sample resumes (PDF)
└── docs/
    ├── screenshots/
    └── example-portfolio.html   # a generated portfolio, open it in a browser
```

---

## Testing

```bash
npm test
```

22 tests (Node's built-in test runner, no extra dependencies):

- **Parser unit tests:** heading detection (incl. inline headings), date-range formats, list splitting, a resume in a *different layout* from the samples ("Role at Company", company-first headers), "never invent data" for sparse resumes, hyperlink recovery, not mistaking `Socket.io` for a URL.
- **Normaliser & template tests:** unsafe URL rejection, placeholder/duplicate removal, **empty sections hidden from page and nav**, **XSS escaping**, valid responsive document.
- **API integration tests:** a real HTTP server with the real sample PDF; missing file, wrong type, fake PDF, corrupted PDF, render endpoint validation, JSON 404s.

The tests force `PARSER_MODE=heuristic`, so they are deterministic and never call a paid API.

The full UI flow was also checked end to end in headless Chrome: upload, processing, preview, data tab, accent switch, and error states (no console/page errors and no horizontal overflow at mobile width).

---

## Screenshots

| | |
| --- | --- |
| **Landing / upload**<br><img src="docs/screenshots/01-landing.png" width="420"> | **Processing steps**<br><img src="docs/screenshots/02-processing.png" width="420"> |
| **Result: live preview, accents, device switch**<br><img src="docs/screenshots/03-result-preview.png" width="420"> | **Extracted data view**<br><img src="docs/screenshots/04-extracted-data.png" width="420"> |
| **Invalid file error**<br><img src="docs/screenshots/05-error-invalid-file.png" width="420"> | **Mobile navigation**<br><img src="docs/screenshots/08-portfolio-mobile-menu.png" width="220"> |

**Generated portfolio:** desktop (light), dark mode, mobile, and a *sparse* resume where missing sections are hidden:

<p>
  <img src="docs/screenshots/06-portfolio-desktop-full.png" alt="Portfolio desktop" width="30%">
  <img src="docs/screenshots/09-portfolio-dark-mode.png" alt="Portfolio dark mode" width="30%">
  <img src="docs/screenshots/07-portfolio-mobile-full.png" alt="Portfolio mobile" width="10%">
  <img src="docs/screenshots/10-portfolio-minimal-resume.png" alt="Minimal resume portfolio" width="25%">
</p>

> All screenshots use **synthetic** resumes ("Aarav Mehta", "Riya Kapoor"): fictional people with `example.com` emails.

---

## Design decisions & trade-offs

- **Two parsers behind one schema.** AI gives the best accuracy on messy layouts. The rule-based parser guarantees the app *always works* for reviewers: no key, no network, no cost. Because both produce the same Zod-validated shape, the rest of the pipeline doesn't care which one ran, and an AI failure becomes a silent downgrade instead of an error.
- **Sending the PDF, not just text, to the AI.** Text extraction loses layout (two-column resumes come out interleaved). Claude reads the document visually, and the extracted text and hyperlinks are supplied as extra context.
- **Structured outputs over "please return JSON".** The response is constrained to the schema, so there are no JSON-parsing failures or missing keys.
- **Server-side HTML generation.** The portfolio is a real static file. What you preview is byte-for-byte what you download, and it can be hosted on GitHub Pages / Netlify / Vercel with no build step. One template serves both preview and download.
- **Normalisation as a trust boundary.** Parser output (especially an LLM's) is treated as untrusted: URLs are whitelisted to `http(s)`, all text is escaped, and the preview iframe is sandboxed without same-origin access.
- **Stateless and private.** Files are kept in memory only and discarded after the response. Nothing is stored, so there's no database to manage (per the brief's scope).
- **Scope discipline.** Following section 09 of the brief, there's no auth, no multiple templates and no editor. The time went into parsing quality, error handling, responsiveness and design polish. (Accent colours are a small re-theme of the one template, not separate templates.)

## Limitations & future work

- The offline parser handles common single-column resumes well. Complex multi-column or graphic-heavy resumes parse noticeably better with the AI parser enabled.
- Scanned (image-only) resumes are detected and rejected. OCR (e.g. Tesseract) could be added.
- Possible next steps: an in-app editor to adjust extracted fields before generating, one-click deploy to GitHub Pages / Netlify, profile photo extraction, and shareable hosted links.

---

<sub>Built for the Work2Hire Campus Recruitment – Full Stack Engineering assessment. AI tools were used during development, as permitted by the brief; the implementation has been reviewed, tested and is fully understood by the author.</sub>
