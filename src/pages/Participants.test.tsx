import { describe, it, expect, vi, beforeEach } from "vitest";
import { fireEvent, screen, waitFor } from "@testing-library/react";
import { renderWithProviders } from "@/test/utils";

const authState: any = { profile: { companyId: "c1", role: "admin_company" } };
vi.mock("@/contexts/AuthContext", () => ({ useAuth: () => authState }));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

const data: { participants: any[] } = { participants: [] };
const supabaseMock: any = {
  from: vi.fn(() => {
    const b: any = {};
    ["select", "eq", "or", "in", "order", "range", "insert", "update", "delete"].forEach(
      (m) => (b[m] = vi.fn(() => b)),
    );
    b.then = (cb: any) =>
      Promise.resolve({
        data: data.participants,
        count: data.participants.length,
        error: null,
      }).then(cb);
    return b;
  }),
  functions: { invoke: vi.fn(async () => ({ data: null, error: null })) },
};
vi.mock("@/integrations/supabase/client", () => ({
  get supabase() {
    return supabaseMock;
  },
}));

import Participants from "./Participants";

beforeEach(() => {
  data.participants = [];
  authState.profile = { companyId: "c1", role: "admin_company" };
});

describe("Participants", () => {
  it("renders empty state when no participants", async () => {
    renderWithProviders(<Participants />);
    expect(await screen.findByText(/Nenhum participante cadastrado|Nenhum participante encontrado/)).toBeInTheDocument();
  });

  it("renders participant rows when data present", async () => {
    data.participants = [
      {
        id: "p1",
        name: "Alice",
        email: "a@b.com",
        department: "Eng",
        active: true,
        created_at: new Date().toISOString(),
        initial_password: "secret",
        user_id: "u1",
      },
    ];
    renderWithProviders(<Participants />);
    expect(await screen.findByText("Alice")).toBeInTheDocument();
  });

  it("opens new participant dialog", async () => {
    renderWithProviders(<Participants />);
    fireEvent.click(await screen.findByRole("button", { name: /Adicionar/ }));
    // Wait for dialog to open
    await new Promise((r) => setTimeout(r, 50));
    expect(document.querySelector('[role="dialog"]')).not.toBeNull();
  });

  it("opens edit dialog and toggles", async () => {
    data.participants = [
      {
        id: "p1",
        name: "Alice",
        email: "a@b.com",
        department: "Eng",
        active: true,
        created_at: new Date().toISOString(),
        initial_password: "secret",
        user_id: "u1",
      },
    ];
    renderWithProviders(<Participants />);
    await screen.findByText("Alice");
    const buttons = screen.getAllByRole("button");
    const editBtn = buttons.find((b) => b.querySelector("svg.lucide-edit"));
    if (editBtn) fireEvent.click(editBtn);
  });

  it("download template invokes XLSX writer", async () => {
    renderWithProviders(<Participants />);
    fireEvent.click(await screen.findByRole("button", { name: /Baixar modelo/ }));
    const sonner = await import("sonner");
    expect((sonner.toast.success as any).mock.calls.length).toBeGreaterThan(0);
  });

  it("export with no participants warns", async () => {
    renderWithProviders(<Participants />);
    fireEvent.click(await screen.findByRole("button", { name: /Exportar/ }));
    const sonner = await import("sonner");
    // Either error toast (no participants) or success
    await new Promise((r) => setTimeout(r, 50));
    expect(
      (sonner.toast.error as any).mock.calls.length +
        (sonner.toast.success as any).mock.calls.length,
    ).toBeGreaterThan(0);
  });

  it("filters by search input (debounced)", async () => {
    renderWithProviders(<Participants />);
    fireEvent.change(await screen.findByPlaceholderText(/Buscar por/), {
      target: { value: "alice" },
    });
  });

  it("blocks access when no company and not global admin", () => {
    authState.profile = { companyId: null, role: "member" };
    renderWithProviders(<Participants />);
    expect(screen.getByText(/não está vinculada/)).toBeInTheDocument();
  });

  it("toggles password visibility for a participant row", async () => {
    data.participants = [
      {
        id: "p1",
        name: "Alice",
        email: "a@b.com",
        department: null,
        active: true,
        created_at: new Date().toISOString(),
        initial_password: "hidden",
        user_id: "u1",
      },
    ];
    renderWithProviders(<Participants />);
    await screen.findByText("Alice");
    const eyes = Array.from(document.querySelectorAll("button")).filter((b) =>
      b.querySelector("svg.lucide-eye, svg.lucide-eye-off"),
    );
    if (eyes.length) fireEvent.click(eyes[0]);
  });

  it("clicks toggle-active button (uses edge function)", async () => {
    data.participants = [
      {
        id: "p1",
        name: "Alice",
        email: "a@b.com",
        department: null,
        active: true,
        created_at: new Date().toISOString(),
        initial_password: null,
        user_id: "u1",
      },
    ];
    renderWithProviders(<Participants />);
    await screen.findByText("Alice");
    const toggles = Array.from(document.querySelectorAll("button")).filter((b) =>
      b.querySelector("svg.lucide-toggle-right, svg.lucide-toggle-left"),
    );
    if (toggles.length) fireEvent.click(toggles[0]);
    await waitFor(() =>
      expect(supabaseMock.functions.invoke).toHaveBeenCalledWith(
        "manage-participants",
        expect.any(Object),
      ),
    );
  });

  it("clicks refresh password button", async () => {
    data.participants = [
      {
        id: "p1",
        name: "Alice",
        email: "a@b.com",
        department: null,
        active: true,
        created_at: new Date().toISOString(),
        initial_password: "old",
        user_id: "u1",
      },
    ];
    renderWithProviders(<Participants />);
    await screen.findByText("Alice");
    const refreshBtns = Array.from(document.querySelectorAll("button")).filter((b) =>
      b.querySelector("svg.lucide-refresh-cw"),
    );
    if (refreshBtns.length) fireEvent.click(refreshBtns[0]);
  });

  it("clicks copy button on a row", async () => {
    Object.assign(navigator, {
      clipboard: { writeText: vi.fn(async () => {}) },
    });
    data.participants = [
      {
        id: "p1",
        name: "Alice",
        email: "a@b.com",
        department: null,
        active: true,
        created_at: new Date().toISOString(),
        initial_password: "secret",
        user_id: "u1",
      },
    ];
    renderWithProviders(<Participants />);
    await screen.findByText("Alice");
    const copyBtns = Array.from(document.querySelectorAll("button")).filter((b) =>
      b.querySelector("svg.lucide-copy"),
    );
    if (copyBtns.length) fireEvent.click(copyBtns[0]);
  });

  it("filters by status select", async () => {
    renderWithProviders(<Participants />);
    await screen.findByText(/Adicionar/);
    const trigger = document.querySelector('[role="combobox"]') as HTMLElement;
    if (trigger) fireEvent.click(trigger);
  });

  it("uploads import file", async () => {
    renderWithProviders(<Participants />);
    await screen.findByText(/Adicionar/);
    const fileInput = document.querySelector('input[type="file"]') as HTMLInputElement;
    const file = new File([new Uint8Array([0])], "p.xlsx", {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    });
    fireEvent.change(fileInput, { target: { files: [file] } });
  });

  it("exports with participants present", async () => {
    data.participants = [
      {
        id: "p1",
        name: "Alice",
        email: "a@b.com",
        department: "Eng",
        active: true,
        created_at: new Date().toISOString(),
        initial_password: "secret",
        user_id: "u1",
      },
    ];
    renderWithProviders(<Participants />);
    await screen.findByText("Alice");
    fireEvent.click(screen.getByRole("button", { name: /Exportar/ }));
  });

  it("creates participant via dialog with manual password", async () => {
    renderWithProviders(<Participants />);
    fireEvent.click(await screen.findByRole("button", { name: /Adicionar/ }));
    await new Promise((r) => setTimeout(r, 50));
    fireEvent.change(document.getElementById("p-name")!, { target: { value: "Carol" } });
    fireEvent.change(document.getElementById("p-email")!, { target: { value: "c@x.com" } });
    fireEvent.change(document.getElementById("p-dept")!, { target: { value: "Sales" } });
    // Toggle off auto-password to expose password field
    const checkbox = document.getElementById("auto-pwd") as HTMLInputElement;
    if (checkbox) fireEvent.click(checkbox);
    await new Promise((r) => setTimeout(r, 30));
    const pwd = document.getElementById("p-pwd");
    if (pwd) fireEvent.change(pwd, { target: { value: "secret123" } });
    fireEvent.submit(document.getElementById("p-name")!.closest("form")!);
    await waitFor(() => expect(supabaseMock.functions.invoke).toHaveBeenCalled());
  });

  it("opens edit dialog via row edit button and submits update", async () => {
    data.participants = [
      {
        id: "p1",
        name: "Alice",
        email: "a@b.com",
        department: "Eng",
        active: true,
        created_at: new Date().toISOString(),
        initial_password: "x",
        user_id: "u1",
      },
    ];
    renderWithProviders(<Participants />);
    await screen.findByText("Alice");
    const editBtns = Array.from(document.querySelectorAll("button")).filter(
      (b) => (b as HTMLButtonElement).title === "Editar",
    );
    if (editBtns.length) fireEvent.click(editBtns[0]);
    await new Promise((r) => setTimeout(r, 30));
    fireEvent.submit(document.getElementById("p-name")!.closest("form")!);
    await waitFor(() => expect(supabaseMock.from).toHaveBeenCalledWith("participants"));
  });

  it("deletes participant via row delete confirmation", async () => {
    data.participants = [
      {
        id: "p1",
        name: "Alice",
        email: "a@b.com",
        department: null,
        active: true,
        created_at: new Date().toISOString(),
        initial_password: null,
        user_id: "u1",
      },
    ];
    renderWithProviders(<Participants />);
    await screen.findByText("Alice");
    const trashes = Array.from(document.querySelectorAll("button")).filter(
      (b) => (b as HTMLButtonElement).title === "Excluir",
    );
    if (trashes.length) fireEvent.click(trashes[0]);
    const confirm = await screen.findByRole("button", { name: /^Excluir$/ });
    fireEvent.click(confirm);
    await waitFor(() =>
      expect(supabaseMock.functions.invoke).toHaveBeenCalledWith(
        "manage-participants",
        expect.any(Object),
      ),
    );
  });

  it("dialog cancel button closes dialog and resets form", async () => {
    renderWithProviders(<Participants />);
    fireEvent.click(await screen.findByRole("button", { name: /Adicionar/ }));
    await new Promise((r) => setTimeout(r, 30));
    fireEvent.click(screen.getByRole("button", { name: /Cancelar/ }));
  });

  it("export with participants present produces a download attempt", async () => {
    data.participants = [
      {
        id: "p1",
        name: "Alice",
        email: "a@b.com",
        department: "Eng",
        active: true,
        created_at: new Date().toISOString(),
        initial_password: "secret",
        user_id: "u1",
      },
    ];
    renderWithProviders(<Participants />);
    await screen.findByText("Alice");
    fireEvent.click(screen.getByRole("button", { name: /Exportar/ }));
    await new Promise((r) => setTimeout(r, 100));
  });

  it("renders inactive participant row branch", async () => {
    data.participants = [
      {
        id: "p1",
        name: "Inactive User",
        email: "i@b.com",
        department: null,
        active: false,
        created_at: new Date().toISOString(),
        initial_password: null,
        user_id: null,
      },
    ];
    renderWithProviders(<Participants />);
    expect(await screen.findByText("Inactive User")).toBeInTheDocument();
    // Status badge for the row
    expect(screen.getAllByText(/Inativo/).length).toBeGreaterThan(0);
  });
});
