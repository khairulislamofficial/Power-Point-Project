# 🎯 AI PowerPoint Generator — Project Plan

## Overview

A web app where the user enters a topic and receives a fully generated, downloadable `.pptx` file — powered by the **Gemini API** (Google AI Studio), built for **Vercel deployment** with minimal dependencies.

---

## Architecture

```
User enters topic
      ↓
Frontend (Next.js / React)
      ↓
API Route (Vercel Serverless Function)
      ↓
Gemini API → generates slide content (JSON)
      ↓
pptxgenjs → builds the .pptx file in memory
      ↓
File returned as download to user
```

---

## Tech Stack

| Layer | Tool | Why |
|---|---|---|
| Frontend | Next.js (App Router) | Vercel-native, no extra setup |
| Backend | Next.js API Route | Serverless, zero extra server |
| AI | Gemini 1.5 Flash (`@google/generative-ai`) | Free tier, fast, low latency |
| PPTX generation | `pptxgenjs` | Pure JS, no binary dependencies, Vercel-safe |
| Deployment | Vercel | Free tier, zero config for Next.js |

> ⚠️ **No LibreOffice, no Python, no heavy deps** — `pptxgenjs` is pure JavaScript and works perfectly in Vercel's serverless environment.

---

## File Structure

```
/
├── app/
│   ├── page.tsx              ← UI: topic input + download button
│   └── api/
│       └── generate/
│           └── route.ts      ← Serverless: calls Gemini + builds PPTX
├── lib/
│   └── buildPptx.ts          ← pptxgenjs logic (slide builder)
├── .env.local                ← GEMINI_API_KEY
├── package.json
└── vercel.json               ← optional config
```

---

## Step-by-Step Build Plan

### Step 1 — Project Setup

```bash
npx create-next-app@latest pptx-generator --ts --app --tailwind
cd pptx-generator
npm install pptxgenjs @google/generative-ai
```

### Step 2 — Gemini Prompt (in API route)

Call Gemini with a structured prompt:

```
You are a presentation expert. Given a topic, generate a PowerPoint outline.
Return ONLY a JSON array. Each item = one slide with:
- "title": string
- "layout": "title" | "bullets" | "two_column" | "stat_callout" | "quote"
- "content": string or string[]
- "notes": string (speaker notes)

Generate 8-10 slides. Start with a title slide, end with a summary/CTA slide.
Topic: "${topic}"
```

### Step 3 — PPTX Builder (`lib/buildPptx.ts`)

Map each JSON slide to a `pptxgenjs` slide using layout-aware logic:

| Layout | Design |
|---|---|
| `title` | Large centered title, subtitle, dark background |
| `bullets` | Left-aligned title + bullet list |
| `two_column` | Split: key point left, detail right |
| `stat_callout` | Big number/stat centered, label below |
| `quote` | Italic quote, source below, accent background |

Apply a consistent color theme (picked by Gemini based on topic, or a default like **Midnight Executive**: `#1E2761` / `#CADCFC`).

### Step 4 — API Route (`app/api/generate/route.ts`)

```
POST /api/generate
Body: { topic: string }
Response: .pptx binary file (application/octet-stream)
```

Flow:
1. Receive `topic`
2. Call Gemini → parse JSON slide array
3. Pass to `buildPptx()` → returns Buffer
4. Return as file download with `Content-Disposition: attachment`

### Step 5 — Frontend (`app/page.tsx`)

Simple UI:
- Text input for topic
- "Generate Presentation" button
- Loading state ("✨ Generating your slides...")
- On success → auto-trigger file download
- Error state for failures

### Step 6 — Environment & Deploy

`.env.local`:
```
GEMINI_API_KEY=your_key_here
```

Add `GEMINI_API_KEY` in Vercel project environment variable settings, then:

```bash
vercel deploy
```

---

## Key Constraints for Antigravity Agent

1. **No binary system dependencies** — only pure JS/TS packages
2. **No file system writes** — everything stays in memory (Buffer), never `fs.writeFile`
3. **Vercel serverless max response time** is 10s on free tier — use `gemini-1.5-flash` (fast) and keep slides to 8–10
4. **Gemini returns markdown sometimes** — strip ` ```json ` fences before `JSON.parse()`
5. **pptxgenjs output** — use `pptx.write({ outputType: 'arraybuffer' })` then convert to Buffer for the HTTP response
6. **CORS** — API route is same-origin, no extra headers needed

---

## Optional Enhancements (Phase 2)

- Theme selector (let user pick color palette)
- Slide count control (5 / 8 / 12 slides)
- Language selector (Bengali / English)
- History: save past generated decks (Vercel KV or localStorage)
- Preview: render slide thumbnails before download

---

## Dependencies (`package.json`)

```json
"dependencies": {
  "next": "^14",
  "react": "^18",
  "@google/generative-ai": "^0.15.0",
  "pptxgenjs": "^3.12.0"
}
```

> That's it — **4 dependencies total.** Vercel-safe, no bloat.
