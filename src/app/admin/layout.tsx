import type { Metadata } from "next";
/** Every admin page is kept out of search engines. The area has no public link. */
export const metadata: Metadata = { title: { default: "Admin", template: "%s | Admin" }, robots: { index: false, follow: false } };
export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return children;
}
