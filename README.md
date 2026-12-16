# Checkpoint — AI Smart To-Do List

Turn messy thoughts into clear checklists. Type, speak or paste what you need to do, and AI splits it into one checkpoint per action.

- No account: lists are saved in your browser (LocalStorage), with JSON export/import.
- Built with Next.js (App Router), TypeScript, Tailwind CSS, Lucide and Google Gemini.

## Run locally

1. Install dependencies: `npm install`
2. Copy `.env.example` to `.env.local` and add a free Gemini API key from https://aistudio.google.com/apikey
3. Start the dev server: `npm run dev`, then open http://localhost:3000

Run the unit tests with `npm test`.

## How AI extraction works

The browser sends only the typed text, today's date and category names to `/api/extract-tasks`. That route (server-side, where the key lives) calls Gemini with a JSON schema, then validates the result: bad items are dropped, duplicates removed, categories checked, and deadlines are kept only when the text actually mentions a date or time. You review the suggestions before anything is added. If the main model is overloaded the server retries, then tries a fallback model. The route is rate-limited (10 requests/minute per visitor, 60/minute overall) and rejects requests from other websites.

## Deploy to Cloudflare (free)

Uses the OpenNext adapter to run Next.js on Cloudflare Workers.

1. Create a free account at https://dash.cloudflare.com/sign-up
2. Log in from the terminal: `npx wrangler login`
3. Add your Gemini key as a secret (it stays on Cloudflare, never in the code): `npx wrangler secret put GEMINI_API_KEY`
4. Deploy: `npm run deploy`. Your site appears at `https://smart-todo-list.<your-subdomain>.workers.dev`

To try the Cloudflare build locally first, copy `.dev.vars.example` to `.dev.vars`, add the key, and run `npm run preview`.

Automatic deploys from GitHub: in the Cloudflare dashboard, go to Workers & Pages → Create → Import a repository, pick this repo, set the build command to `npx opennextjs-cloudflare build` and the deploy command to `npx opennextjs-cloudflare deploy`, and add `GEMINI_API_KEY` under Settings → Variables and Secrets (as a Secret).

Note: the AI rate limit is kept in memory, so on Cloudflare it applies per server instance. That's enough to stop casual abuse on the free tier; Google's own free quota is the hard limit.

## Saving and backups

- Everything is saved automatically to this browser's LocalStorage (key `checkpoint:data`) a moment after each change, and immediately when the tab is closed. Two open tabs stay in sync.
- Saved data is validated every time it loads. Damaged items are repaired or skipped with a notice; if the data can't be read at all, the app starts fresh and keeps a copy you can download.
- **Settings → Backup and restore** exports everything as `checkpoint-backup-YYYY-MM-DD.json` and imports it again (with a confirmation and Undo). Use it to keep a copy or move to another browser or device.
- First-time visitors get a short "Getting started" list.

## Voice and WhatsApp input

- **Speak** uses the browser's built-in speech recognition (Web Speech API): free, no extra service or key. Works in Chrome, Edge and Safari; other browsers see a hint to use the phone keyboard's mic instead. Each spoken phrase is added as a line of editable text, and nothing is sent to the AI until you press Create checklist. Note that Chrome itself sends the audio to Google to transcribe it.
- **Paste** recognises copied WhatsApp chats (Android/iPhone exports and copied messages) and cleans them in the browser before anything is sent: timestamps, "media omitted", deleted messages and system notices are removed, and the day each message was sent is kept so "tomorrow" in yesterday's message resolves correctly. Undo restores the original paste.

## Project structure

```
app/          Routes: landing (/), and the (app) group: /dashboard, /lists, /settings
components/   ui/ (Button, Modal, fields, Toast…), layout/, landing/, input/, tasks/, lists/, settings/, providers/
lib/          Constants and the first-visit "Getting started" data
types/        Shared TypeScript types (Task, TaskList, Priority…)
utils/        Small pure helpers (progress, dates, WhatsApp chat cleanup, downloads, class names)
hooks/        useTodos() for lists/tasks and their actions; useSpeechRecognition() for voice input
services/     todoReducer (task/list rules), storage (LocalStorage + backups) and ai/ (prompt, Gemini client, validation), unit-tested
```

## Roadmap

1. ✅ Next.js setup, landing page and dashboard
2. ✅ Checklist creation and task management
3. ✅ Gemini integration and paragraph-to-checklist conversion
4. ✅ Voice input and WhatsApp copy-paste
5. ✅ LocalStorage persistence and JSON backup
6. ✅ Deployment setup (Cloudflare Workers via OpenNext)
