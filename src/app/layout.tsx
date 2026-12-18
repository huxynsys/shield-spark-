import type { Metadata } from "next";
import { Inter, Orbitron } from "next/font/google";
import { ChatWidget } from "@/components/features/ChatWidget";
import { Footer } from "@/components/ui/Footer";
import { HideOnAdmin } from "@/components/ui/HideOnAdmin";
import { Navbar } from "@/components/ui/Navbar";
import { HOME_DESCRIPTION, HOME_TITLE, homeMetadata } from "@/lib/page-metadata";
import { getSiteUrl } from "@/lib/site-config";
import "./globals.css";

/** The footer reads admin-edited links. Refresh hourly; saving in the admin area will refresh sooner (task E9). */
export const revalidate = 3600;

const orbitron = Orbitron({ variable: "--font-orbitron", subsets: ["latin"] });
const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });

export const metadata: Metadata = {
  metadataBase: new URL(getSiteUrl()),
  title: { default: HOME_TITLE, template: "%s | ShieldSpark" },
  description: HOME_DESCRIPTION,
  alternates: { canonical: "./" },
  ...homeMetadata(),
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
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
