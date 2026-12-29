# TripSplit

<img src="public/bg.png" alt="TripSplit" width="100%" />

Split group trip expenses, track spending, and settle debts — all in one place. Real-time sync, no math required.

## Tech Stack

<img src="https://go-skill-icons.vercel.app/api/icons?i=nextjs,react,typescript,tailwindcss,supabase,vercel" />

| Frontend | Backend | Database | Auth |
|---|---|---|---|
| Next.js 16 + React 19 | Next.js Route Handlers | Supabase (PostgreSQL) | Supabase Auth |
| Tailwind CSS v4 | Supabase Realtime | Row-Level Security | Email/Password |
| Framer Motion | Supabase Storage | — | SSR Middleware |

## Features

- **Create & join trips** — 4-character invite codes
- **Trip types** — sea, hills, mountain, haor, forest, tea garden, heritage, village or city; expense ideas and category names match the trip
- **Track expenses** — title, amount, category, split between members
- **Live timeline** — expenses grouped by day, real-time updates
- **Auto settlements** — optimized pay-who-owes-what plan
- **Category breakdown** — bar charts by spending category
- **Profile & avatars** — upload photos via Supabase Storage
- **Responsive** — mobile tabs, tablet dual-pane, desktop side-by-side
- **Real-time sync** — changes appear instantly across all devices
- **Works offline** — open saved trips and add, edit or delete expenses without a connection; everything syncs when it returns
- **Installable** — add it to the home screen on Android, iPhone and desktop

## Getting Started

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

Requires a Supabase project — copy `.env.example` to `.env` and add your Supabase URL and anon key. Then run the SQL files in `supabase/migrations` in order, and create a public Storage bucket named `avatars` for profile photos.

## Offline use

| Where | What it does |
|---|---|
| `public/sw.js` | Opens the app without a connection and sends waiting changes after it was closed (Android and Chrome) |
| `lib/offline` | Keeps trips and waiting changes in IndexedDB, shows them right away and syncs them |
| `app/api/sync` | Accepts changes made offline; sending the same change twice is safe |
| `supabase/migrations/009_offline_sync.sql` | Saves each expense in one step and keeps the newest edit |

The service worker only runs in production builds. To try it locally, use `npm run build` and `npm start`.

## License

MIT
