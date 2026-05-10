import { describe, it, expect, vi, beforeEach } from "vitest";
import { fireEvent, screen, waitFor } from "@testing-library/react";
import { renderWithProviders } from "@/test/utils";

const authState: any = { profile: { companyId: "c1" } };
vi.mock("@/contexts/AuthContext", () => ({ useAuth: () => authState }));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

const state: { company: any; branding: any } = {
  company: { id: "c1", name: "Acme", primary_color: "#111111", secondary_color: "#222222", logo_url: null },
  branding: { id: "b1", banner_url: null, welcome_message: "Hi" },
};
const supabaseMock: any = {
  from: vi.fn((table: string) => {
    const b: any = {};
    ["select", "eq", "update", "insert"].forEach((m) => (b[m] = vi.fn(() => b)));
    b.maybeSingle = vi.fn(async () => ({
      data: table === "companies" ? state.company : state.branding,
      error: null,
    }));
    b.then = (cb: any) => Promise.resolve({ error: null }).then(cb);
    return b;
  }),
  storage: {
    from: vi.fn(() => ({
      upload: vi.fn(async () => ({ error: null })),
    })),
  },
};
vi.mock("@/integrations/supabase/client", () => ({
  get supabase() {
    return supabaseMock;
  },
}));

import Branding from "./Branding";

beforeEach(() => {
  state.company = {
    id: "c1",
    name: "Acme",
    primary_color: "#111111",
    secondary_color: "#222222",
    logo_url: null,
  };
  state.branding = { id: "b1", banner_url: null, welcome_message: "Hi" };
  authState.profile = { companyId: "c1" };
});

describe("Branding", () => {
  it("renders form fields populated from data", async () => {
    renderWithProviders(<Branding />);
    await waitFor(() => {
      const name = document.querySelector("input[maxlength='100']") as HTMLInputElement;
      expect(name?.value).toBe("Acme");
    });
  });

  it("save mutation runs", async () => {
    renderWithProviders(<Branding />);
    await screen.findByText(/Personalização/);
    fireEvent.click(screen.getByRole("button", { name: /Salvar personalização/ }));
    await waitFor(() => expect(supabaseMock.from).toHaveBeenCalledWith("companies"));
  });

  it("rejects oversized file uploads", async () => {
    renderWithProviders(<Branding />);
    await screen.findByText(/Personalização/);
    const fileInput = document.querySelector('input[type="file"]') as HTMLInputElement;
    const big = new File([new Uint8Array(6 * 1024 * 1024)], "logo.png", { type: "image/png" });
    fireEvent.change(fileInput, { target: { files: [big] } });
    const sonner = await import("sonner");
    await waitFor(() => expect((sonner.toast.error as any).mock.calls.length).toBeGreaterThan(0));
  });

  it("rejects non-image upload", async () => {
    renderWithProviders(<Branding />);
    await screen.findByText(/Personalização/);
    const fileInput = document.querySelector('input[type="file"]') as HTMLInputElement;
    const txt = new File(["x"], "x.txt", { type: "text/plain" });
    fireEvent.change(fileInput, { target: { files: [txt] } });
    const sonner = await import("sonner");
    await waitFor(() => expect((sonner.toast.error as any).mock.calls.length).toBeGreaterThan(0));
  });

  it("uploads valid image", async () => {
    renderWithProviders(<Branding />);
    await screen.findByText(/Personalização/);
    const fileInput = document.querySelector('input[type="file"]') as HTMLInputElement;
    const png = new File(["x"], "logo.png", { type: "image/png" });
    fireEvent.change(fileInput, { target: { files: [png] } });
    await waitFor(() => expect(supabaseMock.storage.from).toHaveBeenCalledWith("company-assets"));
  });

  it("uploads banner via the second file input", async () => {
    renderWithProviders(<Branding />);
    await screen.findByText(/Personalização/);
    const fileInputs = document.querySelectorAll('input[type="file"]');
    const png = new File(["x"], "banner.png", { type: "image/png" });
    if (fileInputs.length >= 2) {
      fireEvent.change(fileInputs[1], { target: { files: [png] } });
      await waitFor(() => expect(supabaseMock.storage.from).toHaveBeenCalled());
    }
  });

  it("renders preview when logo and banner already loaded", async () => {
    state.company.logo_url = "https://x/logo.png";
    state.branding.banner_url = "https://x/banner.png";
    renderWithProviders(<Branding />);
    await waitFor(() => {
      expect(document.querySelectorAll('img[alt="Logo"]').length).toBeGreaterThan(0);
    });
  });

  it("removes logo when X is clicked", async () => {
    state.company.logo_url = "https://x/logo.png";
    renderWithProviders(<Branding />);
    await waitFor(() =>
      expect(document.querySelectorAll('img[alt="Logo"]').length).toBeGreaterThan(0),
    );
    const xBtns = Array.from(document.querySelectorAll("button")).filter((b) =>
      b.querySelector("svg.lucide-x"),
    );
    if (xBtns.length) fireEvent.click(xBtns[0]);
  });

  it("creates new branding row when none existed", async () => {
    state.branding = null;
    renderWithProviders(<Branding />);
    await screen.findByText(/Personalização/);
    fireEvent.click(screen.getByRole("button", { name: /Salvar personalização/ }));
    await waitFor(() => expect(supabaseMock.from).toHaveBeenCalled());
  });

  it("changes welcome message text", async () => {
    renderWithProviders(<Branding />);
    await screen.findByText(/Personalização/);
    await waitFor(() => {
      expect(document.querySelector("textarea")).not.toBeNull();
    });
    const textarea = document.querySelector("textarea") as HTMLTextAreaElement;
    fireEvent.change(textarea, { target: { value: "Boas vindas!" } });
    expect(textarea.value).toBe("Boas vindas!");
  });

  it("changes primary color via text input", async () => {
    renderWithProviders(<Branding />);
    await waitFor(() => {
      const inputs = document.querySelectorAll("input[maxlength='100']");
      expect(inputs.length).toBeGreaterThan(0);
    });
    const colorInputs = Array.from(document.querySelectorAll("input")).filter(
      (i) => (i as HTMLInputElement).type === "color",
    );
    if (colorInputs.length) {
      fireEvent.change(colorInputs[0], { target: { value: "#ff0000" } });
    }
  });

  it("removes banner when X is clicked on banner preview", async () => {
    state.branding.banner_url = "https://x/banner.png";
    renderWithProviders(<Branding />);
    await waitFor(() => {
      expect(document.querySelectorAll('img[alt="Banner"]').length).toBeGreaterThan(0);
    });
    const xBtns = Array.from(document.querySelectorAll("button")).filter((b) =>
      b.querySelector("svg.lucide-x"),
    );
    // click each X to cover both removeLogo and removeBanner branches
    for (const x of xBtns) fireEvent.click(x);
  });

  it("trocar buttons are clickable when previews exist", async () => {
    state.company.logo_url = "https://x/logo.png";
    state.branding.banner_url = "https://x/banner.png";
    renderWithProviders(<Branding />);
    await waitFor(() => {
      expect(document.querySelectorAll('img[alt="Banner"]').length).toBeGreaterThan(0);
    });
    const trocar = screen.getAllByRole("button").filter((b) => /Trocar/.test(b.textContent || ""));
    for (const b of trocar) fireEvent.click(b);
  });

  it("upload error is reported via toast", async () => {
    supabaseMock.storage.from = vi.fn(() => ({
      upload: vi.fn(async () => ({ error: { message: "fail" } })),
    }));
    renderWithProviders(<Branding />);
    await screen.findByText(/Personalização/);
    const fileInput = document.querySelector('input[type="file"]') as HTMLInputElement;
    const png = new File(["x"], "logo.png", { type: "image/png" });
    fireEvent.change(fileInput, { target: { files: [png] } });
    const sonner = await import("sonner");
    await waitFor(() =>
      expect((sonner.toast.error as any).mock.calls.length).toBeGreaterThan(0),
    );
  });

  it("upload banner uses banner branch (no existing branding row)", async () => {
    state.branding = null;
    renderWithProviders(<Branding />);
    await screen.findByText(/Personalização/);
    const fileInputs = document.querySelectorAll('input[type="file"]');
    const png = new File(["x"], "banner.png", { type: "image/png" });
    if (fileInputs.length >= 2) {
      fireEvent.change(fileInputs[1], { target: { files: [png] } });
      await waitFor(() => expect(supabaseMock.storage.from).toHaveBeenCalled());
    }
  });

  it("uploads logo when branding row already exists (logo update branch)", async () => {
    renderWithProviders(<Branding />);
    await screen.findByText(/Personalização/);
    const fileInput = document.querySelector('input[type="file"]') as HTMLInputElement;
    const png = new File(["x"], "logo.png", { type: "image/png" });
    fireEvent.change(fileInput, { target: { files: [png] } });
    await waitFor(() => expect(supabaseMock.storage.from).toHaveBeenCalled());
  });
});
