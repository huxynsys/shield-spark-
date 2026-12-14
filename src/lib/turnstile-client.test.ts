import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const scripts = () => [...document.head.querySelectorAll("script")];

describe("loadTurnstile", () => {
  beforeEach(() => {
    vi.resetModules();
    document.head.innerHTML = "";
    delete window.turnstile;
  });
  afterEach(() => {
    delete window.turnstile;
  });

  it("adds Cloudflare's script once with explicit rendering and resolves when the API appears", async () => {
    const { loadTurnstile, TURNSTILE_SCRIPT_SRC } = await import("./turnstile-client");
    const first = loadTurnstile();
    const second = loadTurnstile();

    expect(scripts()).toHaveLength(1);
    expect(scripts()[0].src).toBe(TURNSTILE_SCRIPT_SRC);
    expect(TURNSTILE_SCRIPT_SRC).toContain("render=explicit");

    const api = { ready: vi.fn(), render: vi.fn(), reset: vi.fn(), remove: vi.fn() };
    window.turnstile = api;
    scripts()[0].onload?.(new Event("load"));
    await expect(first).resolves.toBe(api);
    await expect(second).resolves.toBe(api);
  });

  it("does not add a script when the API is already there", async () => {
    const api = { ready: vi.fn(), render: vi.fn(), reset: vi.fn(), remove: vi.fn() };
    window.turnstile = api;
    const { loadTurnstile } = await import("./turnstile-client");
    await expect(loadTurnstile()).resolves.toBe(api);
    expect(scripts()).toHaveLength(0);
  });

  it("rejects, removes the script and allows a retry when the script cannot load", async () => {
    const { loadTurnstile } = await import("./turnstile-client");
    const attempt = loadTurnstile();
    scripts()[0].onerror?.(new Event("error"));
    await expect(attempt).rejects.toThrow("could not be loaded");
    expect(scripts()).toHaveLength(0);

    const retry = loadTurnstile();
    expect(scripts()).toHaveLength(1);
    window.turnstile = { ready: vi.fn(), render: vi.fn(), reset: vi.fn(), remove: vi.fn() };
    scripts()[0].onload?.(new Event("load"));
    await expect(retry).resolves.toBeDefined();
  });

  it("rejects when the script loads but does not provide the API", async () => {
    const { loadTurnstile } = await import("./turnstile-client");
    const attempt = loadTurnstile();
    scripts()[0].onload?.(new Event("load"));
    await expect(attempt).rejects.toThrow("did not start");
  });
});
