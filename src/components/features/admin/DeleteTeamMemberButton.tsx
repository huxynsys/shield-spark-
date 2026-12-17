"use client";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/Button";
import { deleteTeamMemberRequest } from "@/lib/team-admin-client";

/** Delete with a confirmation step. */
export function DeleteTeamMemberButton({ memberId, name }: { memberId: string; name: string }) {
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (confirming) panelRef.current?.focus();
  }, [confirming]);

  async function remove() {
    setBusy(true);
    setError(null);
    const failure = await deleteTeamMemberRequest(memberId);
    if (failure) {
      setError(failure);
      setBusy(false);
      return;
    }
    router.replace("/admin/team");
    router.refresh();
  }

  if (!confirming) {
    return (
      <Button variant="secondary" onClick={() => setConfirming(true)} className="w-full border-danger/60 text-danger sm:w-auto">
        Delete team member
      </Button>
    );
  }
  return (
    <div ref={panelRef} tabIndex={-1} role="alertdialog" aria-labelledby="delete-title" aria-describedby="delete-text" className="rounded-2xl border border-danger/60 bg-surface p-5 outline-none">
      <h2 id="delete-title" className="text-lg font-semibold text-danger">
        Delete “{name}”?
      </h2>
      <p id="delete-text" className="mt-2 text-sm text-muted">
        This also deletes their photo. It cannot be undone. To hide them for now, untick “Show on the Our Team page” instead.
      </p>
      {error && (
        <p role="alert" className="mt-2 text-sm text-danger">
          {error}
        </p>
      )}
      <div className="mt-4 flex flex-col gap-3 sm:flex-row">
        <Button variant="secondary" onClick={() => setConfirming(false)} disabled={busy} className="w-full sm:w-auto">
          Keep them
        </Button>
        <Button onClick={remove} disabled={busy} className="w-full sm:w-auto">
          {busy ? "Deleting…" : "Yes, delete"}
        </Button>
      </div>
    </div>
  );
}
