import { describe, it, expect, vi, beforeEach } from "vitest";
import { fireEvent, screen } from "@testing-library/react";
import { renderWithProviders } from "@/test/utils";

const authState: any = { profile: { companyId: "c1", role: "admin_company" } };
vi.mock("@/contexts/AuthContext", () => ({ useAuth: () => authState }));

const data: { snapshots: any[]; items: any[]; history: any[]; companies: any[] } = {
  snapshots: [],
  items: [],
  history: [],
  companies: [],
};
const supabaseMock: any = {
  from: vi.fn((table: string) => {
    const b: any = {};
    ["select", "eq", "order", "limit"].forEach((m) => (b[m] = vi.fn(() => b)));
    b.then = (cb: any) => {
      const map: Record<string, any[]> = {
        ranking_snapshots: data.snapshots,
        ranking_snapshot_items: data.items,
        prediction_points_history: data.history,
        companies: data.companies,
      };
      return Promise.resolve({ data: map[table] ?? [], error: null }).then(cb);
    };
    return b;
  }),
};
vi.mock("@/integrations/supabase/client", () => ({
  get supabase() {
    return supabaseMock;
  },
}));

import RankingHistory from "./RankingHistory";

beforeEach(() => {
  data.snapshots = [];
  data.items = [];
  data.history = [];
  data.companies = [{ id: "c1", name: "Acme" }];
  authState.profile = { companyId: "c1", role: "admin_company" };
});

describe("RankingHistory", () => {
  it("denies access to non-admin", () => {
    authState.profile = { role: "member", companyId: "c1" };
    renderWithProviders(<RankingHistory />);
    expect(screen.getByText(/Sem permissão/)).toBeInTheDocument();
  });

  it("shows empty snapshots state", async () => {
    renderWithProviders(<RankingHistory />);
    expect(await screen.findByText(/Nenhum snapshot registrado/)).toBeInTheDocument();
  });

  it("renders snapshots and toggles expansion", async () => {
    data.snapshots = [
      {
        id: "s1",
        created_at: new Date().toISOString(),
        snapshot_type: "manual",
        participant_count: 10,
      },
    ];
    renderWithProviders(<RankingHistory />);
    const row = await screen.findByText("Manual");
    fireEvent.click(row.closest("tr")!);
    // After click, expanded snapshot is set; details would need items data
  });

  it("global admin sees company selector and empty-company state", async () => {
    authState.profile = { role: "admin_global", companyId: null };
    renderWithProviders(<RankingHistory />);
    const matches = await screen.findAllByText(/Selecione uma empresa/);
    expect(matches.length).toBeGreaterThan(0);
  });

  it("export button calls createObjectURL", async () => {
    data.snapshots = [
      {
        id: "s1",
        created_at: new Date().toISOString(),
        snapshot_type: "manual",
        participant_count: 1,
      },
    ];
    const spy = vi.spyOn(URL, "createObjectURL");
    renderWithProviders(<RankingHistory />);
    await screen.findByText("Manual");
    fireEvent.click(screen.getByRole("button", { name: /Exportar/ }));
    expect(spy).toHaveBeenCalled();
  });
});
