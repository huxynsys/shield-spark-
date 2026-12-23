import type { Metadata } from "next";
import { AdminPageHeader } from "@/components/features/admin/AdminPage";
import { TeamMemberForm } from "@/components/features/admin/TeamMemberForm";
import { requireAdminPage } from "@/server/auth/admin-session";

export const metadata: Metadata = { title: "Add team member" };

export default async function NewTeamMemberPage() {
  await requireAdminPage();
  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-8 sm:px-6 sm:py-10">
      <AdminPageHeader title="Add team member" />
      <div className="mt-6">
        <TeamMemberForm />
      </div>
    </main>
  );
}
