# Vocabulary AI

A personal vocabulary trainer with an AI assistant. Save words, get translations and example sentences from an LLM, and review them with spaced-repetition flashcards.

## Features

- **Vocabulary**: words with translations, example sentences, groups, search and text-to-speech, in 14 languages
- **AI assistant**: translation in both directions with alternatives, plus generated example sentences
- **Flashcards**: spaced repetition in target → native, native → target or mixed mode
- **Authentication**: email and password, optional Google sign-in, and a one-click demo account
- **Browser extension**: select a word on any page and save it to your vocabulary
- **Responsive UI**: mobile navigation and a dark theme

## Tech stack

| Layer | Technology |
|---|---|
| Framework | Next.js 16 (App Router), React 19, TypeScript |
| UI | Tailwind CSS 4, shadcn/ui |
| Database | PostgreSQL, Prisma 7 |
| Auth | Auth.js (NextAuth v5) |
| AI | Google Gemini / Gemma in production, Ollama in development |
| Extension | Chrome Manifest V3 |

## Quick start

You need Node.js 22+, pnpm and Docker.

```bash
# 1. Install dependencies
pnpm install

# 2. Configure the environment, then set AUTH_SECRET (openssl rand -base64 32)
cp .env.example .env

# 3. Start PostgreSQL
docker compose up -d

# 4. Apply migrations and create the demo account
pnpm db:migrate:deploy
pnpm db:seed

# 5. Start the app
pnpm dev
```

Open http://localhost:3000 and click **Try the demo**.

AI features need a model, see [AI setup](#ai-setup). Everything else works without one.

## Demo account

`pnpm db:seed` creates `demo@example.com` with German words, groups and review progress. Running it again resets the account to its initial state.

- `DEMO_ENABLED="true"` shows the **Try the demo** button. The account has no password and can only be opened with this button.
- All visitors share the account, so they see each other's changes until the next reset.
- AI requests from the demo account have a stricter rate limit.

## AI setup

The provider depends on `NODE_ENV`:

- **Development**: install [Ollama](https://ollama.com) and run `ollama pull qwen3:8b`.
- **Production**: create a key in [Google AI Studio](https://aistudio.google.com/app/apikey) and set `GEMINI_API_KEY`.

In production the app tries several models in order. Override them with one model or your own fallback list:

```bash
GEMINI_MODEL="gemini-2.5-flash"
GEMINI_MODELS="gemma-3-27b-it,gemini-2.5-flash"
```

## Google sign-in (optional)

1. In the [Google Cloud Console](https://console.cloud.google.com/), create an OAuth 2.0 Client ID.
2. Add the redirect URI `http://localhost:3000/api/auth/callback/google`.
3. Set `AUTH_GOOGLE_ID`, `AUTH_GOOGLE_SECRET` and `NEXT_PUBLIC_AUTH_GOOGLE_ENABLED="true"`.

## Browser extension

1. Open `chrome://extensions/` and enable **Developer mode**.
2. Click **Load unpacked** and select the `extension/` folder.
3. Sign in to the app in the same browser.

The extension talks to `http://localhost:3000`. For a deployed app, change `API_BASE` in `extension/popup.js` and `host_permissions` in `extension/manifest.json`.

## How it works

```
app/
  (auth)/         login and registration
  (dashboard)/    dashboard, words, groups, study sessions
  api/            REST endpoints: words, groups, cards/review, ai
components/       UI grouped by feature
lib/              auth, AI providers, spaced repetition, rate limiting
prisma/           schema, migrations, demo seed
extension/        Chrome extension
```

Each word has one card with a review interval and an ease factor. The scheduler is a simplified SM-2:

| Answer | Interval | Ease |
|---|---|---|
| Know | × ease | + 0.1 (max 4.0) |
| Hard | × 0.8 (min 1 day) | − 0.15 (min 1.3) |
| Again | reset to 1 day | − 0.2 (min 1.3) |

"Again" also puts the card back at the end of the current session.

## Deployment (Vercel)

1. Create a PostgreSQL database, for example on Supabase.
2. Set `DATABASE_URL`, `AUTH_SECRET`, `AUTH_URL`, `AUTH_TRUST_HOST` and `GEMINI_API_KEY` in the Vercel project. Google and demo variables are optional.
3. Deploy. `vercel.json` runs `pnpm build:vercel`, which applies migrations before the build.
4. For the demo, run `pnpm db:seed` against the production database.

The rate limiter keeps its counters in memory, so on serverless hosting each instance counts separately.

## Scripts

| Command | Description |
|---|---|
| `pnpm dev` | Start the development server |
| `pnpm build` | Production build |
| `pnpm build:vercel` | Apply migrations, then build |
| `pnpm lint` | Run ESLint |
| `pnpm db:migrate:deploy` | Apply migrations |
| `pnpm db:seed` | Create or reset the demo account |
| `pnpm db:generate` | Generate the Prisma client |
