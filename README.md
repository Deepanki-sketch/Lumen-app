# Lumen

Lumen is a personal memory and life-context archive built for individuals experiencing memory impairment, alongside an authorised caregiver workspace. People, places, events, photographs, timelines, and personal recollections connect inside a single relational archive rather than isolated lists.

## Key design principles

- **Dual-role permissions enforced at the database layer**: Primary users have read-only access to verified records and can add personal recollections or today's moments in a pending review state. Only authorised caregivers can create, edit, verify, import, or delete permanent records. Row Level Security (RLS) policies in Postgres enforce these boundaries alongside server-side checks.
- **Visible verification states**: Every record carries an explicit text label (`Verified`, `Personal recollection`, `Imported`, `AI-suggested`, `Uncertain`). Unverified notes never replace established archive facts.
- **Calm archival readability**: Adjustable text size (`100%`, `115%`, `132%`) persisted via the `lumen_text` cookie, Warm Archival palette (Obsidian, Charcoal, Alabaster, Parchment, Rust, Amber Glow, and Sage), global Pause Motion toggle, persistent Memory Trail breadcrumbs, and reduced-motion support.

## Core capabilities

- **Connected archive browsing**: Asymmetric Home study, People directory with interactive Memory Constellation threads, Photographs contact sheet (with optional Photo Trail preview), Places gazetteer, Events, day-to-night grouped Timeline plus horizontal decade ribbon, Stories album (`/stories` with book-flip spreads and plain reading mode), and Archive-wide Search (`/search`).
- **Session-aware cinematic introduction**: After signing in, each fresh session opens a quiet, silent, reduced-motion-aware visual reveal framed around a real photograph spotlight from your archive. It stays out of the way while navigating across pages in the same session, and can be skipped or replayed anytime.
- **Speak a Memory (`/speak`)**: Voice dictation (Web Speech API where supported) plus always-available text entry, paired with rule-based entity extraction (`extractMentions`), gentle disambiguation when names match multiple people, and options to mark uncertain or leave unlinked.
- **Remember Today (`/today`)**: Timestamped capture of today's photograph, spoken/written note, or photo-only entry, with optional connection suggestions queued for caregiver review.
- **In-Context Reflections & Gentle Prompts**: Add notes directly on photographs, people, places, or events, with optional non-testing prompts that can be dismissed permanently via `prompt_dismissals`.
- **Caregiver Studio (`/care`)**: Review queue (`approve`, `mark uncertain`, `set aside`, `edit`, `delete`), people/relationship editor, place editor, event/timeline organiser, photograph upload with EXIF reading (`exifr`), Sharp thumbnailing (`480px` JPEG), metadata correction, passive `.ics`/`.vcf`/family photo imports, future-ready disabled-by-default face grouping notes, invitation-only access control, and full audit history.

## Legal and privacy drafts

The **Terms of Service** (`/terms`) and **Privacy Policy** (`/privacy`) pages included in this application are **drafts prepared for demonstration and academic review**. Both must be reviewed and approved by a qualified legal or privacy specialist before any real-world or clinical use.

## Third-party services that receive personal data

- **Supabase**: Authentication sessions, PostgreSQL database, and private `archive-media` file storage.
- **Vercel** (when deployed): Web hosting and server request execution.
- **Browser speech vendor servers (optional)**: In Chrome and Safari, using browser voice dictation sends audio to the browser vendor's speech recognition servers. Firefox has no Web Speech API support. Typed entries always remain inside Lumen.
- **Bundled typography**: `Instrument Serif` and `Atkinson Hyperlegible` are self-hosted via `next/font/google`, so visitors do not send runtime font requests to Google.
- **Email notifications**: Reflection notification emails are currently unwired (`waiting for your caregiver's review` is shown honestly until Resend or Supabase SMTP is configured).

## Database migrations (run in order)

1. `supabase/migrations/0001_core.sql`: Core schema, helper functions (`is_member`, `is_caregiver`, `is_owner`), audit triggers, Row Level Security policies, and private `archive-media` storage bucket policies.
2. `supabase/migrations/0002_demo_flag_and_photo_size.sql`: Adds `archives.is_demo`, `photos.width`, and `photos.height`, and marks the demonstration archive.

## Supabase Auth settings

- Disable public user sign-ups in **Authentication -> Providers -> Email** (Lumen uses invitation-only access).
- Create initial archive users via Supabase Auth or `/care/access` invitations.

## Environment variables

Copy `.env.example` to `.env.local` and supply:

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY` (server-only; never expose with `NEXT_PUBLIC_`)
- `NEXT_PUBLIC_SITE_URL`

## Local development and scripts

Requirements: Node.js 20.6 or later and `npm.cmd` (Windows PowerShell).

```powershell
npm.cmd install
node --env-file=.env.local scripts/seed-demo.mjs
npm.cmd run dev
```

To recreate the fictional demonstration archive (`is_demo = true` only):

```powershell
node --env-file=.env.local scripts/seed-demo.mjs --reset
```

To run tests and checks:

```powershell
npm.cmd test
npx.cmd tsc --noEmit
npm.cmd run lint
npm.cmd run build
node --env-file=.env.local scripts/verify-rls.mjs
```

## Deploying to Vercel

1. Connect the repository to a Vercel project (do not push `.env.local`).
2. Add `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, and `NEXT_PUBLIC_SITE_URL` in Vercel Project Settings -> Environment Variables.
3. Ensure both migrations (`0001_core.sql` and `0002_demo_flag_and_photo_size.sql`) are applied in the target Supabase database.
4. Set Supabase **Authentication -> URL Configuration -> Site URL** and **Redirect URLs** to your Vercel domain.
5. Deploy from Vercel (`next build`).
