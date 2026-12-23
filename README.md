# Northline

Real estate CRM and property management: contacts, follow-ups, transaction deadlines, and public listing pages.

## Stack

- Next.js App Router, Tailwind CSS, shadcn-style UI
- Supabase Auth (phone OTP), Postgres, and Storage

## Run locally

```bash
npm install
cp .env.example .env.local
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

If the Supabase env vars are empty, the app still boots. `/login` and `/login/verify` stay reviewable and show a setup message. Phone OTP is the only way into the CRM; there is no sample-workspace bypass. Public pages at `/p/[slug]` stay open without login.

## Environment variables

Set these in `.env.local` for local development, and in the host (Netlify or similar) for deploys. Do not commit real values.

| Variable | Required | Purpose |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Yes, for live data | Project URL from Supabase → Project Settings → API |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Yes, for live data | Anon / publishable key from the same screen |

The anon key is meant for the browser. Access is enforced with Row Level Security. Do not put the service role key in any `NEXT_PUBLIC_` variable.

## Supabase setup

1. Create a project at [https://supabase.com](https://supabase.com).
2. Run `supabase/migrations/202612230001_init.sql`, then `supabase/migrations/202612230002_contact_notes.sql`, then `supabase/migrations/202612230003_public_listings.sql`, then `supabase/migrations/202612230004_finishing.sql`, in the SQL editor.
3. Enable phone login: **Authentication → Providers → Phone**. Configure an SMS provider (Twilio, MessageBird, Vonage, or TextLocal).
4. Add your site URL under **Authentication → URL Configuration**.
5. Copy the project URL and anon key into the env vars above.
6. Restart the dev server.

After a successful OTP login, the app creates or updates the agent's `profiles` row and opens the dashboard. Fill in name, phone, email, and brokerage on **Profile** so public listing pages can show agent contact.

## App routes

| Route | Access |
| --- | --- |
| `/login`, `/login/verify` | Public |
| `/dashboard`, `/contacts`, `/groups`, `/properties`, `/settings` | Signed-in agent, phone OTP only |
| `/p/[slug]` | Public when `public_visible` is true |

## Data

Tables: `profiles`, `groups`, `contacts`, `contact_notes`, `properties`, `property_photos`. Contact notes are timestamped. Each contact has one primary group. Contacts, groups, and properties are scoped to the signed-in user. Public visitors can read a property, its photos, and the listing agent's public contact fields only when `public_visible` is true.

Property photos upload to the `property-photos` storage bucket under `{user_id}/{property_id}/...`. Agent profile photos use `{user_id}/profile/...` in the same bucket.

## Public listing inquiries

A visitor can submit the lead form on `/p/[slug]` without signing in. The inquiry creates or updates a contact for the listing owner and adds a timestamped note. A showing request sets the contact to Active Clients. An information request sets Not Right Now, unless the contact already has a stronger status.

The lead is always saved in the CRM and creates an in-app notification.

Email is sent only when both of these are set, and the agent profile has an email address:

- `RESEND_API_KEY`
- `LEAD_NOTIFICATION_FROM`

If either value is missing, the inquiry stays in the CRM notification list. Do not commit those values. SMS notification is not configured.

## Maps

Set `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY` to use the Google Maps Embed API. If that key is missing, the public page uses a keyless Google Maps embed centered on the address and says so on the page. Do not commit a real key.
