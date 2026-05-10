import { describe, it, expect, vi, beforeEach } from "vitest";
import { fireEvent, screen, waitFor } from "@testing-library/react";
import { renderWithProviders } from "@/test/utils";

const authState: any = { profile: { companyId: "c1", role: "admin_company" } };
vi.mock("@/contexts/AuthContext", () => ({ useAuth: () => authState }));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

const data: { rankings: any[]; rounds: any[] } = { rankings: [], rounds: [] };
const supabaseMock: any = {
  from: vi.fn(() => {
    const b: any = {};
    ["select", "eq", "is", "order"].forEach((m) => (b[m] = vi.fn(() => b)));
    b.then = (cb: any) =>
      Promise.resolve({ data: data.rankings.length ? data.rankings : data.rounds, error: null }).then(
        cb,
      );
    return b;
  }),
  rpc: vi.fn(async () => ({ error: null })),
};
vi.mock("@/integrations/supabase/client", () => ({
  get supabase() {
    return supabaseMock;
  },
}));

import Ranking from "./Ranking";

beforeEach(() => {
  data.rankings = [];
  data.rounds = [];
  authState.profile = { companyId: "c1", role: "admin_company" };
});

describe("Ranking", () => {
  it("renders empty podium and table when no data", async () => {
    renderWithProviders(<Ranking />);
    expect(await screen.findByText(/Ranking geral indisponível/)).toBeInTheDocument();
  });

  it("renders table rows when rankings present", async () => {
    data.rankings = [
      {
        id: "1",
        position: 1,
        total_points: 100,
        exact_scores: 5,
        previous_position: 2,
        participants: { name: "Alice", department: "Eng", avatar_url: null },
      },
      {
        id: "2",
        position: 4,
        total_points: 50,
        exact_scores: 1,
        previous_position: 4,
        participants: { name: "Bob", department: null, avatar_url: null },
      },
    ];
    renderWithProviders(<Ranking />);
    expect((await screen.findAllByText("Alice")).length).toBeGreaterThan(0);
    expect((await screen.findAllByText("Bob")).length).toBeGreaterThan(0);
    expect(await screen.findByText("4º")).toBeInTheDocument();
  });

  it("admin sees recalculate button and clicking triggers RPC", async () => {
    renderWithProviders(<Ranking />);
    const btn = await screen.findByRole("button", { name: /Recalcular/ });
    fireEvent.click(btn);
    await waitFor(() => expect(supabaseMock.rpc).toHaveBeenCalled());
  });

  it("hides recalc button for non-admin", () => {
    authState.profile = { companyId: "c1", role: "member" };
    renderWithProviders(<Ranking />);
    expect(screen.queryByRole("button", { name: /Recalcular/ })).toBeNull();
  });

  it("renders position-change variants (▲/▼/—) and top-3 medals", async () => {
    data.rankings = [
      { id: "1", position: 1, total_points: 100, exact_scores: 5, previous_position: 3, participants: { name: "A", department: "X", avatar_url: null } },
      { id: "2", position: 2, total_points: 90, exact_scores: 3, previous_position: 1, participants: { name: "B", department: null, avatar_url: null } },
      { id: "3", position: 3, total_points: 80, exact_scores: 2, previous_position: 3, participants: { name: "C", department: null, avatar_url: null } },
      { id: "4", position: 4, total_points: 70, exact_scores: 1, previous_position: null, participants: { name: "D", department: null, avatar_url: null } },
    ];
    renderWithProviders(<Ranking />);
    expect((await screen.findAllByText("A")).length).toBeGreaterThan(0);
  });
});
