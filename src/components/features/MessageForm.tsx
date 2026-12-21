"use client";
import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { useUnsavedChangesWarning } from "@/lib/use-unsaved-changes";
import { Button } from "@/components/ui/Button";
import { sendMessage } from "@/lib/message-client";
import { MESSAGE_LIMITS } from "@/lib/schemas/message";
import type { MessageKind } from "@/types/message";
import { TurnstileWidget } from "./TurnstileWidget";
type MessageFormProps = {
  kind: MessageKind;
  /** Public Turnstile site key. Without it the form refuses to run, because the server would reject every request. */
  siteKey: string | undefined;
};
type Phase = "editing" | "submitting" | "done";
type Field = "name" | "email" | "organisation" | "message";
const WAIT_FOR_CHECK = "Please wait for the security check to finish, then press Send message again.";
const CHECK_DID_NOT_LOAD = "The security check could not load. Reload the page, or turn off content blockers for this site, and try again.";
const LABELS: Record<Field, string> = { name: "Your name", email: "Email", organisation: "Organisation", message: "Message" };
const inputClass = (invalid: boolean) =>
  `mt-2 w-full rounded-xl border bg-background px-4 text-base ${invalid ? "border-danger" : "border-white/20"}`;
const HINTS: Partial<Record<Field, string>> = {
  email: "We reply to this address, for example name@mail.com.",
  organisation: "Your society, club, community or company.",
  message: `Up to ${MESSAGE_LIMITS.message.max} characters.`,
};
const EMPTY = { name: "", email: "", organisation: "", message: "" };
export function MessageForm({ kind, siteKey }: MessageFormProps) {
  const prefix = useId();
  const id = (field: Field) => `${prefix}-${field}`;
  const fields: Field[] = kind === "collaboration" ? ["name", "email", "organisation", "message"] : ["name", "email", "message"];
  const [values, setValues] = useState(EMPTY);
  const [phase, setPhase] = useState<Phase>("editing");
  useUnsavedChangesWarning(phase !== "done" && fields.some((field) => values[field].trim() !== ""));
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<Field, string>>>({});
  const [formMessage, setFormMessage] = useState<string | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [widgetProblem, setWidgetProblem] = useState<string | null>(null);
  const [resetCount, setResetCount] = useState(0);
  const [attention, setAttention] = useState(0);
  const summaryRef = useRef<HTMLDivElement>(null);
  const doneRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (attention > 0) summaryRef.current?.focus();
  }, [attention]);
  useEffect(() => {
    if (phase === "done") doneRef.current?.focus();
  }, [phase]);
  if (!siteKey) {
    return <p className="max-w-2xl text-muted">Sending messages online is not available right now. Please use the email or social links on this page.</p>;
  }
  if (phase === "done") {
    return (
      <div ref={doneRef} tabIndex={-1} role="status" className="max-w-2xl rounded-2xl border border-success/40 bg-surface p-6 outline-none">
        <h3 className="text-lg font-semibold text-success">Message sent</h3>
        <p className="mt-2 text-muted">Thank you, {values.name.trim()}. We have your message and will reply by email.</p>
        <Button href="/events" variant="secondary" className="mt-4 w-full sm:w-auto">
          Browse events
        </Button>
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
    const { organisation, ...rest } = values;
    const result = await sendMessage(kind, { ...rest, ...(kind === "collaboration" && { organisation }), turnstileToken: token });
    if (result.kind === "sent") {
      setPhase("done");
      return;
    }
    if (result.kind === "invalid") {
      const errors: Partial<Record<Field, string>> = {};
      for (const field of fields) if (result.fieldErrors[field]) errors[field] = result.fieldErrors[field];
      fail(result.fieldErrors.form ?? null, errors);
      return;
    }
    setToken(null);
    setResetCount((n) => n + 1);
    fail(result.message);
  }
  const problems = fields.filter((field) => fieldErrors[field]);
  const hasProblems = problems.length > 0 || formMessage !== null;
  const input = (field: Field) => {
    const common = {
      id: id(field),
      name: field,
      value: values[field],
      onChange: (e: { target: { value: string } }) => setValues((v) => ({ ...v, [field]: e.target.value })),
      "aria-required": true as const,
      "aria-invalid": Boolean(fieldErrors[field]),
      "aria-describedby": [HINTS[field] && `${id(field)}-hint`, fieldErrors[field] && `${id(field)}-error`].filter(Boolean).join(" ") || undefined,
      className: inputClass(Boolean(fieldErrors[field])),
    };
    if (field === "message") return <textarea {...common} rows={6} maxLength={MESSAGE_LIMITS.message.max} className={`${common.className} py-3`} />;
    if (field === "email") {
      return <input {...common} type="email" autoComplete="email" autoCapitalize="none" spellCheck={false} maxLength={254} className={`${common.className} min-h-11`} />;
    }
    const max = field === "name" ? MESSAGE_LIMITS.name.max : MESSAGE_LIMITS.organisation.max;
    return <input {...common} type="text" autoComplete={field === "name" ? "name" : "organization"} maxLength={max} className={`${common.className} min-h-11`} />;
  };
  return (
    <form onSubmit={onSubmit} noValidate aria-busy={submitting} className="max-w-xl space-y-5">
      {hasProblems && (
        <div ref={summaryRef} tabIndex={-1} className="rounded-xl border border-danger/60 bg-background p-4 outline-none">
          <p className="font-semibold text-danger">{problems.length > 0 ? "Please fix the following:" : "We could not send your message."}</p>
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
      {fields.map((field) => (
        <div key={field}>
          <label htmlFor={id(field)} className="font-semibold">
            {LABELS[field]}
          </label>
          {input(field)}
          {HINTS[field] && (
            <p id={`${id(field)}-hint`} className="mt-1 text-sm text-muted">
              {HINTS[field]}
            </p>
          )}
          {fieldErrors[field] && (
            <p id={`${id(field)}-error`} className="mt-1 text-sm text-danger">
              {fieldErrors[field]}
            </p>
          )}
        </div>
      ))}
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
            {/^\d{3,8}$/.test(widgetProblem) && ` (Error code ${widgetProblem}.)`}
          </p>
        )}
      </div>
      <Button type="submit" disabled={submitting} className="w-full sm:w-auto sm:min-w-48">
        {submitting ? "Sending…" : "Send message"}
      </Button>
    </form>
  );
}
