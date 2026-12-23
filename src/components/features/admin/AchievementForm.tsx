"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useId, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { BANNER_MAX_BYTES, BANNER_MAX_LABEL, BANNER_TYPES } from "@/lib/banner";
import { createAchievementRequest, deleteAchievementRequest, updateAchievementRequest } from "@/lib/content-admin-client";
import { isOwnStorageImage } from "@/lib/event-banner";
import { ACHIEVEMENT_LIMITS } from "@/lib/schemas/content";
import { ACHIEVEMENT_KINDS, ACHIEVEMENT_KIND_LABELS, type Achievement, type AchievementKind } from "@/types/content";

type TextField = "label" | "value" | "details" | "issuer" | "receivedOn" | "sortOrder";
type Field = "kind" | TextField | "image";
type Values = Record<TextField, string> & { kind: AchievementKind };

/** Fields each kind uses, in form order. */
const FIELDS: Record<"milestone" | "recognition", readonly Field[]> = {
  milestone: ["kind", "label", "value", "sortOrder"],
  recognition: ["kind", "label", "details", "issuer", "receivedOn", "image", "sortOrder"],
};
const LABELS: Record<Field, string> = {
  kind: "Type",
  label: "Title",
  value: "Value",
  details: "Details",
  issuer: "Received from (optional)",
  receivedOn: "Date received (optional)",
  image: "Picture",
  sortOrder: "Order",
};
const HINTS: Record<Field, string> = {
  kind: "A milestone is a number. Shields, awards and certificates show as cards with a picture.",
  label: "For example: Events held, or Best Student Community 2024",
  value: "For example: 12",
  details: "What it was for, in a sentence or two.",
  issuer: "Who gave it, for example a university or organization.",
  receivedOn: "The day you received it.",
  image: `A photo or scan. JPEG, PNG or WebP, up to ${BANNER_MAX_LABEL}.`,
  sortOrder: "0 to 1000. Smaller comes first.",
};
const PICTURE_REQUIRED = "Add a picture of the shield, award or certificate.";

const EMPTY: Values = { kind: "milestone", label: "", value: "", details: "", issuer: "", receivedOn: "", sortOrder: "0" };
const fromAchievement = (a: Achievement): Values => ({
  kind: a.kind,
  label: a.label,
  value: a.value ?? "",
  details: a.details ?? "",
  issuer: a.issuer ?? "",
  receivedOn: a.receivedOn ?? "",
  sortOrder: String(a.sortOrder),
});
const today = () => new Date().toISOString().slice(0, 10);

/** One achievement: edit (with Delete) when `achievement` is given, add otherwise. */
export function AchievementForm({ achievement }: { achievement?: Achievement }) {
  const router = useRouter();
  const prefix = useId();
  const id = (field: Field) => `${prefix}-${field}`;
  const [values, setValues] = useState<Values>(achievement ? fromAchievement(achievement) : EMPTY);
  const [image, setImage] = useState<File | null>(null);
  const [fileKey, setFileKey] = useState(0);
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const milestone = values.kind === "milestone";
  const shown = FIELDS[milestone ? "milestone" : "recognition"];
  const currentImage = achievement?.imageUrl && isOwnStorageImage(achievement.imageUrl, process.env.NEXT_PUBLIC_SUPABASE_URL) ? achievement.imageUrl : null;

  function fail(next: Partial<Record<Field, string>>, nextMessage: string | null = null) {
    setErrors(next);
    setMessage(nextMessage);
    setBusy(false);
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    if (!milestone && image && image.size > BANNER_MAX_BYTES) return fail({ image: `The picture must be ${BANNER_MAX_LABEL} or smaller.` });
    if (!milestone && !image && !achievement?.imageUrl) return fail({ image: PICTURE_REQUIRED });
    setBusy(true);
    const body = new FormData();
    // Only the fields of the chosen kind are sent; the server clears the rest.
    for (const field of shown) if (field !== "image") body.set(field, values[field]);
    if (!milestone && image) body.set("image", image);
    const result = await (achievement ? updateAchievementRequest(achievement.id, body) : createAchievementRequest(body));
    setBusy(false);
    if (result.kind === "saved") {
      setErrors({});
      setMessage(achievement ? "Saved." : "Added.");
      setImage(null);
      setFileKey((n) => n + 1);
      if (!achievement) setValues(EMPTY);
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

  const set = (field: Field) => (e: { target: { value: string } }) => setValues((v) => ({ ...v, [field]: e.target.value }));
  const common = (field: Field) => ({
    id: id(field),
    name: field,
    "aria-invalid": Boolean(errors[field]),
    "aria-describedby": `${id(field)}-hint${errors[field] ? ` ${id(field)}-error` : ""}`,
    className: `mt-2 w-full rounded-xl border bg-background px-4 text-base ${field === "details" ? "py-3" : "min-h-11"} ${errors[field] ? "border-danger" : "border-white/20"}`,
  });

  const control = (field: Field) => {
    switch (field) {
      case "kind":
        return (
          <select {...common(field)} value={values.kind} onChange={set("kind")}>
            {ACHIEVEMENT_KINDS.map((kind) => (
              <option key={kind} value={kind}>
                {ACHIEVEMENT_KIND_LABELS[kind]}
              </option>
            ))}
          </select>
        );
      case "details":
        return <textarea {...common(field)} rows={3} maxLength={ACHIEVEMENT_LIMITS.details} value={values.details} onChange={set("details")} />;
      case "receivedOn":
        return <input {...common(field)} type="date" max={today()} value={values.receivedOn} onChange={set("receivedOn")} />;
      case "sortOrder":
        return <input {...common(field)} type="number" inputMode="numeric" min={0} max={1000} value={values.sortOrder} onChange={set("sortOrder")} />;
      case "image":
        return (
          <input
            key={fileKey}
            {...common(field)}
            type="file"
            accept={BANNER_TYPES.join(",")}
            aria-required={!achievement?.imageUrl}
            onChange={(e) => setImage(e.target.files?.[0] ?? null)}
          />
        );
      default:
        return <input {...common(field)} type="text" maxLength={ACHIEVEMENT_LIMITS[field]} value={values[field]} onChange={set(field)} />;
    }
  };

  const wide = (field: Field) => field === "label" || field === "details" || field === "image";
  const title = achievement ? `Edit ${achievement.label}` : "Add an achievement";

  return (
    <form onSubmit={onSubmit} noValidate aria-busy={busy} aria-label={title} className="space-y-4 rounded-2xl border border-white/10 bg-surface/40 p-5 sm:p-6">
      {currentImage && !milestone && (
        <div className="flex items-center gap-4">
          <Image src={currentImage} alt={`Current picture of ${achievement?.label}`} width={96} height={72} className="h-18 w-24 rounded-lg bg-background/40 object-contain" />
          <p className="text-sm text-muted">Current picture. Choosing a new file replaces it.</p>
        </div>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        {shown.map((field) => (
          <div key={field} className={wide(field) ? "sm:col-span-2" : undefined}>
            <label htmlFor={id(field)} className="font-semibold">
              {LABELS[field]}
            </label>
            {control(field)}
            <p id={`${id(field)}-hint`} className="mt-1 text-sm text-muted">
              {HINTS[field]}
            </p>
            {errors[field] && (
              <p id={`${id(field)}-error`} className="mt-1 text-sm text-danger">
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
