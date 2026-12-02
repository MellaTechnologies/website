import { PortfolioPage, portfolioMetadata } from "@/components/pages/portfolio";

export const metadata = portfolioMetadata("en");

export default function Portfolio() {
  return <PortfolioPage lang="en" />;
}
