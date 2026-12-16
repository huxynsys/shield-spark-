"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { signOut } from "@/lib/admin-client";
export function SignOutButton() {
  const router = useRouter();
  const [failed, setFailed] = useState(false);
  async function onClick() {
    if (await signOut()) {
      router.replace("/admin/login");
      router.refresh();
    } else {
      setFailed(true);
    }
  }
  return (
    <>
      <Button variant="secondary" onClick={onClick}>
        Sign out
      </Button>
      {failed && <span role="alert" className="text-sm text-danger">Could not sign out. Try again.</span>}
    </>
  );
}
