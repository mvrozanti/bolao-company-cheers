import { describe, it, expect, vi, beforeEach } from "vitest";
import { screen } from "@testing-library/react";
import { renderWithProviders } from "@/test/utils";

const authState: any = {
  profile: { companyId: "c1", role: "admin_company", participantId: "p1", companyName: "Acme" },
};
vi.mock("@/contexts/AuthContext", () => ({ useAuth: () => authState }));
vi.mock("@/contexts/BrandingContext", () => ({
  useBranding: () => ({
    bannerUrl: null,
    welcomeMessage: null,
    primaryColor: "#000",
    companyName: "Acme",
  }),
}));

const queryResults: Record<string, any> = {};
const supabaseMock: any = {
  from: vi.fn((table: string) => {
    const b: any = {};
    ["select", "eq", "in", "gte", "lte", "is", "order", "limit"].forEach(
      (m) => (b[m] = vi.fn(() => b)),
    );
    b.maybeSingle = vi.fn(async () => ({
      data: queryResults[`${table}_single`] ?? null,
      error: null,
    }));
    b.then = (cb: any) =>
      Promise.resolve({
        data: queryResults[table] ?? [],
        count: queryResults[`${table}_count`] ?? 0,
        error: null,
      }).then(cb);
    return b;
  }),
};
vi.mock("@/integrations/supabase/client", () => ({
  get supabase() {
    return supabaseMock;
  },
}));

import Dashboard from "./Dashboard";

beforeEach(() => {
  Object.keys(queryResults).forEach((k) => delete queryResults[k]);
  authState.profile = {
    companyId: "c1",
    role: "admin_company",
    participantId: "p1",
    companyName: "Acme",
  };
});

describe("Dashboard", () => {
  it("renders stat cards and ranking section", async () => {
    renderWithProviders(<Dashboard />);
    expect(await screen.findByText("Participantes")).toBeInTheDocument();
    expect(await screen.findByText("Ranking Geral")).toBeInTheDocument();
    expect(await screen.findByText("Próximos Jogos")).toBeInTheDocument();
  });

  it("shows empty ranking state by default", async () => {
    renderWithProviders(<Dashboard />);
    expect(await screen.findByText(/Ranking indisponível/)).toBeInTheDocument();
  });

  it("renders ranking entries when data present", async () => {
    queryResults["rankings_cache"] = [
      { id: "1", position: 1, total_points: 100, previous_position: 2, participants: { name: "Alice" } },
      { id: "2", position: 2, total_points: 90, previous_position: 1, participants: { name: "Bob" } },
      { id: "3", position: 3, total_points: 80, previous_position: 3, participants: { name: "Carol" } },
    ];
    renderWithProviders(<Dashboard />);
    expect(await screen.findByText("Alice")).toBeInTheDocument();
    expect(await screen.findByText("100 pts")).toBeInTheDocument();
  });

  it("renders no-company alert for non-global without company", () => {
    authState.profile = { companyId: null, role: "member" };
    renderWithProviders(<Dashboard />);
    expect(screen.getByText(/não está vinculada/)).toBeInTheDocument();
  });

  it("counts member predictions when role is member", async () => {
    authState.profile = { companyId: "c1", role: "member", participantId: "p1" };
    renderWithProviders(<Dashboard />);
    await screen.findByText("Participantes");
  });

  it("renders upcoming matches list when matches present", async () => {
    queryResults["matches"] = [
      {
        id: "m1",
        home_team: "BRA",
        away_team: "ARG",
        match_datetime: new Date(Date.now() + 86_400_000).toISOString(),
        rounds: { name: "R1" },
      },
    ];
    renderWithProviders(<Dashboard />);
    expect(await screen.findByText(/BRA/)).toBeInTheDocument();
  });

  it("ranking entries render with previous_position diff variants", async () => {
    queryResults["rankings_cache"] = [
      { id: "1", position: 1, total_points: 100, previous_position: 3, participants: { name: "A" } },
      { id: "2", position: 2, total_points: 90, previous_position: 1, participants: { name: "B" } },
      { id: "3", position: 3, total_points: 80, previous_position: 3, participants: { name: "C" } },
      { id: "4", position: 4, total_points: 70, previous_position: null, participants: { name: "D" } },
    ];
    renderWithProviders(<Dashboard />);
    await screen.findByText("A");
    expect(screen.getByText("B")).toBeInTheDocument();
    expect(screen.getByText("C")).toBeInTheDocument();
  });

  it("admin_global without companyId still renders dashboard", async () => {
    authState.profile = { companyId: null, role: "admin_global", participantId: null };
    renderWithProviders(<Dashboard />);
    expect(await screen.findByText("Participantes")).toBeInTheDocument();
  });
});
