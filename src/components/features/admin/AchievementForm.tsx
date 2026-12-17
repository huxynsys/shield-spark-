"use client";
import { useRouter } from "next/navigation";
import { useId, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { createAchievementRequest, deleteAchievementRequest, updateAchievementRequest } from "@/lib/content-admin-client";
import type { Achievement } from "@/types/content";
type Field = "label" | "value" | "sortOrder";
const LABELS: Record<Field, string> = { label: "Label", value: "Value", sortOrder: "Order" };
const HINTS: Record<Field, string> = { label: "For example: Events held", value: "For example: 12", sortOrder: "0 to 1000. Smaller comes first." };
/** One achievement: edit (with Delete) when `achievement` is given, add otherwise. */
export function AchievementForm({ achievement }: { achievement?: Achievement }) {
  const router = useRouter();
  const prefix = useId();
  const empty = { label: "", value: "", sortOrder: "0" };
  const [values, setValues] = useState(achievement ? { label: achievement.label, value: achievement.value, sortOrder: String(achievement.sortOrder) } : empty);
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [confirming, setConfirming] = useState(false);
  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    const result = await (achievement ? updateAchievementRequest(achievement.id, values) : createAchievementRequest(values));
    setBusy(false);
    if (result.kind === "saved") {
      setErrors({});
      setMessage(achievement ? "Saved." : "Added.");
      if (!achievement) setValues(empty);
      router.refresh();
      return;
    }
    setErrors(result.kind === "invalid" ? result.fieldErrors : {});
    setMessage(result.kind === "invalid" ? (result.fieldErrors.form ?? null) : result.message);
  }
  async function remove() {
    if (!achievement) return;
    setBusy(true);
    const failure = await deleteAchievementRequest(achievement.id);
    setBusy(false);
    if (failure) return setMessage(failure);
    router.refresh();
  }
  return (
    <form onSubmit={onSubmit} noValidate aria-busy={busy} aria-label={achievement ? `Edit ${achievement.label}` : "Add an achievement"} className="space-y-4 rounded-2xl border border-white/10 bg-surface p-5">
      <div className="grid gap-4 sm:grid-cols-3">
        {(Object.keys(LABELS) as Field[]).map((field) => (
          <div key={field}>
            <label htmlFor={`${prefix}-${field}`} className="font-semibold">
              {LABELS[field]}
            </label>
            <input
              id={`${prefix}-${field}`}
              name={field}
              type={field === "sortOrder" ? "number" : "text"}
              inputMode={field === "sortOrder" ? "numeric" : undefined}
              min={field === "sortOrder" ? 0 : undefined}
              max={field === "sortOrder" ? 1000 : undefined}
              maxLength={field === "label" ? 80 : field === "value" ? 40 : undefined}
              value={values[field]}
              onChange={(e) => setValues((v) => ({ ...v, [field]: e.target.value }))}
              aria-invalid={Boolean(errors[field])}
              aria-describedby={`${prefix}-${field}-hint${errors[field] ? ` ${prefix}-${field}-error` : ""}`}
              className={`mt-2 min-h-11 w-full rounded-xl border bg-background px-4 text-base ${errors[field] ? "border-danger" : "border-white/20"}`}
            />
            <p id={`${prefix}-${field}-hint`} className="mt-1 text-sm text-muted">
              {HINTS[field]}
            </p>
            {errors[field] && (
              <p id={`${prefix}-${field}-error`} className="mt-1 text-sm text-danger">
                {errors[field]}
              </p>
            )}
          </div>
        ))}
      </div>
      {message && (
        <p role="status" className="text-sm">
          {message}
        </p>
      )}
      <div className="flex flex-col gap-3 sm:flex-row">
        <Button type="submit" disabled={busy} className="w-full sm:w-auto">
          {busy ? "Saving…" : achievement ? "Save" : "Add achievement"}
        </Button>
        {achievement && !confirming && (
          <Button variant="secondary" onClick={() => setConfirming(true)} className="w-full border-danger/60 text-danger sm:w-auto">
            Delete
          </Button>
        )}
        {achievement && confirming && (
          <>
            <Button variant="secondary" onClick={() => setConfirming(false)} disabled={busy} className="w-full sm:w-auto">
              Keep it
            </Button>
            <Button onClick={remove} disabled={busy} className="w-full sm:w-auto">
              Yes, delete “{achievement.label}”
            </Button>
          </>
        )}
      </div>
    </form>
  );
}
