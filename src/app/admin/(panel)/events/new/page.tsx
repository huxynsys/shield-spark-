import type { Metadata } from "next";
import { AdminPageHeader } from "@/components/features/admin/AdminPage";
import { EventForm } from "@/components/features/admin/EventForm";
import { getSiteTimeZone } from "@/lib/site-config";
import { requireAdminPage } from "@/server/auth/admin-session";
export const metadata: Metadata = { title: "New event" };
export default async function NewEventPage() {
  await requireAdminPage();
  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-8 sm:px-6 sm:py-10">
      <AdminPageHeader title="New event" />
      <div className="mt-6">
        <EventForm timeZone={getSiteTimeZone()} />
      </div>
    </main>
  );
}
