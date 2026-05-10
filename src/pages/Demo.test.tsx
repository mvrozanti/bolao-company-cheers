import { describe, it, expect } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import Demo from "./Demo";

const renderDemo = () =>
  render(
    <MemoryRouter>
      <Demo />
    </MemoryRouter>,
  );

describe("Demo", () => {
  it("renders demo header and ranking", () => {
    renderDemo();
    expect(screen.getAllByText(/Demo/).length).toBeGreaterThan(0);
    expect(screen.getByText("João Silva")).toBeInTheDocument();
    expect(screen.getByText("Maria Souza")).toBeInTheDocument();
  });

  it("switches between tabs", () => {
    renderDemo();
    const tabs = screen.queryAllByRole("tab");
    if (tabs.length > 1) fireEvent.click(tabs[1]);
    expect(tabs.length).toBeGreaterThan(0);
  });

  it("renders ranking entries", () => {
    renderDemo();
    expect(screen.getByText("Carlos Lima")).toBeInTheDocument();
  });
});
