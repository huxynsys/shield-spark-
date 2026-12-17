import type { Metadata } from "next";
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
    <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-10 sm:px-6">
      <h1 className="font-display text-3xl font-bold">Edit team member</h1>
      <div className="mt-6">
        <TeamMemberForm member={member} />
      </div>
      <section aria-labelledby="danger-zone" className="mt-12 border-t border-white/10 pt-8">
        <h2 id="danger-zone" className="mb-4 text-lg font-semibold">
          Delete this team member
        </h2>
        <DeleteTeamMemberButton memberId={member.id} name={member.name} />
      </section>
    </main>
  );
}
