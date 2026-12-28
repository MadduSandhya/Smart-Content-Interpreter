# Smart Content Interpreter

**Transform Any Content Into Clear Knowledge.**

Smart Content Interpreter is a full-stack, AI-powered learning application built with **React, TypeScript, Vite, Tailwind CSS, Express.js, and Google Gemini**. It converts YouTube videos, PDF documents, TXT files, and direct text input into clean, structured, easy-to-revise study notes and interactive mind maps.

---

## Features

- **YouTube Video Processing (Primary Workflow)**
  - Accepts standard `youtube.com/watch?v=...`, `youtu.be/...`, and `youtube.com/shorts/...` links.
  - Validates URLs and extracts video IDs safely; rejects live streams and non-YouTube domains with clear messages.
  - Uses a configurable, documented third-party transcript API (**Supadata** by default — free tier available, no scraping, no CAPTCHA bypassing).
  - Supports preferred transcript languages where available and handles async HTTP 202 transcript jobs.
  - Gracefully handles missing captions, private/age-restricted/unavailable videos, quota limits, and missing API keys.
  - Displays video title, channel name (via official YouTube oEmbed), and transcript language when available.
- **PDF Document Upload**
  - Accepts `.pdf` files up to **10 MB** processed in memory (`pdf-parse` v2).
  - Validates PDF headers and detects empty, corrupted, password-protected, and scanned/image-only PDFs cleanly.
- **TXT File Upload**
  - Accepts UTF-8 `.txt` files up to **10 MB** (supports English, Telugu, Hindi, Tamil, and other Unicode scripts).
  - Detects empty files and binary files masquerading as `.txt`.
- **Direct Text Input**
  - Clean editor with optional title, live word/character counter, Clear button, and automatic chunking for long inputs.
- **Structured AI Notes (Google Gemini)**
  - Uses `@google/genai` with a centralized, easy-to-change model config (`GEMINI_MODEL`, default `gemini-3.5-flash-lite`).
  - Generates strictly validated JSON containing:
    1. **Summary** (4–6 lines)
    2. **Simple Explanation** (beginner-friendly)
    3. **Key Points** (revision bullets)
    4. **Detailed Insight** (deeper concepts & connections)
    5. **Final Takeaway** (concise conclusion)
    6. **Source & Output Language** (auto-detection + selectable output including Telugu, English, Hindi, Tamil, Kannada, Spanish, French, German)
    7. **Mind Map** (central topic, major branches, subtopics)
- **Interactive Mind Map**
  - Expandable/collapsible concept branches with Expand All / Collapse All controls.
  - Toggleable **Text Outline** mode and automatic error-boundary fallback.
- **Results Actions**
  - Copy Summary, Copy All Notes, Download as `.txt`, Download as `.md`, Generate Again, Return to Workspace.
- **Local History**
  - Saves processed notes in browser `localStorage` with search, content-type filtering, open, delete individual, and Clear All (with confirmation dialog).
  - Recovers safely from corrupted `localStorage` entries. Never stores API keys or credentials.
- **Polished Responsive UI**
  - Light theme default + Dark mode toggle.
  - Responsive layout across mobile, tablet, and desktop.
  - Live backend readiness indicator in the header and About page.

---

## Project Structure

```text
smart-content-interpreter/
├── package.json                 # Root npm workspaces & scripts
├── .env.example                 # Placeholder environment variables
├── .gitignore                   # Excludes node_modules, dist, .env, logs
├── README.md
├── server/                      # Express + TypeScript backend
│   ├── package.json
│   ├── tsconfig.json
│   ├── vitest.config.ts
│   └── src/
│       ├── index.ts             # Server entry point
│       ├── app.ts               # Express app factory (security, CORS, static serving)
│       ├── config/env.ts        # Centralized env & Gemini model config
│       ├── types/api.ts         # Shared API & domain interfaces
│       ├── errors/appError.ts   # Typed application errors
│       ├── middleware/          # CORS, rate limit, multer upload, logger, error handler
│       ├── utils/               # YouTube URL parser, text chunker, Zod schemas, languages
│       ├── services/            # geminiService, pdfService, txtService, transcriptService
│       ├── routes/              # /health and /api/* routes
│       └── __tests__/           # Unit & integration tests (Vitest + Supertest)
└── client/                      # React + TypeScript + Vite + Tailwind CSS frontend
    ├── package.json
    ├── tsconfig.json
    ├── vite.config.ts           # Dev proxy to backend API
    ├── index.html
    └── src/
        ├── index.css            # Tailwind v4 + light/dark design tokens
        ├── main.tsx
        ├── App.tsx              # Navigation & state orchestration
        ├── types/content.ts
        ├── services/            # Typed API client & TXT/Markdown export helpers
        ├── hooks/               # useTheme, useHistory
        ├── components/          # Layout, BrandLogo, InputWorkspace, MindMapView, ResultsView, StatusBanner, ConfirmDialog
        └── pages/               # HomePage, WorkspacePage, HistoryPage, AboutPage
```

---

## Prerequisites

- **Node.js** `>= 20.16.0` (tested on Node 22)
- **npm** `>= 10`
- A **Google Gemini API key** from [Google AI Studio](https://aistudio.google.com/apikey)
- A **Supadata API key** from [Supadata](https://supadata.ai) (free tier includes 100 credits/month) for YouTube transcript extraction

---

## Installation & Local Development

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Configure environment variables:**
   ```bash
   cp .env.example .env
   ```
   Open `.env` and fill in your local API keys:
   - `GEMINI_API_KEY` — required for AI note generation
   - `SUPADATA_API_KEY` — required for YouTube video transcript extraction

   > Never commit `.env` or paste API keys into source code or public chats.

3. **Start both backend and frontend in development mode:**
   ```bash
   npm run dev
   ```
   - Frontend: `http://localhost:5173` (proxies `/api` and `/health` to backend)
   - Backend API: `http://localhost:3001`

4. **Or run them separately:**
   ```bash
   npm run dev:server
   npm run dev:client
   ```

---

## Environment Variables

| Variable | Default | Required | Description |
| --- | --- | --- | --- |
| `NODE_ENV` | `development` | No | `development`, `production`, or `test` |
| `PORT` | `3001` | No | Express server port |
| `ALLOWED_ORIGINS` | `http://localhost:5173,http://127.0.0.1:5173` | Prod | Comma-separated frontend origins for CORS |
| `RATE_LIMIT_WINDOW_MS` | `60000` | No | Rate-limit window in milliseconds |
| `RATE_LIMIT_MAX_REQUESTS` | `30` | No | Max requests per window per IP for `/api/*` |
| `MAX_FILE_SIZE_BYTES` | `10485760` | No | Upload limit (10 MB default) |
| `MAX_INPUT_CHARS` | `250000` | No | Maximum characters accepted for processing |
| `GEMINI_API_KEY` | — | Yes | Server-side Google Gemini API key |
| `GEMINI_MODEL` | `gemini-3.5-flash-lite` | No | Centralized Gemini model ID |
| `GEMINI_TIMEOUT_MS` | `60000` | No | Timeout for each Gemini call |
| `YOUTUBE_TRANSCRIPT_PROVIDER` | `supadata` | No | Transcript provider adapter |
| `SUPADATA_API_KEY` | — | For YouTube | Server-side Supadata API key |
| `SUPADATA_BASE_URL` | `https://api.supadata.ai/v1` | No | Supadata API base URL |
| `YOUTUBE_TRANSCRIPT_MODE` | `native` | No | `native` (captions only), `auto` (captions + AI fallback), or `generate` |
| `YOUTUBE_TIMEOUT_MS` | `30000` | No | Timeout for transcript requests |
| `VITE_API_BASE_URL` | `""` | Cross-origin | Backend URL when frontend is hosted separately from backend |

---

## API Endpoints

### `GET /health`
Returns server health status, uptime, and non-sensitive configuration flags (never returns keys).

### `GET /api/test`
Confirms API connectivity, lists available endpoints, supported output languages, and whether `GEMINI_API_KEY` and `SUPADATA_API_KEY` are configured.

### `POST /api/summarize`
Summarizes direct text input.
```json
{
  "text": "Your article or lecture notes...",
  "title": "Optional title",
  "outputLanguage": "auto"
}
```

### `POST /api/process-file`
`multipart/form-data` upload accepting:
- `file`: `.pdf` or `.txt` (max 10 MB)
- `outputLanguage`: optional (default `auto`)

### `POST /api/process-youtube`
Validates a YouTube URL, fetches its transcript via the configured provider, and summarizes it.
```json
{
  "url": "https://www.youtube.com/watch?v=VIDEO_ID",
  "preferredLanguage": "en",
  "outputLanguage": "auto"
}
```

### Error Response Format
All errors return sanitized JSON with appropriate HTTP status codes (no stack traces or secrets):
```json
{
  "success": false,
  "error": {
    "code": "NO_TRANSCRIPT_AVAILABLE",
    "message": "No captions or transcript are available for this YouTube video.",
    "hint": "Try a video that has captions enabled..."
  }
}
```

---

## Testing & Verification

Run TypeScript checks:
```bash
npm run typecheck
```

Run automated backend unit & integration tests (Vitest + Supertest):
```bash
npm test
```

Build both server and client for production:
```bash
npm run build
```

Run the production build (serves both the API and the built React frontend from `PORT`):
```bash
npm start
```

---

## Known Limitations

- **YouTube transcripts:** Not every YouTube video can be transcribed. Private, age-restricted, login-required, geo-blocked, or ongoing live stream videos cannot be processed. In `native` mode, videos without captions return a friendly explanation; setting `YOUTUBE_TRANSCRIPT_MODE=auto` lets Supadata fall back to AI speech transcription (uses more credits).
- **Scanned PDFs:** `pdf-parse` extracts selectable text only; image-only/scanned PDFs need OCR before uploading.
- **History storage:** Stored locally in `localStorage` (up to 50 recent summaries). Clearing browser data removes saved notes.
- **AI accuracy:** Prompts explicitly instruct Gemini to avoid inventing facts, though students should verify critical exam details against the original source.

---

## GitHub Setup

Before pushing to GitHub, verify no secrets or generated folders are staged:
```bash
git init
git status   # Confirm .env, node_modules/, and dist/ are ignored
git add .
git commit -m "Initial commit: Smart Content Interpreter"
git branch -M main
git remote add origin https://github.com/<your-username>/smart-content-interpreter.git
git push -u origin main
```

---

## Deployment

### Option A: Single-Service Deployment (Render / Railway / Fly.io / VPS)
The Express server automatically serves `client/dist` when present.
1. Set **Build command:** `npm install && npm run build`
2. Set **Start command:** `npm start`
3. Configure environment variables in your host dashboard:
   - `NODE_ENV=production`
   - `PORT` (usually injected by host)
   - `ALLOWED_ORIGINS=https://your-app-domain.com`
   - `GEMINI_API_KEY`
   - `GEMINI_MODEL=gemini-3.5-flash-lite`
   - `SUPADATA_API_KEY`
   - `YOUTUBE_TRANSCRIPT_MODE=native`

### Option B: Split Frontend + Backend (Vercel/Netlify + Render/Railway)
1. Deploy `server/` with `ALLOWED_ORIGINS=https://your-frontend.vercel.app` and the API keys above.
2. Deploy `client/` with:
   - **Root directory:** `client`
   - **Build command:** `npm run build`
   - **Output directory:** `dist`
   - **Environment variable:** `VITE_API_BASE_URL=https://your-backend.onrender.com`
