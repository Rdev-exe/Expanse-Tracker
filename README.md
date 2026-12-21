# ExpenseTracker

A personal finance and budget tracking web application built with React, TypeScript, Tailwind CSS, shadcn/ui, Recharts, and Supabase.

## Features

- **Financial Overview:** Track net balance, total income, total expenses, monthly savings, savings rate, and budget utilization.
- **Cash Flow Analytics:** Interactive line and bar charts across daily, weekly, monthly, and yearly timeframes.
- **Transaction Management:** Create, edit, delete, search, filter, and sort income and expense entries with date-range filtering.
- **Budget Limits:** Set monthly per-category spending limits with progress tracking and overspending indicators.
- **Recurring Transactions:** Schedule daily, weekly, monthly, or yearly rules, toggle active status, and log scheduled transactions in one click.
- **Category Breakdown:** Visualize income and expense distribution across categories.
- **Reports & Exports:** Export filtered financial statements as PDF or CSV.
- **Authentication & Profile:** Supabase email/password signup, login, email confirmation, password reset, display name updates, and avatar uploads.

## Tech Stack

- React 18 & TypeScript
- Vite
- Tailwind CSS & shadcn/ui
- Supabase (Auth, Postgres, Storage)
- TanStack React Query
- Recharts
- jsPDF & jspdf-autotable
- Vitest & Playwright

## Local Development

### Prerequisites

- Node.js 18+ and npm
- A Supabase project configured with `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY`

### Setup

1. Install dependencies:
   ```sh
   npm install
   ```
2. Configure `.env` with your Supabase project credentials:
   ```env
   VITE_SUPABASE_URL=https://your-project.supabase.co
   VITE_SUPABASE_PUBLISHABLE_KEY=your-publishable-key
   ```
3. Start the development server (runs on port `8080`):
   ```sh
   npm run dev
   ```

## Available Scripts

- `npm run dev` — Start the Vite development server
- `npm run build` — Build the production bundle into `dist/`
- `npm run preview` — Preview the production build locally
- `npm run lint` — Run ESLint
- `npm run test` — Run Vitest unit tests
- `npx tsc --noEmit` — Run TypeScript type checking
- `npx playwright test --config=playwright.local.config.ts` — Run Playwright E2E tests
