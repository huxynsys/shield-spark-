import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { askChat } = vi.hoisted(() => ({ askChat: vi.fn() }));
vi.mock("@/lib/chat-client", () => ({ askChat }));
import { ChatWidget } from "./ChatWidget";

describe("ChatWidget", () => {
  beforeEach(() => vi.resetAllMocks());

  it("is closed at first and opens with the input focused", async () => {
    const user = userEvent.setup();
    render(<ChatWidget />);
    expect(screen.queryByRole("region", { name: "ShieldSpark assistant" })).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Ask a question" }));
    expect(screen.getByRole("region", { name: "ShieldSpark assistant" })).toBeInTheDocument();
    expect(screen.getByLabelText("Your question")).toHaveFocus();
    expect(screen.getByLabelText("Your question")).toHaveAttribute("maxlength", "500");
  });

  it("sends the question with earlier turns and shows the reply as plain text", async () => {
    askChat.mockResolvedValueOnce({ kind: "reply", text: "<b>CTF Night</b> is on Friday.", signature: "sig1" });
    const user = userEvent.setup();
    render(<ChatWidget />);
    await user.click(screen.getByRole("button", { name: "Ask a question" }));
    await user.type(screen.getByLabelText("Your question"), "Next event?{Enter}");
    expect(askChat).toHaveBeenCalledWith("Next event?", []);
    expect(await screen.findByText(/<b>CTF Night<\/b> is on Friday\./)).toBeInTheDocument();
    askChat.mockResolvedValueOnce({ kind: "reply", text: "Ok", signature: "sig2" });
    await user.type(screen.getByLabelText("Your question"), "More?{Enter}");
    expect(askChat).toHaveBeenLastCalledWith("More?", [
      { role: "user", text: "Next event?" },
      { role: "model", text: "<b>CTF Night</b> is on Friday.", signature: "sig1" },
    ]);
  });

  it("shows a clear error, keeps the conversation and lets the visitor try again", async () => {
    askChat.mockResolvedValueOnce({ kind: "failed", message: "The assistant is busy. Please try again in a minute." });
    const user = userEvent.setup();
    render(<ChatWidget />);
    await user.click(screen.getByRole("button", { name: "Ask a question" }));
    await user.type(screen.getByLabelText("Your question"), "Hello{Enter}");
    expect(await screen.findByRole("alert")).toHaveTextContent("The assistant is busy");
    expect(screen.getByText("Hello")).toBeInTheDocument();
    expect(screen.getByLabelText("Your question")).toBeEnabled();
  });

  it("does not send blank input", async () => {
    const user = userEvent.setup();
    render(<ChatWidget />);
    await user.click(screen.getByRole("button", { name: "Ask a question" }));
    expect(screen.getByRole("button", { name: "Send" })).toBeDisabled();
    await user.type(screen.getByLabelText("Your question"), "   {Enter}");
    expect(askChat).not.toHaveBeenCalled();
  });

  it("closes with Escape or the close button and returns focus to the toggle", async () => {
    const user = userEvent.setup();
    render(<ChatWidget />);
    const toggle = screen.getByRole("button", { name: "Ask a question" });
    await user.click(toggle);
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("region", { name: "ShieldSpark assistant" })).not.toBeInTheDocument();
    expect(toggle).toHaveFocus();
    await user.click(toggle);
    await user.click(screen.getByRole("button", { name: "Close assistant" }));
    expect(toggle).toHaveFocus();
  });
});
