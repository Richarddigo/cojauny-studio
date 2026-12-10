import { test, expect } from "@playwright/test";
import en from "../../messages/en.json";
import es from "../../messages/es.json";
import de from "../../messages/de.json";
import fr from "../../messages/fr.json";
const messages = { en, es, de, fr };

const locales = ["en", "es", "de", "fr"] as const;

test.describe("smoke — locale home", () => {
    for (const locale of locales) {
        test(`renders /${locale} with H1 and CTA`, async ({ page }) => {
            const response = await page.goto(`/${locale}`);
            expect(response?.status()).toBeLessThan(400);

            await expect(page.locator("h1")).toBeVisible();
            await expect(
                page.getByRole("navigation", {
                    name: messages[locale].nav.main_nav,
                }),
            ).toBeVisible();
            // hreflang alternates injected
            const alt = page.locator(
                'link[rel="alternate"][hreflang="x-default"]',
            );
            await expect(alt).toHaveCount(1);
        });
    }

    test("root / serves the default locale without a redirect loop", async ({
        page,
    }) => {
        const response = await page.goto("/");
        expect(new URL(response!.url()).pathname).toBe("/");
        await expect(page.locator("html")).toHaveAttribute("lang", "en");
        await expect(page.locator("h1")).toBeVisible();
    });
});

test.describe("smoke — main routes (en)", () => {
    const routes = ["/en/services", "/en/projects", "/en/contact"];
    for (const route of routes) {
        test(`GET ${route} returns 2xx and has h1`, async ({ page }) => {
            const response = await page.goto(route);
            expect(response?.status()).toBeLessThan(400);
            await expect(page.locator("h1")).toBeVisible();
        });
    }
});

test("404 page renders", async ({ page }) => {
    const response = await page.goto("/en/this-route-does-not-exist");
    expect(response?.status()).toBe(404);
});

test("/api/health returns 200 + ok", async ({ request }) => {
    const res = await request.get("/api/health");
    expect(res.status()).toBe(200);
    const body = await res.json();
    expect(body.status).toBe("ok");
});

test("sitemap URLs and language alternates use the page canonicals", async ({
    page,
    request,
}) => {
    const sitemap = await request.get("/sitemap.xml");
    expect(sitemap.status()).toBe(200);
    expect(sitemap.headers()["content-type"]).toContain("xml");
    const xml = await sitemap.text();
    expect(xml).not.toMatch(/https:\/\/studio\.cojauny\.com\/en(?:\/|[<"])/);

    const origin = "https://studio.cojauny.com";
    const contacts = {
        en: `${origin}/contact`,
        es: `${origin}/es/contact`,
        de: `${origin}/de/contact`,
        fr: `${origin}/fr/contact`,
        "x-default": `${origin}/contact`,
    };
    const entries = await page.evaluate((source) => {
        const document = new DOMParser().parseFromString(source, "text/xml");
        return Array.from(document.getElementsByTagNameNS("*", "url"), (entry) => ({
            canonical: entry.getElementsByTagNameNS("*", "loc")[0]?.textContent,
            alternates: Object.fromEntries(Array.from(
                entry.getElementsByTagNameNS("http://www.w3.org/1999/xhtml", "link"),
                (link) => [link.getAttribute("hreflang"), link.getAttribute("href")],
            )),
        }));
    }, xml);

    expect(entries.find((entry) => entry.canonical === origin)?.alternates.en).toBe(origin);

    for (const locale of locales) {
        const canonical = contacts[locale];
        const entry = entries.find((candidate) => candidate.canonical === canonical);
        expect(entry?.alternates).toEqual(contacts);

        const response = await request.get(new URL(canonical).pathname, { maxRedirects: 0 });
        expect(response.status()).toBe(200);
        const html = await response.text();
        const canonicalTag = await page.evaluate((source) => new DOMParser()
            .parseFromString(source, "text/html")
            .querySelector('link[rel="canonical"]')?.getAttribute("href"), html);
        expect(canonicalTag).toBe(canonical);
    }
});
