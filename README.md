# StaySync ERP

StaySync ERP is a hotel operations dashboard built with **Next.js 16**, **Supabase**, and **Tailwind CSS v4**. It supports staff login, room status tracking, guest check-in/check-out, and cleaner workflow updates.

---

## Local setup

1. Install dependencies:

   ```bash
   npm install
   ```

2. Create a local environment file:

   ```bash
   cp .env.example .env.local
   ```

3. Add your Supabase values to `.env.local`:

   ```env
   NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your-supabase-anon-key
   ```

4. Start the app:
   ```bash
   npm run dev
   ```

Open `http://localhost:3000`.

---

## Supabase setup

Apply the SQL files in `supabase/migrations/` in order:

1. `0001_schema.sql`
2. `0002_policies.sql`
3. `0003_functions.sql`
4. `0004_seed.sql`

Optional seed data is also available in `supabase/seed.sql`.

After creating staff users in Supabase Auth, assign roles in the `profiles` table such as:

- `admin`
- `receptionist`
- `cleaner`

---

## Deploy to Vercel

1. Push this repository to GitHub.
2. Import the project into Vercel.
3. Add these environment variables in **Project Settings → Environment Variables**:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
4. Deploy.

Vercel will run:

```bash
npm run build
```

---

## Smoke test after deployment

Verify the deployed app can:

- load the login screen
- sign in with a real staff user
- open the dashboard
- check in a guest to an available room
- check out an occupied room
- mark a dirty room as available

---

## Scripts

```bash
npm run dev
npm run build
npm run start
npm run lint
```
