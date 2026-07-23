# AgriVision

Cloud-based data-driven transaction and descriptive analytics system for **palay trading operations**, aligned with the capstone requirements (Next.js, TypeScript, REST API, Supabase/PostgreSQL, Vercel).

## Modules

- Authentication and role-based access (Super Admin, Staff, Business Management)
- Procurement, drying schedules (overlap validation), drying transactions
- Operational costs, batch tracking, workers, hauling, sales
- Dashboard analytics, search/filter, monthly and annual reports

## Setup

1. Create a [Supabase](https://supabase.com) project.
2. Run `supabase/schema.sql` in the SQL Editor.
3. Copy `.env.example` to `.env.local` and fill in Supabase keys.
4. Create the first user in Supabase Auth, then set `profiles.role` to `super_admin` (or sign up with metadata `role: super_admin` before the trigger runs).

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## REST API (requirements doc)

| Method | Path |
|--------|------|
| POST | `/api/login` |
| POST | `/api/logout` |
| POST | `/api/register` |
| GET/POST | `/api/procurement` |
| GET/POST | `/api/drying` |
| GET | `/api/reports/monthly?year=&month=` |
| GET | `/api/reports/annual?year=` |

## Deploy

Deploy the `agrivision` folder to [Vercel](https://vercel.com) and add the same environment variables.

## Source documents

- `AGRIVISION_Tailored_Requirements_Analysis.docx` — stack and functional requirements
- `CAPSTONE1_ANGELES_VIOLA.pdf` — scope, SDLC, and acceptance test cases (TC-01–TC-12)
