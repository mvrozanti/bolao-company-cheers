import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import UserAvatar from "./UserAvatar";

describe("UserAvatar", () => {
  it("uses ? when name is missing", () => {
    render(<UserAvatar />);
    expect(screen.getByText("?")).toBeInTheDocument();
  });

  it("uses single initial when name is one word", () => {
    render(<UserAvatar name="Alice" />);
    expect(screen.getByText("A")).toBeInTheDocument();
  });

  it("uses first+last initials when name has multiple words", () => {
    render(<UserAvatar name="Alice Wonder Land" />);
    expect(screen.getByText("AL")).toBeInTheDocument();
  });

  it("renders with ring=false (no ring classes)", () => {
    const { container } = render(<UserAvatar name="A" ring={false} />);
    expect(container.querySelector(".ring-2")).toBeNull();
  });

  it("renders ring by default", () => {
    const { container } = render(<UserAvatar name="A" />);
    expect(container.querySelector(".ring-2")).not.toBeNull();
  });

  it("renders fallback initial when url is provided (image not yet loaded)", () => {
    render(<UserAvatar name="Bob" url="https://x/img.png" loading="eager" />);
    // Radix Avatar shows fallback until image loads; in jsdom images don't load
    expect(screen.getByText("B")).toBeInTheDocument();
  });

  it("produces deterministic initial for empty fallback color", () => {
    const { container } = render(<UserAvatar name={null} />);
    expect(container.textContent).toContain("?");
  });
});
