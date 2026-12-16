"use client";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/Button";
import { deleteEventRequest } from "@/lib/event-admin-client";
type Props = { eventId: string; title: string; registeredCount: number };
/** Delete with a confirmation step. The warning says how many registrations go with the event. */
export function DeleteEventButton({ eventId, title, registeredCount }: Props) {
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
    const failure = await deleteEventRequest(eventId);
    if (failure) {
      setError(failure);
      setBusy(false);
      return;
    }
    router.replace("/admin/events");
    router.refresh();
  }
  if (!confirming) {
    return (
      <Button variant="secondary" onClick={() => setConfirming(true)} className="w-full border-danger/60 text-danger sm:w-auto">
        Delete event
      </Button>
    );
  }
  const people = registeredCount === 1 ? "1 registration" : `${registeredCount} registrations`;
  return (
    <div ref={panelRef} tabIndex={-1} role="alertdialog" aria-labelledby="delete-title" aria-describedby="delete-text" className="rounded-2xl border border-danger/60 bg-surface p-5 outline-none">
      <h2 id="delete-title" className="text-lg font-semibold text-danger">
        Delete “{title}”?
      </h2>
      <p id="delete-text" className="mt-2 text-sm text-muted">
        This also deletes {registeredCount > 0 ? people : "its registrations"} and the banner. It cannot be undone.
      </p>
      {error && (
        <p role="alert" className="mt-2 text-sm text-danger">
          {error}
        </p>
      )}
      <div className="mt-4 flex flex-col gap-3 sm:flex-row">
        <Button variant="secondary" onClick={() => setConfirming(false)} disabled={busy} className="w-full sm:w-auto">
          Keep event
        </Button>
        <Button onClick={remove} disabled={busy} className="w-full sm:w-auto">
          {busy ? "Deleting…" : "Yes, delete it"}
        </Button>
      </div>
    </div>
  );
}
