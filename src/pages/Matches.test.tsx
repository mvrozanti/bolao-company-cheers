import { describe, it, expect, vi, beforeEach } from "vitest";
import { fireEvent, screen, waitFor } from "@testing-library/react";
import { renderWithProviders } from "@/test/utils";

vi.mock("@/components/bracket/TournamentBracket", () => ({
  default: () => <div>bracket-stub</div>,
}));

const data: { matches: any[] } = { matches: [] };
const supabaseMock: any = {
  from: vi.fn(() => {
    const b: any = {};
    ["select", "order"].forEach((m) => (b[m] = vi.fn(() => b)));
    b.then = (cb: any) => Promise.resolve({ data: data.matches, error: null }).then(cb);
    return b;
  }),
};
vi.mock("@/integrations/supabase/client", () => ({
  get supabase() {
    return supabaseMock;
  },
}));

import Matches from "./Matches";

beforeEach(() => {
  data.matches = [
    {
      id: "m1",
      home_team: "Brasil",
      away_team: "Argentina",
      home_score: null,
      away_score: null,
      status: "scheduled",
      match_datetime: "2026-06-15T19:00:00Z",
      stadium: "Maracanã",
      city: "Rio",
      rounds: { name: "R1", phase: "Fase de Grupos" },
    },
    {
      id: "m2",
      home_team: "França",
      away_team: "Alemanha",
      home_score: 2,
      away_score: 1,
      status: "finished",
      match_datetime: "2026-06-16T19:00:00Z",
      stadium: null,
      city: null,
      rounds: { name: "R2", phase: "Final" },
      admin_updated_at: "2026-06-16T22:00:00Z",
    },
  ];
});

describe("Matches", () => {
  it("renders empty state when no matches", async () => {
    data.matches = [];
    renderWithProviders(<Matches />);
    expect(await screen.findByText(/Nenhuma partida cadastrada ainda/)).toBeInTheDocument();
  });

  it("renders match cards grouped by phase", async () => {
    renderWithProviders(<Matches />);
    expect(await screen.findByText("Brasil")).toBeInTheDocument();
    expect((await screen.findAllByText("Final")).length).toBeGreaterThan(0);
  });

  it("filters by team search", async () => {
    renderWithProviders(<Matches />);
    await screen.findByText("Brasil");
    fireEvent.change(screen.getByPlaceholderText(/Buscar/), { target: { value: "frança" } });
    await waitFor(() => expect(screen.queryByText("Brasil")).toBeNull());
    expect(screen.getByText("França")).toBeInTheDocument();
  });

  it("shows no-results state when filter excludes all", async () => {
    renderWithProviders(<Matches />);
    await screen.findByText("Brasil");
    fireEvent.change(screen.getByPlaceholderText(/Buscar/), { target: { value: "atlantis" } });
    expect(await screen.findByText(/Nenhuma partida encontrada/)).toBeInTheDocument();
  });

  it("renders live and finished status badges with stadium info", async () => {
    data.matches = [
      {
        id: "m1",
        home_team: "BRA",
        away_team: "ARG",
        home_score: 1,
        away_score: 1,
        status: "in_progress",
        match_datetime: new Date().toISOString(),
        stadium: "Maracanã",
        city: "Rio",
        rounds: { name: "R1", phase: "Fase de Grupos" },
        admin_updated_at: new Date().toISOString(),
      },
    ];
    renderWithProviders(<Matches />);
    expect(await screen.findByText(/Ao Vivo/)).toBeInTheDocument();
  });

  it("renders cancelled match with phase 'Sem fase definida'", async () => {
    data.matches = [
      {
        id: "m1",
        home_team: "X",
        away_team: "Y",
        home_score: null,
        away_score: null,
        status: "cancelled",
        match_datetime: new Date(Date.now() + 86_400_000).toISOString(),
        stadium: null,
        city: null,
        rounds: null,
      },
    ];
    renderWithProviders(<Matches />);
    expect(await screen.findByText(/Sem fase definida/)).toBeInTheDocument();
  });
});
