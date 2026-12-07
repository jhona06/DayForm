# Dayform

A personal life-management app: Today dashboard, work and projects (list, Kanban, calendar, focus sessions), calendar (month, week, day, drag and drop), groceries and meal planning, self-care routines and product shelf, fitness, notebook and journal, money (transactions, budgets, savings, bills, reports), habits and goals, personal rules, weekly review, quick capture, global search, notifications and data export.

Stack: Next.js (App Router), TypeScript, Tailwind CSS v4, Lucide icons, SQLite (`better-sqlite3`).

## Run locally

```bash
npm install
npm run dev        # development
npm run build && npm start -- -p 4817   # production
```

Data lives in `./data/dayform.db` (override with `DAYFORM_DATA_DIR`). All reads and writes go through `/api/data`; the client keeps an optimistic copy and persists every change to SQLite.

## Structure

- `src/lib` types, date helpers, domain logic (agenda, streaks, budgets, life balance, notifications), store, demo seed
- `src/components/ui` design system primitives; `components/charts` SVG charts; `components/shell` navigation, search, quick capture, focus mode, onboarding
- `src/modules/*` one folder per module; `src/app/*` thin routes
- `src/server/db.ts` SQLite access

## Notes

- Single-user: there is no sign-in. Add authentication before exposing the app on a public network.
- Demonstration data is flagged and removable from Settings.
