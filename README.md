# FinPilot

FinPilot tracks income, expenses, budgets, goals and loans. The browser displays the interface and calculates summaries. Express reads and writes transactions in MongoDB. Supabase provides login and has separate database and AI code.

## Run locally from VS Code

Open the **FinPilot** folder and choose **Terminal → New Terminal**. From the folder containing this README, run

```powershell
npm.cmd run dev
```

Open [FinPilot](http://localhost:5173/) or the [dashboard](http://localhost:5173/dashboard). The [API status](http://localhost:5000/) checks Express. The [transaction list](http://localhost:5000/api/transactions) also checks MongoDB. An empty list is normal for a new database.

Use Ctrl+C in the terminal that started the app to stop it. If the app is already running, use the existing instance. The launcher expects ports 5173 and 5000 to be available and stops the other process if either exits.

### First run on a new machine

1. Install Node.js with npm and run MongoDB locally on port 27017. This project was checked with Node 22.14 and npm 10.9.
2. Restore both dependency trees from the root with `npm.cmd ci --prefix frontend` and `npm.cmd ci --prefix backend`. Each app has its own lockfile.
3. Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in `frontend/.env`. Login imports the client at startup, so missing values can prevent all pages from loading. Only use browser-safe values here.
4. Start with `npm.cmd run dev`. The local launcher supplies the database URI and port. The configured server entry point reads `MONGO_URI`, `PORT` and any other settings from `backend/.env`. Keep both environment files private.

### Root commands and files

| File | Purpose |
| --- | --- |
| `package.json` | Shortcuts for both apps. Run `npm run frontend` or `npm run backend` for individual services. Run `npm run build`, `npm run typecheck` and `npm run lint` for frontend checks. |
| `dev.mjs` | Starts the local API and Vite together, forwards their output and handles shutdown. |
| `.gitignore` | Excludes environment files, dependencies, builds, logs and most editor settings. |
| `.bolt/config.json` and `.bolt/prompt` | Original Bolt template selection and design instructions. Neither runs as application code. |
| `README.md` | This guide. The original project also included an [Open in Bolt link](https://bolt.new/~/sb1-rfczouyz). |

## frontend — browser application

Start with `index.html` → `src/main.tsx` → `src/App.tsx`. The HTML provides the root element and metadata. The entry point loads styles and mounts React. App maps URLs to pages using React Router. `src/layouts/AppLayout.tsx` wraps the main pages with navigation, a mobile menu and a logout redirect.

### Pages in frontend/src/pages

| File | URL | What happens here |
| --- | --- | --- |
| Landing.tsx | / | Introduces the product with examples and links directly to the dashboard and spending tool. |
| Login.tsx | /login | Starts Google OAuth or sends and verifies a phone OTP via Supabase. Successful login leads to the dashboard. |
| Dashboard.tsx | /dashboard | Reads transactions, totals income and expenses, groups categories, computes daily limits and health scores, and projects month-end cash flow. |
| Transactions.tsx | /transactions | Loads transactions, suggests categories using keyword rules, filters the list, and submits new entries or deletes existing ones. |
| Insights.tsx | /insights | Groups spending by category and day, compares months and flags recurring spending patterns. |
| Budget.tsx | /budget | Compares an entered limit with expenses and calculates utilization and remaining funds. The current calculation includes all dates. Save only changes the on-screen state. |
| Goals.tsx | /goals | Tracks targets, amounts saved and deadlines. It calculates progress and required daily, weekly and monthly contributions. Saves to browser storage under smartspend_goals_v2. |
| Loans.tsx | /loans | Tracks lent and borrowed amounts in browser storage under smartspend_loans. |
| WeeklyReport.tsx | /weekly-report | Summarizes the last seven calendar days of transactions, including income, expenses, savings and largest spending categories. Generates the text locally. |
| WhatIf.tsx | /what-if | Simulates increasing or reducing a category by a percentage. Estimates changes to savings and time to reach a goal. Reads smartspend_goals, which differs from the key used by Goals. |
| AskPage.tsx | /ask | Evaluates a planned purchase using amount, category and browser values for balance, budget and transactions. Missing values can default to zero because the transaction page uses the API. |
| Profile.tsx | /profile | Writes name, currency, income and budget to smartspend_profile. The form starts with defaults on reload. |
| settings.tsx | /settings | Writes the notification preference to smartspend_settings. The initial toggle uses a default on reload. |

### Shared frontend files

- `src/lib/supabase.ts` validates the two public environment values and creates the Supabase client.
- `src/lib/animations.tsx` provides scroll reveals and animated number counters.
- `src/lib/mockData.ts` defines financial types, empty datasets, categories and helpers for new goals and loans. WhatIf can fall back to this module.
- `src/index.css` loads Inter and Tailwind, then defines shared styles, responsive rules and animations.
- `src/vite-env.d.ts` supplies Vite's TypeScript declarations.
- `vite.config.ts` enables React, maps @ to src and deduplicates React packages.
- `tsconfig.json` references `tsconfig.app.json` for browser code and `tsconfig.node.json` for Vite configuration. The typecheck script targets the browser code.
- `tailwind.config.js` selects files to scan for classes. `postcss.config.js` runs Tailwind and Autoprefixer. `eslint.config.js` defines TypeScript, React Hooks and Fast Refresh checks.
- `package.json` lists dependencies and scripts. `package-lock.json` pins the resolved dependency tree. npm manages `node_modules/`. Vite generates `dist/` when building.

## backend — transaction API

| File | Responsibility |
| --- | --- |
| `local.cjs` | Selects the local finpilot_local database on 127.0.0.1 and port 5000 for this process only. Existing Atlas settings stay in backend/.env. |
| `server.js` | Loads dotenv, starts the database connection, enables CORS and JSON parsing, mounts transaction routes, and listens on the loopback interface. |
| `config/db.js` | Connects with Mongoose using MONGO_URI and exits if connection fails. |
| `models/Transaction.js` | Requires an income or expense type, nonnegative amount, category and date. Description and merchant are optional. Mongoose adds timestamps. |
| `routes/transactionRoutes.js` | GET /api/transactions returns newest dates first. POST creates a record. PUT and DELETE at /api/transactions/:id update or remove one record. |
| `package.json` and `package-lock.json` | Define Express, Mongoose, dotenv, CORS and other dependencies and pin their versions. The backend's own start and dev scripts use its configured database. |

**Use sample data only.** The API has no authentication or per-user ownership checks, and CORS is unrestricted. The dashboard is accessible directly. Logout redirects to the home page without ending the Supabase session. Before connecting real financial data, verify sessions in the API, scope every query to its owner, restrict origins and implement sign-out.

## supabase — separate cloud components

- `migrations/20260822074713_create_core_schema.sql` defines PostgreSQL profiles, transactions, daily status, goals, loans and weekly reports. It adds ownership policies, indexes and a new-user profile trigger. These policies do not cover MongoDB.
- `functions/ai-service/index.ts` is a Deno Edge Function for weekly summaries and spending advice. It reads OPENAI_API_KEY from function secrets and contains fallback generators. The current report and spending pages calculate results locally. Starting the app does not deploy this function or run the migration.

## Maintenance notes

The frontend calls localhost port 5000 directly. Changing the backend address requires updating those calls. Browser storage is specific to the browser and origin. Local MongoDB and the configured Atlas database have separate records. The root lint command covers the frontend only. The Edge Function needs a separate check.

