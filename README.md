# Smart Appointment and Queue Management System

A single Next.js 16 App Router application for public service centers in Rwanda. It uses Supabase Auth, PostgreSQL, Row Level Security (RLS), database functions, and Realtime.
## Requirements

- Node.js 20 or newer and npm
- A Supabase project
## Supabase setup

1. Create a Supabase project and open its SQL Editor.
2. For a new database, run [supabase/migrations/001_init.sql](supabase/migrations/001_init.sql) once. It creates the schema, constraints, security policies, database functions, Realtime publication entries, and initial services. Do not run it again on a database where these objects already exist.
3. If the existing database was created without officer counter controls, run [supabase/migrations/002_changes.sql](supabase/migrations/002_changes.sql) in the SQL Editor. It adds a role-checked function for assigned officers to open or pause their own counter. Do not run it until after 001.
4. In Supabase Authentication settings, turn off email confirmation while testing locally. For production, turn it back on and configure the production callback URL.
5. Copy the project URL and publishable key from Supabase Project Settings → API.
6. Put those values in the ignored `.env.local` file, replacing the placeholders:

	```text
	NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
	NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=your-supabase-publishable-key
	```

	Never use a `service_role` or other secret key in this application. `.env.example` contains placeholders only.

7. Add `http://localhost:3000/auth/callback` to the Supabase Authentication URL allow list for local password reset and email callback testing.
## Create the first admin

First register a user through the application. Then run this SQL in the Supabase SQL Editor, replacing the email with the exact email used to register:

```sql
update public.profiles
set role = 'admin'
where id = (
	select id
	from auth.users
	where email = 'your-email@example.com'
);
```

The registration form never accepts a role; new accounts are citizens. The database role guard and audit trigger protect role changes. After the update, sign in again as the administrator.
## Run locally

After changing `.env.local`, stop and restart the development server so Next.js loads the new values:

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Run the production checks with:

```bash
npm run build
npm run lint
```

## Test each role

### Citizen

1. Register a new account. With email confirmation disabled, sign in immediately; its role should be Citizen.
2. Open Services and the public queue board.
3. Sign in, open Book appointment, select a service/date/available slot, and confirm.
4. In My appointments, reschedule or cancel a future booking. On the appointment date, check in and open the queue ticket page.
5. Check the people-ahead count, notification badge, Notifications page, and profile editing.

### Admin

1. Promote the first registered user using the SQL above, then sign in again.
2. Open Users and Roles. Register another account first, then assign it the Officer role.
3. Manage services, counters, officer assignments, working hours, and holidays.
4. Generate appointment slots for a future date range. Existing slots are not overwritten.
5. Review the dashboard, audit logs, and reports. Filter reports by date/service and download the CSV.

### Service officer

1. Register a second account and have the admin change its role to Officer.
2. As admin, assign that officer at least one service and optionally a counter.
3. Sign in as the officer. Check today’s appointments and queue, register a walk-in, and use Call next.
4. Mark the called visitor Serving, then Completed; alternatively mark Skipped or No-show. Verify the queue refreshes and the citizen receives a notification when called.

## Vercel deployment

1. Import this repository into Vercel and keep the detected Next.js build settings.
2. Add `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` in Vercel Project Settings → Environment Variables for the environments you deploy.
3. Add `https://YOUR-DOMAIN/auth/callback` to the Supabase Authentication URL allow list and set the production Site URL.
4. Deploy. Never add `.env.local` or a Supabase secret key to Git or Vercel client-visible variables.

## Implementation notes

- Server-side authentication uses Supabase `getClaims()` and role profiles; protected role layouts check roles on the server. `proxy.ts` refreshes auth cookies and provides an early sign-in redirect.
- Appointment and queue mutations call the existing PostgreSQL functions through `supabase.rpc`; the UI does not write directly to those protected tables.
- Public queue boards poll the public status function. Citizen and officer queue views subscribe to Supabase Realtime and also refresh periodically.
- Times and report date filters use Africa/Kigali.
This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
