# Cojauny Studio

Cojauny Studio is the software engineering, web development and consulting site in the [Cojauny](https://cojauny.com) ecosystem. The public address is [studio.cojauny.com](https://studio.cojauny.com). The site uses the Next.js App Router, React, TypeScript, Tailwind CSS and `next-intl`. See [package.json](package.json) and [package-lock.json](package-lock.json) for the current toolchain.

## Local development

Use the latest Node.js 22 LTS patch (at least 22.13) and npm. This satisfies the locked build, lint and accessibility tooling.

```powershell
npm ci
npm run dev
```

Open <http://localhost:3000>. You can browse the pages without configuring email or analytics. For an optimized local preview, run `npm run build`, then `npm run start -- --hostname localhost --port 3002` and open <http://localhost:3002>. Use the same hostname in both places. Mixing `localhost` and `127.0.0.1` can cause redirects during local previews.

## Locales and source layout

English is the default and has no URL prefix. Spanish, German and French use `/es`, `/de` and `/fr`. The same rule applies to subpages, such as `/services` and `/fr/services`. Automatic locale detection is disabled. See the [routing configuration](src/i18n/routing.ts).

| Area | Where to make changes |
| --- | --- |
| Home, services, projects, about, contact and legal pages | [Localized routes](src/app/%5Blocale%5D) |
| Interface translations | [Message catalogs](messages) and [locale configuration](src/locales/config.ts) |
| Navigation, forms and reusable sections | [Components](src/components) |
| Global styles and visual design tokens | [Global stylesheet](src/app/globals.css) |
| Contact submission and liveness | [Contact route](src/app/api/contact/route.ts) and [health route](src/app/api/health/route.ts) |

## Contact configuration

Use `.env.local` for settings on your machine. Configure each deployed environment separately. Keep service secrets in the environment.

| Variable | When it is used |
| --- | --- |
| `RESEND_API_KEY` | Required for actual email delivery. |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY` and `TURNSTILE_SECRET_KEY` | Set both to enable the Turnstile widget and server verification. The site key is public. |
| `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` | Optional pair for distributed rate limiting. The route uses an in-memory limiter otherwise. |
| `RESEND_SEGMENT_STUDIO` | Optional Resend segment for contact submissions. |

The [contact form](src/components/contact/ContactForm.tsx) submits to `POST /api/contact`. For local form checks, the Playwright Studio suite intercepts submissions and exercises validation, an error response and a successful retry without sending email.

## Local verification

Run lint, type checking and consent unit tests independently. Use the build command to produce a local production build.

```powershell
npm run lint
npx tsc --noEmit
npm run test:consent
npm run build
```

Install the browser once with `npx playwright install chromium`, then run `npm run test:e2e`. Run `npm run test:e2e:ui` for Playwright's interactive view. The [Playwright configuration](playwright.config.ts) defines desktop Chromium and an emulated Pixel 7. It starts a production build and server at `http://localhost:3000` unless `PLAYWRIGHT_BASE_URL` points to an existing server. For example, with the local production preview already running on port 3002:

```powershell
$env:PLAYWRIGHT_BASE_URL = 'http://localhost:3002'
npm run test:e2e
```

- [Smoke checks](tests/e2e/smoke.spec.ts) cover the four localized homepages, key English routes, the 404 page and the health endpoint.
- [Axe checks](tests/e2e/a11y.spec.ts) scan selected English pages and report critical and serious violations.
- [Studio browser checks](tests/e2e/studio.spec.ts) exercise keyboard navigation, language switching, small viewports, reduced motion, analytics consent and the intercepted contact flow.

To inspect bundle sizes locally, use `npm run analyze`.

## Deployments and health

[Vercel configuration](vercel.json) disables Git-triggered deployments. The repository's [GitHub execution policy](AGENTS.md) governs permission for hosted workflows, and [the CI workflow](.github/workflows/ci.yml) is configured for manual dispatch.

To check the liveness of a local preview, run:

```powershell
curl.exe http://localhost:3002/api/health
```

A running server returns `200 OK` with `"status":"ok"`. The endpoint reports that the site server is responding.

## Project history

- [Studio visual identity review](docs/evidence/studio-identity-local-20261116.json) and [original brand restoration review](docs/evidence/studio-original-brand-local-20261116.json) record the local checks from 16 November 2026.
- [Manual workflow migration](tareas/tarea-011-github-manual-only.md) records the October 2026 change and its delivery checks.
