import type { MetadataRoute } from "next";
import { site } from "@/lib/site";
import { locales, localizePath } from "@/lib/i18n";

export const dynamic = "force-static";

const paths = ["/", "/about", "/services", "/portfolio", "/contact"];

export default function sitemap(): MetadataRoute.Sitemap {
  return paths.flatMap((path) =>
    locales.map((lang) => ({
      url: `${site.url}${localizePath(lang, path)}`,
      lastModified: new Date(),
      changeFrequency: "monthly" as const,
      priority: path === "/" ? 1 : 0.8,
      alternates: {
        languages: Object.fromEntries(locales.map((l) => [l, `${site.url}${localizePath(l, path)}`])),
      },
    })),
  );
}
