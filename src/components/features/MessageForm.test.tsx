import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
type WidgetProps = { onToken: (token: string | null) => void };
const { sendMessage, widget } = vi.hoisted(() => ({ sendMessage: vi.fn(), widget: { current: null as unknown } }));
vi.mock("@/lib/message-client", () => ({ sendMessage }));
vi.mock("./TurnstileWidget", () => ({
  TurnstileWidget: (props: WidgetProps) => {
    widget.current = props;
    return <div data-testid="turnstile" />;
  },
}));
import { MessageForm } from "./MessageForm";
const give = (token: string | null) => act(() => (widget.current as WidgetProps).onToken(token));
async function fill(withOrganisation = false) {
  const user = userEvent.setup();
  await user.type(screen.getByLabelText("Your name"), "Asha Khan");
  await user.type(screen.getByLabelText("Email"), "asha@mail.com");
  if (withOrganisation) await user.type(screen.getByLabelText("Organisation"), "Cyber Club");
  await user.type(screen.getByLabelText("Message"), "Hello, can we talk?");
  return user;
}
describe("MessageForm", () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });
  it("says sending is unavailable without a site key", () => {
    render(<MessageForm kind="contact" siteKey={undefined} />);
    expect(screen.getByText(/not available right now/)).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });
  it("shows the organisation field only for collaborations", () => {
    const { unmount } = render(<MessageForm kind="contact" siteKey="k" />);
    expect(screen.queryByLabelText("Organisation")).not.toBeInTheDocument();
    unmount();
    render(<MessageForm kind="collaboration" siteKey="k" />);
    expect(screen.getByLabelText("Organisation")).toBeInTheDocument();
  });
  it("asks the visitor to wait when the security check has no token, without sending", async () => {
    render(<MessageForm kind="contact" siteKey="k" />);
    const user = await fill();
    await user.click(screen.getByRole("button", { name: "Send message" }));
    expect(screen.getByText(/wait for the security check/)).toBeInTheDocument();
    expect(sendMessage).not.toHaveBeenCalled();
  });
  it("sends the fields with the token and shows a confirmation", async () => {
    sendMessage.mockResolvedValue({ kind: "sent" });
    render(<MessageForm kind="collaboration" siteKey="k" />);
    const user = await fill(true);
    give("tok");
    await user.click(screen.getByRole("button", { name: "Send message" }));
    expect(sendMessage).toHaveBeenCalledWith("collaboration", {
      name: "Asha Khan",
      email: "asha@mail.com",
      organisation: "Cyber Club",
      message: "Hello, can we talk?",
      turnstileToken: "tok",
    });
    expect(await screen.findByRole("status")).toHaveTextContent("Message sent");
  });
  it("does not send an organisation for contact messages", async () => {
    sendMessage.mockResolvedValue({ kind: "sent" });
    render(<MessageForm kind="contact" siteKey="k" />);
    const user = await fill();
    give("tok");
    await user.click(screen.getByRole("button", { name: "Send message" }));
    expect(sendMessage.mock.calls[0][1]).not.toHaveProperty("organisation");
  });
  it("shows field errors beside the fields and keeps the token for a retry", async () => {
    sendMessage.mockResolvedValue({ kind: "invalid", fieldErrors: { email: "Enter a valid email." } });
    render(<MessageForm kind="contact" siteKey="k" />);
    const user = await fill();
    give("tok");
    await user.click(screen.getByRole("button", { name: "Send message" }));
    expect(await screen.findByRole("link", { name: "Enter a valid email." })).toBeInTheDocument();
    expect(screen.getByLabelText("Email")).toHaveAttribute("aria-invalid", "true");
    await user.click(screen.getByRole("button", { name: "Send message" }));
    expect(sendMessage).toHaveBeenCalledTimes(2);
  });
  it("shows a server failure and needs a new token before the next try", async () => {
    sendMessage.mockResolvedValue({ kind: "failed", message: "Too many attempts." });
    render(<MessageForm kind="contact" siteKey="k" />);
    const user = await fill();
    give("tok");
    await user.click(screen.getByRole("button", { name: "Send message" }));
    expect(await screen.findByText("Too many attempts.")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Send message" }));
    expect(sendMessage).toHaveBeenCalledTimes(1);
  });
});
