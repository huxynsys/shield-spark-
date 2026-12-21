"use client";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { askChat, type ChatTurn } from "@/lib/chat-client";
import { CHAT_LIMITS } from "@/lib/schemas/chat";

const GREETING = "Hi! Ask me about ShieldSpark events or this site. New to cybersecurity? Ask me where to start.";

/** Floating help chat. Answers come from the server; text is shown as plain text, never as HTML. */
export function ChatWidget() {
  const [open, setOpen] = useState(false);
  const [turns, setTurns] = useState<ChatTurn[]>([]);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const toggleRef = useRef<HTMLButtonElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open]);
  useEffect(() => {
    endRef.current?.scrollIntoView?.({ block: "end" });
  }, [turns, sending, error]);

  const close = () => {
    setOpen(false);
    toggleRef.current?.focus();
  };

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    const message = text.trim();
    if (!message || sending) return;
    setSending(true);
    setError("");
    setText("");
    const reply = await askChat(message, turns);
    setTurns((all): ChatTurn[] => [...all, { role: "user", text: message }, ...(reply.kind === "reply" ? [{ role: "model" as const, text: reply.text, signature: reply.signature }] : [])]);
    if (reply.kind === "failed") setError(reply.message);
    setSending(false);
    inputRef.current?.focus();
  }

  return (
    <div className="fixed bottom-4 right-4 z-50 flex flex-col items-end gap-3" onKeyDown={(e) => open && e.key === "Escape" && close()}>
      {open && (
        <section aria-label="ShieldSpark assistant" className="flex h-[min(32rem,calc(100dvh-11rem))] w-[calc(100vw-2rem)] max-w-sm flex-col overflow-hidden rounded-2xl border border-white/10 bg-surface-deep shadow-2xl">
          <header className="flex items-center justify-between border-b border-white/10 px-4 py-3">
            <h2 className="font-display text-sm font-semibold">Ask ShieldSpark</h2>
            <button type="button" onClick={close} className="min-h-11 min-w-11 rounded-full text-muted hover:text-foreground" aria-label="Close assistant">
              ✕
            </button>
          </header>
          <div role="log" aria-live="polite" aria-label="Conversation" className="flex-1 space-y-3 overflow-y-auto px-4 py-3 text-sm">
            <p className="max-w-[85%] rounded-2xl bg-surface px-3 py-2 text-foreground">{GREETING}</p>
            {turns.map((turn, i) => (
              <p key={i} className={turn.role === "user" ? "ml-auto max-w-[85%] whitespace-pre-wrap rounded-2xl bg-primary px-3 py-2 text-background" : "max-w-[85%] whitespace-pre-wrap rounded-2xl bg-surface px-3 py-2 text-foreground"}>
                <span className="sr-only">{turn.role === "user" ? "You: " : "Assistant: "}</span>
                {turn.text}
              </p>
            ))}
            {sending && <p role="status" className="text-muted">Thinking…</p>}
            {error && <p role="alert" className="rounded-xl border border-danger/60 px-3 py-2 text-danger">{error}</p>}
            <div ref={endRef} />
          </div>
          <form onSubmit={onSubmit} className="flex gap-2 border-t border-white/10 p-3">
            <label htmlFor="chat-input" className="sr-only">Your question</label>
            <input
              id="chat-input"
              ref={inputRef}
              value={text}
              onChange={(e) => setText(e.target.value)}
              maxLength={CHAT_LIMITS.message}
              autoComplete="off"
              placeholder="Type your question"
              className="min-h-11 min-w-0 flex-1 rounded-full border border-white/20 bg-background px-4 text-sm text-foreground placeholder:text-muted"
            />
            <button type="submit" disabled={sending || !text.trim()} className="min-h-11 rounded-full bg-linear-to-r from-primary-light to-primary px-5 text-sm font-semibold text-background disabled:cursor-not-allowed disabled:opacity-50">
              Send
            </button>
          </form>
        </section>
      )}
      <button
        ref={toggleRef}
        type="button"
        aria-expanded={open}
        onClick={() => (open ? close() : setOpen(true))}
        className="min-h-12 rounded-full bg-linear-to-r from-primary-light to-primary px-5 text-sm font-semibold text-background shadow-lg hover:opacity-90"
      >
        {open ? "Close chat" : "Ask a question"}
      </button>
    </div>
  );
}
