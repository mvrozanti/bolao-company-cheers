import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import NotFound from "./NotFound";

beforeEach(() => {
  vi.spyOn(console, "error").mockImplementation(() => {});
});

describe("NotFound", () => {
  it("renders 404 message and home link", () => {
    render(
      <MemoryRouter initialEntries={["/missing"]}>
        <NotFound />
      </MemoryRouter>,
    );
    expect(screen.getByText("404")).toBeInTheDocument();
    expect(screen.getByText(/Page not found/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Return to Home/ })).toBeInTheDocument();
  });
});
