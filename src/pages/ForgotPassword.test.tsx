import { describe, it, expect, vi, beforeEach } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";

const authState: any = { resetPassword: vi.fn(async () => ({ error: null })) };
vi.mock("@/contexts/AuthContext", () => ({ useAuth: () => authState }));

import ForgotPassword from "./ForgotPassword";

beforeEach(() => {
  authState.resetPassword = vi.fn(async () => ({ error: null }));
});

const renderPage = () =>
  render(
    <MemoryRouter>
      <ForgotPassword />
    </MemoryRouter>,
  );

describe("ForgotPassword", () => {
  it("sends reset email and shows success state", async () => {
    renderPage();
    fireEvent.change(screen.getByLabelText(/E-mail/), { target: { value: "a@b.com" } });
    fireEvent.click(screen.getByRole("button", { name: /Enviar/ }));
    await waitFor(() => expect(authState.resetPassword).toHaveBeenCalledWith("a@b.com"));
    expect(await screen.findByText(/Verifique sua caixa de entrada/)).toBeInTheDocument();
  });

  it("shows error toast on failure", async () => {
    authState.resetPassword = vi.fn(async () => ({ error: { message: "boom" } }));
    renderPage();
    fireEvent.change(screen.getByLabelText(/E-mail/), { target: { value: "a@b.com" } });
    fireEvent.click(screen.getByRole("button", { name: /Enviar/ }));
    await waitFor(() => expect(authState.resetPassword).toHaveBeenCalled());
    expect(screen.queryByText(/Verifique sua caixa/)).toBeNull();
  });
});
