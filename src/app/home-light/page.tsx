import type { Metadata } from "next";
import HomePage from "../page";
// Test page: the real home page in the light theme (see the light theme block in globals.css). Not in the nav or sitemap.
export const metadata: Metadata = {
  title: "Home (light theme preview)",
  robots: { index: false, follow: false },
};
export default function HomeLightPage() {
  return (
    <div data-theme="light" className="flex flex-1 flex-col">
      <HomePage />
    </div>
  );
}
