import { describe, it, expect, vi, beforeEach } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";

const navigate = vi.fn();
vi.mock("react-router-dom", async () => {
  const actual = await vi.importActual<typeof import("react-router-dom")>("react-router-dom");
  return { ...actual, useNavigate: () => navigate };
});

const supabaseMock: any = {
  auth: {
    updateUser: vi.fn(async () => ({ error: null })),
  },
};
vi.mock("@/integrations/supabase/client", () => ({
  get supabase() {
    return supabaseMock;
  },
}));

import ResetPassword from "./ResetPassword";

beforeEach(() => {
  navigate.mockReset();
  supabaseMock.auth.updateUser = vi.fn(async () => ({ error: null }));
  window.location.hash = "";
});

const renderPage = () =>
  render(
    <MemoryRouter>
      <ResetPassword />
    </MemoryRouter>,
  );

describe("ResetPassword", () => {
  it("shows invalid-link state when hash lacks recovery", () => {
    renderPage();
    expect(screen.getByText(/inválido ou expirado/)).toBeInTheDocument();
  });

  it("shows form when hash includes type=recovery", () => {
    window.location.hash = "#access_token=x&type=recovery";
    renderPage();
    expect(screen.getByText(/Defina sua nova senha/)).toBeInTheDocument();
  });

  const getPasswordInputs = (): HTMLInputElement[] =>
    Array.from(document.querySelectorAll('input[type="password"]'));

  it("rejects non-matching passwords", async () => {
    window.location.hash = "#type=recovery";
    renderPage();
    const inputs = getPasswordInputs();
    fireEvent.change(inputs[0], { target: { value: "abcdef" } });
    fireEvent.change(inputs[1], { target: { value: "different" } });
    fireEvent.click(screen.getByRole("button", { name: /Redefinir/ }));
    await waitFor(() => expect(supabaseMock.auth.updateUser).not.toHaveBeenCalled());
  });

  it("submits matching passwords and navigates to /login", async () => {
    window.location.hash = "#type=recovery";
    renderPage();
    const inputs = getPasswordInputs();
    fireEvent.change(inputs[0], { target: { value: "abcdef" } });
    fireEvent.change(inputs[1], { target: { value: "abcdef" } });
    fireEvent.click(screen.getByRole("button", { name: /Redefinir/ }));
    await waitFor(() => expect(supabaseMock.auth.updateUser).toHaveBeenCalled());
    expect(navigate).toHaveBeenCalledWith("/login");
  });

  it("shows error when updateUser fails", async () => {
    supabaseMock.auth.updateUser = vi.fn(async () => ({ error: { message: "x" } }));
    window.location.hash = "#type=recovery";
    renderPage();
    const inputs = getPasswordInputs();
    fireEvent.change(inputs[0], { target: { value: "abcdef" } });
    fireEvent.change(inputs[1], { target: { value: "abcdef" } });
    fireEvent.click(screen.getByRole("button", { name: /Redefinir/ }));
    await waitFor(() => expect(supabaseMock.auth.updateUser).toHaveBeenCalled());
    expect(navigate).not.toHaveBeenCalled();
  });
});
