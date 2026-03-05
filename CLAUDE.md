# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm run dev    # Start dev server at http://localhost:3000
npm run build  # Production build
npm run lint   # ESLint
npm run start  # Start production server
```

## Environment Variables

Required in `.env`:
```
OPENROUTER_API_KEY=...
NEXT_PUBLIC_SUPABASE_URL=...
NEXT_PUBLIC_SUPABASE_ANON_KEY=...
```

`lib/supabase.ts` exports `isSupabaseConfigured` (checks URL/key validity) — the app runs without Supabase keys but auth/save features are disabled.

## Architecture

**냉장고 사진 → 식재료 인식 → 레시피 추천 → 저장** 3-step 웹앱

- **Stack**: Next.js 15 App Router + TypeScript + Tailwind CSS
- **AI**: OpenRouter API (`google/gemma-3-12b-it:free`) — OpenAI-compatible endpoint
- **Auth/DB**: Supabase (email auth + Row Level Security)

### Step Flow & Data Transfer

Steps communicate via `sessionStorage` (not URL params or server state):
- Step 1 (`/`) → `sessionStorage.setItem("ingredients", JSON.stringify([...]))` → Step 2 (`/step2`)
- Step 2 (`/step2`) → `sessionStorage.setItem("savedRecipe", JSON.stringify(recipe))` → Step 3 (`/step3`)

### API Routes

| Route | Method | Description |
|-------|--------|-------------|
| `/api/recognize` | POST | Vision: base64 image → ingredient list (JSON parse with fallback) |
| `/api/recipes` | POST | Text: ingredients + filters → SSE stream of recipe JSON |

Both routes handle 429 rate limits with up to 3 retries (respects `Retry-After` header).

**Gemma model quirk**: does not support `system` role — system prompt is merged into the `user` message content.

**Streaming** (`/api/recipes`): SSE stream is proxied directly from OpenRouter to the client. Client reads chunks via `ReadableStream`, accumulates text, then parses the complete JSON after `[DONE]`.

### Auth Pattern

`context/AuthContext.tsx` provides `{ user, loading, configured }`. Pages that require auth check both `loading` and `user` before redirecting to `/auth?returnTo=<path>`.

### Pages

- `/` — Step 1: image upload + ingredient recognition + tag editing
- `/step2` — Step 2: filter UI + streaming recipe generation
- `/step3` — Step 3: tag/memo input + Supabase save
- `/auth` — Login/signup tabs
- `/recipebook` — Grid list + filter + search + detail modal
- `/profile` — Stats (Top 5 ingredients, time/difficulty distribution)

### Supabase Table: `saved_recipes`

Columns: `user_id`, `title`, `description`, `time_min`, `difficulty`, `servings`, `ingredients` (JSONB), `steps` (JSONB), `tip`, `tags` (JSONB), `memo`, `saved_at`

RLS policy: `user_id = auth.uid()`
