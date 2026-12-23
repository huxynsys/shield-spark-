import type { Metadata } from "next";
import { AdminPageHeader } from "@/components/features/admin/AdminPage";
import { notFound } from "next/navigation";
import { DeleteTeamMemberButton } from "@/components/features/admin/DeleteTeamMemberButton";
import { TeamMemberForm } from "@/components/features/admin/TeamMemberForm";
import { requireAdminPage } from "@/server/auth/admin-session";
import { getTeamMemberForAdmin } from "@/server/services/team-admin-service";

export const metadata: Metadata = { title: "Edit team member" };

export default async function EditTeamMemberPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdminPage();
  const { id } = await params;
  const member = await getTeamMemberForAdmin(id);
  if (!member) notFound();
  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-8 sm:px-6 sm:py-10">
      <AdminPageHeader title="Edit team member" />
      <div className="mt-6">
        <TeamMemberForm member={member} />
      </div>
      <section aria-labelledby="danger-zone" className="mt-10 rounded-2xl border border-danger/30 p-5 sm:p-6">
        <h2 id="danger-zone" className="mb-4 font-display text-sm font-bold uppercase tracking-wider text-danger">
          Delete this team member
        </h2>
        <DeleteTeamMemberButton memberId={member.id} name={member.name} />
      </section>
    </main>
  );
}
