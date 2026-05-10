import { describe, it, expect, vi, beforeEach } from "vitest";
import { screen } from "@testing-library/react";
import { renderWithProviders } from "@/test/utils";

const authState: any = { profile: { companyId: "c1" } };
vi.mock("@/contexts/AuthContext", () => ({ useAuth: () => authState }));

const data: { rules: any } = { rules: null };
const supabaseMock: any = {
  from: vi.fn(() => {
    const b: any = {};
    ["select", "eq"].forEach((m) => (b[m] = vi.fn(() => b)));
    b.maybeSingle = vi.fn(async () => ({ data: data.rules, error: null }));
    return b;
  }),
};
vi.mock("@/integrations/supabase/client", () => ({
  get supabase() {
    return supabaseMock;
  },
}));

import Rules from "./Rules";

beforeEach(() => {
  authState.profile = { companyId: "c1" };
  data.rules = null;
});

describe("Rules", () => {
  it("shows empty state when no rules configured", async () => {
    renderWithProviders(<Rules />);
    expect(await screen.findByText(/ainda não configuradas/)).toBeInTheDocument();
  });

  it("renders the scoring rules when present", async () => {
    data.rules = {
      exact_score_points: 10,
      winner_points: 5,
      draw_points: 3,
      total_goals_points: 2,
      tiebreaker_rule: "most_exact_scores",
    };
    renderWithProviders(<Rules />);
    expect(await screen.findByText(/Sistema de Pontuação/)).toBeInTheDocument();
    expect(await screen.findByText("10 pts")).toBeInTheDocument();
    expect(await screen.findByText("5 pts")).toBeInTheDocument();
  });

  it("falls back to default tiebreaker label for unknown rule", async () => {
    data.rules = {
      exact_score_points: 1,
      winner_points: 1,
      draw_points: 1,
      total_goals_points: 1,
      tiebreaker_rule: "unknown_rule",
    };
    renderWithProviders(<Rules />);
    expect(await screen.findByText(/Critério definido/)).toBeInTheDocument();
  });

  it.each([
    "earliest_submission",
    "head_to_head",
    "total_goals_hits",
    "wins_hits",
    "exact_scores",
  ])("renders tiebreaker label %s", async (rule) => {
    data.rules = {
      exact_score_points: 1,
      winner_points: 1,
      draw_points: 1,
      total_goals_points: 1,
      tiebreaker_rule: rule,
    };
    renderWithProviders(<Rules />);
    expect(await screen.findByText(/Critério de Desempate/)).toBeInTheDocument();
  });
});
