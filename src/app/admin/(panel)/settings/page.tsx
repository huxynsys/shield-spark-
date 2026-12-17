import type { Metadata } from "next";
import { SettingsForm } from "@/components/features/admin/SettingsForm";
import { requireAdminPage } from "@/server/auth/admin-session";
import { loadSettingsForAdmin } from "@/server/services/content-admin-service";
export const metadata: Metadata = { title: "Contact and social links" };
export default async function AdminSettingsPage() {
  await requireAdminPage();
  const settings = await loadSettingsForAdmin();
  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-10 sm:px-6">
      <h1 className="font-display text-3xl font-bold">Contact and social links</h1>
      <p className="mt-2 text-muted">These appear in the footer and on the Contact page. Anything left blank stays hidden.</p>
      <div className="mt-6">
        <SettingsForm settings={settings} />
      </div>
    </main>
  );
}
