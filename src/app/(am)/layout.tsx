import { SiteShell, rootMetadata, rootViewport } from "@/components/site-shell";
import "../globals.css";

// Amharic root layout. Each language has its own root layout so <html lang> is correct
// in the static export; switching language is a full page load.
export const metadata = rootMetadata("am");
export const viewport = rootViewport;

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <SiteShell lang="am">{children}</SiteShell>;
}
