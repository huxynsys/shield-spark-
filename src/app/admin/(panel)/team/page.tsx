import type { Metadata } from "next";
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
    <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-10 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-display text-3xl font-bold">Team</h1>
        <Button href="/admin/team/new" className="w-full sm:w-auto">
          Add team member
        </Button>
      </div>
      {members.length === 0 ? (
        <p className="mt-8 text-muted">No team members yet. Add the first one.</p>
      ) : (
        <div className="mt-6 overflow-x-auto rounded-2xl border border-white/10">
          <table className="w-full min-w-144 text-left text-sm">
            <caption className="sr-only">Team members in display order</caption>
            <thead className="bg-surface text-muted">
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
                  <td className={cell}>{member.published ? "Published" : "Hidden"}</td>
                  <td className={cell}>
                    <Link href={`/admin/team/${member.id}`} aria-label={`Edit ${member.name}`} className="inline-flex min-h-11 items-center px-2 font-semibold text-primary-light underline">
                      Edit
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </main>
  );
}
