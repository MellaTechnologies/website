import type { Metadata } from "next";
import { SiteShell, rootViewport } from "@/components/site-shell";
import { MoveButton } from "@/components/move-button";
import { container, heroSky, SkyArt } from "@/components/ui";
import { site } from "@/lib/site";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: `Page not found | ${site.name}`,
  robots: { index: false },
};
export const viewport = rootViewport;

/** 404 for unmatched URLs in either language — shown in both, since we can't tell which the visitor wanted. */
export default function GlobalNotFound() {
  return (
    <SiteShell lang="en">
      <main>
        <section className={`relative flex min-h-[80vh] items-center overflow-hidden ${heroSky} pt-32 pb-20`}>
          <SkyArt priority />
          <div className={`${container} relative max-w-3xl`}>
            <p className="mb-4 font-display text-6xl text-accent/40">404</p>
            <h1 className="font-display text-[clamp(34px,5vw,52px)] leading-tight">This page could not be found</h1>
            <p lang="am" className="mt-2 font-display text-[clamp(24px,3.4vw,34px)] leading-snug text-muted">
              የፈለጉት ገጽ አልተገኘም
            </p>
            <div className="mt-9 flex flex-wrap gap-3">
              <MoveButton href="/" variant="primary">
                Go to the home page
              </MoveButton>
              <MoveButton href="/am">
                <span lang="am">ወደ መነሻ ገጽ ይሂዱ</span>
              </MoveButton>
            </div>
          </div>
        </section>
      </main>
    </SiteShell>
  );
}
