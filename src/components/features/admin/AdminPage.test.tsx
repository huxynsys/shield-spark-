import { render, screen } from "@testing-library/react";
import Link from "next/link";
import { describe, expect, it } from "vitest";
import { AdminPageHeader, AdminTable, EmptyState } from "./AdminPage";
describe("AdminPageHeader", () => {
  it("shows one h1, the help line and the actions", () => {
    render(<AdminPageHeader title="Events" description="Every event, newest first." actions={<Link href="/admin/events/new">New event</Link>} />);
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(screen.getByRole("heading", { level: 1, name: "Events" })).toHaveClass("font-display");
    expect(screen.getByText("Every event, newest first.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "New event" })).toBeInTheDocument();
  });
  it("leaves out the help line and actions when not given", () => {
    const { container } = render(<AdminPageHeader title="Team" />);
    expect(container.querySelectorAll("p")).toHaveLength(0);
  });
});
describe("AdminTable", () => {
  it("wraps a table in a sideways-scrolling frame", () => {
    render(<AdminTable><table><tbody><tr><td>cell</td></tr></tbody></table></AdminTable>);
    expect(screen.getByRole("table").parentElement).toHaveClass("overflow-x-auto");
  });
});
describe("EmptyState", () => {
  it("explains the empty list as an h2 and offers the action", () => {
    render(<EmptyState icon="calendar" title="No events yet" action={<Link href="/admin/events/new">Create event</Link>}>Students can register once you add one.</EmptyState>);
    expect(screen.getByRole("heading", { level: 2, name: "No events yet" })).toHaveClass("font-display");
    expect(screen.getByText("Students can register once you add one.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Create event" })).toBeInTheDocument();
  });
});
