"use client";
import { useId, useState, type FormEvent } from "react";
import { useUnsavedChangesWarning } from "@/lib/use-unsaved-changes";
import { Button } from "@/components/ui/Button";
import { saveSettingsRequest } from "@/lib/content-admin-client";
import type { SiteSettings } from "@/types/content";
type Field = keyof SiteSettings;
const FIELDS: readonly { name: Field; label: string; type: "email" | "url"; hint: string }[] = [
  { name: "contactEmail", label: "Contact email", type: "email", hint: "Shown on the site. Example: hello@yourclub.org" },
  { name: "linkedinUrl", label: "LinkedIn link", type: "url", hint: "A https://linkedin.com/… address." },
  { name: "instagramUrl", label: "Instagram link", type: "url", hint: "A https://instagram.com/… address." },
  { name: "whatsappUrl", label: "WhatsApp link", type: "url", hint: "A https://wa.me/… or https://whatsapp.com/… address." },
];
/** Edits the public contact email and social links. A blank field hides that item on the public site. */
export function SettingsForm({ settings }: { settings: SiteSettings }) {
  const prefix = useId();
  const [values, setValues] = useState<Record<Field, string>>({
    contactEmail: settings.contactEmail ?? "",
    linkedinUrl: settings.linkedinUrl ?? "",
    instagramUrl: settings.instagramUrl ?? "",
    whatsappUrl: settings.whatsappUrl ?? "",
  });
  const [savedValues, setSavedValues] = useState(values);
  useUnsavedChangesWarning(JSON.stringify(values) !== JSON.stringify(savedValues));
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});
  const [message, setMessage] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);
  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setSaved(false);
    const result = await saveSettingsRequest(values);
    setBusy(false);
    setErrors(result.kind === "invalid" ? result.fieldErrors : {});
    setMessage(result.kind === "failed" ? result.message : result.kind === "invalid" ? (result.fieldErrors.form ?? null) : null);
    setSaved(result.kind === "saved");
    if (result.kind === "saved") setSavedValues(values);
  }
  return (
    <form onSubmit={onSubmit} noValidate aria-busy={busy} className="space-y-5">
      {message && (
        <p role="alert" className="rounded-xl border border-danger/60 bg-background p-4 text-sm text-danger">
          {message}
        </p>
      )}
      {saved && (
        <p role="status" className="rounded-xl border border-success/60 bg-background p-4 text-sm text-success">
          Saved. The public pages show the change.
        </p>
      )}
      {FIELDS.map(({ name, label, type, hint }) => (
        <div key={name}>
          <label htmlFor={`${prefix}-${name}`} className="font-semibold">
            {label}
          </label>
          <input
            id={`${prefix}-${name}`}
            name={name}
            type={type}
            maxLength={name === "contactEmail" ? 254 : 500}
            value={values[name]}
            onChange={(e) => setValues((v) => ({ ...v, [name]: e.target.value }))}
            aria-invalid={Boolean(errors[name])}
            aria-describedby={`${prefix}-${name}-hint${errors[name] ? ` ${prefix}-${name}-error` : ""}`}
            className={`mt-2 min-h-11 w-full rounded-xl border bg-background px-4 text-base ${errors[name] ? "border-danger" : "border-white/20"}`}
          />
          <p id={`${prefix}-${name}-hint`} className="mt-1 text-sm text-muted">
            {hint} Leave blank to hide it.
          </p>
          {errors[name] && (
            <p id={`${prefix}-${name}-error`} className="mt-1 text-sm text-danger">
              {errors[name]}
            </p>
          )}
        </div>
      ))}
      <div className="flex flex-col gap-3 sm:flex-row">
        <Button type="submit" disabled={busy} className="w-full sm:w-auto sm:min-w-48">
          {busy ? "Saving…" : "Save changes"}
        </Button>
        <Button href="/admin" variant="secondary" className="w-full sm:w-auto">
          Cancel
        </Button>
      </div>
    </form>
  );
}
