# Cojauny Studio

Cojauny Studio is the software engineering, web development and consulting site in the [Cojauny](https://cojauny.com) ecosystem. The public address is [studio.cojauny.com](https://studio.cojauny.com). The site uses the Next.js App Router, React, TypeScript, Tailwind CSS and `next-intl`. See [package.json](package.json) and [package-lock.json](package-lock.json) for the current toolchain.

## Local development

Use Node.js 22.13.0 or later within the 22.x release line, with npm. This satisfies the locked build, lint and accessibility tooling.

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
| Contact page and form copy | `contact` in the [message catalogs](messages), used by the [contact page](src/app/%5Blocale%5D/contact/page.tsx) and [form](src/components/contact/ContactForm.tsx) |
| Contact email translations | [Email templates](src/lib/email/templates.ts) |
| Privacy and cookie policy translations | `legal.privacy` and `legal.cookies` in the [message catalogs](messages), rendered by the [privacy page](src/app/%5Blocale%5D/legal/privacy/page.tsx) and [cookie policy](src/app/%5Blocale%5D/legal/cookies/page.tsx) |
| Canonical URLs and language alternates | [Shared SEO helper](src/lib/seo.ts) and [sitemap](src/app/sitemap.ts) |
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

The [contact form](src/components/contact/ContactForm.tsx) enables submission after React hydrates. It sends JSON to `POST /api/contact` and associates translated validation messages with the fields they describe.

Use `npm run dev` for local contact API checks with authorized test credentials. The [contact route](src/app/api/contact/route.ts) allows local origins on ports 3000–3002 in development. In production mode, the route rejects a supplied `Origin` outside the Studio allowlist. A valid enquiry that reaches Resend returns HTTP `502` if the provider rejects the primary email to Studio. For that flow, API success confirms provider acceptance of the primary send. Delivery to either inbox needs its own evidence.

### Contact acceptance evidence

Evidence from the deployed environment is pending. For an authorized check, record the following.

1. **Environment and revision.** Identify the approved test environment and exact deployed commit. Record the [health endpoint](src/app/api/health/route.ts) commit when available, or use the deployment record.
2. **Integrations and retention.** Record whether Resend mail and contact segmentation, Turnstile, [Upstash rate limiting](src/lib/ratelimit.ts), and [Vercel Web Analytics](src/components/ConsentAnalytics.tsx) are enabled. Verify the data each active integration retains and for how long against its settings and applicable provider policy.
3. **Inbox delivery.** Use a synthetic enquiry and a controlled test sender in the authorized environment. Verify receipt of the enquiry in the Studio inbox and of the confirmation in the test sender's inbox. Record the test timestamps and redacted delivery references.
4. **Response time.** Use operational records of enquiry receipt and the first human reply to assess the [published 48-hour response window](messages/en.json). Measure that window through the team's reply, with the automated confirmation recorded separately.

## Local verification

Run `npm run docs:check` after a documentation edit. The [local verifier](scripts/check-docs.mjs) uses Node.js built-ins and can also run before `npm ci`. It checks the README's inline local file paths and npm script names, the locked Node.js 22.x minimum against the README and CI, and the `workflow_dispatch` trigger in versioned workflows. Use browser tests and the acceptance steps above for behavior and deployment evidence.

Run lint, type checking and consent unit tests independently. Use the build command to produce a local production build.

```powershell
npm run lint
npx tsc --noEmit
npm run test:consent
npm run build
```

Install the browser once with `npx playwright install chromium`, then run `npm run test:e2e`. Run `npm run test:e2e:ui` for Playwright's interactive view. The [Playwright configuration](playwright.config.ts) defines desktop Chromium and an emulated Pixel 7. With `PLAYWRIGHT_BASE_URL` unset, Playwright uses `http://localhost:3000` by default, reusing an existing server in local runs or building and starting one when needed. Set `PLAYWRIGHT_BASE_URL` to use a server you started separately. For example, with the local production preview already running on port 3002:

```powershell
$env:PLAYWRIGHT_BASE_URL = 'http://localhost:3002'
npm run test:e2e
```

- [Smoke checks](tests/e2e/smoke.spec.ts) cover the four localized homepages, key English routes, the 404 page and the health endpoint. The sitemap test checks that URLs omit `/en` prefixes, verifies the canonical English home URL and checks the four localized contact URLs against the pages' canonical tags. It also checks the sitemap's language alternates for the contact entries.
- [Axe checks](tests/e2e/a11y.spec.ts) scan selected English pages and report critical and serious violations.
- [Studio browser checks](tests/e2e/studio.spec.ts) exercise keyboard navigation, language switching, small viewports, reduced motion and analytics consent. For contact checks on a local preview, the suite uses synthetic data and intercepts the API. It covers disabled submission with JavaScript off, accessible Spanish field errors, and a simulated `503` followed by a `200` to check retained input and retry. The fixture verifies the browser flow. The handler's Resend rejection path and real mail delivery each require separate evidence.

To generate a local bundle report with the configured analyzer, run `npm run analyze -- --webpack`.

## Deployments and health

The checked-in [Vercel configuration](vercel.json) disables Git-triggered deployments. The repository's [GitHub execution policy](AGENTS.md) keeps Actions disabled and requires authorization for each hosted execution. The retained [manual CI workflow](.github/workflows/ci.yml) uses the same Node.js 22.x range as local development.

To check the liveness of a local preview, run:

```powershell
curl.exe http://localhost:3002/api/health
```

A running server returns `200 OK` with `"status":"ok"`, the service name and a timestamp. The commit and region fields are populated when the corresponding Vercel variables are present.

## Project history

- [Studio visual identity review](docs/evidence/studio-identity-local-20261116.json) and [original brand restoration review](docs/evidence/studio-original-brand-local-20261116.json) record the local checks from 16 November 2026.
- [Manual workflow migration](tareas/tarea-011-github-manual-only.md) records the October 2026 change and its delivery checks.
