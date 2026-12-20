"use client";
import { useRouter } from "next/navigation";
import { useId, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { signIn } from "@/lib/admin-client";
import { TurnstileWidget } from "../TurnstileWidget";
const inputClass = (invalid: boolean) =>
  `mt-2 min-h-11 w-full rounded-xl border bg-background px-4 text-base ${invalid ? "border-danger" : "border-white/20"}`;
type Field = "email" | "password";
/** Admin sign-in. Wrong credentials always show the server's one generic message. */
export function AdminLoginForm({ siteKey }: { siteKey: string | undefined }) {
  const router = useRouter();
  const prefix = useId();
  const [values, setValues] = useState({ email: "", password: "" });
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});
  const [message, setMessage] = useState<string | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [resetCount, setResetCount] = useState(0);
  const [busy, setBusy] = useState(false);
  if (!siteKey) return <p role="alert" className="text-danger">Sign-in is not set up: the Turnstile site key is missing.</p>;
  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setErrors({});
    setMessage(null);
    // The session cookie is Secure, so browsers keep it only on https or http://localhost. Elsewhere sign-in would seem to work and then return here.
    if (window.isSecureContext === false) {
      setMessage("This address cannot keep an admin session. Open the site as http://localhost:3000 (or over https) and sign in there.");
      return;
    }
    if (!token) {
      setMessage("Please wait for the security check to finish, then press Sign in again.");
      return;
    }
    setBusy(true);
    const result = await signIn({ ...values, turnstileToken: token });
    if (result.kind === "signed_in") {
      router.replace("/admin");
      router.refresh();
      return;
    }
    setBusy(false);
    if (result.kind === "invalid") {
      setErrors({ email: result.fieldErrors.email, password: result.fieldErrors.password });
      setMessage(result.fieldErrors.form ?? null);
      return;
    }
    setToken(null);
    setResetCount((n) => n + 1);
    setMessage(result.message);
  }
  const field = (name: Field, label: string, type: string, autoComplete: string) => (
    <div>
      <label htmlFor={`${prefix}-${name}`} className="font-semibold">
        {label}
      </label>
      <input
        id={`${prefix}-${name}`}
        name={name}
        type={type}
        autoComplete={autoComplete}
        autoCapitalize="none"
        spellCheck={false}
        maxLength={name === "email" ? 254 : 200}
        value={values[name]}
        onChange={(e) => setValues((v) => ({ ...v, [name]: e.target.value }))}
        aria-invalid={Boolean(errors[name])}
        aria-describedby={errors[name] ? `${prefix}-${name}-error` : undefined}
        className={inputClass(Boolean(errors[name]))}
      />
      {errors[name] && (
        <p id={`${prefix}-${name}-error`} className="mt-1 text-sm text-danger">
          {errors[name]}
        </p>
      )}
    </div>
  );
  return (
    <form method="post" onSubmit={onSubmit} noValidate aria-busy={busy} className="space-y-5">
      {message && (
        <p role="alert" className="rounded-xl border border-danger/60 bg-background p-4 text-sm">
          {message}
        </p>
      )}
      {field("email", "Email", "email", "username")}
      {field("password", "Password", "password", "current-password")}
      <TurnstileWidget siteKey={siteKey} resetCount={resetCount} onToken={setToken} onError={() => setToken(null)} />
      <Button type="submit" disabled={busy} className="w-full">
        {busy ? "Signing in…" : "Sign in"}
      </Button>
    </form>
  );
}
