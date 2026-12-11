import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import {
    LegalLayout,
    H2,
    P,
    MailLink,
    ExternalLink,
} from "@/components/legal/LegalLayout";
import { buildAlternates } from "@/lib/seo";

export const dynamic = "force-static";
export const dynamicParams = false;

export async function generateMetadata({
    params,
}: {
    params: Promise<{ locale: string }>;
}): Promise<Metadata> {
    const { locale } = await params;
    const t = await getTranslations({ locale, namespace: "legal" });
    return {
        title: t("privacy.title"),
        alternates: buildAlternates(locale, "/legal/privacy"),
    };
}

export default async function PrivacyPage({
    params,
}: {
    params: Promise<{ locale: string }>;
}) {
    const { locale } = await params;
    setRequestLocale(locale);
    const t = await getTranslations({ locale, namespace: "legal" });

    return (
        <LegalLayout
            title={t("privacy.title")}
            subtitle={t("privacy.subtitle")}
            backLabel={t("back")}
            sectionLabel={t("privacy.legal_label")}
        >
            <H2>{t("privacy.controller_heading")}</H2>
            <P>
                {t("privacy.controller_body")}
                <br />
                Cojauny Studio - Richard Díaz González —{" "}
                <MailLink email="studio@cojauny.com" />
            </P>

            <H2>{t("privacy.data_heading")}</H2>
            <P>{t("privacy.contact_facts")}</P>
            <P>{t("privacy.analytics_facts")}</P>
            <P>{t("privacy.log_facts")}</P>

            <H2>{t("privacy.cookies_heading")}</H2>
            <P>{t("privacy.preference_facts")}</P>

            <H2>{t("privacy.providers_heading")}</H2>
            <P>
                {t("privacy.vercel_facts")}{" "}
                <ExternalLink href="https://vercel.com/legal/privacy-policy">
                    {t("privacy.vercel_link")}
                </ExternalLink>
            </P>
            <P>
                {t("privacy.resend_facts")}{" "}
                <ExternalLink href="https://resend.com/legal/privacy-policy">
                    {t("privacy.resend_link")}
                </ExternalLink>
            </P>
            <P>{t("privacy.upstash_facts")}</P>
            <P>{t("privacy.turnstile_facts")}</P>

            <H2>{t("privacy.rights_heading")}</H2>
            <P>
                {t("privacy.rights_body")}{" "}
                <MailLink email="studio@cojauny.com" />.
            </P>

            <H2>{t("privacy.retention_heading")}</H2>
            <P>{t("privacy.retention_body")}</P>

            <H2>{t("privacy.privacy_contact_heading")}</H2>
            <P>
                <MailLink email="studio@cojauny.com" />
            </P>

            <P>
                <span className="text-faint text-xs">
                    {t("last_updated", { date: "2026-12-11" })}
                </span>
            </P>
        </LegalLayout>
    );
}
