import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import PageHeader from "./PageHeader";

describe("PageHeader", () => {
  it("renders title", () => {
    render(<PageHeader title="Hello" />);
    expect(screen.getByRole("heading", { name: "Hello" })).toBeInTheDocument();
  });

  it("renders description when provided", () => {
    render(<PageHeader title="t" description="some desc" />);
    expect(screen.getByText("some desc")).toBeInTheDocument();
  });

  it("does not render description when omitted", () => {
    const { container } = render(<PageHeader title="t" />);
    expect(container.querySelector("p")).toBeNull();
  });

  it("renders an action node", () => {
    render(<PageHeader title="t" action={<button>go</button>} />);
    expect(screen.getByRole("button", { name: "go" })).toBeInTheDocument();
  });
});
