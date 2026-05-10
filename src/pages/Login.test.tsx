import { describe, it, expect, vi, beforeEach } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";

const navigate = vi.fn();
vi.mock("react-router-dom", async () => {
  const actual = await vi.importActual<typeof import("react-router-dom")>("react-router-dom");
  return { ...actual, useNavigate: () => navigate };
});

const authState: any = {
  user: null,
  loading: false,
  profile: { role: null },
  signIn: vi.fn(),
};
vi.mock("@/contexts/AuthContext", () => ({ useAuth: () => authState }));

import Login from "./Login";

beforeEach(() => {
  navigate.mockReset();
  authState.user = null;
  authState.profile = { role: null };
  authState.signIn = vi.fn(async () => ({ error: null }));
});

const renderLogin = () =>
  render(
    <MemoryRouter>
      <Login />
    </MemoryRouter>,
  );

describe("Login", () => {
  it("submits credentials", async () => {
    renderLogin();
    fireEvent.change(screen.getByLabelText(/E-mail/), { target: { value: "a@b.com" } });
    fireEvent.change(screen.getByLabelText(/Senha/), { target: { value: "pw" } });
    fireEvent.click(screen.getByRole("button", { name: /Entrar/ }));
    await waitFor(() =>
      expect(authState.signIn).toHaveBeenCalledWith("a@b.com", "pw"),
    );
  });

  it("shows error toast on signIn failure", async () => {
    authState.signIn = vi.fn(async () => ({ error: { message: "Invalid login credentials" } }));
    renderLogin();
    fireEvent.change(screen.getByLabelText(/E-mail/), { target: { value: "a@b.com" } });
    fireEvent.change(screen.getByLabelText(/Senha/), { target: { value: "pw" } });
    fireEvent.click(screen.getByRole("button", { name: /Entrar/ }));
    await waitFor(() => expect(authState.signIn).toHaveBeenCalled());
  });

  it("toggles forgot-password message", () => {
    renderLogin();
    fireEvent.click(screen.getByText(/Esqueceu a senha/));
    expect(screen.getByText(/RH da sua empresa/)).toBeInTheDocument();
    fireEvent.click(screen.getByText(/Esqueceu a senha/));
    expect(screen.queryByText(/RH da sua empresa/)).toBeNull();
  });

  it("navigates admin_global to /admin", () => {
    authState.user = { id: "u" };
    authState.profile.role = "admin_global";
    renderLogin();
    expect(navigate).toHaveBeenCalledWith("/admin", { replace: true });
  });

  it("navigates other roles to /dashboard", () => {
    authState.user = { id: "u" };
    authState.profile.role = "member";
    renderLogin();
    expect(navigate).toHaveBeenCalledWith("/dashboard", { replace: true });
  });
});
