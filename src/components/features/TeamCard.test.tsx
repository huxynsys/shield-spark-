import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { TeamMember } from "@/types/content";

vi.mock("next/image", () => ({
  default: ({ src, alt, width, height }: { src: string; alt: string; width: number; height: number }) => (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt={alt} width={width} height={height} />
  ),
}));

import { TeamCard } from "./TeamCard";

const member = (patch: Partial<TeamMember> = {}): TeamMember => ({
  id: "t1",
  name: "Asha Khan",
  role: "Founder",
  skills: "Web security, CTFs",
  linkedinUrl: "https://www.linkedin.com/in/asha",
  photoUrl: null,
  sortOrder: 0,
  ...patch,
});

describe("TeamCard", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("shows the name as an h3 with the role and skills", () => {
    render(<TeamCard member={member()} />);
    expect(screen.getByRole("heading", { level: 3, name: "Asha Khan" })).toBeInTheDocument();
    expect(screen.getByText("Founder")).toBeInTheDocument();
    expect(screen.getByText("Skills: Web security, CTFs")).toBeInTheDocument();
  });

  it("shows initials, with no image, when there is no photo", () => {
    render(<TeamCard member={member()} />);
    expect(screen.getByText("AK")).toHaveAttribute("aria-hidden", "true");
    expect(screen.queryByRole("img")).not.toBeInTheDocument();
  });

  it("shows the photo when it is in our own storage", () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://abcd.supabase.co");
    const photoUrl = "https://abcd.supabase.co/storage/v1/object/public/site-images/asha.webp";
    render(<TeamCard member={member({ photoUrl })} />);
    expect(screen.getByRole("img", { name: "Photo of Asha Khan" })).toHaveAttribute("src", photoUrl);
    expect(screen.queryByText("AK")).not.toBeInTheDocument();
  });

  it("falls back to initials for a photo hosted elsewhere", () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://abcd.supabase.co");
    render(<TeamCard member={member({ photoUrl: "https://evil.example.com/a.png" })} />);
    expect(screen.queryByRole("img")).not.toBeInTheDocument();
    expect(screen.getByText("AK")).toBeInTheDocument();
  });

  it("links to LinkedIn with a name that says whose profile it is and that it opens a new tab", () => {
    render(<TeamCard member={member()} />);
    const link = screen.getByRole("link", { name: "LinkedIn profile of Asha Khan (opens in a new tab)" });
    expect(link).toHaveAttribute("href", "https://www.linkedin.com/in/asha");
    expect(link).toHaveAttribute("target", "_blank");
    expect(link).toHaveAttribute("rel", "noopener noreferrer");
  });

  it("leaves out skills and the LinkedIn link when they are not set", () => {
    render(<TeamCard member={member({ skills: null, linkedinUrl: null })} />);
    expect(screen.queryByText(/Skills:/)).not.toBeInTheDocument();
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
  });
});
