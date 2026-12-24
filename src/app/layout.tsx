import type { Metadata } from "next";
import { connection } from "next/server";
import { Inter, Orbitron } from "next/font/google";
import { ChatWidget } from "@/components/features/ChatWidget";
import { Footer } from "@/components/ui/Footer";
import { SecurityFloaters } from "@/components/ui/SecurityFloaters";
import { HideOnAdmin } from "@/components/ui/HideOnAdmin";
import { Navbar } from "@/components/ui/Navbar";
import { HOME_DESCRIPTION, HOME_TITLE, homeMetadata } from "@/lib/page-metadata";
import { getSiteUrl } from "@/lib/site-config";
import "./globals.css";






const orbitron = Orbitron({ variable: "--font-orbitron", subsets: ["latin"] });
const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });

export const metadata: Metadata = {
  metadataBase: new URL(getSiteUrl()),
  title: { default: HOME_TITLE, template: "%s | ShieldSpark" },
  description: HOME_DESCRIPTION,
  alternates: { canonical: "./" },
  ...homeMetadata(),
};

/** Every page renders per request so Next.js can put this request's CSP nonce on its scripts (src/proxy.ts). */
export default async function RootLayout({ children }: { children: React.ReactNode }) {
  await connection();
  return (
    <html lang="en" className={`${orbitron.variable} ${inter.variable}`}>
      <body className="flex min-h-dvh flex-col antialiased">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-full focus:bg-primary focus:px-4 focus:py-2 focus:text-background"
        >
          Skip to content
        </a>
        <HideOnAdmin>
          <SecurityFloaters />
          <Navbar />
        </HideOnAdmin>
        <div id="main-content" className="flex flex-1 flex-col">
          {children}
        </div>
        <HideOnAdmin>
          <Footer />
          <ChatWidget />
        </HideOnAdmin>
      </body>
    </html>
  );
}
