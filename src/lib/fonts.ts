import { Inter, Caudex, Noto_Sans_Ethiopic, Noto_Serif_Ethiopic } from "next/font/google";

export const inter = Inter({ variable: "--font-inter", subsets: ["latin"], display: "swap" });
export const caudex = Caudex({ variable: "--font-caudex", weight: ["400", "700"], subsets: ["latin"], display: "swap" });

// Ethiopic fallbacks for Amharic text. They sit after the Latin fonts in the stacks (globals.css),
// and the browser only downloads them on pages that actually contain Ethiopic characters.
export const ethiopicSans = Noto_Sans_Ethiopic({
  variable: "--font-ethiopic-sans",
  subsets: ["ethiopic"],
  display: "swap",
});
export const ethiopicSerif = Noto_Serif_Ethiopic({
  variable: "--font-ethiopic-serif",
  subsets: ["ethiopic"],
  display: "swap",
});

export const fontVariables = [inter, caudex, ethiopicSans, ethiopicSerif].map((f) => f.variable).join(" ");
