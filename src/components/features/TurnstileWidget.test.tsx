import { render, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { TurnstileOptions } from "@/lib/turnstile-client";

const { loadTurnstile } = vi.hoisted(() => ({ loadTurnstile: vi.fn() }));
vi.mock("@/lib/turnstile-client", () => ({ loadTurnstile }));

import { TurnstileWidget } from "./TurnstileWidget";

function fakeApi() {
  const state: { options?: TurnstileOptions } = {};
  const api = {
    ready: vi.fn((callback: () => void) => callback()),
    render: vi.fn((_container: HTMLElement, options: TurnstileOptions) => {
      state.options = options;
      return "widget-1";
    }),
    reset: vi.fn(),
    remove: vi.fn(),
  };
  return { api, state };
}

describe("TurnstileWidget", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    delete window.turnstile;
  });

  it("renders a dark, flexible widget with the site key after the script is ready", async () => {
    const { api, state } = fakeApi();
    loadTurnstile.mockResolvedValue(api);
    render(<TurnstileWidget siteKey="0xSITE" onToken={vi.fn()} onError={vi.fn()} resetCount={0} />);
    await waitFor(() => expect(api.render).toHaveBeenCalledTimes(1));
    expect(state.options).toMatchObject({ sitekey: "0xSITE", theme: "dark", size: "flexible" });
  });

  it("reports a token, and clears it when the token expires or the challenge times out", async () => {
    const { api, state } = fakeApi();
    loadTurnstile.mockResolvedValue(api);
    const onToken = vi.fn();
    render(<TurnstileWidget siteKey="0xSITE" onToken={onToken} onError={vi.fn()} resetCount={0} />);
    await waitFor(() => expect(state.options).toBeDefined());

    state.options?.callback("token-1");
    state.options?.["expired-callback"]?.();
    state.options?.["timeout-callback"]?.();
    expect(onToken.mock.calls).toEqual([["token-1"], [null], [null]]);
  });

  it("clears the token and reports a problem when the widget errors", async () => {
    const { api, state } = fakeApi();
    loadTurnstile.mockResolvedValue(api);
    const onToken = vi.fn();
    const onError = vi.fn();
    render(<TurnstileWidget siteKey="0xSITE" onToken={onToken} onError={onError} resetCount={0} />);
    await waitFor(() => expect(state.options).toBeDefined());

    state.options?.["error-callback"]?.("110200");
    expect(onToken).toHaveBeenCalledWith(null);
    expect(onError).toHaveBeenCalledWith("110200");
    state.options?.["error-callback"]?.();
    expect(onError).toHaveBeenLastCalledWith("unknown");
  });

  it("reports a problem when the script cannot load", async () => {
    loadTurnstile.mockRejectedValue(new Error("blocked"));
    const onError = vi.fn();
    render(<TurnstileWidget siteKey="0xSITE" onToken={vi.fn()} onError={onError} resetCount={0} />);
    await waitFor(() => expect(onError).toHaveBeenCalledWith("script"));
  });

  it("uses the newest callbacks without re-creating the widget", async () => {
    const { api, state } = fakeApi();
    loadTurnstile.mockResolvedValue(api);
    const first = vi.fn();
    const second = vi.fn();
    const { rerender } = render(<TurnstileWidget siteKey="0xSITE" onToken={first} onError={vi.fn()} resetCount={0} />);
    await waitFor(() => expect(state.options).toBeDefined());

    rerender(<TurnstileWidget siteKey="0xSITE" onToken={second} onError={vi.fn()} resetCount={0} />);
    state.options?.callback("token-2");
    expect(api.render).toHaveBeenCalledTimes(1);
    expect(first).not.toHaveBeenCalled();
    expect(second).toHaveBeenCalledWith("token-2");
  });

  it("asks for a fresh token when resetCount goes up, and not before", async () => {
    const { api } = fakeApi();
    loadTurnstile.mockResolvedValue(api);
    window.turnstile = api;
    const { rerender } = render(<TurnstileWidget siteKey="0xSITE" onToken={vi.fn()} onError={vi.fn()} resetCount={0} />);
    await waitFor(() => expect(api.render).toHaveBeenCalled());
    expect(api.reset).not.toHaveBeenCalled();

    rerender(<TurnstileWidget siteKey="0xSITE" onToken={vi.fn()} onError={vi.fn()} resetCount={1} />);
    expect(api.reset).toHaveBeenCalledWith("widget-1");
  });

  it("removes the widget when it leaves the page, and ignores a script that finishes loading afterwards", async () => {
    const { api } = fakeApi();
    loadTurnstile.mockResolvedValue(api);
    window.turnstile = api;
    const { unmount } = render(<TurnstileWidget siteKey="0xSITE" onToken={vi.fn()} onError={vi.fn()} resetCount={0} />);
    await waitFor(() => expect(api.render).toHaveBeenCalled());
    unmount();
    expect(api.remove).toHaveBeenCalledWith("widget-1");

    let finish: (value: unknown) => void = () => undefined;
    loadTurnstile.mockReturnValue(new Promise((resolve) => (finish = resolve)));
    const late = render(<TurnstileWidget siteKey="0xOTHER" onToken={vi.fn()} onError={vi.fn()} resetCount={0} />);
    late.unmount();
    finish(api);
    await Promise.resolve();
    expect(api.render).toHaveBeenCalledTimes(1);
  });
});
