import type { Metadata } from "next";
import { AchievementForm } from "@/components/features/admin/AchievementForm";
import { requireAdminPage } from "@/server/auth/admin-session";
import { listAchievementsForAdmin } from "@/server/services/content-admin-service";
export const metadata: Metadata = { title: "Achievements" };
export default async function AdminAchievementsPage() {
  await requireAdminPage();
  const achievements = await listAchievementsForAdmin();
  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-10 sm:px-6">
      <h1 className="font-display text-3xl font-bold">Achievements</h1>
      <p className="mt-2 text-muted">The Home page shows this section only when at least one achievement exists. Use real numbers only.</p>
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
