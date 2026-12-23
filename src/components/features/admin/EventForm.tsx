"use client";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { useUnsavedChangesWarning } from "@/lib/use-unsaved-changes";
import { Button } from "@/components/ui/Button";
import { BANNER_MAX_BYTES, BANNER_MAX_LABEL, BANNER_TYPES } from "@/lib/banner";
import { createEventRequest, updateEventRequest } from "@/lib/event-admin-client";
import { isoToZonedLocal, zonedTimeToIso } from "@/lib/format-date";
import { EVENT_LIMITS } from "@/lib/schemas/event";
import { EVENT_CATEGORIES, EVENT_CATEGORY_LABELS, type EventRecord } from "@/types/event";
type Field = "title" | "category" | "description" | "startsAt" | "platform" | "speaker" | "registrationDeadline" | "capacity" | "banner";
const ORDER: readonly Field[] = ["title", "category", "description", "startsAt", "registrationDeadline", "platform", "speaker", "capacity", "banner"];
const LABELS: Record<Field, string> = {
  title: "Title",
  category: "Category",
  description: "Description",
  startsAt: "Starts",
  registrationDeadline: "Registration closes",
  platform: "Platform",
  speaker: "Speaker (optional)",
  capacity: "Capacity",
  banner: "Banner image (optional)",
};
const EMPTY = { title: "", category: "", description: "", startsAt: "", registrationDeadline: "", platform: "", speaker: "", capacity: "" };
const inputClass = (invalid: boolean) =>
  `mt-2 w-full rounded-xl border bg-background px-4 text-base ${invalid ? "border-danger" : "border-white/20"}`;

const initialValues = (event: EventRecord | undefined, timeZone: string) =>
  event
    ? {
        title: event.title,
        category: event.category as string,
        description: event.description,
        startsAt: isoToZonedLocal(event.startsAt, timeZone),
        registrationDeadline: isoToZonedLocal(event.registrationDeadline, timeZone),
        platform: event.platform,
        speaker: event.speaker ?? "",
        capacity: String(event.capacity),
      }
    : EMPTY;
/**
 * Create or edit form for admins (edit when `event` is given). Times are typed in the site time zone and sent as UTC.
 * When editing, a new banner replaces the old one and the checkbox removes it.
 */
export function EventForm({ timeZone, event }: { timeZone: string; event?: EventRecord }) {
  const router = useRouter();
  const prefix = useId();
  const id = (field: Field) => `${prefix}-${field}`;
  const [values, setValues] = useState(() => initialValues(event, timeZone));
  const [removeBanner, setRemoveBanner] = useState(false);
  const [collectCnic, setCollectCnic] = useState(event?.collectCnic ?? false);
  const [banner, setBanner] = useState<File | null>(null);
  const [initial] = useState(() => JSON.stringify(initialValues(event, timeZone)));
  // A new event cannot start in the past, so the picker starts at now. Editing keeps any date, so old events can be fixed.
  const [earliest] = useState(() => (event ? undefined : isoToZonedLocal(new Date().toISOString(), timeZone)));
  useUnsavedChangesWarning(JSON.stringify(values) !== initial || banner !== null || removeBanner || collectCnic !== (event?.collectCnic ?? false));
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
    const found: Partial<Record<Field, string>> = {};
    const startsAt = zonedTimeToIso(values.startsAt, timeZone);
    const registrationDeadline = zonedTimeToIso(values.registrationDeadline, timeZone);
    if (!startsAt) found.startsAt = "Enter the start date and time.";
    if (!registrationDeadline) found.registrationDeadline = "Enter the registration deadline date and time.";
    if (banner && banner.size > BANNER_MAX_BYTES) found.banner = `The banner must be ${BANNER_MAX_LABEL} or smaller.`;
    if (Object.keys(found).length > 0 || !startsAt || !registrationDeadline) return fail(found);
    setBusy(true);
    const body = new FormData();
    body.set("title", values.title);
    body.set("category", values.category);
    body.set("description", values.description);
    body.set("startsAt", startsAt);
    body.set("registrationDeadline", registrationDeadline);
    body.set("platform", values.platform);
    body.set("speaker", values.speaker);
    body.set("capacity", values.capacity);
    body.set("collectCnic", String(collectCnic));
    if (banner) body.set("banner", banner);
    if (event && removeBanner) body.set("removeBanner", "true");
    const result = await (event ? updateEventRequest(event.id, body) : createEventRequest(body));
    if (result.kind === "saved") {
      router.replace("/admin/events");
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
  const set = (field: keyof typeof EMPTY) => (e: { target: { value: string } }) => setValues((v) => ({ ...v, [field]: e.target.value }));
  const common = (field: Field) => ({
    id: id(field),
    name: field,
    "aria-invalid": Boolean(errors[field]),
    "aria-describedby": [`${id(field)}-hint`, errors[field] ? `${id(field)}-error` : null].filter(Boolean).join(" "),
    className: `${inputClass(Boolean(errors[field]))} ${field === "description" ? "py-3" : "min-h-11"}`,
  });
  const hints: Partial<Record<Field, string>> = {
    startsAt: `Time zone: ${timeZone}.`,
    registrationDeadline: `Time zone: ${timeZone}. Must be at or before the start.`,
    capacity: `Whole number, ${EVENT_LIMITS.capacity.min} to ${EVENT_LIMITS.capacity.max}.${event ? ` ${event.registeredCount} already registered.` : ""}`,
    banner: event?.bannerUrl ? `JPEG, PNG or WebP, up to ${BANNER_MAX_LABEL}. Choosing a file replaces the current banner.` : `JPEG, PNG or WebP, up to ${BANNER_MAX_LABEL}.`,
  };
  const control = (field: Field) => {
    switch (field) {
      case "category":
        return (
          <select {...common(field)} value={values.category} onChange={set("category")}>
            <option value="">Choose a category</option>
            {EVENT_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {EVENT_CATEGORY_LABELS[c]}
              </option>
            ))}
          </select>
        );
      case "description":
        return <textarea {...common(field)} rows={6} maxLength={EVENT_LIMITS.description.max} value={values.description} onChange={set("description")} />;
      case "startsAt":
      case "registrationDeadline":
        return <input {...common(field)} type="datetime-local" min={earliest} value={values[field]} onChange={set(field)} />;
      case "capacity":
        return <input {...common(field)} type="number" inputMode="numeric" min={EVENT_LIMITS.capacity.min} max={EVENT_LIMITS.capacity.max} step={1} value={values.capacity} onChange={set("capacity")} />;
      case "banner":
        return <input {...common(field)} type="file" accept={BANNER_TYPES.join(",")} onChange={(e) => setBanner(e.target.files?.[0] ?? null)} />;
      default:
        return <input {...common(field)} type="text" maxLength={EVENT_LIMITS[field].max} value={values[field]} onChange={set(field)} />;
    }
  };
  return (
    <form onSubmit={onSubmit} noValidate aria-busy={busy} className="space-y-5">
      {(problems.length > 0 || message) && (
        <div ref={summaryRef} tabIndex={-1} role="alert" className="rounded-xl border border-danger/60 bg-background p-4 outline-none">
          <p className="font-semibold text-danger">{problems.length > 0 ? "Please fix the following:" : "We could not save the event."}</p>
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
            {hints[field] ?? ""}
          </p>
          {errors[field] && (
            <p id={`${id(field)}-error`} className="mt-1 text-sm text-danger">
              {errors[field]}
            </p>
          )}
        </div>
      ))}
      <div className="flex min-h-11 items-start gap-3">
        <input
          id={`${prefix}-collectCnic`}
          type="checkbox"
          checked={collectCnic}
          onChange={(e) => setCollectCnic(e.target.checked)}
          aria-describedby={`${prefix}-collectCnic-hint`}
          className="mt-0.5 size-5 shrink-0"
        />
        <div>
          <label htmlFor={`${prefix}-collectCnic`} className="font-semibold">
            Ask for CNIC
          </label>
          <p id={`${prefix}-collectCnic-hint`} className="text-sm text-muted">
            People registering must enter their 13-digit CNIC. Only admins can see it.
          </p>
        </div>
      </div>
      {event?.bannerUrl && (
        <label className="flex min-h-11 items-center gap-3">
          <input type="checkbox" checked={removeBanner} onChange={(e) => setRemoveBanner(e.target.checked)} className="size-5" />
          Remove the current banner
        </label>
      )}
      <div className="flex flex-col gap-3 sm:flex-row">
        <Button type="submit" disabled={busy} className="w-full sm:w-auto sm:min-w-48">
          {busy ? "Saving…" : event ? "Save changes" : "Create event"}
        </Button>
        <Button href="/admin/events" variant="secondary" className="w-full sm:w-auto">
          Cancel
        </Button>
      </div>
    </form>
  );
}
