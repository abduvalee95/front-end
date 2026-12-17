# Develop phone registration and login

The blocking `Develop auth` workflow runs on pushes and pull requests to
`develop`. It builds the API from the backend develop branch and migrates a
disposable PostgreSQL database. Chromium submits both forms and checks dashboard
requests, reload, token rotation and sign-out. The job needs no production secrets.

To reproduce it, use a new local PostgreSQL database named `bilim_dev`. Set
`DATABASE_URL` in the backend to its loopback URL without query parameters.
Export that URL explicitly for `npx prisma migrate deploy` since Prisma CLI
may otherwise load the default .env. Use separate development-only JWT keys.
Set these values in both apps' ignored .env.development.local files.

- Set `LOCAL_TEST_REGISTRATION=true` and `ACCOUNT_EMAIL_ENABLED=false`.
- Share a random `AUTH_BFF_SECRET` and a separate random `JWT_ACCESS_SECRET`
  between the apps. Use at least 32 random bytes per key.
- Set `AUTH_APP_URL=http://localhost:3000` and frontend `API_URL=http://localhost:3001`.
- Start Nest in development mode on port 3001 and run `npm run dev` here.
- Install Chromium with `npx playwright install chromium` and run
  `node scripts/auth-journey.mjs`. Each run adds one test organization.

The protected Vercel preview is a separate manual smoke test. Run
`node scripts/auth-journey.mjs --preview` with a short-lived `PREVIEW_COOKIE`
from a trusted Vercel session for the develop branch domain. Do not store it
in the repository. This mode creates a persistent test center on preview.
