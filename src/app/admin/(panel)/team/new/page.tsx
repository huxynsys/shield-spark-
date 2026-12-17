import type { Metadata } from "next";
import { TeamMemberForm } from "@/components/features/admin/TeamMemberForm";
import { requireAdminPage } from "@/server/auth/admin-session";

export const metadata: Metadata = { title: "Add team member" };

export default async function NewTeamMemberPage() {
  await requireAdminPage();
  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-10 sm:px-6">
      <h1 className="font-display text-3xl font-bold">Add team member</h1>
      <div className="mt-6">
        <TeamMemberForm />
      </div>
    </main>
  );
}
