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
- **Track expenses** — title, amount, category, split between members
- **Live timeline** — expenses grouped by day, real-time updates
- **Auto settlements** — optimized pay-who-owes-what plan
- **Category breakdown** — bar charts by spending category
- **Profile & avatars** — upload photos via Supabase Storage
- **Responsive** — mobile tabs, tablet dual-pane, desktop side-by-side
- **Real-time sync** — changes appear instantly across all devices

## Getting Started

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

Requires a Supabase project — copy `.env.example` to `.env` and add your Supabase URL and anon key. Then run the SQL files in `supabase/migrations` in order, and create a public Storage bucket named `avatars` for profile photos.

## License

MIT
