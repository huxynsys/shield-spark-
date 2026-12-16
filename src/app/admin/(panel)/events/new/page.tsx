import type { Metadata } from "next";
import { EventForm } from "@/components/features/admin/EventForm";
import { getSiteTimeZone } from "@/lib/site-config";
import { requireAdminPage } from "@/server/auth/admin-session";
export const metadata: Metadata = { title: "New event" };
export default async function NewEventPage() {
  await requireAdminPage();
  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-10 sm:px-6">
      <h1 className="font-display text-3xl font-bold">New event</h1>
      <div className="mt-6">
        <EventForm timeZone={getSiteTimeZone()} />
      </div>
    </main>
  );
}
