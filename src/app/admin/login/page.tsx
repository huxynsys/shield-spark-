import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AdminLoginForm } from "@/components/features/admin/AdminLoginForm";
import { getAdmin } from "@/server/auth/admin-session";
export const metadata: Metadata = { title: "Sign in" };
export default async function AdminLoginPage() {
  if (await getAdmin()) redirect("/admin");
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-4 py-16 sm:px-6">
      <h1 className="font-display text-3xl font-bold">Admin sign in</h1>
      <p className="mt-2 text-muted">For ShieldSpark administrators only.</p>
      <div className="mt-8">
        <AdminLoginForm siteKey={process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY} />
      </div>
    </main>
  );
}
