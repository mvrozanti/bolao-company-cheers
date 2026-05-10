import { describe, it, expect, vi, beforeEach } from "vitest";
import { fireEvent, screen, waitFor } from "@testing-library/react";
import { renderWithProviders } from "@/test/utils";

const authState: any = {
  user: { id: "u1", email: "u@example.com" },
  profile: {
    name: "Alice",
    avatarUrl: null,
    companyName: "Acme",
    role: "admin_company",
  },
  refreshProfile: vi.fn(),
};
vi.mock("@/contexts/AuthContext", () => ({ useAuth: () => authState }));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

const supabaseMock: any = {
  auth: {
    signInWithPassword: vi.fn(async () => ({ error: null })),
    updateUser: vi.fn(async () => ({ error: null })),
  },
  from: vi.fn(() => {
    const b: any = {};
    ["update", "eq"].forEach((m) => (b[m] = vi.fn(() => b)));
    b.then = (cb: any) => Promise.resolve({ error: null }).then(cb);
    return b;
  }),
  storage: {
    from: vi.fn(() => ({
      upload: vi.fn(async () => ({ error: null })),
      getPublicUrl: () => ({ data: { publicUrl: "https://x" } }),
      list: vi.fn(async () => ({ data: [] })),
      remove: vi.fn(async () => ({ data: [], error: null })),
    })),
  },
};
vi.mock("@/integrations/supabase/client", () => ({
  get supabase() {
    return supabaseMock;
  },
}));

import MyAccount from "./MyAccount";

beforeEach(() => {
  authState.profile = {
    name: "Alice",
    avatarUrl: null,
    companyName: "Acme",
    role: "admin_company",
  };
  supabaseMock.auth.signInWithPassword = vi.fn(async () => ({ error: null }));
  supabaseMock.auth.updateUser = vi.fn(async () => ({ error: null }));
});

describe("MyAccount", () => {
  it("renders user info", () => {
    renderWithProviders(<MyAccount />);
    expect(screen.getByText("u@example.com")).toBeInTheDocument();
    expect(screen.getByText("Admin Empresa")).toBeInTheDocument();
  });

  it("rejects empty current password", async () => {
    renderWithProviders(<MyAccount />);
    fireEvent.click(screen.getByRole("button", { name: /Alterar senha/ }));
    const sonner = await import("sonner");
    await waitFor(() => expect((sonner.toast.error as any).mock.calls.length).toBeGreaterThan(0));
  });

  it("rejects too-short new password", async () => {
    renderWithProviders(<MyAccount />);
    fireEvent.change(screen.getByLabelText("Senha atual"), { target: { value: "current123" } });
    fireEvent.change(screen.getByLabelText("Nova senha"), { target: { value: "abc" } });
    fireEvent.change(screen.getByLabelText("Confirmar nova senha"), { target: { value: "abc" } });
    fireEvent.click(screen.getByRole("button", { name: /Alterar senha/ }));
    const sonner = await import("sonner");
    await waitFor(() => expect((sonner.toast.error as any).mock.calls.length).toBeGreaterThan(0));
  });

  it("rejects mismatched confirmation", async () => {
    renderWithProviders(<MyAccount />);
    fireEvent.change(screen.getByLabelText("Senha atual"), { target: { value: "current123" } });
    fireEvent.change(screen.getByLabelText("Nova senha"), { target: { value: "newpassword" } });
    fireEvent.change(screen.getByLabelText("Confirmar nova senha"), { target: { value: "different1" } });
    fireEvent.click(screen.getByRole("button", { name: /Alterar senha/ }));
    const sonner = await import("sonner");
    await waitFor(() => expect((sonner.toast.error as any).mock.calls.length).toBeGreaterThan(0));
  });

  it("rejects when new password equals current", async () => {
    renderWithProviders(<MyAccount />);
    fireEvent.change(screen.getByLabelText("Senha atual"), { target: { value: "samepassword" } });
    fireEvent.change(screen.getByLabelText("Nova senha"), { target: { value: "samepassword" } });
    fireEvent.change(screen.getByLabelText("Confirmar nova senha"), { target: { value: "samepassword" } });
    fireEvent.click(screen.getByRole("button", { name: /Alterar senha/ }));
    const sonner = await import("sonner");
    await waitFor(() => expect((sonner.toast.error as any).mock.calls.length).toBeGreaterThan(0));
  });

  it("submits valid change", async () => {
    renderWithProviders(<MyAccount />);
    fireEvent.change(screen.getByLabelText("Senha atual"), { target: { value: "oldpassword" } });
    fireEvent.change(screen.getByLabelText("Nova senha"), { target: { value: "newpassword" } });
    fireEvent.change(screen.getByLabelText("Confirmar nova senha"), { target: { value: "newpassword" } });
    fireEvent.click(screen.getByRole("button", { name: /Alterar senha/ }));
    await waitFor(() => expect(supabaseMock.auth.updateUser).toHaveBeenCalled());
  });

  it("shows error when current password is wrong", async () => {
    supabaseMock.auth.signInWithPassword = vi.fn(async () => ({ error: { message: "bad" } }));
    renderWithProviders(<MyAccount />);
    fireEvent.change(screen.getByLabelText("Senha atual"), { target: { value: "wrongpassword" } });
    fireEvent.change(screen.getByLabelText("Nova senha"), { target: { value: "newpassword" } });
    fireEvent.change(screen.getByLabelText("Confirmar nova senha"), { target: { value: "newpassword" } });
    fireEvent.click(screen.getByRole("button", { name: /Alterar senha/ }));
    await waitFor(() => expect(supabaseMock.auth.signInWithPassword).toHaveBeenCalled());
  });

  it("toggles password visibility", () => {
    renderWithProviders(<MyAccount />);
    const eyes = document.querySelectorAll("button[type=button]");
    eyes.forEach((b) => fireEvent.click(b));
    expect(screen.getByLabelText("Senha atual")).toHaveAttribute("type", "text");
  });

  it("shows admin_global label", () => {
    authState.profile.role = "admin_global";
    renderWithProviders(<MyAccount />);
    expect(screen.getByText("Admin Global")).toBeInTheDocument();
  });

  it("shows participant label for unknown role", () => {
    authState.profile.role = "member";
    renderWithProviders(<MyAccount />);
    expect(screen.getByText("Participante")).toBeInTheDocument();
  });
});
