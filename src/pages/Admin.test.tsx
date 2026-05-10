import { describe, it, expect, vi, beforeEach } from "vitest";
import { fireEvent, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithProviders } from "@/test/utils";

vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
vi.mock("@/components/AdminMatchesManager", () => ({ default: () => <div>matches-stub</div> }));

const data: { companies: any[]; admins: any[]; matches: any[] } = {
  companies: [],
  admins: [],
  matches: [],
};
const supabaseMock: any = {
  from: vi.fn((table: string) => {
    const b: any = {};
    ["select", "eq", "order"].forEach((m) => (b[m] = vi.fn(() => b)));
    b.then = (cb: any) => {
      const map: Record<string, any[]> = {
        companies: data.companies,
        company_users: data.admins,
        matches: data.matches,
      };
      return Promise.resolve({ data: map[table] ?? [], error: null }).then(cb);
    };
    return b;
  }),
  functions: {
    invoke: vi.fn(async () => ({ data: { message: "ok", tempPassword: "abc", userCreated: true }, error: null })),
  },
};
vi.mock("@/integrations/supabase/client", () => ({
  get supabase() {
    return supabaseMock;
  },
}));

import Admin from "./Admin";

beforeEach(() => {
  data.companies = [];
  data.admins = [];
  data.matches = [];
});

describe("Admin", () => {
  it("renders header and stat cards", async () => {
    renderWithProviders(<Admin />);
    expect(await screen.findByText("Administração Global")).toBeInTheDocument();
    expect(screen.getAllByText("Empresas").length).toBeGreaterThan(0);
  });

  it("shows empty company state on the empresas tab", async () => {
    const user = userEvent.setup();
    renderWithProviders(<Admin />);
    await user.click(screen.getByRole("tab", { name: /Empresas/ }));
    expect(await screen.findByText(/Nenhuma empresa cadastrada/)).toBeInTheDocument();
  });

  it("renders companies table when data present", async () => {
    data.companies = [
      { id: "c1", name: "Acme", slug: "acme", status: "active", created_at: new Date().toISOString() },
    ];
    data.admins = [{ id: "a1", company_id: "c1", name: "Admin", email: "a@b.com", role: "admin_company", initial_password: "secret" }];
    const user = userEvent.setup();
    renderWithProviders(<Admin />);
    await user.click(screen.getByRole("tab", { name: /Empresas/ }));
    expect(await screen.findByText("Acme")).toBeInTheDocument();
  });

  it("opens new-company dialog and submits", async () => {
    const user = userEvent.setup();
    renderWithProviders(<Admin />);
    await user.click(screen.getByRole("tab", { name: /Empresas/ }));
    await user.click(await screen.findByRole("button", { name: /Cadastrar empresa/ }));
    fireEvent.change(screen.getByPlaceholderText(/Empresa ABC/), { target: { value: "Foo Bar" } });
    fireEvent.change(screen.getByPlaceholderText(/João Silva/), { target: { value: "John" } });
    fireEvent.change(screen.getByPlaceholderText(/admin@empresa/), { target: { value: "j@x.com" } });
    fireEvent.submit(screen.getByPlaceholderText(/admin@empresa/).closest("form")!);
    await waitFor(() => expect(supabaseMock.functions.invoke).toHaveBeenCalledWith(
      "create-company-with-admin",
      expect.any(Object),
    ));
  });

  it("opens admin credentials dialog from the table", async () => {
    data.companies = [
      { id: "c1", name: "Acme", slug: "acme", status: "active", created_at: new Date().toISOString() },
    ];
    data.admins = [{ id: "a1", company_id: "c1", name: "Admin", email: "a@b.com", role: "admin_company", initial_password: "secret" }];
    const user = userEvent.setup();
    renderWithProviders(<Admin />);
    await user.click(screen.getByRole("tab", { name: /Empresas/ }));
    await screen.findByText("Acme");
    const buttons = screen.getAllByRole("button");
    const userCog = buttons.find((b) => b.title === "Ver credenciais do admin");
    if (userCog) await user.click(userCog);
    expect(await screen.findByText(/Credenciais do Admin/)).toBeInTheDocument();
  });

  it("toggles password visibility, copies, and resets in credentials dialog", async () => {
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText: vi.fn(async () => {}) },
      configurable: true,
    });
    data.companies = [
      { id: "c1", name: "Acme", slug: "acme", status: "active", created_at: new Date().toISOString() },
    ];
    data.admins = [{ id: "a1", company_id: "c1", name: "Admin", email: "a@b.com", role: "admin_company", initial_password: "secret" }];
    const user = userEvent.setup();
    renderWithProviders(<Admin />);
    await user.click(screen.getByRole("tab", { name: /Empresas/ }));
    await screen.findByText("Acme");
    const userCog = screen.getAllByRole("button").find((b) => b.title === "Ver credenciais do admin");
    if (userCog) await user.click(userCog);
    await screen.findByText(/Credenciais do Admin/);
    const eyes = Array.from(document.querySelectorAll("button")).filter((b) =>
      b.querySelector("svg.lucide-eye, svg.lucide-eye-off"),
    );
    if (eyes.length) await user.click(eyes[0]);
    const copies = Array.from(document.querySelectorAll("button")).filter((b) =>
      b.querySelector("svg.lucide-copy"),
    );
    if (copies.length) await user.click(copies[0]);
    await user.click(screen.getByRole("button", { name: /Resetar senha/ }));
    const confirm = await screen.findByRole("button", { name: /^Resetar senha$/ });
    await user.click(confirm);
    await waitFor(() =>
      expect(supabaseMock.functions.invoke).toHaveBeenCalledWith(
        "reset-company-admin-password",
        expect.any(Object),
      ),
    );
  });

  it("deletes company via confirmation dialog", async () => {
    data.companies = [
      { id: "c1", name: "Acme", slug: "acme", status: "active", created_at: new Date().toISOString() },
    ];
    const user = userEvent.setup();
    renderWithProviders(<Admin />);
    await user.click(screen.getByRole("tab", { name: /Empresas/ }));
    await screen.findByText("Acme");
    const trashes = Array.from(document.querySelectorAll("button")).filter((b) =>
      b.querySelector("svg.lucide-trash-2"),
    );
    if (trashes.length) await user.click(trashes[0]);
    const confirm = await screen.findByRole("button", { name: /^Excluir$/ });
    await user.click(confirm);
    await waitFor(() =>
      expect(supabaseMock.functions.invoke).toHaveBeenCalledWith(
        "delete-company-cascade",
        expect.any(Object),
      ),
    );
  });

  it("renders no-password and no-admin variants", async () => {
    data.companies = [
      { id: "c1", name: "Acme", slug: "acme", status: "inactive", created_at: new Date().toISOString() },
      { id: "c2", name: "Solo", slug: "solo", status: "active", created_at: new Date().toISOString() },
    ];
    data.admins = [{ id: "a1", company_id: "c1", name: "X", email: "x@b.com", role: "admin_company", initial_password: null }];
    const user = userEvent.setup();
    renderWithProviders(<Admin />);
    await user.click(screen.getByRole("tab", { name: /Empresas/ }));
    await screen.findByText("Acme");
    const userCogs = Array.from(document.querySelectorAll("button")).filter((b) =>
      (b as HTMLButtonElement).title === "Ver credenciais do admin",
    );
    if (userCogs.length) await user.click(userCogs[0]);
    expect(await screen.findByText(/Senha não armazenada/)).toBeInTheDocument();
  });

  it("auto-generates slug from company name", async () => {
    const user = userEvent.setup();
    renderWithProviders(<Admin />);
    await user.click(screen.getByRole("tab", { name: /Empresas/ }));
    await user.click(await screen.findByRole("button", { name: /Cadastrar empresa/ }));
    const nameInput = await screen.findByPlaceholderText(/Empresa ABC/);
    fireEvent.change(nameInput, { target: { value: "Açaí Tech" } });
    const slugInput = screen.getByPlaceholderText(/empresa-abc/) as HTMLInputElement;
    expect(slugInput.value).toBe("acai-tech");
  });

  it("opens result dialog after company creation, toggles password, copies", async () => {
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText: vi.fn(async () => {}) },
      configurable: true,
    });
    const user = userEvent.setup();
    renderWithProviders(<Admin />);
    await user.click(screen.getByRole("tab", { name: /Empresas/ }));
    await user.click(await screen.findByRole("button", { name: /Cadastrar empresa/ }));
    fireEvent.change(screen.getByPlaceholderText(/Empresa ABC/), { target: { value: "X" } });
    fireEvent.change(screen.getByPlaceholderText(/João Silva/), { target: { value: "John" } });
    fireEvent.change(screen.getByPlaceholderText(/admin@empresa/), { target: { value: "j@x.com" } });
    fireEvent.submit(screen.getByPlaceholderText(/admin@empresa/).closest("form")!);
    expect(await screen.findByText(/Empresa criada!/)).toBeInTheDocument();
    // Eye toggle and copy buttons in the result dialog
    const eyes = Array.from(document.querySelectorAll("button")).filter((b) =>
      b.querySelector("svg.lucide-eye, svg.lucide-eye-off"),
    );
    if (eyes.length) await user.click(eyes[0]);
    const copies = Array.from(document.querySelectorAll("button")).filter((b) =>
      b.querySelector("svg.lucide-copy"),
    );
    if (copies.length) await user.click(copies[0]);
    await user.click(screen.getByRole("button", { name: /Fechar/ }));
  });

  it("addCompany error path surfaces toast", async () => {
    supabaseMock.functions.invoke = vi.fn(async () => ({
      data: null,
      error: { message: "duplicate" },
    }));
    const user = userEvent.setup();
    renderWithProviders(<Admin />);
    await user.click(screen.getByRole("tab", { name: /Empresas/ }));
    await user.click(await screen.findByRole("button", { name: /Cadastrar empresa/ }));
    fireEvent.change(screen.getByPlaceholderText(/Empresa ABC/), { target: { value: "X" } });
    fireEvent.change(screen.getByPlaceholderText(/João Silva/), { target: { value: "John" } });
    fireEvent.change(screen.getByPlaceholderText(/admin@empresa/), { target: { value: "j@x.com" } });
    fireEvent.submit(screen.getByPlaceholderText(/admin@empresa/).closest("form")!);
    const sonner = await import("sonner");
    await waitFor(() =>
      expect((sonner.toast.error as any).mock.calls.length).toBeGreaterThan(0),
    );
  });
});
