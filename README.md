# Pennywise

A polished, private-by-design personal finance dashboard. Track income and expenses, see where money goes, and keep every transaction on your own device.

> **Local-first and free.** Pennywise does not connect to banks, send financial data to third parties, or require accounts, API keys, or paid services. The included sample records are fictional.

## Features

- **Overview:** all-time balance, this-month income, expenses and net savings; six-month cash-flow chart; spending breakdown; recent activity.
- **Transactions:** create, edit, delete, search, filter by category/type/date, sort, paginate, and export.
- **Categories:** default income and expense categories plus custom categories; used categories cannot be removed.
- **Analytics:** income and expenses compared by month, expense categories, and custom date ranges.
- **CSV import:** local browser parsing, column mapping, row validation, preview, duplicate checks, and confirmation before saving.
- **Reports:** date-range summaries, category totals, and CSV export with spreadsheet-formula injection protection.
- **Settings:** INR, date display, dark/light appearance, local database backup, and restoration of fictional sample transactions.
- **Privacy:** data is stored in a local SQLite database. No authentication or bank credentials are requested.

## Technology

- Next.js App Router, React, TypeScript, Tailwind CSS
- SQLite and Prisma ORM
- Recharts, Lucide React, Zod, Papa Parse

## Requirements

- Node.js 20.9 or later
- npm

## Getting started

From the project directory:

```powershell
npm install
npm run db:generate
npm run db:migrate -- --name init
npm run db:seed
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

The local `.env` uses `DATABASE_URL="file:./dev.db"`. The database is created at `prisma/dev.db`; this file is ignored by Git. If `.env` is missing, copy `.env.example` to `.env`. No other environment variables or external services are needed.

## Useful commands

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the local development server |
| `npm run build` | Generate Prisma Client and create a production build |
| `npm run start` | Serve the production build locally |
| `npm run lint` | Run ESLint |
| `npm run typecheck` | Run the TypeScript check |
| `npm run db:generate` | Generate Prisma Client |
| `npm run db:migrate -- --name init` | Apply the local SQLite migration |
| `npm run db:seed` | Add default categories, settings, and fictional examples |
| `npm run db:reset-sample` | Replace fictional sample transactions (preserves personal records) |

Amounts are stored as integer minor units (paise for INR), avoiding floating-point storage for currency. CSV files are parsed in the browser; imports are capped at 5 MB and 500 rows.

## Project structure

```text
prisma/
  schema.prisma          SQLite data models
  seed.ts                Default categories and fictional sample data
src/
  app/
    api/                 Local transaction, category, import, settings, and analytics routes
    analytics/           Date-filtered charts
    categories/          Category management
    import/              CSV mapping, preview, and import
    reports/              Period summaries and export
    settings/             Local preferences and data management
    transactions/         Searchable transaction ledger
  components/             Shared shell, charts, forms, and page interactions
  lib/                    Prisma client, validation, formatting, and sample data
```

## Screenshots

Screenshots can be added here after running the application locally.

## Future improvements

- Optional local database encryption and user-configurable backups.
- Budgets and recurring transactions.
- More report formats and accessible chart data tables.
- Additional currency and locale options.

Pennywise is a personal tracking and visualization tool, not financial advice.
