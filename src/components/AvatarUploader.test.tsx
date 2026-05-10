import { describe, it, expect, vi, beforeEach } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";

const authState: any = {
  user: { id: "u1" },
  profile: { name: "Alice", avatarUrl: null },
  refreshProfile: vi.fn(),
};

vi.mock("@/contexts/AuthContext", () => ({ useAuth: () => authState }));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

const supabaseMock: any = {
  from: vi.fn(() => {
    const b: any = {};
    ["update", "eq"].forEach((m) => (b[m] = vi.fn(() => b)));
    b.then = (cb: any) => Promise.resolve({ error: null }).then(cb);
    return b;
  }),
  storage: {
    from: vi.fn(() => ({
      upload: vi.fn(async () => ({ error: null })),
      getPublicUrl: () => ({ data: { publicUrl: "https://x/p.png" } }),
      list: vi.fn(async () => ({ data: [{ name: "old.png" }] })),
      remove: vi.fn(async () => ({ data: [], error: null })),
    })),
  },
};
vi.mock("@/integrations/supabase/client", () => ({
  get supabase() {
    return supabaseMock;
  },
}));

import AvatarUploader from "./AvatarUploader";

beforeEach(() => {
  authState.user = { id: "u1" };
  authState.profile = { name: "Alice", avatarUrl: null };
  authState.refreshProfile = vi.fn();
});

describe("AvatarUploader", () => {
  it('shows "Enviar foto" when no avatar', () => {
    render(<AvatarUploader />);
    expect(screen.getByRole("button", { name: /Enviar foto/ })).toBeInTheDocument();
  });

  it('shows "Trocar foto" and "Remover" when avatar present', () => {
    authState.profile.avatarUrl = "https://x/a.png";
    render(<AvatarUploader />);
    expect(screen.getByRole("button", { name: /Trocar foto/ })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Remover/ })).toBeInTheDocument();
  });

  it("rejects unsupported file type", async () => {
    render(<AvatarUploader />);
    const input = screen.getByRole("button", { name: /Enviar foto/ })
      .parentElement?.parentElement?.querySelector("input[type=file]") as HTMLInputElement;
    const file = new File(["x"], "x.txt", { type: "text/plain" });
    fireEvent.change(input, { target: { files: [file] } });
    const sonner = await import("sonner");
    await waitFor(() => expect((sonner.toast.error as any).mock.calls.length).toBeGreaterThan(0));
  });

  it("rejects oversized file", async () => {
    render(<AvatarUploader />);
    const input = screen.getByRole("button", { name: /Enviar foto/ })
      .parentElement?.parentElement?.querySelector("input[type=file]") as HTMLInputElement;
    const big = new File([new Uint8Array(6 * 1024 * 1024)], "big.png", { type: "image/png" });
    fireEvent.change(input, { target: { files: [big] } });
    const sonner = await import("sonner");
    await waitFor(() => expect((sonner.toast.error as any).mock.calls.length).toBeGreaterThan(0));
  });

  it("uploads valid file and refreshes profile", async () => {
    render(<AvatarUploader />);
    const input = screen.getByRole("button", { name: /Enviar foto/ })
      .parentElement?.parentElement?.querySelector("input[type=file]") as HTMLInputElement;
    const file = new File(["x"], "p.png", { type: "image/png" });
    fireEvent.change(input, { target: { files: [file] } });
    await waitFor(() => expect(authState.refreshProfile).toHaveBeenCalled());
  });

  it("Remover deletes files and refreshes profile", async () => {
    authState.profile.avatarUrl = "https://x/a.png";
    render(<AvatarUploader />);
    fireEvent.click(screen.getByRole("button", { name: /Remover/ }));
    await waitFor(() => expect(authState.refreshProfile).toHaveBeenCalled());
  });

  it("does nothing when no user is signed in", async () => {
    authState.user = null;
    render(<AvatarUploader />);
    const input = document.querySelector('input[type="file"]') as HTMLInputElement;
    const file = new File(["x"], "p.png", { type: "image/png" });
    fireEvent.change(input, { target: { files: [file] } });
    await new Promise((r) => setTimeout(r, 30));
  });

  it("upload error path reports toast", async () => {
    supabaseMock.storage.from = vi.fn(() => ({
      upload: vi.fn(async () => ({ error: { message: "boom" } })),
      getPublicUrl: () => ({ data: { publicUrl: "" } }),
      list: vi.fn(async () => ({ data: [] })),
      remove: vi.fn(async () => ({ data: [], error: null })),
    }));
    render(<AvatarUploader />);
    const input = document.querySelector('input[type="file"]') as HTMLInputElement;
    const file = new File(["x"], "p.png", { type: "image/png" });
    fireEvent.change(input, { target: { files: [file] } });
    const sonner = await import("sonner");
    await waitFor(() =>
      expect((sonner.toast.error as any).mock.calls.length).toBeGreaterThan(0),
    );
  });

  it("remove with no avatar does nothing", async () => {
    authState.profile.avatarUrl = null;
    render(<AvatarUploader />);
    expect(screen.queryByRole("button", { name: /Remover/ })).toBeNull();
  });

  it("remove handles empty file list (no list call to remove)", async () => {
    authState.profile.avatarUrl = "https://x/a.png";
    supabaseMock.storage.from = vi.fn(() => ({
      upload: vi.fn(async () => ({ error: null })),
      getPublicUrl: () => ({ data: { publicUrl: "" } }),
      list: vi.fn(async () => ({ data: [] })),
      remove: vi.fn(async () => ({ data: [], error: null })),
    }));
    render(<AvatarUploader />);
    fireEvent.click(screen.getByRole("button", { name: /Remover/ }));
    await waitFor(() => expect(authState.refreshProfile).toHaveBeenCalled());
  });
});
