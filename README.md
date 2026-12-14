# FlyCRM — Lead Management CRM

A responsive, role-based Lead Management CRM built with **Next.js (App Router)**, **TypeScript**, **Tailwind CSS**, **Supabase (PostgreSQL + Auth + RLS)**, **FullCalendar**, **Recharts**, and **Framer Motion**, using **Google Sheets** as an idempotent incoming lead source.

---

## Features

- **Role-Based Dashboards & Strict Isolation**:
  - **Admin (`/admin`)**: Full visibility across leads, employees, assignments, follow-up queues, calendar, reports, global activity logs, Google Sheets sync, and CRM settings.
  - **Employee (`/employee`)**: Scoped exclusively to leads assigned to the logged-in employee (`assigned_to = auth.uid()`), enforced both in server queries and PostgreSQL Row Level Security (RLS).
- **Lead Lifecycle & Closure Celebration**:
  - Configurable lead statuses, chronological internal CRM notes & call logs, status history, bulk assignment/status updates, soft archiving, and CSV export.
  - Celebratory confetti animation (`Congratulations! You closed this lead.`) triggered only after the server confirms a transition into **Won / Closed** (respects `prefers-reduced-motion`).
- **Google Sheets Integration**:
  - Admin configures a Google Sheets "Publish to the web" CSV link, previews rows, maps columns, and triggers manual or scheduled cron sync.
  - Deduplicates on `external_id` first, then `normalized_phone + source`.
  - Never overwrites CRM-managed fields (`status`, `assigned_to`, `notes`, follow-ups) and never deletes leads removed from the sheet.
- **Calendar & Follow-ups**:
  - FullCalendar Month, Week, Day, and Agenda views with role-scoped filtering.
  - Dedicated queues for **Overdue**, **Due Today**, **Due Tomorrow**, **Next 7 Days**, and **Completed Recently**.

---

## Local Setup

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Environment Variables
Copy `.env.example` to `.env.local` and fill in your Supabase keys:
```bash
cp .env.example .env.local
```

Required variables:
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (`sb_publishable_...`)
- `SUPABASE_SECRET_KEY` (`sb_secret_...`, server-only; used for admin employee provisioning and cron sync)
- `NEXT_PUBLIC_APP_URL` (e.g. `http://localhost:3000`)
- `CRON_SECRET` (random secret for `/api/cron/google-sheets-sync`)
- `ADMIN_REGISTRATION_PASSKEY` (server-only passkey required when registering an Admin profile at `/register`)

### 3. Run Supabase Migration
Run the SQL file inside the **Supabase SQL Editor** (or via Supabase CLI):
1. `supabase/migrations/0001_initial_schema.sql`

### 4. Create the First Admin Account
1. In **Supabase Dashboard → Authentication → Users**, invite or create your first user (e.g., `admin@yourcompany.com`).
2. Promote that user to `admin` in the **Supabase SQL Editor**:
   ```sql
   update public.profiles
      set role = 'admin',
          full_name = 'Admin User'
    where email = 'admin@yourcompany.com';
   ```
3. *(Optional)* Create employee accounts directly inside the app under **Admin → Employees**, or in Supabase Auth.
4. *(Optional local demo data)* After creating users, run `supabase/seed.sql` in the SQL Editor to seed sample demo leads and follow-ups.

### 5. Start Development Server
```bash
npm run dev
```
Visit `http://localhost:3000/login`.

---

## Google Sheets Setup (Developer / Backend Only)

Google Sheets synchronization is intentionally restricted to backend/developer operations (no UI controls are exposed in the Admin dashboard).

1. Open your Google Sheet containing incoming leads.
2. Go to **File → Share → Publish to web**, select the target sheet tab and **Comma-separated values (.csv)**, and copy the published CSV URL (`https://docs.google.com/spreadsheets/d/e/.../pub?output=csv`).
3. Insert or update the configuration row in `public.google_sheet_integrations` (via Supabase SQL Editor or backend script) with your `sheet_url` and `column_mapping` JSON.
4. Trigger synchronization from your backend scheduler or `curl` using `CRON_SECRET`:
   ```bash
   curl -X POST http://localhost:3000/api/cron/google-sheets-sync \
     -H "Authorization: Bearer <CRON_SECRET>"
   ```

---

## Verification & Tests

Run typecheck, linting, and unit/integration tests:
```bash
npm run typecheck
npm run lint
npm test
npm run build
```

---

## Deployment & Backups

1. Push repository to GitHub and import into **Vercel**.
2. Set all environment variables from `.env.example` in Vercel Project Settings (`SUPABASE_SECRET_KEY` and `CRON_SECRET` must remain server-only).
3. Update `NEXT_PUBLIC_APP_URL` to your production `https://` domain and add your production `/auth/callback` URL to Supabase Auth Redirect URLs.
4. Enable **Supabase Point-in-Time Recovery (PITR)** or scheduled `pg_dump` backups for disaster recovery; verify restores periodically against a staging project.
