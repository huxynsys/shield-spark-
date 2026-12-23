"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from "react";
import { useUnsavedChangesWarning } from "@/lib/use-unsaved-changes";
import { Button } from "@/components/ui/Button";
import { submitRegistration } from "@/lib/registration-client";
import { REGISTRATION_LIMITS } from "@/lib/schemas/registration";
import { PARTICIPANT_TYPES, PARTICIPANT_TYPE_LABELS } from "@/types/registration";
import { TurnstileWidget } from "./TurnstileWidget";

type RegistrationFormProps = {
  eventId: string;
  eventTitle: string;
  /** The event time, already formatted with its time zone, so the confirmation can repeat it. */
  whenText: string;
  /** Public Turnstile site key. Without it the form refuses to run, because the server would reject every request. */
  siteKey: string | undefined;
  /** The event asks for a CNIC, so the field is shown and required. */
  collectCnic?: boolean;
};

type Phase = "editing" | "submitting" | "done";
type Field = "name" | "email" | "participantType" | "organisation" | "linkedinUrl" | "cnic";

const FIELDS: readonly Field[] = ["name", "email", "participantType", "organisation", "linkedinUrl", "cnic"];
const EMPTY: Record<Field, string> = { name: "", email: "", participantType: "", organisation: "", linkedinUrl: "", cnic: "" };
const ORGANISATION_LABEL: Record<string, string> = { student: "University", professional: "Organization" };
const CNIC_MISSING = "Enter your CNIC as 13 digits, like 12345-1234567-1.";
const WAIT_FOR_CHECK = "Please wait for the security check to finish, then press Register again.";
const CHECK_DID_NOT_LOAD = "The security check could not load. Reload the page, or turn off content blockers for this site, and try again.";

const inputClass = (invalid: boolean) =>
  `mt-2 min-h-11 w-full rounded-xl border bg-background px-4 text-base ${invalid ? "border-danger" : "border-white/20"}`;

export function RegistrationForm({ eventId, eventTitle, whenText, siteKey, collectCnic = false }: RegistrationFormProps) {
  const prefix = useId();
  const id = (field: Field) => `${prefix}-${field}`;
  const [values, setValues] = useState(EMPTY);
  const [phase, setPhase] = useState<Phase>("editing");
  useUnsavedChangesWarning(phase !== "done" && Object.values(values).some((value) => value.trim() !== ""));
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<Field, string>>>({});
  const [formMessage, setFormMessage] = useState<string | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [widgetProblem, setWidgetProblem] = useState<string | null>(null);
  const [resetCount, setResetCount] = useState(0);
  const [attention, setAttention] = useState(0);
  const [registeredName, setRegisteredName] = useState("");
  const summaryRef = useRef<HTMLDivElement>(null);
  const doneRef = useRef<HTMLDivElement>(null);

  // Move focus to the problem summary after a failed submit, and to the confirmation after success.
  useEffect(() => {
    if (attention > 0) summaryRef.current?.focus();
  }, [attention]);
  useEffect(() => {
    if (phase === "done") doneRef.current?.focus();
  }, [phase]);

  if (!siteKey) {
    return (
      <p className="mt-4 max-w-2xl text-muted">
        Online registration is not available right now. Please <Link href="/contact" className="text-primary-light underline">contact us</Link> to
        reserve a spot.
      </p>
    );
  }

  if (phase === "done") {
    return (
      <div ref={doneRef} tabIndex={-1} role="status" className="mt-4 max-w-2xl rounded-2xl border border-success/40 bg-surface p-6 outline-none">
        <h3 className="text-lg font-semibold text-success">You are registered</h3>
        <p className="mt-2 text-muted">
          We saved a spot for {registeredName} at <span className="font-semibold text-foreground">{eventTitle}</span>.
        </p>
        <p className="mt-2 text-muted">
          When: <span className="font-semibold text-foreground">{whenText}</span>
        </p>
        <div className="mt-4 flex flex-col gap-3 sm:flex-row">
          <Button href={`/api/events/${eventId}/calendar`} download className="w-full sm:w-auto">
            Add to calendar
          </Button>
          <Button href="/events" variant="secondary" className="w-full sm:w-auto">
            Browse more events
          </Button>
        </div>
      </div>
    );
  }

  const submitting = phase === "submitting";

  function fail(message: string | null, errors: Partial<Record<Field, string>> = {}) {
    setFieldErrors(errors);
    setFormMessage(message);
    setPhase("editing");
    setAttention((n) => n + 1);
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;
    setFieldErrors({});
    setFormMessage(null);
    // The server only checks the CNIC's format; whether it is needed depends on the event, so check here first.
    if (collectCnic && values.cnic.trim() === "") {
      fail(null, { cnic: CNIC_MISSING });
      return;
    }
    if (!token) {
      fail(widgetProblem ? CHECK_DID_NOT_LOAD : WAIT_FOR_CHECK);
      return;
    }
    setPhase("submitting");
    const { cnic, ...rest } = values;
    const result = await submitRegistration(eventId, { ...rest, ...(collectCnic ? { cnic } : {}), turnstileToken: token });
    if (result.kind === "registered") {
      setRegisteredName(values.name.trim());
      setPhase("done");
      return;
    }
    if (result.kind === "invalid") {
      // The security token was not used, so it can be sent again after the fields are fixed.
      const errors: Partial<Record<Field, string>> = {};
      for (const field of FIELDS) if (result.fieldErrors[field]) errors[field] = result.fieldErrors[field];
      fail(result.fieldErrors.form ?? null, errors);
      return;
    }
    // The token may have been used up: clear it and ask the widget for a new one.
    setToken(null);
    setResetCount((n) => n + 1);
    fail(result.message);
  }

  const problems = FIELDS.filter((field) => fieldErrors[field]);
  const hasProblems = problems.length > 0 || formMessage !== null;
  const set = (field: Field) => (e: { target: { value: string } }) => setValues((v) => ({ ...v, [field]: e.target.value }));
  const control = (field: Field) => ({
    id: id(field),
    name: field,
    value: values[field],
    onChange: set(field),
    "aria-required": true,
    "aria-invalid": Boolean(fieldErrors[field]),
    "aria-describedby": [`${id(field)}-hint`, fieldErrors[field] ? `${id(field)}-error` : null].filter(Boolean).join(" "),
    className: inputClass(Boolean(fieldErrors[field])),
  });
  const row = (field: Field, label: string, hint: string, input: ReactNode) => (
    <div>
      <label htmlFor={id(field)} className="font-semibold">
        {label}
      </label>
      {input}
      <p id={`${id(field)}-hint`} className="mt-1 text-sm text-muted">
        {hint}
      </p>
      {fieldErrors[field] && (
        <p id={`${id(field)}-error`} className="mt-1 text-sm text-danger">
          {fieldErrors[field]}
        </p>
      )}
    </div>
  );
  const professional = values.participantType === "professional";

  return (
    <form onSubmit={onSubmit} noValidate aria-busy={submitting} className="mt-4 max-w-xl space-y-5">
      {hasProblems && (
        <div ref={summaryRef} tabIndex={-1} className="rounded-xl border border-danger/60 bg-background p-4 outline-none">
          <p className="font-semibold text-danger">{problems.length > 0 ? "Please fix the following:" : "We could not register you."}</p>
          {formMessage && <p className="mt-1 text-sm">{formMessage}</p>}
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
                    {fieldErrors[field]}
                  </a>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {row("name", "Full name", "As you want it on the attendee list.", <input {...control("name")} type="text" autoComplete="name" maxLength={REGISTRATION_LIMITS.name.max} />)}
      {row(
        "email",
        "Email",
        "For example name@mail.com. Used only for this registration.",
        <input {...control("email")} type="email" autoComplete="email" autoCapitalize="none" spellCheck={false} maxLength={254} />,
      )}
      {row(
        "participantType",
        "Student or professional",
        "Tell us where you are in your journey.",
        <select {...control("participantType")}>
          <option value="">Choose one</option>
          {PARTICIPANT_TYPES.map((type) => (
            <option key={type} value={type}>
              {PARTICIPANT_TYPE_LABELS[type]}
            </option>
          ))}
        </select>,
      )}
      {row(
        "organisation",
        ORGANISATION_LABEL[values.participantType] ?? "University or organization",
        professional ? "The company or organization you work for." : "The university or college you study at, or the organization you work for.",
        <input {...control("organisation")} type="text" autoComplete="organization" maxLength={REGISTRATION_LIMITS.organisation.max} />,
      )}
      {row(
        "linkedinUrl",
        "LinkedIn profile",
        "For example https://www.linkedin.com/in/your-name.",
        <input
          {...control("linkedinUrl")}
          type="url"
          inputMode="url"
          autoCapitalize="none"
          spellCheck={false}
          maxLength={REGISTRATION_LIMITS.linkedinUrl.max}
        />,
      )}
      {collectCnic &&
        row(
          "cnic",
          "CNIC",
          "13 digits, like 12345-1234567-1. Only ShieldSpark admins can see it.",
          <input {...control("cnic")} type="text" inputMode="numeric" autoComplete="off" maxLength={15} />,
        )}

      <div>
        <TurnstileWidget
          siteKey={siteKey}
          resetCount={resetCount}
          onToken={(next) => {
            setToken(next);
            if (next) setWidgetProblem(null);
          }}
          onError={setWidgetProblem}
        />
        {widgetProblem && !token && (
          <p role="status" className="mt-2 text-sm text-muted">
            The security check had a problem. It will try again by itself. If it does not recover, reload the page.
            {/* Cloudflare's numeric code helps us find the cause. Anything else is not shown. */}
            {/^\d{3,8}$/.test(widgetProblem) && ` (Error code ${widgetProblem}.)`}
          </p>
        )}
      </div>
      <Button type="submit" disabled={submitting} className="w-full sm:w-auto sm:min-w-48">
        {submitting ? "Registering…" : "Register"}
      </Button>
    </form>
  );
}
