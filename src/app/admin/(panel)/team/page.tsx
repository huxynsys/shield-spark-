import type { Metadata } from "next";
import { AdminPageHeader, AdminTable, EmptyState } from "@/components/features/admin/AdminPage";
import { AdminIcon } from "@/components/features/admin/AdminIcon";
import Link from "next/link";
import { Button } from "@/components/ui/Button";
import { requireAdminPage } from "@/server/auth/admin-session";
import { listTeamForAdmin } from "@/server/services/team-admin-service";

export const metadata: Metadata = { title: "Team" };

export default async function AdminTeamPage() {
  await requireAdminPage();
  const members = await listTeamForAdmin();
  const cell = "px-3 py-3 align-top";
  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 sm:py-10">
      <AdminPageHeader
        title="Team"
        description="People on the public Team page, in display order. Hidden members stay off the site."
        actions={
          <Button href="/admin/team/new" className="w-full gap-2 sm:w-auto">
            <AdminIcon name="plus" className="size-4" />
            Add team member
          </Button>
        }
      />
      {members.length === 0 ? (
        <EmptyState icon="team" title="No team members yet">
          Add the first person to show them on the Team page.
        </EmptyState>
      ) : (
        <AdminTable>
          <table className="w-full min-w-144 text-left text-sm">
            <caption className="sr-only">Team members in display order</caption>
            <thead>
              <tr>
                <th scope="col" className={cell}>Order</th>
                <th scope="col" className={cell}>Name</th>
                <th scope="col" className={cell}>Role</th>
                <th scope="col" className={cell}>Status</th>
                <th scope="col" className={cell}>
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10">
              {members.map((member) => (
                <tr key={member.id}>
                  <td className={cell}>{member.sortOrder}</td>
                  <th scope="row" className={`${cell} font-semibold`}>
                    {member.name}
                  </th>
                  <td className={cell}>{member.role}</td>
                  <td className={cell}>
                    {member.published ? (
                      <span className="rounded-full border border-success/40 px-2.5 py-1 text-xs font-semibold text-success">Published</span>
                    ) : (
                      <span className="rounded-full border border-white/15 px-2.5 py-1 text-xs text-muted">Hidden</span>
                    )}
                  </td>
                  <td className={cell}>
                    <Link href={`/admin/team/${member.id}`} aria-label={`Edit ${member.name}`} className="inline-flex min-h-11 items-center px-2 font-semibold text-primary-light underline">
                      Edit
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </AdminTable>
      )}
    </main>
  );
}
