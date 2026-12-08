# BriefReady

**AI-Powered Project Brief Review & Requirements Extraction**

BriefReady helps freelancers, independent developers, agencies, and small teams convert messy, unstructured client messages—emails, chat threads, or discovery call notes—into clear, structured, and actionable project briefs before work begins.

---

## Problem Statement & Solution

### The Problem
Client project requests rarely arrive as clean specifications. They typically show up as scattered emails, short chat messages, or informal call notes that mix concrete goals with vague phrasing (*"modern look"*, *"launch ASAP"*), omit critical constraints (budget, target platform, content ownership), and leave freelancers guessing what is actually approved versus assumed.

Starting work—or quoting a project—without separating **confirmed facts** from **open assumptions** leads to scope creep, misaligned expectations, and costly rework.

### The Solution
BriefReady analyzes raw client text on a server-side Express backend using the Google Gemini API with strict JSON schema enforcement and deterministic post-processing. Instead of hallucinating unrequested features or silently guessing missing details, BriefReady cleanly separates every brief into five editable sections:

1. **Confirmed Requirements** — Only what the client explicitly requested, backed by verbatim quotes from the original message.
2. **Unclear or Missing Details** — Categorized into *Missing Information*, *Ambiguous*, and *Inferred — Needs Confirmation*.
3. **Deliverables Checklist** — Actionable outputs separating explicitly requested deliverables from inferred technical recommendations, with interactive completion tracking.
4. **Questions for the Client** — Practical discovery questions ready to copy as a client-facing email draft.
5. **Original Client Request** — Preserved verbatim alongside the brief for full traceability.

---

## Key Implemented Features

All features listed below are implemented in the current codebase:

- **Multi-Channel Request Composer**: Paste raw client text tagged by source channel (`Email`, `Chat Message`, `Call Notes`, or `Other`) with live word/character counts, `Ctrl/Cmd + Enter` submission, Clear button, and three built-in sample client requests (`E-Commerce Redesign Email`, `SaaS Portal Slack Message`, `Agency Discovery Call Notes`) that populate the editor for live AI analysis.
- **Source-Grounded Requirements Extraction**: The model is prompted to attach a `sourceQuote` from the original message to every confirmed requirement, and the server validates grounding via `hasDirectSourceEvidence()`—checking for a normalized (case- and punctuation-insensitive) substring match, ellipsis-separated fragments, or a fallback >=80% significant-token overlap (minimum 2 significant tokens). This is a heuristic **source-grounding validation** check rather than strict character-for-character verbatim matching; items that fail grounding are automatically demoted to *Inferred — Needs Confirmation*.
- **Strict Classification & Deduplication**:
  - Consolidates overlapping or duplicate confirmed requirements without losing detail.
  - Keeps explicitly stated subjective preferences (e.g., *"modern design"*) and vague timeline intentions (e.g., *"ASAP"*) in Confirmed Requirements while simultaneously flagging what needs concrete clarification.
  - Prevents unrequested industry-standard features (such as authentication, payment gateways, admin panels, or databases) from leaking into confirmed requirements or client-approved deliverables.
  - Prevents fabricated budget values when no pricing or budget signal exists in the original message.
- **Resilient & Rate-Limited Server-Side Gemini Integration**:
  - Uses `@google/genai` strictly on the Express backend (`POST /api/analyze-brief`) with `responseMimeType: 'application/json'` and a strict `responseSchema`.
  - Protects `POST /api/analyze-brief` with per-IP in-memory sliding-window rate limiting (`10` requests per 15-minute window), a per-IP concurrency limit (`2` simultaneous requests), JSON Content-Type validation (`415`), payload size limits (`1mb`), and standard `RateLimit-*` / `Retry-After` headers.
  - Supports both NDJSON streaming (`Accept: application/x-ndjson`) with live progress events and 3-second keepalive pings, and standard JSON responses for direct API clients.
  - Supports user cancellation (`AbortController`) and duplicate-submission protection.
  - Automatic retry with exponential backoff (`1.5s`, then `3.0s` + random jitter), 25-second per-attempt timeout, and model fallback (`gemini-3.5-flash` for attempts 1–2, `gemini-3.1-flash-lite` for attempt 3) strictly for transient HTTP `503` / `429` errors; fails immediately on permanent errors (such as invalid API keys or invalid input) without fabricating fallback analysis.
- **Full Inline Editing & Workflow Controls**:
  - Edit the Project Overview (title, executive summary, client/sender, timeline, budget, target platform) with visual alerts for fields requiring clarification.
  - Add, edit, and delete items across Confirmed Requirements, Unclear Details, Deliverables, and Client Questions.
  - Move confirmed requirements down to Unclear Details, or promote clarified items up to Confirmed Requirements with one click.
  - Track deliverable progress with interactive checkboxes and a live completion progress bar.
  - Filter by brief section (`All Sections`, `Confirmed`, `Unclear & Missing`, `Deliverables`, `Client Questions`, `Original Request`) or search live across all items in the active brief.
  - Reopen the verbatim source text in the editor (`Edit Source Text`) to revise or re-run analysis.
- **Copy & Export Options**:
  - Copy the full structured brief as formatted Markdown.
  - Copy a pre-formatted client discovery email draft containing all open client questions.
  - Copy the verbatim original client request.
  - Download the complete brief as **Markdown (`.md`)** or **Plain Text (`.txt`)** with slugified filenames.
- **Local Browser History**: Automatically saves up to 25 generated briefs in browser `localStorage` (`briefready_saved_briefs_v1`) for quick switching and deletion from the sidebar.
- **Minimal Health Endpoint**: `GET /api/health` returns `{ "status": "ok" }` with `Cache-Control: no-store` for basic liveness checks without exposing internal configuration or model details.

### Verification Status
To distinguish what has been directly tested from what has only been inspected in source code:

- **Verified through testing**:
  - Live Gemini brief analysis via `POST /api/analyze-brief` (tested with detailed e-commerce and vague food-delivery client requests), including transient `503` retry/error handling.
  - Server-side classification and grounding logic: source-grounding validation (`hasDirectSourceEvidence`), requirement deduplication, budget-fabrication guard, and separation of explicit vs. inferred deliverables.
  - API hardening checks: minimal `GET /api/health` response (`{ "status": "ok" }`), `RateLimit-*` headers and HTTP `429` throttling on `POST /api/analyze-brief`, Content-Type (`415`) and malformed JSON (`400`) rejection, and production error sanitization.
  - Export text formatters (`formatBriefAsMarkdown`, `formatBriefAsPlainText`, `formatClientQuestionsEmail`), TypeScript checking (`npm run lint`), production build (`npm run build`), and dev server HTML/asset serving.
- **Implemented in source code (not independently tested across all edge cases)**:
  - Interactive browser UI flows including inline add/edit/delete across all sections, move-to-unclear and promote-to-confirmed actions, deliverable checkboxes and progress bar updates, section filter tabs and live keyword search, `Ctrl/Cmd + Enter` submission, mid-request cancellation (`AbortController`), browser clipboard/file-download triggers, responsive mobile drawer, and `localStorage` persistence/25-item cap.

---

## How the Application Works

```text
┌─────────────────────────────┐        POST /api/analyze-brief        ┌──────────────────────────────────┐
│   React + Vite Frontend     │ ────────────────────────────────────► │   Express Backend (server.ts)    │
│                             │   { requestText, sourceChannel }      │                                  │
│  • RequestInputView         │                                       │  1. Rate limit + input bounds    │
│  • NDJSON Stream Reader     │ ◄──────────────────────────────────── │  2. Gemini API (@google/genai)   │
│  • BriefWorkspaceView       │   NDJSON events: status / ping /      │     - Structured JSON Schema     │
│  • Inline Editors & Search  │   result (ProjectBrief) / error       │     - 3-attempt backoff + model  │
│  • Markdown / Text Export   │                                       │       fallback on 503/429        │
│  • localStorage History     │                                       │  3. Post-processing & grounding  │
└─────────────────────────────┘                                       │     - Source-grounding check     │
                                                                      │     - Deduplication & sorting    │
                                                                      │     - Inferred tech separation   │
                                                                      └──────────────────────────────────┘
```

1. **Submit**: The user pastes a client request, selects the source channel, and clicks **Generate Project Brief**.
2. **Rate Limit, Validate & Stream**: The Express server enforces per-IP rate and concurrency limits, JSON Content-Type validation, a `1mb` JSON payload limit, and 12–30,000 character request bounds, then opens an NDJSON stream with 3-second keepalive pings and calls Gemini using a strict system instruction and JSON response schema.
3. **Ground & Normalize**: Before returning the brief, `buildNormalizedBrief()` in `server.ts` runs heuristic source-grounding validation on each `sourceQuote` (demoting ungrounded items to *Inferred — Needs Confirmation*), consolidates duplicates, enforces separation between explicit and inferred deliverables, guards against invented budgets, and attaches the untouched `originalRequest`.
4. **Review, Edit & Export**: The frontend displays the structured brief, persists edits in browser `localStorage`, and lets the user copy or export the finalized brief as `.md`, `.txt`, or a client email draft.

---

## Technology Stack

### Frontend
- **React 19** (`react` `^19.0.1`, `react-dom` `^19.0.1`) — Component-based SPA interface
- **TypeScript 7** (`typescript` `^7.0.2`) — End-to-end static typing
- **Vite 8** (`vite` `^8.3.0`, `@vitejs/plugin-react` `^6.1.1`) — Frontend build tool and Express-integrated dev middleware
- **Tailwind CSS 4** (`tailwindcss` `^4.3.3`, `@tailwindcss/vite` `^4.3.3`) — Utility-first styling with Google Fonts (`Plus Jakarta Sans`, `DM Sans`, `JetBrains Mono`)
- **Lucide React** (`lucide-react` `^0.546.0`) — UI iconography

### Backend & AI
- **Node.js & Express 4** (`express` `^4.21.2`) — API server (`server.ts`), Vite middleware host in development, and static `dist/` server in production
- **Google Gen AI SDK** (`@google/genai` `^3.8.0`) — Server-side Gemini API integration (`gemini-3.5-flash` primary, `gemini-3.1-flash-lite` fallback)
- **dotenv** (`dotenv` `^17.2.3`) — Loads `.env` variables on server startup
- **tsx** (`tsx` `^4.21.0`) — TypeScript runtime used by `npm run dev`

### Storage & Export
- **Browser `localStorage`** — Client-side persistence for up to 25 recent briefs (no external database)
- **Native Browser APIs** — Clipboard API (with `textarea` fallback) and `Blob` download utilities for `.md` and `.txt` export

> *Note:* `package.json` also includes `motion`, `autoprefixer`, and `esbuild` from the starter template; UI transitions currently rely on Tailwind utilities and CSS keyframes in `src/index.css` rather than importing `motion` directly.

---

## Project Structure

```text
.
├── .env.example                                  # Environment variable template (placeholders only)
├── .gitignore                                    # Git ignore rules (.env*, .aistudio/, *.pem, *.key, dist/, etc.)
├── README.md                                     # Project documentation
├── bun.lock                                      # Bun dependency lockfile
├── index.html                                    # HTML entry point, fonts, and page metadata
├── metadata.json                                 # App metadata and server-side Gemini capability declaration
├── package.json                                  # Dependencies and npm scripts
├── server.ts                                     # Express server, /api/health, /api/analyze-brief, Gemini SDK & normalization
├── tsconfig.json                                 # TypeScript compiler configuration
├── vite.config.ts                                # Vite + React + Tailwind v4 build config & src/assets copy plugin
├── public/
│   └── assets/
│       └── aistudio/
│           └── BriefReady_Neon_Orbital_Emblem_c6b5acb8.png
└── src/
    ├── main.tsx                                  # React root mount
    ├── App.tsx                                   # Top-level app state, NDJSON streaming client, export/history handlers
    ├── index.css                                 # Tailwind v4 import, font tokens, light theme base styles
    ├── assets/
    │   └── images/
    │       └── briefready_hero_prism_1796748383964.jpg
    ├── types/
    │   └── brief.ts                              # Shared TypeScript interfaces (ProjectBrief, requirements, deliverables, etc.)
    ├── data/
    │   └── sampleRequests.ts                     # Built-in sample client requests for testing
    ├── utils/
    │   ├── exportBrief.ts                        # Markdown, Plain Text, email draft formatters, clipboard & file download
    │   └── storage.ts                            # localStorage persistence helpers
    └── components/
        ├── BrandMark.tsx                         # BriefReady emblem and wordmark
        ├── Sidebar.tsx                           # Navigation sidebar, section links, recent briefs history
        ├── TopBar.tsx                            # Contextual header, Copy Brief, and Download (.md / .txt) menu
        ├── RequestInputView.tsx                  # Hero showcase, request input composer, sample cards, 3-step guide
        ├── LoadingBriefState.tsx                 # Live analysis status, retry indicator, cancel button, skeleton preview
        ├── BriefWorkspaceView.tsx                # Editable brief header, metadata strip, section tabs, live search
        └── brief/
            ├── ConfirmedRequirementsSection.tsx  # Evidence-backed confirmed requirements CRUD + move-to-unclear
            ├── UnclearDetailsSection.tsx         # 3-way unclear/missing/inferred details CRUD + promote-to-confirmed
            ├── DeliverablesSection.tsx           # Interactive deliverables checklist with progress bar & origin labels
            ├── ClientQuestionsSection.tsx        # Client discovery questions CRUD + Copy Email Draft
            └── OriginalRequestSection.tsx        # Verbatim original client request viewer + Copy Original
```

---

## Installation & Local Setup

### Prerequisites
- **Node.js** — **v22.18+** (or v23.6+) is required to run `npm start` (`node server.ts`) directly using Node's native TypeScript type stripping. For **Node.js v20.19+ / v22.12–22.17** (Vite 8's minimum runtime requirement), run the server through `tsx` (`npm run dev` for development, or `NODE_ENV=production npx tsx server.ts` for production).
- **npm** (or **Bun**, since `bun.lock` is included)
- A **Google Gemini API key** from [Google AI Studio](https://aistudio.google.com/)

### 1. Clone the Repository
```bash
git clone <your-repository-url>
cd <your-repository-folder>
```

### 2. Install Dependencies
```bash
npm install
```
*(Or, if using Bun: `bun install`)*

---

## Environment Variable Configuration

Environment variables are loaded on the server via `import 'dotenv/config'` at the top of `server.ts`.

1. Copy `.env.example` to `.env`:
   ```bash
   cp .env.example .env
   ```
2. Update `.env` with your required Gemini API key (`APP_URL` is an optional, currently unused placeholder from `.env.example` and does not need to be changed):
   ```env
   GEMINI_API_KEY="your_actual_gemini_api_key_here"
   # Optional, currently unused placeholder from .env.example:
   APP_URL="MY_APP_URL"
   ```

### Exact Environment Variables in This Project

| Variable | Defined In / Read By | Required | Behavior |
|---|---|---|---|
| `GEMINI_API_KEY` | `.env.example`, `server.ts` | **Yes** | Server-side API key used by `@google/genai`. If unset or still set to `"MY_GEMINI_API_KEY"`, `/api/analyze-brief` returns HTTP `503` (`MISSING_API_KEY`). |
| `APP_URL` | `.env.example` only | **No (optional, currently unused placeholder)** | Present in `.env.example` as `"MY_APP_URL"`, but **not read anywhere** in `server.ts`, `vite.config.ts`, or `src/`. |
| `PORT` | `server.ts` | No | Server listening port; defaults to `3000` if unset. |
| `NODE_ENV` | `server.ts` | No | When set to `production`, `server.ts` serves static files from `dist/` instead of Vite dev middleware and returns sanitized generic client error messages while keeping diagnostic details in server logs only. |
| `TRUST_PROXY` | `server.ts` | No | Controls Express `trust proxy` for `req.ip` in rate limiting. Defaults to `false` (ignores `X-Forwarded-For` to prevent spoofing when directly exposed). Set to the exact trusted proxy hop count (e.g., `1` behind Cloud Run/Nginx, `2` behind CDN + LB) or a trusted proxy subnet (`loopback` / CIDR) matching your hosting topology. Unsafe wildcard `true` is rejected. |
| `DISABLE_HMR` | `vite.config.ts` | No | When set to `'true'`, disables Vite HMR and file watching during development. |

---

## Running the Application

### Development Server
```bash
npm run dev
```
This runs `tsx server.ts`, starting the Express API server with Vite mounted in middleware mode on `0.0.0.0:3000`:
- **Web App**: `http://localhost:3000`
- **Health Check**: `http://localhost:3000/api/health`

### Production Build & Local Production Start
1. Build the frontend assets into `dist/`:
   ```bash
   npm run build
   ```
   *(Vite compiles the React/Tailwind bundle into `dist/` and copies `src/assets` into `dist/src/assets` via the custom `copy-unbundled-src-assets` plugin in `vite.config.ts`.)*
2. Start the Express server in production mode so `server.ts` serves `dist/` alongside `/api/*`:
   ```bash
   NODE_ENV=production npm start
   ```
   *(On Windows PowerShell: `$env:NODE_ENV="production"; npm start`. `npm start` executes `node server.ts` directly, which requires Node.js v22.18+ / v23.6+. On Node.js v20.19–22.17, run `NODE_ENV=production npx tsx server.ts` instead. Running `npm start` without `NODE_ENV=production` launches `server.ts` in development mode with Vite middleware.)*

### All `package.json` Scripts

| Command | Actual Script | Description |
|---|---|---|
| `npm run dev` | `tsx server.ts` | Starts `server.ts` via `tsx` with Vite dev middleware mounted on port `3000` (or `PORT`). |
| `npm run build` | `vite build` | Builds the production frontend into `dist/` and copies `src/assets`. |
| `npm run start` | `node server.ts` | Runs `server.ts` directly with Node.js (requires Node.js v22.18+ / v23.6+; set `NODE_ENV=production` to serve `dist/`). |
| `npm run preview` | `vite preview` | Previews the built static frontend bundle only (does **not** run Express `/api/*` routes). |
| `npm run lint` | `tsc --noEmit` | Runs TypeScript type checking with no emitted files. |
| `npm run clean` | `rm -rf dist server.js` | Removes build output artifacts. |

---

## Security & Privacy Notes

- **Server-Side API Key Handling**: `GEMINI_API_KEY` is read exclusively in `server.ts` (`process.env.GEMINI_API_KEY`). No `VITE_*` secret variables or Vite `define` injections are used, so API credentials are never bundled into or exposed to the browser.
- **Git Exclusions**: `.gitignore` excludes `.env*` (while keeping `!.env.example` tracked), `.aistudio/`, `*.pem`, `*.key`, `dist/`, `node_modules/`, and `*.log`. Never commit a real `.env` file or secret key to GitHub.
- **Rate Limiting & Request Protection**: `POST /api/analyze-brief` enforces a per-IP in-memory sliding-window limit (`10` requests per 15-minute window, with `RateLimit-*` and `Retry-After` headers and clean HTTP `429` JSON responses), a per-IP concurrency limit (`2` simultaneous in-flight requests), JSON `Content-Type` validation (`415`), a `1mb` body size limit (`413`), malformed JSON handling (`400`), and 12–30,000 character request bounds. Express disables `X-Powered-By`, defaults `trust proxy` to `false` (configurable via `TRUST_PROXY` to match your exact reverse-proxy hop count without allowing wildcard `true`), and applies `X-Content-Type-Options: nosniff` and `Referrer-Policy: no-referrer` on `/api` routes.
- **Production Error Sanitization**: When `NODE_ENV=production`, `server.ts` returns sanitized, generic error messages for upstream and configuration failures (never exposing raw upstream error messages, stack traces, or internal setup hints to public clients) while keeping full diagnostic details in server-side logs.
- **Minimal Health Endpoint**: `GET /api/health` returns only `{ "status": "ok" }` with `Cache-Control: no-store`, without exposing API key configuration status or internal model names.
- **Client-Side Storage**: Generated briefs are saved locally in the user's browser via `localStorage` and are not sent to any external database.

---

## Current Limitations & Future Improvements

### Current Limitations
- **In-Memory Rate Limiting (Single-Instance Only)**: The built-in rate limiter stores per-IP windows in Node.js process memory. Counters reset on server restart and are not shared across multiple horizontal server instances; a multi-instance public deployment should back rate limiting with Redis or an API gateway/CDN layer.
- **No User Authentication**: `/api/analyze-brief` does not require user login or API tokens. While rate limiting protects a single instance against casual abuse, public multi-user hosting should add authentication or per-user quotas if you want strict access control over your Gemini API quota.
- **Local-Only Persistence**: Generated briefs are stored exclusively in browser `localStorage` (capped at the 25 most recent briefs). Briefs do not sync across devices or browsers, and clearing browser data removes saved history.
- **Text-Only Input**: Client requests must currently be pasted as text; direct file uploads (`.pdf`, `.docx`, `.eml`, or audio recordings) are not yet supported.
- **Upstream Gemini Capacity**: Free-tier Gemini API keys may occasionally encounter temporary HTTP `503` (high demand) or `429` (rate limit) responses. BriefReady retries up to 3 times with backoff and displays a clear retry prompt rather than generating fake analysis.
- **Not Publicly Deployed**: This repository is currently configured for local development and execution; no public live deployment is claimed.

### Planned Future Improvements *(Not Yet Implemented)*
- **Cloud Accounts & Database Sync**: User authentication and persistent cloud storage for cross-device brief history and team workspaces.
- **Distributed Rate Limiting & User Quotas**: Redis-backed or gateway-level rate limiting and authenticated per-user quotas for multi-instance public hosting.
- **File & Transcript Ingestion**: Upload PDFs, Word documents, email threads, or meeting transcripts directly for extraction.
- **Rich Integrations & Exports**: Styled PDF export, shareable read-only client sign-off links, and one-click export to Notion, Linear, Jira, or Trello.
- **Effort & Risk Estimation Assist**: Optional milestone breakdown and scope-risk scoring once client questions are answered.
