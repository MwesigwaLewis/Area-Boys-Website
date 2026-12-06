# The Area Boys

The Area Boys is a Next.js website for the band's music, events, memories, news,
and member area. It uses Upstash Redis for application data and Vercel Blob for
uploaded media.

## Requirements

- Node.js `>=20.9.0 <27` and npm `>=10` (see `package.json`)
- An Upstash Redis database with REST credentials
- A Vercel Blob store with a read/write token

## Local setup

1. Install dependencies:

   ```bash
   npm ci
   ```

2. Copy `.env.example` to `.env.local` and fill in the required service
   credentials. Generate strong, independent values for `AUTH_SECRET` and
   `NEXTAUTH_SECRET`; do not commit `.env.local`.

3. Configure the admin sign-in. Set `ADMIN_PASSWORD` and at least one of
   `ADMIN_USERNAME` or `ADMIN_EMAIL` to create an environment-backed admin
   login. This account does not need a Redis user record. If these variables
   are not set, sign-in requires an existing user account in Redis. There is no
   public sign-up flow.

4. Start the development server:

   ```bash
   npm run dev
   ```

   Open `http://localhost:3000`.

## Checks and end-to-end tests

Run the TypeScript check and linter with:

```bash
npm run type-check
npm run lint
```

The browser tests use Playwright and run against a local app server. Start the
app in one terminal, then in another install Chromium (once) and run the suite:

```bash
npx playwright install chromium
npm run test:e2e
```

Set `E2E_BASE_URL` to use a different local test server. Do not point these
tests at production: the suite performs public reads and submits one
nonexistent-username sign-in attempt.

For a production build and local production server:

```bash
npm run build
npm start
```

## Data and caching

Public content queries are cached on the server and revalidated when content is
updated. This reduces repeated Redis reads, but it does not create an offline
copy of the site on a visitor's device; a full page request still needs the
server. The first-visit boot animation runs while the page is loading and is
skipped after the browser stores its first-visit cookie.

The mock Redis and Blob services in `scripts/` are local development tools.
`scripts/seed.ts` only accepts a loopback Redis URL and requires
`ALLOW_TEST_SEED=true`; never point it at a shared or production database.

## Admin content

After signing in as an admin, open **Content → Story** to edit the public
story heading and introduction, publish status, and timeline entries. Entries
support dates, locations, descriptions, visibility, and uploaded photographs.
Story changes revalidate the cached public content.

The dashboard also links to the homepage Hero editor, Navigation editor, and
Guestbook moderation. Navigation can create the default main and footer menus,
then manage their labels, links, visibility, and ordering. Guestbook moderation
can approve or hide messages, remove entries, and post public replies. Feature
Toggles offer Enabled, Hidden, and Disabled states; Hidden and Disabled both
currently make a feature unavailable to public visitors.

When editing a memory, drag the photo in the framing preview to position it
within homepage and gallery frames. Keyboard users can focus the preview and
use the arrow keys to nudge the image or Home to reset it. Members can upload
memories from their dashboard; uploads are published immediately by default.
Admins can revoke permission in a member's editor, or manage accounts without
a linked profile from the members page.

## Deployment

The repository includes Docker configuration and a Docker guide in
[`DOCKER.md`](./DOCKER.md). Production requires valid Redis, Blob, NextAuth,
and admin credentials, plus the correct public site URL and HTTPS setup.
