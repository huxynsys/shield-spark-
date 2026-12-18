"use client";

import { useEffect, useRef } from "react";
import { loadTurnstile } from "@/lib/turnstile-client";

type TurnstileWidgetProps = {
  siteKey: string;
  /** A fresh token, or null when the token expired or was cleared. Tokens work once and last five minutes. */
  onToken: (token: string | null) => void;
  /**
   * The check could not load or reported an error. Cloudflare retries by itself, so this is informational.
   * The reason is Cloudflare's numeric error code, or "script" when its script could not load.
   */
  onError: (reason: string) => void;
  /** Increase this number to get a fresh token (after a token has been used). */
  resetCount: number;
};

/** Cloudflare Turnstile spam check. The server must still verify every token; this only produces it. */
export function TurnstileWidget({ siteKey, onToken, onError, resetCount }: TurnstileWidgetProps) {
  const container = useRef<HTMLDivElement>(null);
  const widgetId = useRef<string | null>(null);
  const handlers = useRef({ onToken, onError });

  // Keep the latest callbacks without re-creating the widget (which would throw away a solved check).
  useEffect(() => {
    handlers.current = { onToken, onError };
  });

  useEffect(() => {
    let cancelled = false;
    loadTurnstile()
      .then((api) => {
        if (cancelled) return;
        // The script has loaded (onload), so render now. turnstile.ready() is only for scripts loaded without async,
        // and Cloudflare warns it never fires for a script added this way.
        if (cancelled || !container.current) return;
        widgetId.current = api.render(container.current, {
          sitekey: siteKey,
          theme: "dark",
          size: "flexible",
          callback: (token) => handlers.current.onToken(token),
          "expired-callback": () => handlers.current.onToken(null),
          "timeout-callback": () => handlers.current.onToken(null),
          "error-callback": (code) => {
            handlers.current.onToken(null);
            handlers.current.onError(code ?? "unknown");
          },
        });
      })
      .catch(() => {
        if (!cancelled) handlers.current.onError("script");
      });

    return () => {
      cancelled = true;
      if (widgetId.current !== null) window.turnstile?.remove(widgetId.current);
      widgetId.current = null;
    };
  }, [siteKey]);

  useEffect(() => {
    if (resetCount > 0 && widgetId.current !== null) window.turnstile?.reset(widgetId.current);
  }, [resetCount]);

  return <div ref={container} className="min-h-[65px]" />;
}
