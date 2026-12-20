# Idonnu — repo structure

```
idunno/
├── .env.local                          # local secrets (never committed)
├── .env.example                        # template for contributors
├── .gitignore
├── AGENTS.md                           # agent coding rules & workflow
├── CONTEXT.md                          # source of truth for app behavior & schema
├── drizzle.config.ts                   # drizzle-kit config (DATABASE_URL_UNPOOLED / DIRECT_URL)
├── eslint.config.ts
├── neon.ts                             # Neon branch/service config
├── package.json
├── tsconfig.json
├── vercel.json
├── vite.config.ts                      # TanStack Start + Tailwind v4 + Nitro
│
├── drizzle/
│   └── migrations/
│
├── public/                             # static assets, wallpapers, music, PWA icons, manifest, sw.js
├── scripts/
│   └── seed-questions.ts               # seeds default 5-question set into DB
│
└── src/
    ├── routes/
    │   ├── __root.tsx                  # root layout — PWA meta, fonts, providers, Desktop shell
    │   ├── index.tsx                   # redirects to /ask
    │   ├── ask.tsx                     # question flow route
    │   └── result/$sessionId.tsx       # server-rendered result page + dynamic OG tags
    │
    ├── features/
    │   ├── question-flow/              # FlowController, QuestionCard, ProgressDots, LoadingScreen
    │   ├── recommendation/             # recommend, rerollPick, getResult, convinceMe, ResultCard, ShareDialog
    │   ├── feedback/                   # submitFeedback, toggleWatchlist, FeedbackButtons
    │   └── desktop-apps/               # FolderWindow, LoginWindow, LogoutWindow, StatsWindow
    │
    ├── components/
    │   ├── desktop/                    # Desktop, DesktopIcon, Window, WindowPortal, useWindowManager, DisplayPropertiesWindow
    │   ├── ui/                         # shadcn/ui primitives
    │   ├── DefaultCatchBoundary.tsx
    │   ├── ErrorWindow.tsx
    │   ├── NotFound.tsx
    │   └── WindowTitleBar.tsx
    │
    ├── lib/
    │   ├── analytics/picks-analytics.ts
    │   ├── auth/crypto.ts              # scrypt password hashing + HMAC session tokens
    │   ├── db/                         # Drizzle client, schema, similar-picks & exclusions
    │   ├── jikan/                      # MyAnimeList Jikan v4 client & title search
    │   ├── llm/                        # OpenAI client, ordered prompt builder, structured outputs
    │   ├── omdb/                       # OMDB client & id/title/year queries
    │   ├── rate-limit.ts               # Upstash Redis REST / in-memory fallback
    │   └── utils.ts
    │
    ├── server/                         # auth.ts, health.ts, lists.ts, analytics.ts
    ├── styles/app.css
    ├── types/                          # db.ts, jikan.ts, llm.ts, omdb.ts
    └── utils/seo.ts
```
