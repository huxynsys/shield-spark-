import type { Metadata } from "next";
import { AdminPageHeader } from "@/components/features/admin/AdminPage";
import { SettingsForm } from "@/components/features/admin/SettingsForm";
import { requireAdminPage } from "@/server/auth/admin-session";
import { loadSettingsForAdmin } from "@/server/services/content-admin-service";
export const metadata: Metadata = { title: "Contact and social links" };
export default async function AdminSettingsPage() {
  await requireAdminPage();
  const settings = await loadSettingsForAdmin();
  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-8 sm:px-6 sm:py-10">
      <AdminPageHeader title="Contact and social links" description="These appear in the footer and on the Contact page. Anything left blank stays hidden." />
      <div className="mt-6">
        <SettingsForm settings={settings} />
      </div>
    </main>
  );
}
