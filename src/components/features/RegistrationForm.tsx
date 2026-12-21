"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { useUnsavedChangesWarning } from "@/lib/use-unsaved-changes";
import { Button } from "@/components/ui/Button";
import { submitRegistration } from "@/lib/registration-client";
import { TurnstileWidget } from "./TurnstileWidget";

type RegistrationFormProps = {
  eventId: string;
  eventTitle: string;
  /** The event time, already formatted with its time zone, so the confirmation can repeat it. */
  whenText: string;
  /** Public Turnstile site key. Without it the form refuses to run, because the server would reject every request. */
  siteKey: string | undefined;
};

type Phase = "editing" | "submitting" | "done";
type Field = "name" | "email";
const FIELDS: readonly Field[] = ["name", "email"];

const WAIT_FOR_CHECK = "Please wait for the security check to finish, then press Register again.";
const CHECK_DID_NOT_LOAD = "The security check could not load. Reload the page, or turn off content blockers for this site, and try again.";

const inputClass = (invalid: boolean) =>
  `mt-2 min-h-11 w-full rounded-xl border bg-background px-4 text-base ${invalid ? "border-danger" : "border-white/20"}`;

export function RegistrationForm({ eventId, eventTitle, whenText, siteKey }: RegistrationFormProps) {
  const prefix = useId();
  const id = (field: Field) => `${prefix}-${field}`;

  const [values, setValues] = useState({ name: "", email: "" });
  const [phase, setPhase] = useState<Phase>("editing");
  useUnsavedChangesWarning(phase !== "done" && (values.name.trim() !== "" || values.email.trim() !== ""));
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

    if (!token) {
      fail(widgetProblem ? CHECK_DID_NOT_LOAD : WAIT_FOR_CHECK);
      return;
    }

    setPhase("submitting");
    const result = await submitRegistration(eventId, { name: values.name, email: values.email, turnstileToken: token });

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
  const described = (field: Field, hint: string) => [hint, fieldErrors[field] ? `${id(field)}-error` : null].filter(Boolean).join(" ");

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

      <div>
        <label htmlFor={id("name")} className="font-semibold">
          Full name
        </label>
        <input
          id={id("name")}
          name="name"
          type="text"
          autoComplete="name"
          maxLength={80}
          value={values.name}
          onChange={(e) => setValues((v) => ({ ...v, name: e.target.value }))}
          aria-required="true"
          aria-invalid={Boolean(fieldErrors.name)}
          aria-describedby={described("name", `${id("name")}-hint`)}
          className={inputClass(Boolean(fieldErrors.name))}
        />
        <p id={`${id("name")}-hint`} className="mt-1 text-sm text-muted">
          As you want it on the attendee list.
        </p>
        {fieldErrors.name && (
          <p id={`${id("name")}-error`} className="mt-1 text-sm text-danger">
            {fieldErrors.name}
          </p>
        )}
      </div>

      <div>
        <label htmlFor={id("email")} className="font-semibold">
          Email
        </label>
        <input
          id={id("email")}
          name="email"
          type="email"
          autoComplete="email"
          autoCapitalize="none"
          spellCheck={false}
          maxLength={254}
          value={values.email}
          onChange={(e) => setValues((v) => ({ ...v, email: e.target.value }))}
          aria-required="true"
          aria-invalid={Boolean(fieldErrors.email)}
          aria-describedby={described("email", `${id("email")}-hint`)}
          className={inputClass(Boolean(fieldErrors.email))}
        />
        <p id={`${id("email")}-hint`} className="mt-1 text-sm text-muted">
          For example name@mail.com. Used only for this registration.
        </p>
        {fieldErrors.email && (
          <p id={`${id("email")}-error`} className="mt-1 text-sm text-danger">
            {fieldErrors.email}
          </p>
        )}
      </div>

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
