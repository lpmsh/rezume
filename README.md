
<img width="1199" height="625" alt="Screenshot 2026-04-08 at 4 02 13 AM" src="https://github.com/user-attachments/assets/138cc2ea-bff1-42b8-a963-9945baf44830" />

# Rezume

Dead-simple resume hosting. Upload a PDF, claim a slug, share a permanent link.

Your resume lives at `rezume.so/yourname`, and you can update the PDF anytime without changing the URL.

## Features

- Claim a unique slug (e.g. `rezume.so/liam`)
- Upload and replace PDF resumes
- Inline PDF viewer on public pages
- View counter with IP deduplication (no inflated numbers)
- Google OAuth sign-in
- Dashboard to manage your resumes

## Tech Stack

- **Framework**: Next.js 16 (App Router), React 19, TypeScript
- **Styling**: Tailwind CSS v4, shadcn/ui
- **Database**: PostgreSQL via Prisma 7
- **Storage**: Cloudflare R2
- **Auth**: better-auth (Google OAuth)
- **Cache**: Upstash Redis (rate limiting, view dedup)
- **Hosting**: Vercel

## Getting Started

### Prerequisites

- [Bun](https://bun.sh)
- PostgreSQL database
- Cloudflare R2 bucket
- Upstash Redis instance
- Google OAuth credentials

### Setup

```bash
# Install dependencies
bun install

# Copy environment variables
cp .env.example .env
# Fill in your values in .env

# Run database migrations
bun run db:migrate

# Start development server
bun dev
```

Open [http://localhost:3000](http://localhost:3000).

### How migrations deploy

`bun run build` runs migrations only when `VERCEL_ENV=production` (see [`scripts/migrate-on-deploy.mjs`](scripts/migrate-on-deploy.mjs)). Preview and development builds, and local builds, skip it, so opening a PR never changes the production schema. Pending migrations are applied by the production deploy that follows merging to `main`.

On a production build the script first runs `prisma migrate status`. If the schema is up to date it skips `prisma migrate deploy`, so routine deploys never take Prisma's migration advisory lock. If migrations are pending it runs `prisma migrate deploy`. Any other result (the database is unreachable, a migration is recorded as failed) fails the build, so a pending migration is never skipped silently.

Migrations must use a direct, non-pooled connection. Prisma's migration advisory lock is session-level, and through PgBouncer it can stay held by a pooled backend after the build ends, which makes every later `migrate deploy` time out with `P1002`. Set `DIRECT_URL` in the Vercel Production environment to the Neon connection string whose host has no `-pooler` (for example `ep-xxx.us-east-2.aws.neon.tech` instead of `ep-xxx-pooler.us-east-2.aws.neon.tech`). The Prisma CLI ([`prisma.config.ts`](prisma.config.ts)) uses `DIRECT_URL` when set and falls back to `DATABASE_URL` otherwise (local development and CI); the app keeps using the pooled `DATABASE_URL` at runtime.

- Local development: `bun run db:migrate` creates and applies migrations against your local database.
- Apply pending migrations manually: `bun run db:push` (runs `prisma migrate deploy` against `DATABASE_URL`).
- Force migrations during a non-production build: set `MIGRATE_ON_BUILD=1`.

Note: preview deployments still use the same `DATABASE_URL` as production unless the Preview environment is given its own database, so preview code reads and writes production data. Code that depends on an unmerged migration will fail in preview until the migration reaches production.

## Environment Variables

See [`.env.example`](.env.example) for all required variables:

| Variable | Description |
|---|---|
| `DATABASE_URL` | PostgreSQL connection string |
| `DIRECT_URL` | _Production._ Direct (non-pooled) PostgreSQL connection string used by the Prisma CLI for migrations; falls back to `DATABASE_URL` when unset |
| `R2_ACCOUNT_ID` | Cloudflare account ID |
| `R2_ACCESS_KEY_ID` | R2 access key |
| `R2_SECRET_ACCESS_KEY` | R2 secret key |
| `R2_BUCKET_NAME` | R2 bucket name |
| `BETTER_AUTH_SECRET` | Auth secret (`openssl rand -base64 32`) |
| `BETTER_AUTH_URL` | App URL (default: `http://localhost:3000`) |
| `GOOGLE_CLIENT_ID` | Google OAuth client ID |
| `GOOGLE_CLIENT_SECRET` | Google OAuth client secret |
| `UPSTASH_REDIS_REST_URL` | Upstash Redis URL |
| `UPSTASH_REDIS_REST_TOKEN` | Upstash Redis token |
| `NEXT_PUBLIC_BASE_URL` | Canonical site origin for metadata/canonical/sitemap/OG (default: `https://www.rezume.so`) |
| `GOOGLE_SITE_VERIFICATION` | _Optional._ Google Search Console "HTML tag" token (see below) |

## Project Structure

```
src/
├── app/
│   ├── [slug]/        # Public resume viewer
│   ├── app/           # Authenticated dashboard
│   ├── login/         # Login page
│   ├── signup/        # Signup page
│   └── api/           # API routes (upload, slug, resumes)
├── components/        # UI components (shadcn/ui + custom)
├── hooks/             # Custom React hooks
└── lib/               # Utilities (prisma, redis, r2, auth, slugs)
```

## SEO & Growth

The marketing/SEO content cluster lives under `/guides` (hub + pillar, platform,
and audience pages). Content is authored as MDX in `content/guides/*.mdx`; see
that directory and `src/lib/content/` for the schema. This section covers the
instrumentation around it.

### Google Search Console

Verification can be done two ways:

- **DNS (recommended, no code):** add the TXT record GSC gives you to the
  `rezume.so` DNS zone. **Manual: requires the domain owner.**
- **HTML tag (via env var):** in GSC, choose **Add property → URL prefix →
  HTML tag**, copy the `content="..."` value, and set it as
  `GOOGLE_SITE_VERIFICATION` in the Vercel project env. The app renders the
  `<meta name="google-site-verification">` tag automatically (see
  `src/lib/seo/metadata.ts`). Redeploy, then click **Verify** in GSC.

**Submit the sitemap** (manual, one-time, in the GSC UI, requires the account
owner): open **Sitemaps**, enter `sitemap.xml`, and submit. The sitemap is
generated at [`/sitemap.xml`](/sitemap.xml) by `src/app/sitemap.ts` and includes
the homepage, the `/guides` hub, and every guide, each with a `lastModified`
date pulled from the content's `updatedAt` frontmatter.

> Steps marked **manual** can't be automated from the repo. They need the
> Google account / domain owner.

### Bing Webmaster Tools & IndexNow

Bing's index also feeds Copilot and ChatGPT search, so Rezume (rezume.so) pings
[IndexNow](https://www.indexnow.org) after every production deploy.

- **Key file:** `public/6a642bbbe1c480cc6defc7bb39560c6a.txt`, served at
  [`/6a642bbbe1c480cc6defc7bb39560c6a.txt`](https://www.rezume.so/6a642bbbe1c480cc6defc7bb39560c6a.txt).
  The key is public by design; it only proves the site owns the submissions.
- **Ping:** `scripts/indexnow.mjs` reads `/sitemap.xml` and POSTs its URLs to
  `api.indexnow.org`. It is a dry run unless passed `--submit`
  (`node scripts/indexnow.mjs` prints the payload and sends nothing).
- **When it runs:** `.github/workflows/indexnow.yml` runs `--submit` on GitHub's
  `deployment_status` event for successful Vercel **Production** deployments
  only. Preview deployments skip the job. A manual run from the Actions tab is a
  dry run unless **submit** is checked.

**Verify the site in Bing Webmaster Tools** (manual, one-time, requires the
account owner):

1. Sign in at [bing.com/webmasters](https://www.bing.com/webmasters) and choose
   **Add a site** → enter `https://www.rezume.so`.
2. Pick a verification method. Either works:
   - **Import from Google Search Console**, once GSC is verified (fastest).
   - **CNAME (DNS):** add the CNAME record Bing shows in the Vercel DNS
     settings for `rezume.so`, wait a few minutes, then click **Verify**.
3. In **Sitemaps**, submit `https://www.rezume.so/sitemap.xml`.
4. After the next production deploy, check **IndexNow** in Bing Webmaster Tools
   (and the workflow log in GitHub Actions) to confirm the submitted URLs.

### Analytics & conversion tracking

Uses [Vercel Analytics](https://vercel.com/docs/analytics) (already wired via
`<Analytics />` in the root layout). The Vercel dashboard shows **page views per
path**, so per-guide traffic is available out of the box (filter by
`/guides/...`).

The guide → signup funnel is tracked with two custom events
(`@vercel/analytics` `track()`):

| Event | Fired when | Properties |
|---|---|---|
| `guide_cta_click` | A guide/hub "Create your resume link" CTA is clicked | `source` (guide slug or `guides-hub`) |
| `resume_link_created` | A slug is successfully claimed (the resume link is created) | `source` (`guide` \| `direct`), `guide` (referring slug, when attributed) |

Attribution survives the Google OAuth round-trip via a short-lived `rz_ref`
cookie set on CTA click and read at creation (`src/lib/analytics.ts`). In the
Vercel Analytics **Events** view you can therefore report, per guide, both CTA
clicks and the resume links they converted into.

### Resume-page footer CTA (viral loop)

Public hosted resume pages render a slim footer below the viewer, "Get your own
free resume link →", linking to `/signup?ref=resume-footer` (recorded as
`User.signupRef`; clicks also fire `guide_cta_click` with
`source: "resume-footer"`). It's gated by the user's `plan`: shown on `free`
(default), hidden for paid plans. See `src/lib/plan.ts` (`showsAttribution` /
`PAID_PLANS`) and `src/components/resume-footer-cta.tsx`.

## License

MIT
