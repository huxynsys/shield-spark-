"use client";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { useUnsavedChangesWarning } from "@/lib/use-unsaved-changes";
import { Button } from "@/components/ui/Button";
import { BANNER_MAX_BYTES, BANNER_MAX_LABEL, BANNER_TYPES } from "@/lib/banner";
import { createTeamMemberRequest, updateTeamMemberRequest } from "@/lib/team-admin-client";
import type { AdminTeamMember } from "@/types/content";

type Field = "name" | "role" | "skills" | "linkedinUrl" | "sortOrder" | "photo";
const ORDER: readonly Field[] = ["name", "role", "skills", "linkedinUrl", "sortOrder", "photo"];
const LABELS: Record<Field, string> = {
  name: "Name",
  role: "Role",
  skills: "Skills (optional)",
  linkedinUrl: "LinkedIn link (optional)",
  sortOrder: "Order",
  photo: "Photo (optional)",
};
const HINTS: Record<Field, string> = {
  name: "",
  role: "For example: Founder, Event lead.",
  skills: "Separate with commas.",
  linkedinUrl: "A https://linkedin.com/… address.",
  sortOrder: "Whole number, 0 to 1000. Smaller numbers come first.",
  photo: `JPEG, PNG or WebP, up to ${BANNER_MAX_LABEL}.`,
};
const MAX_LENGTH: Record<"name" | "role" | "skills" | "linkedinUrl", number> = { name: 80, role: 80, skills: 300, linkedinUrl: 500 };

const inputClass = (invalid: boolean) => `mt-2 min-h-11 w-full rounded-xl border bg-background px-4 text-base ${invalid ? "border-danger" : "border-white/20"}`;

const initialValues = (member?: AdminTeamMember) => ({
  name: member?.name ?? "",
  role: member?.role ?? "",
  skills: member?.skills ?? "",
  linkedinUrl: member?.linkedinUrl ?? "",
  sortOrder: String(member?.sortOrder ?? 0),
});

/** Add or edit form for a team member (edit when `member` is given). A new photo replaces the old one. */
export function TeamMemberForm({ member }: { member?: AdminTeamMember }) {
  const router = useRouter();
  const prefix = useId();
  const id = (field: Field) => `${prefix}-${field}`;
  const [values, setValues] = useState(() => initialValues(member));
  const [published, setPublished] = useState(member?.published ?? true);
  const [removePhoto, setRemovePhoto] = useState(false);
  const [photo, setPhoto] = useState<File | null>(null);
  const [initial] = useState(() => JSON.stringify(initialValues(member)));
  useUnsavedChangesWarning(JSON.stringify(values) !== initial || published !== (member?.published ?? true) || photo !== null || removePhoto);
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [attention, setAttention] = useState(0);
  const summaryRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (attention > 0) summaryRef.current?.focus();
  }, [attention]);

  function fail(nextErrors: Partial<Record<Field, string>>, nextMessage: string | null = null) {
    setErrors(nextErrors);
    setMessage(nextMessage);
    setBusy(false);
    setAttention((n) => n + 1);
  }

  async function onSubmit(submitEvent: FormEvent<HTMLFormElement>) {
    submitEvent.preventDefault();
    if (busy) return;
    if (photo && photo.size > BANNER_MAX_BYTES) return fail({ photo: `The photo must be ${BANNER_MAX_LABEL} or smaller.` });
    setBusy(true);
    const body = new FormData();
    for (const [key, value] of Object.entries(values)) body.set(key, value);
    body.set("published", String(published));
    if (photo) body.set("photo", photo);
    if (member && removePhoto) body.set("removePhoto", "true");
    const result = await (member ? updateTeamMemberRequest(member.id, body) : createTeamMemberRequest(body));
    if (result.kind === "saved") {
      router.replace("/admin/team");
      router.refresh();
      return;
    }
    if (result.kind === "invalid") {
      const next: Partial<Record<Field, string>> = {};
      for (const field of ORDER) if (result.fieldErrors[field]) next[field] = result.fieldErrors[field];
      return fail(next, result.fieldErrors.form ?? null);
    }
    fail({}, result.message);
  }

  const problems = ORDER.filter((field) => errors[field]);
  const common = (field: Field) => ({
    id: id(field),
    name: field,
    "aria-invalid": Boolean(errors[field]),
    "aria-describedby": [`${id(field)}-hint`, errors[field] ? `${id(field)}-error` : null].filter(Boolean).join(" "),
    className: inputClass(Boolean(errors[field])),
  });

  const control = (field: Field) => {
    if (field === "photo") {
      return <input {...common(field)} type="file" accept={BANNER_TYPES.join(",")} onChange={(e) => setPhoto(e.target.files?.[0] ?? null)} />;
    }
    const onChange = (e: { target: { value: string } }) => setValues((v) => ({ ...v, [field]: e.target.value }));
    if (field === "sortOrder") {
      return <input {...common(field)} type="number" inputMode="numeric" min={0} max={1000} step={1} value={values.sortOrder} onChange={onChange} />;
    }
    return <input {...common(field)} type={field === "linkedinUrl" ? "url" : "text"} maxLength={MAX_LENGTH[field]} value={values[field]} onChange={onChange} />;
  };

  return (
    <form onSubmit={onSubmit} noValidate aria-busy={busy} className="space-y-5">
      {(problems.length > 0 || message) && (
        <div ref={summaryRef} tabIndex={-1} role="alert" className="rounded-xl border border-danger/60 bg-background p-4 outline-none">
          <p className="font-semibold text-danger">{problems.length > 0 ? "Please fix the following:" : "We could not save the team member."}</p>
          {message && <p className="mt-1 text-sm">{message}</p>}
          {problems.length > 0 && (
            <ul className="mt-2 list-disc pl-5 text-sm">
              {problems.map((field) => (
                <li key={field}>
                  <a
                    href={`#${id(field)}`}
                    className="inline-flex min-h-11 items-center underline"
                    onClick={(e) => {
                      e.preventDefault();
                      document.getElementById(id(field))?.focus();
                    }}
                  >
                    {errors[field]}
                  </a>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
      {ORDER.map((field) => (
        <div key={field}>
          <label htmlFor={id(field)} className="font-semibold">
            {LABELS[field]}
          </label>
          {control(field)}
          <p id={`${id(field)}-hint`} className="mt-1 text-sm text-muted">
            {field === "photo" && member?.photoUrl ? `${HINTS.photo} Choosing a file replaces the current photo.` : HINTS[field]}
          </p>
          {errors[field] && (
            <p id={`${id(field)}-error`} className="mt-1 text-sm text-danger">
              {errors[field]}
            </p>
          )}
        </div>
      ))}
      {member?.photoUrl && (
        <label className="flex min-h-11 items-center gap-3">
          <input type="checkbox" checked={removePhoto} onChange={(e) => setRemovePhoto(e.target.checked)} className="size-5" />
          Remove the current photo
        </label>
      )}
      <label className="flex min-h-11 items-center gap-3">
        <input type="checkbox" checked={published} onChange={(e) => setPublished(e.target.checked)} className="size-5" />
        Show on the Our Team page
      </label>
      <div className="flex flex-col gap-3 sm:flex-row">
        <Button type="submit" disabled={busy} className="w-full sm:w-auto sm:min-w-48">
          {busy ? "Saving…" : member ? "Save changes" : "Add team member"}
        </Button>
        <Button href="/admin/team" variant="secondary" className="w-full sm:w-auto">
          Cancel
        </Button>
      </div>
    </form>
  );
}
