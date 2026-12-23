import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

type WidgetProps = { siteKey: string; resetCount: number; onToken: (token: string | null) => void; onError: (reason: string) => void };
const { submitRegistration, widget } = vi.hoisted(() => ({ submitRegistration: vi.fn(), widget: { current: null as unknown } }));
vi.mock("@/lib/registration-client", () => ({ submitRegistration }));
vi.mock("./TurnstileWidget", () => ({
  TurnstileWidget: (props: WidgetProps) => {
    widget.current = props;
    return <div data-testid="turnstile" />;
  },
}));

import { RegistrationForm } from "./RegistrationForm";

const ID = "3f2b8c1e-9d4a-4e7b-8a61-5c0d2f9e7b34";
const props = { eventId: ID, eventTitle: "Intro to CTF", whenText: "Tue 20 Jan 2099, 10:00 AM UTC", siteKey: "0xSITE" };
const w = () => widget.current as WidgetProps;
const give = (token: string | null) => act(() => w().onToken(token));

async function fill(name = "Asha Khan", email = "asha@mail.com") {
  const user = userEvent.setup();
  await user.type(screen.getByLabelText("Full name"), name);
  await user.type(screen.getByLabelText("Email"), email);
  await user.selectOptions(screen.getByLabelText("Student or professional"), "student");
  await user.type(screen.getByLabelText("University"), "FAST");
  await user.type(screen.getByLabelText("LinkedIn profile"), "https://linkedin.com/in/asha");
  return user;
}
const details = { participantType: "student", organisation: "FAST", linkedinUrl: "https://linkedin.com/in/asha" };

describe("RegistrationForm", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    widget.current = null;
  });

  it("explains that registration is unavailable, and offers the contact page, when there is no site key", () => {
    render(<RegistrationForm {...props} siteKey={undefined} />);
    expect(screen.getByText(/Online registration is not available/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "contact us" })).toHaveAttribute("href", "/contact");
    expect(screen.queryByTestId("turnstile")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Register" })).not.toBeInTheDocument();
  });

  it("shows labelled fields with browser autofill hints and a Register button", () => {
    render(<RegistrationForm {...props} />);
    const name = screen.getByLabelText("Full name");
    const email = screen.getByLabelText("Email");
    expect(name).toHaveAttribute("autocomplete", "name");
    expect(email).toHaveAttribute("type", "email");
    expect(email).toHaveAttribute("autocomplete", "email");
    expect(email).toHaveAccessibleDescription(/name@mail\.com/);
    expect(screen.getByRole("button", { name: "Register" })).toBeEnabled();
    expect(w().siteKey).toBe("0xSITE");
  });

  it("names the organisation field after the visitor's choice", async () => {
    render(<RegistrationForm {...props} />);
    expect(screen.getByLabelText("University or organization")).toBeInTheDocument();
    await userEvent.selectOptions(screen.getByLabelText("Student or professional"), "professional");
    expect(screen.getByLabelText("Organization")).toHaveAccessibleDescription(/company or organization/);
    expect(screen.getByLabelText("LinkedIn profile")).toHaveAttribute("type", "url");
  });
  it("has no CNIC field unless the event asks for it, and sends no CNIC", async () => {
    submitRegistration.mockResolvedValue({ kind: "registered", spotsLeft: 4 });
    render(<RegistrationForm {...props} />);
    expect(screen.queryByLabelText("CNIC")).not.toBeInTheDocument();
    const user = await fill();
    give("token-1");
    await user.click(screen.getByRole("button", { name: "Register" }));
    expect(submitRegistration.mock.calls[0][1]).not.toHaveProperty("cnic");
  });
  it("requires the CNIC before sending when the event asks for it, without using the token", async () => {
    submitRegistration.mockResolvedValue({ kind: "registered", spotsLeft: 4 });
    render(<RegistrationForm {...props} collectCnic />);
    const user = await fill();
    give("token-1");
    await user.click(screen.getByRole("button", { name: "Register" }));
    expect(submitRegistration).not.toHaveBeenCalled();
    expect(screen.getByLabelText("CNIC")).toHaveAccessibleDescription(/Enter your CNIC as 13 digits/);
    await user.type(screen.getByLabelText("CNIC"), "35202-1234567-1");
    await user.click(screen.getByRole("button", { name: "Register" }));
    expect(submitRegistration.mock.calls[0][1]).toMatchObject({ cnic: "35202-1234567-1", turnstileToken: "token-1" });
  });
  it("asks the visitor to wait, and sends nothing, when the security check has not finished", async () => {
    render(<RegistrationForm {...props} />);
    const user = await fill();
    await user.click(screen.getByRole("button", { name: "Register" }));
    expect(screen.getByText(/wait for the security check to finish/)).toBeInTheDocument();
    expect(submitRegistration).not.toHaveBeenCalled();
    expect(screen.getByLabelText("Full name")).toHaveValue("Asha Khan");
  });

  it("says the check could not load, instead of asking to wait, once the widget reported a problem", async () => {
    render(<RegistrationForm {...props} />);
    act(() => w().onError("script"));
    const user = await fill();
    await user.click(screen.getByRole("button", { name: "Register" }));
    expect(screen.getAllByText(/security check could not load/).length).toBeGreaterThan(0);
    expect(submitRegistration).not.toHaveBeenCalled();
  });

  it("sends the fields and the token, then shows the confirmation with the event and time", async () => {
    submitRegistration.mockResolvedValue({ kind: "registered", spotsLeft: 4 });
    render(<RegistrationForm {...props} />);
    const user = await fill("  Asha Khan ", "asha@mail.com");
    give("token-1");
    await user.click(screen.getByRole("button", { name: "Register" }));

    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("You are registered"));
    expect(submitRegistration).toHaveBeenCalledWith(ID, { name: "  Asha Khan ", email: "asha@mail.com", ...details, turnstileToken: "token-1" });
    const confirmation = screen.getByRole("status");
    expect(confirmation).toHaveTextContent("Asha Khan at Intro to CTF");
    expect(confirmation).toHaveTextContent("Tue 20 Jan 2099, 10:00 AM UTC");
    expect(screen.getByRole("heading", { level: 3, name: "You are registered" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Browse more events" })).toHaveAttribute("href", "/events");
    expect(screen.getByRole("link", { name: "Add to calendar (downloads a file)" })).toHaveAttribute("href", `/api/events/${ID}/calendar`);
    expect(confirmation).toHaveFocus();
    expect(screen.queryByRole("button", { name: "Register" })).not.toBeInTheDocument();
  });

  it("shows a loading state and ignores a second press while the request is running", async () => {
    let finish: (value: unknown) => void = () => undefined;
    submitRegistration.mockReturnValue(new Promise((resolve) => (finish = resolve)));
    render(<RegistrationForm {...props} />);
    const user = await fill();
    give("token-1");
    await user.click(screen.getByRole("button", { name: "Register" }));

    const button = await screen.findByRole("button", { name: "Registering…" });
    expect(button).toBeDisabled();
    await user.click(button);
    expect(submitRegistration).toHaveBeenCalledTimes(1);

    finish({ kind: "registered", spotsLeft: 1 });
    await waitFor(() => expect(screen.getByRole("status")).toBeInTheDocument());
  });

  it("shows each field's message beside the field, lists them in a focused summary, and keeps what was typed", async () => {
    submitRegistration.mockResolvedValue({
      kind: "invalid",
      fieldErrors: { name: "Name must be at least 2 characters.", email: "Enter an email like name@mail.com." },
    });
    render(<RegistrationForm {...props} />);
    const user = await fill("A", "nope");
    give("token-1");
    await user.click(screen.getByRole("button", { name: "Register" }));

    const name = await screen.findByLabelText("Full name");
    const email = screen.getByLabelText("Email");
    expect(name).toHaveAttribute("aria-invalid", "true");
    expect(name).toHaveAccessibleDescription(/at least 2 characters/);
    expect(email).toHaveAttribute("aria-invalid", "true");
    expect(email).toHaveAccessibleDescription(/Enter an email like name@mail\.com\./);
    expect(name).toHaveValue("A");
    expect(email).toHaveValue("nope");

    const summary = screen.getByText("Please fix the following:").parentElement as HTMLElement;
    expect(summary).toHaveFocus();
    await user.click(screen.getAllByRole("link", { name: "Name must be at least 2 characters." })[0]);
    expect(name).toHaveFocus();
  });

  it("keeps the same security token after a field error, because the server did not use it", async () => {
    submitRegistration.mockResolvedValue({ kind: "invalid", fieldErrors: { email: "Enter an email like name@mail.com." } });
    render(<RegistrationForm {...props} />);
    const user = await fill("Asha Khan", "nope");
    give("token-1");
    const before = w().resetCount;
    await user.click(screen.getByRole("button", { name: "Register" }));
    await screen.findByText("Please fix the following:");
    expect(w().resetCount).toBe(before);

    await user.click(screen.getByRole("button", { name: "Register" }));
    expect(submitRegistration.mock.calls[1][1]).toMatchObject({ turnstileToken: "token-1" });
  });

  it.each([
    ["a duplicate", "You are already registered for this event."],
    ["a full event", "Sorry, this event is full."],
    ["a network failure", "We could not reach the server. Check your connection and try again."],
  ])("shows the message for %s above the form, keeps the input, and asks for a fresh security token", async (_name, message) => {
    submitRegistration.mockResolvedValue({ kind: "failed", message });
    render(<RegistrationForm {...props} />);
    const user = await fill();
    give("token-1");
    const before = w().resetCount;
    await user.click(screen.getByRole("button", { name: "Register" }));

    expect(await screen.findByText(message)).toBeInTheDocument();
    expect(screen.getByText("We could not register you.").parentElement).toHaveFocus();
    expect(screen.getByLabelText("Full name")).toHaveValue("Asha Khan");
    expect(w().resetCount).toBe(before + 1);
    expect(screen.getByRole("button", { name: "Register" })).toBeEnabled();

    await user.click(screen.getByRole("button", { name: "Register" }));
    expect(submitRegistration).toHaveBeenCalledTimes(1);
    expect(screen.getByText(/wait for the security check/)).toBeInTheDocument();
  });

  it("clears the token when it expires, so an old one is never sent", async () => {
    render(<RegistrationForm {...props} />);
    const user = await fill();
    give("token-1");
    give(null);
    await user.click(screen.getByRole("button", { name: "Register" }));
    expect(submitRegistration).not.toHaveBeenCalled();
  });

  it("hides the widget problem note once a token arrives", () => {
    render(<RegistrationForm {...props} />);
    act(() => w().onError("script"));
    expect(screen.getByText(/security check had a problem/)).toBeInTheDocument();
    give("token-1");
    expect(screen.queryByText(/security check had a problem/)).not.toBeInTheDocument();
  });

  it("shows Cloudflare's numeric error code to help find the cause, and nothing else it might send", () => {
    render(<RegistrationForm {...props} />);
    act(() => w().onError("110200"));
    expect(screen.getByText(/Error code 110200\./)).toBeInTheDocument();
    act(() => w().onError("<b>x</b>"));
    expect(screen.queryByText(/Error code/)).not.toBeInTheDocument();
    act(() => w().onError("script"));
    expect(screen.queryByText(/Error code/)).not.toBeInTheDocument();
  });

  it("shows a form-level error from the server without field links", async () => {
    submitRegistration.mockResolvedValue({ kind: "invalid", fieldErrors: { form: "Something is wrong with the form. Please reload the page and try again." } });
    render(<RegistrationForm {...props} />);
    const user = await fill();
    give("token-1");
    await user.click(screen.getByRole("button", { name: "Register" }));
    expect(await screen.findByText(/Something is wrong with the form/)).toBeInTheDocument();
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
  });
});
