import type { Metadata } from "next";
import { AdminPageHeader } from "@/components/features/admin/AdminPage";
import { AchievementForm } from "@/components/features/admin/AchievementForm";
import { requireAdminPage } from "@/server/auth/admin-session";
import { listAchievementsForAdmin } from "@/server/services/content-admin-service";
export const metadata: Metadata = { title: "Achievements" };
export default async function AdminAchievementsPage() {
  await requireAdminPage();
  const achievements = await listAchievementsForAdmin();
  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-8 sm:px-6 sm:py-10">
      <AdminPageHeader title="Achievements" description="Milestones show as numbers on the Home page; shields, awards and certificates show as cards with their picture. The section stays hidden until one exists. Use real facts only." />
      <h2 className="mb-4 mt-8 text-lg font-semibold">Add</h2>
      <AchievementForm />
      <h2 className="mb-4 mt-10 text-lg font-semibold">Current</h2>
      {achievements.length === 0 ? (
        <p className="text-muted">No achievements yet.</p>
      ) : (
        <ul className="space-y-4">
          {achievements.map((achievement) => (
            <li key={achievement.id}>
              <AchievementForm achievement={achievement} />
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
