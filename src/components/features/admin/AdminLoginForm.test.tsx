import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
type WidgetProps = { onToken: (token: string | null) => void };
const m = vi.hoisted(() => ({ signIn: vi.fn(), replace: vi.fn(), refresh: vi.fn(), widget: { current: null as unknown } }));
vi.mock("@/lib/admin-client", () => ({ signIn: m.signIn }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ replace: m.replace, refresh: m.refresh }) }));
vi.mock("../TurnstileWidget", () => ({
  TurnstileWidget: (props: WidgetProps) => {
    m.widget.current = props;
    return <div data-testid="turnstile" />;
  },
}));
import { AdminLoginForm } from "./AdminLoginForm";
const give = (token: string | null) => act(() => (m.widget.current as WidgetProps).onToken(token));
async function fill() {
  const user = userEvent.setup();
  await user.type(screen.getByLabelText("Email"), "admin@mail.com");
  await user.type(screen.getByLabelText("Password"), "correct horse");
  return user;
}
describe("AdminLoginForm", () => {
  beforeEach(() => vi.resetAllMocks());
  it("explains the problem when there is no site key", () => {
    render(<AdminLoginForm siteKey={undefined} />);
    expect(screen.getByRole("alert")).toHaveTextContent(/site key is missing/);
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });
  it("never submits as a GET, so the password cannot end up in the address if scripts have not loaded", () => {
    const { container } = render(<AdminLoginForm siteKey="k" />);
    expect(container.querySelector("form")).toHaveAttribute("method", "post");
  });
  it("uses a masked password field with the right autofill hints", () => {
    render(<AdminLoginForm siteKey="k" />);
    expect(screen.getByLabelText("Password")).toHaveAttribute("type", "password");
    expect(screen.getByLabelText("Password")).toHaveAttribute("autocomplete", "current-password");
  });
  it("explains an address that cannot keep the session cookie, without sending the password", async () => {
    vi.stubGlobal("isSecureContext", false);
    try {
      render(<AdminLoginForm siteKey="k" />);
      const user = await fill();
      give("token");
      await user.click(screen.getByRole("button", { name: "Sign in" }));
      expect(screen.getByRole("alert")).toHaveTextContent(/http:\/\/localhost:3000/);
      expect(m.signIn).not.toHaveBeenCalled();
    } finally {
      vi.unstubAllGlobals();
    }
  });
  it("waits for the security check before sending", async () => {
    render(<AdminLoginForm siteKey="k" />);
    const user = await fill();
    await user.click(screen.getByRole("button", { name: "Sign in" }));
    expect(screen.getByRole("alert")).toHaveTextContent(/wait for the security check/);
    expect(m.signIn).not.toHaveBeenCalled();
  });
  it("sends the details with the token and opens the dashboard", async () => {
    m.signIn.mockResolvedValue({ kind: "signed_in" });
    render(<AdminLoginForm siteKey="k" />);
    const user = await fill();
    give("tok");
    await user.click(screen.getByRole("button", { name: "Sign in" }));
    expect(m.signIn).toHaveBeenCalledWith({ email: "admin@mail.com", password: "correct horse", turnstileToken: "tok" });
    expect(m.replace).toHaveBeenCalledWith("/admin");
    expect(m.refresh).toHaveBeenCalled();
  });
  it("shows the generic message for wrong credentials and needs a new token", async () => {
    m.signIn.mockResolvedValue({ kind: "failed", message: "Email or password is incorrect." });
    render(<AdminLoginForm siteKey="k" />);
    const user = await fill();
    give("tok");
    await user.click(screen.getByRole("button", { name: "Sign in" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Email or password is incorrect.");
    expect(m.replace).not.toHaveBeenCalled();
    await user.click(screen.getByRole("button", { name: "Sign in" }));
    expect(m.signIn).toHaveBeenCalledTimes(1);
  });
  it("shows field errors beside the fields", async () => {
    m.signIn.mockResolvedValue({ kind: "invalid", fieldErrors: { email: "Enter a valid email address." } });
    render(<AdminLoginForm siteKey="k" />);
    const user = await fill();
    give("tok");
    await user.click(screen.getByRole("button", { name: "Sign in" }));
    expect(await screen.findByText("Enter a valid email address.")).toBeInTheDocument();
    expect(screen.getByLabelText("Email")).toHaveAttribute("aria-invalid", "true");
  });
});
