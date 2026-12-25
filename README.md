# INVESTable

Real estate CRM and property management: contacts, follow-ups, transaction deadlines, and public listing pages.

## Stack

- Next.js App Router, Tailwind CSS, shadcn-style UI
- Supabase Auth (email and password, plus optional Google), Postgres, and Storage

## Run locally

```bash
npm install
cp .env.example .env.local
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

If the Supabase env vars are empty, the app still boots. `/login` stays reviewable and shows a setup message. Email and password is the default way into the CRM; Google sign-in is available after the Google provider is enabled in Supabase. There is no sample-workspace bypass. Public pages at `/p/[slug]` stay open without login.

## Environment variables

Set these in `.env.local` for local development, and in the host (Netlify or similar) for deploys. Do not commit real values.

| Variable | Required | Purpose |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Yes, for live data | Project URL from Supabase → Project Settings → API |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Yes, for live data | Anon / publishable key from the same screen |

The anon key is meant for the browser. Access is enforced with Row Level Security. Do not put the service role key in any `NEXT_PUBLIC_` variable.

## Supabase setup

1. Create a project at [https://supabase.com](https://supabase.com).
2. Run `supabase/migrations/202612230001_init.sql`, then `supabase/migrations/202612230002_contact_notes.sql`, then `supabase/migrations/202612230003_public_listings.sql`, then `supabase/migrations/202612230004_finishing.sql`, then `supabase/migrations/202612230005_grokbot_listing_details.sql`, then `supabase/migrations/202612240006_listing_feature_sections.sql`, then `supabase/migrations/202612240007_contact_board_links.sql`, then `supabase/migrations/202612240008_board_custom_columns.sql`, then `supabase/migrations/202612240009_board_column_types.sql`, then `supabase/migrations/202612240010_contact_tags.sql`, then `supabase/migrations/202612240011_email_lists.sql`, then `supabase/migrations/202612240012_contact_crm_fields.sql`, then `supabase/migrations/202612240013_contact_automations.sql`, then `supabase/migrations/202612240014_recruiting.sql`, then `supabase/migrations/202612240015_public_site_leads.sql`, then `supabase/migrations/202612240016_marketing.sql`, then `supabase/migrations/202612240017_transactions.sql`, then `supabase/migrations/202612240018_agent_bio.sql`, in the SQL editor.
3. Enable email login: **Authentication → Providers → Email**. A live deploy must have Email auth on. Login does not require an SMS provider or a custom email template.
4. For the free plan, turn off **Confirm email** under **Authentication** so a new account can sign in immediately without another email. Hosted projects turn Confirm email on by default.
5. Under **Authentication → URL Configuration**, set **Site URL** to `https://real-estate-gamma-pink.vercel.app`. Add that origin as a **Redirect URL**. Also add `https://real-estate-gamma-pink.vercel.app/auth/callback` so a confirmation email can return to the app if Confirm email is left on, and add `https://real-estate-gamma-pink.vercel.app/auth/reset-password` so the default **Reset password** email can return to the set-password page. For local development, set Site URL to `http://localhost:3000` and add `http://localhost:3000/auth/callback` and `http://localhost:3000/auth/reset-password`.
6. Copy the project URL and anon key into the env vars above.
7. Optional Google sign-in: create a Google Cloud web client, set its authorized redirect to the Supabase callback (`https://<project-ref>.supabase.co/auth/v1/callback`), then paste that client’s id and secret into **Authentication → Providers → Google**. Keep `https://real-estate-gamma-pink.vercel.app/auth/callback` on the Supabase redirect allow list. Do not put the Google client secret in this repo or in Vercel.
8. Restart the dev server.

Keep **Allow new users to sign up** on. Keep the default email templates, including the default **Reset password** email. Do not add `{{ .Token }}` and do not edit the reset template. After a successful sign-in or account creation, the app creates or updates the agent's `profiles` row and opens the dashboard. If Confirm email is on, signup sends the default confirmation email; opening that link returns through `/auth/callback`. If sign-in fails because the email or password is incorrect, **Forgot my password** asks for the email and sends the default reset email. Opening that link returns to `/auth/reset-password`, where the user sets a new password and then signs in. Fill in name, phone, email, and brokerage on **Profile** so public listing pages can show agent contact. Profile phone is a listing contact field; sign-in does not set or require it.

## App routes

| Route | Access |
| --- | --- |
| `/` | Public marketing site for Craig Collette / Equity Real Estate – Prosper Group |
| `/login`, `/auth/callback`, `/auth/reset-password` | Public |
| `/dashboard`, `/contacts`, `/groups`, `/properties`, `/transactions/new`, `/transactions/[id]`, `/email`, `/automations`, `/recruiting/pipeline`, `/marketing`, `/settings` | Signed-in agent, email and password or Google. The transaction overview lives at the top of `/properties`; `/transactions` redirects there. Settings opens from the signed-in user name. |
| `/recruiting` | Public recruiting page and interest form |
| `/p/[slug]` | Public when `public_visible` is true |

## Data

Tables: `profiles`, `groups`, `contacts`, `contact_notes`, `contact_properties`, `contact_relationships`, `contact_tags`, `board_columns`, `board_column_values`, `email_lists`, `email_subscribers`, `email_list_members`, `email_tags`, `email_subscriber_tags`, `email_templates`, `marketing_campaigns`, `properties`, `property_photos`, `grokbot_connections`, `automations`, `automation_sequences`, `automation_logs`, `contact_automation_facts`, `recruiting_settings`, `recruiting_prospects`, `recruiting_email_templates`, `transactions`, `transaction_checklist_items`, `transaction_notes`. Contact notes are timestamped. Transactions track pipeline stages, checklists, key dates, and notes. Closing a transaction marks the linked contact as Past Clients, adds Past Client to the contact types, adds a Past Client tag, and writes the home anniversary on the contact. Each contact has one primary letter group (`A`, `B`, `C`, `D`, and later letters). A contact can link to many properties and to other contacts as relationships. A contact can have many tags, and the Contacts board can filter by tag. Contacts also have types (Lead, Active Buyer, Active Seller, Past Client, SOI, Recruiting Prospect, Brokerage Agent), source, birthday, home anniversary, and an A/B/C tier for SOI and Past Clients. The Contacts page has a Today view for follow-ups due, birthdays, home anniversaries, and new leads. Signed-in Contacts and Properties boards can add extra named columns of type text, number, date, checkbox, link, file, phone, email, or address. Values are stored per row. Extra column files use the private `board-column-files` storage bucket under `{user_id}/{column_id}/{row_id}/...`. The Email section stores lists, subscribers, tags, and templates for the signed-in user. Marketing campaigns reuse those Email lists, tags, and templates. Campaigns send only when `RESEND_API_KEY` and `LEAD_NOTIFICATION_FROM` are both set; otherwise they stay saved or scheduled. Contacts, groups, properties, tags, extra board columns, email records, marketing campaigns, automations, recruiting records, and transactions are scoped to the signed-in user. Public visitors can read a property, its photos, and the listing agent's public contact fields only when `public_visible` is true. Contacts are not publicly readable.

## Automations

A signed-in agent can open **Automations** and set up:

- A daily morning summary / Grokbot digest of new leads, follow-ups due today, listings needing attention, and recruiting prospects to contact
- An auto-response email, and optional text, when a new lead comes in from a public listing page
- Trigger sequences, including 30 days after closing and a home anniversary market update
- On/off controls and editable message content

Home anniversary comes from the contact record. Recruiting prospects are contacts typed Recruiting Prospect. Closing date lives on `contact_automation_facts` because that field is not on `contacts`. Every automated action is logged on the contact record.

The morning summary is prepared once a day after the chosen UTC hour when the agent opens the CRM, and from **Run summary now**. Grokbot can read the latest digest with the `morning_digest` MCP tool.

Email sends only when `RESEND_API_KEY` and `LEAD_NOTIFICATION_FROM` are set. Text sends only when `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, and `TWILIO_FROM_NUMBER` are set. If a provider is missing, the automation still saves and the contact log records that sending needs that provider. Do not commit those values.

## Recruiting

The public page at `/recruiting` explains commission split, support, culture, technology, training, and success stories. The interest form creates or updates a contact typed **Recruiting Prospect** and a pipeline row. Signed-in agents work that pipeline at `/recruiting/pipeline` with stages New, Contacted, Interview Scheduled, Offer, and Joined.

Recruiting email templates live in `recruiting_email_templates`. Matching templates named `Recruiting: …` are also copied into `email_templates` so Email and Marketing can use them. The Email section does not send mail. Recruiting and Marketing send through the existing optional Resend settings (`RESEND_API_KEY` and `LEAD_NOTIFICATION_FROM`). If those are empty, the agent can copy the message or open it in a mail app, and Marketing campaigns stay saved or scheduled. Do not add email provider secrets to the repo.

## Grokbot

A signed-in agent can add Grokbot from **Settings**. The app creates an account key, stores only its SHA-256 hash, and shows the key once. Grokbot reads that account's contacts with `Authorization: Bearer <key>` at `/api/grokbot/contacts` or through the MCP server at `/api/grokbot/mcp`. Anonymous table reads of `contacts` stay closed. Disconnecting Grokbot revokes the key.

Generating **Top selling features** uses that same account connection. Generation also needs one of these environment variables, and the project does not include a value for either:

- `XAI_API_KEY` — xAI Grok API key
- `OPENROUTER_API_KEY` — OpenRouter key, including a Netlify AI Gateway inject when that gateway is active

Optional overrides: `XAI_BASE_URL`, `XAI_MODEL`, `OPENROUTER_BASE_URL`, `OPENROUTER_MODEL`. Do not commit those values.

Property photos upload to the `property-photos` storage bucket under `{user_id}/{property_id}/...`. The properties page and each property record accept drag-and-drop image uploads into that bucket. Agent profile photos use `{user_id}/profile/...` in the same bucket.

## Public site and listing inquiries

The homepage at `/` is the public site. It shows the agent bio, homes sold, sales volume, recent client comments, public listings, and lead forms for **Get listing alerts** and **What's my home worth?**. A signed-in agent opens **Settings** from the user name in the header and edits the public-site bio under **Agent Bio**. Photo and description save on the existing profile. Homes sold and sales volume stay the totals from sold listings. Those forms create or update a contact typed Lead with source Website. **Join the team** opens the recruiting page at `/recruiting`, which still creates a Recruiting Prospect contact.

A visitor can submit the lead form on `/p/[slug]` without signing in. The inquiry creates or updates a contact for the listing owner and adds a timestamped note. A new website inquiry is saved as a Lead with source Website. A showing request sets the contact to Active Clients. An information request sets Not Right Now, unless the contact already has a stronger status.

Public listing pages keep sticky **Schedule a Showing**, **Call**, and **Contact** buttons on mobile.

The lead is always saved in the CRM and creates an in-app notification.

Email is sent only when both of these are set, and the agent profile has an email address:

- `RESEND_API_KEY`
- `LEAD_NOTIFICATION_FROM`

If either value is missing, the inquiry stays in the CRM notification list. Do not commit those values. SMS notification is not configured.

## Maps

Public listing pages use a keyless OpenStreetMap map through Leaflet. The page geocodes the listing address with the free U.S. Census geocoder, then OpenStreetMap Nominatim if needed. If geocoding fails, the map still loads with a surrounding-area fallback and the listing page stays up.

No Google Maps or Mapbox key is required. If you later add Google Maps, put `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY` in `.env.local` for local work and in the host environment (Vercel or Netlify) for deploys. Do not commit a real key. The current public map does not read that variable.
