import type { Metadata, Viewport } from "next";
import { Header } from "@/components/header";
import { Footer } from "@/components/footer";
import { SmoothScroll } from "@/components/smooth-scroll";
import { fontVariables } from "@/lib/fonts";
import { getDictionary } from "@/lib/dictionaries";
import { localizePath, pageAlternates, type Lang } from "@/lib/i18n";
import { site } from "@/lib/site";

/** Site-wide metadata for one language; each root layout exports this. */
export function rootMetadata(lang: Lang): Metadata {
  const t = getDictionary(lang);
  return {
    metadataBase: new URL(site.url),
    title: { default: t.meta.title, template: `%s | ${t.brand}` },
    description: t.meta.description,
    keywords: [...site.keywords],
    applicationName: site.name,
    authors: [{ name: site.name, url: site.url }],
    creator: site.name,
    publisher: site.name,
    category: "technology",
    alternates: pageAlternates(lang, "/"),
    openGraph: {
      type: "website",
      url: localizePath(lang, "/"),
      siteName: t.brand,
      title: t.meta.title,
      description: t.meta.description,
      locale: t.ogLocale,
      alternateLocale: lang === "en" ? ["am_ET"] : ["en_US"],
    },
    twitter: {
      card: "summary_large_image",
      title: t.meta.title,
      description: t.meta.description,
    },
    robots: {
      index: true,
      follow: true,
      googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1, "max-video-preview": -1 },
    },
    formatDetection: { telephone: true, email: true },
  };
}

export const rootViewport: Viewport = {
  themeColor: site.colors.paper,
  colorScheme: "light",
};

function jsonLd(lang: Lang) {
  const t = getDictionary(lang);
  const url = `${site.url}${localizePath(lang, "/")}`.replace(/\/$/, "");
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": `${site.url}/#organization`,
        name: site.name,
        alternateName: [site.shortName, "መላ ቴክኖሎጂስ"],
        url: site.url,
        logo: `${site.url}/logo.svg`,
        email: site.email,
        telephone: site.phone,
        description: t.meta.description,
        address: { "@type": "PostalAddress", addressCountry: site.country },
        contactPoint: {
          "@type": "ContactPoint",
          contactType: "sales",
          email: site.email,
          telephone: site.phone,
          areaServed: site.country,
          availableLanguage: ["English", "Amharic"],
        },
        slogan: t.footer.tagline,
        knowsAbout: ["Digital transformation", "Custom business software", ...t.solutions.map((m) => m.name)],
        makesOffer: t.solutions.map((m) => ({
          "@type": "Offer",
          itemOffered: { "@type": "Service", name: m.name, description: m.body, areaServed: site.country },
        })),
      },
      {
        "@type": "WebSite",
        "@id": `${url}/#website`,
        url,
        name: t.brand,
        description: t.meta.description,
        publisher: { "@id": `${site.url}/#organization` },
        inLanguage: lang,
      },
    ],
  };
}

/** <html>/<body> chrome shared by the English and Amharic root layouts. */
export function SiteShell({ lang, children }: { lang: Lang; children: React.ReactNode }) {
  return (
    <html lang={lang} className={fontVariables}>
      <body className="font-sans leading-relaxed">
        <SmoothScroll />
        <Header lang={lang} />
        {children}
        <Footer lang={lang} />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd(lang)).replace(/</g, "\\u003c") }}
        />
      </body>
    </html>
  );
}
