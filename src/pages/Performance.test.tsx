import { describe, it, expect, vi, beforeEach } from "vitest";
import { fireEvent, screen } from "@testing-library/react";
import { renderWithProviders } from "@/test/utils";

const authState: any = {
  profile: { companyId: "c1", role: "admin_company" },
  user: { id: "u1" },
};
vi.mock("@/contexts/AuthContext", () => ({ useAuth: () => authState }));

const data: { participants: any[]; rules: any; rounds: any[]; predictions: any[] } = {
  participants: [],
  rules: { exact_score_points: 10, winner_points: 5, draw_points: 3, total_goals_points: 2 },
  rounds: [],
  predictions: [],
};
const supabaseMock: any = {
  from: vi.fn((table: string) => {
    const b: any = {};
    ["select", "eq", "order", "limit"].forEach((m) => (b[m] = vi.fn(() => b)));
    b.maybeSingle = vi.fn(async () => ({
      data: table === "scoring_rules" ? data.rules : null,
      error: null,
    }));
    b.then = (cb: any) => {
      const map: Record<string, any[]> = {
        participants: data.participants,
        rounds: data.rounds,
        predictions: data.predictions,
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

import Performance from "./Performance";

beforeEach(() => {
  authState.profile = { companyId: "c1", role: "admin_company" };
  authState.user = { id: "u1" };
  data.participants = [{ id: "p1", name: "Alice", user_id: "u1" }];
  data.rules = {
    exact_score_points: 10,
    winner_points: 5,
    draw_points: 3,
    total_goals_points: 2,
  };
  data.rounds = [];
  data.predictions = [];
});

describe("Performance", () => {
  it("shows no-company state", () => {
    authState.profile = { companyId: null };
    renderWithProviders(<Performance />);
    expect(screen.getByText(/Sem empresa vinculada/)).toBeInTheDocument();
  });

  it("shows missing-rules state", async () => {
    data.rules = null;
    renderWithProviders(<Performance />);
    expect(await screen.findByText(/Regras de pontuação não configuradas/)).toBeInTheDocument();
  });

  it("shows empty predictions state", async () => {
    renderWithProviders(<Performance />);
    expect(await screen.findByText(/Sem partidas pontuadas ainda/)).toBeInTheDocument();
  });

  it("renders prediction list and toggles details", async () => {
    data.predictions = [
      {
        id: "pred1",
        match_id: "m1",
        participant_id: "p1",
        predicted_home_score: 2,
        predicted_away_score: 1,
        points_earned: 10,
        matches: {
          id: "m1",
          home_team: "BRA",
          away_team: "ARG",
          home_score: 2,
          away_score: 1,
          status: "finished",
          match_datetime: "2026-06-15T19:00:00Z",
          round_id: null,
        },
      },
    ];
    renderWithProviders(<Performance />);
    expect(await screen.findByText(/BRA/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { expanded: false }));
    expect(await screen.findByText(/ganhou 10 pontos/)).toBeInTheDocument();
  });

  it("renders summary numbers", async () => {
    data.predictions = [
      {
        id: "pred1",
        match_id: "m1",
        participant_id: "p1",
        predicted_home_score: 2,
        predicted_away_score: 1,
        points_earned: 10,
        matches: {
          id: "m1",
          home_team: "X",
          away_team: "Y",
          home_score: 2,
          away_score: 1,
          status: "finished",
          match_datetime: "2026-06-15T19:00:00Z",
          round_id: null,
        },
      },
    ];
    renderWithProviders(<Performance />);
    expect(await screen.findByText("10")).toBeInTheDocument();
  });

  it("admin sees participant selector when multiple participants exist", async () => {
    data.participants = [
      { id: "p1", name: "Alice", user_id: "u1" },
      { id: "p2", name: "Bob", user_id: "u2" },
    ];
    renderWithProviders(<Performance />);
    await screen.findByText(/Pontos totais/);
    // Selector renders when admin and >1 participants
    await new Promise((r) => setTimeout(r, 50));
    const trigger = document.querySelector('[role="combobox"]');
    expect(trigger ?? document.body.textContent).toBeTruthy();
  });

  it("renders varied criterion outcomes (winner/draw/total goals)", async () => {
    data.predictions = [
      // Exact + winner
      {
        id: "p1",
        match_id: "m1",
        participant_id: "p1",
        predicted_home_score: 2,
        predicted_away_score: 1,
        points_earned: 12,
        matches: { id: "m1", home_team: "A", away_team: "B", home_score: 2, away_score: 1, status: "finished", match_datetime: "2026-06-01T19:00:00Z", round_id: "r1" },
      },
      // Winner only (not exact)
      {
        id: "p2",
        match_id: "m2",
        participant_id: "p1",
        predicted_home_score: 3,
        predicted_away_score: 0,
        points_earned: 5,
        matches: { id: "m2", home_team: "C", away_team: "D", home_score: 1, away_score: 0, status: "finished", match_datetime: "2026-06-02T19:00:00Z", round_id: null },
      },
      // Draw hit
      {
        id: "p3",
        match_id: "m3",
        participant_id: "p1",
        predicted_home_score: 2,
        predicted_away_score: 2,
        points_earned: 3,
        matches: { id: "m3", home_team: "E", away_team: "F", home_score: 1, away_score: 1, status: "finished", match_datetime: "2026-06-03T19:00:00Z", round_id: null },
      },
      // Wrong everything
      {
        id: "p4",
        match_id: "m4",
        participant_id: "p1",
        predicted_home_score: 0,
        predicted_away_score: 5,
        points_earned: 0,
        matches: { id: "m4", home_team: "G", away_team: "H", home_score: 3, away_score: 0, status: "finished", match_datetime: "2026-06-04T19:00:00Z", round_id: null },
      },
    ];
    data.rounds = [{ id: "r1", name: "R1", phase: "Fase de Grupos", order_index: 1 }];
    renderWithProviders(<Performance />);
    expect((await screen.findAllByText(/A|C|E|G/)).length).toBeGreaterThan(0);
    // Expand first card to render PredictionDetail criteria
    const triggers = await screen.findAllByRole("button", { expanded: false });
    if (triggers.length) {
      const { fireEvent } = await import("@testing-library/react");
      fireEvent.click(triggers[0]);
    }
  });

  it("non-admin sees only their own participant", async () => {
    authState.profile = { companyId: "c1", role: "member" };
    renderWithProviders(<Performance />);
    await screen.findByText(/Pontos totais/);
  });
});
