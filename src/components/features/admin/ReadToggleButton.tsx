"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { setReadRequest } from "@/lib/inbox-client";
/** Marks one message read or unread, then refreshes the list. */
export function ReadToggleButton({ id, read }: { id: string; read: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  async function toggle() {
    setBusy(true);
    setError(null);
    const failure = await setReadRequest(id, !read);
    setBusy(false);
    if (failure) return setError(failure);
    router.refresh();
  }
  return (
    <>
      <Button variant="secondary" onClick={toggle} disabled={busy} className="w-full sm:w-auto">
        {busy ? "Saving…" : read ? "Mark as unread" : "Mark as read"}
      </Button>
      {error && (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      )}
    </>
  );
}
