import type { Metadata, Viewport } from "next";
import { Inter, Caudex, Figtree, Noto_Sans_Ethiopic, Noto_Serif_Ethiopic } from "next/font/google";
import { Header } from "@/components/header";
import { Footer } from "@/components/footer";
import { NextPage } from "@/components/next-page";
import { SmoothScroll } from "@/components/smooth-scroll";
import { PageTransition } from "@/components/page-transition";
import { CursorWake } from "@/components/cursor-wake";
import { site, solutions } from "@/lib/site";
import { langBootScript } from "@/lib/i18n";

// headings wait for their letter rise (globals.css [data-rise-js]); not under reduced motion
const riseBootScript = `if(!matchMedia("(prefers-reduced-motion: reduce)").matches)document.documentElement.setAttribute("data-rise-js","")`;
// a reload skips the home splash (preloader.tsx); set before paint so it never flashes
const reloadBootScript = `try{if(performance.getEntriesByType("navigation")[0].type==="reload")document.documentElement.setAttribute("data-reload","")}catch(e){}`;
import "./globals.css";

const inter = Inter({ variable: "--font-inter", subsets: ["latin"], display: "swap" });
const caudex = Caudex({ variable: "--font-caudex", weight: ["400", "700"], subsets: ["latin"], display: "swap" });
// the CTA word pills only (uilora.com's face): not preloaded, the pills start well after load
const figtree = Figtree({ variable: "--font-figtree", subsets: ["latin"], display: "swap", preload: false });
// Ethiopic (Ge'ez) script support for the Amharic UI — variable fonts, so no weight needed.
// Chained after Inter/Caudex in globals.css so Latin brand text keeps its original face.
const notoEthiopic = Noto_Sans_Ethiopic({ variable: "--font-noto-ethiopic", subsets: ["ethiopic"], display: "swap" });
const notoSerifEthiopic = Noto_Serif_Ethiopic({
  variable: "--font-noto-serif-ethiopic",
  subsets: ["ethiopic"],
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: { default: site.title, template: `%s | ${site.name}` },
  description: site.description,
  keywords: [...site.keywords],
  applicationName: site.name,
  authors: [{ name: site.name, url: site.url }],
  creator: site.name,
  publisher: site.name,
  category: "technology",
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    url: "/",
    siteName: site.name,
    title: site.title,
    description: site.description,
    locale: site.locale,
  },
  twitter: {
    card: "summary_large_image",
    title: site.title,
    description: site.description,
  },
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1, "max-video-preview": -1 },
  },
  formatDetection: { telephone: true, email: true },
};

export const viewport: Viewport = {
  themeColor: site.colors.paper,
  colorScheme: "light",
};

const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": `${site.url}/#organization`,
      name: site.name,
      alternateName: site.shortName,
      url: site.url,
      logo: `${site.url}/logo.svg`,
      email: site.email,
      telephone: site.phone,
      description: site.description,
      address: { "@type": "PostalAddress", addressCountry: site.country },
      contactPoint: {
        "@type": "ContactPoint",
        contactType: "sales",
        email: site.email,
        telephone: site.phone,
        areaServed: site.country,
        availableLanguage: ["English", "Amharic"],
      },
      slogan: "Customer first. Manual to digital.",
      knowsAbout: ["Digital transformation", "Custom business software", ...solutions.map((m) => m.name.en)],
      makesOffer: solutions.map((m) => ({
        "@type": "Offer",
        itemOffered: { "@type": "Service", name: m.name.en, description: m.body.en, areaServed: site.country },
      })),
    },
    {
      "@type": "WebSite",
      "@id": `${site.url}/#website`,
      url: site.url,
      name: site.name,
      description: site.description,
      publisher: { "@id": `${site.url}/#organization` },
      inLanguage: "en",
    },
  ],
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="en"
      data-lang="en"
      suppressHydrationWarning
      className={`${inter.variable} ${caudex.variable} ${figtree.variable} ${notoEthiopic.variable} ${notoSerifEthiopic.variable}`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: langBootScript }} />
        <script dangerouslySetInnerHTML={{ __html: riseBootScript }} />
        <script dangerouslySetInnerHTML={{ __html: reloadBootScript }} />
      </head>
      <body className="font-sans leading-relaxed">
        <SmoothScroll />
        <Header />
        {children}
        <Footer />
        <NextPage />
        <PageTransition />
        <CursorWake />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
        />
      </body>
    </html>
  );
}
