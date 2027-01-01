import type { Metadata } from "next";
import {
  Cormorant_Garamond,
  DM_Sans,
  Fraunces,
  Inter,
  Lora,
  Merriweather,
  Nunito_Sans,
  Playfair_Display,
  Source_Sans_3,
  Work_Sans,
} from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import { WelcomeIntro } from "@/components/WelcomeIntro";
import { MimoMount } from "@/components/mimo/MimoMount";
import { APPEARANCE_BOOT_SCRIPT } from "@/lib/themes";
import "./globals.css";
import "./after-hours.css";
import "./mimo.css";

const fraunces = Fraunces({
  subsets: ["latin"],
  variable: "--font-fraunces",
  display: "swap",
  axes: ["SOFT", "WONK", "opsz"],
});
const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
const playfair = Playfair_Display({ subsets: ["latin"], variable: "--font-playfair", display: "swap" });
const sourceSans = Source_Sans_3({ subsets: ["latin"], variable: "--font-source-sans", display: "swap" });
const lora = Lora({ subsets: ["latin"], variable: "--font-lora", display: "swap" });
const dmSans = DM_Sans({ subsets: ["latin"], variable: "--font-dm-sans", display: "swap" });
const cormorant = Cormorant_Garamond({ subsets: ["latin"], weight: ["400", "500", "600", "700"], variable: "--font-cormorant", display: "swap" });
const nunito = Nunito_Sans({ subsets: ["latin"], variable: "--font-nunito", display: "swap" });
const merriweather = Merriweather({ subsets: ["latin"], weight: ["400", "700"], variable: "--font-merriweather", display: "swap" });
const workSans = Work_Sans({ subsets: ["latin"], variable: "--font-work-sans", display: "swap" });

const fontVars = [
  fraunces.variable,
  inter.variable,
  playfair.variable,
  sourceSans.variable,
  lora.variable,
  dmSans.variable,
  cormorant.variable,
  nunito.variable,
  merriweather.variable,
  workSans.variable,
].join(" ");

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"),
  title: {
    default: "BookVerse — a beautiful home for stories and readers",
    template: "%s · BookVerse",
  },
  description:
    "Discover books, read free samples, publish your manuscript, join reading rooms, hire book professionals and grow your author business. Open to writers and readers everywhere.",
  openGraph: {
    title: "BookVerse — a beautiful home for stories and readers",
    description: "Books, publishing, reading rooms and a creative studio. Stories without borders.",
    type: "website",
  },
  icons: {
    icon: [{ url: "/favicon.svg", type: "image/svg+xml" }],
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={fontVars} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: APPEARANCE_BOOT_SCRIPT }} />
      </head>
      <body>
        <MimoMount>
          <WelcomeIntro />
          {children}
        </MimoMount>
        <Analytics />
      </body>
    </html>
  );
}
