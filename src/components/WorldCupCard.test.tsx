import { describe, it, expect, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}));

import WorldCupCard from "./WorldCupCard";

describe("WorldCupCard", () => {
  it("renders fallback message when name or company missing", () => {
    render(<WorldCupCard name="" companyName="Acme" />);
    expect(screen.getByText(/cadastrados/)).toBeInTheDocument();
  });

  it("renders tabs and buttons when data is present", async () => {
    render(<WorldCupCard name="Alice" companyName="Acme" />);
    expect(screen.getByRole("tab", { name: /Quadrado/ })).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: /Horizontal/ })).toBeInTheDocument();
    await waitFor(() =>
      expect(screen.getByRole("button", { name: /Baixar/ })).not.toBeDisabled(),
    );
  });

  it("switches format when horizontal tab is clicked", async () => {
    render(<WorldCupCard name="Alice" companyName="Acme" />);
    await waitFor(() =>
      expect(screen.getByRole("button", { name: /Baixar/ })).not.toBeDisabled(),
    );
    const horizontal = screen.getByRole("tab", { name: /Horizontal/ });
    const user = userEvent.setup();
    await user.click(horizontal);
    await waitFor(
      () =>
        expect(
          screen.getByRole("tab", { name: /Horizontal/ }).getAttribute("data-state"),
        ).toBe("active"),
      { timeout: 3000 },
    );
  });

  it("triggers download when Baixar is clicked after generation", async () => {
    render(<WorldCupCard name="Alice Last" companyName="Acme" avatarUrl="https://x/y.png" />);
    const dl = screen.getByRole("button", { name: /Baixar/ });
    await waitFor(() => expect(dl).not.toBeDisabled());
    fireEvent.click(dl);
    const sonner = await import("sonner");
    await waitFor(() => expect((sonner.toast.success as any).mock.calls.length).toBeGreaterThan(0));
  });

  it("regenerates when Gerar card is clicked", async () => {
    render(<WorldCupCard name="A B" companyName="Acme" />);
    await waitFor(() =>
      expect(screen.getByRole("button", { name: /Baixar/ })).not.toBeDisabled(),
    );
    const btn = screen.getByRole("button", { name: /Gerar card/ });
    fireEvent.click(btn);
    await waitFor(() => expect(btn).not.toBeDisabled());
  });
});
