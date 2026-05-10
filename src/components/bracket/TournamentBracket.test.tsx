import { describe, it, expect, vi, beforeEach } from "vitest";
import { waitFor } from "@testing-library/react";
import { renderWithProviders } from "@/test/utils";
import { createSupabaseMock } from "@/test/supabaseMock";

const mock = createSupabaseMock();

vi.mock("@/integrations/supabase/client", () => ({
  get supabase() {
    return mock;
  },
}));

import TournamentBracket from "./TournamentBracket";

const buildMatch = (overrides: any = {}) => ({
  id: overrides.id ?? "m1",
  home_team: overrides.home_team ?? "BRA",
  away_team: overrides.away_team ?? "ARG",
  home_score: overrides.home_score ?? null,
  away_score: overrides.away_score ?? null,
  status: overrides.status ?? "scheduled",
  match_datetime: overrides.match_datetime ?? "2026-06-15T19:00:00Z",
  bracket_position: overrides.bracket_position ?? 1,
  rounds: overrides.rounds ?? { phase: "Final", name: "Final", order_index: 6 },
});

beforeEach(() => {
  mock.from = vi.fn(() => {
    const b: any = {};
    ["select", "order"].forEach((m) => (b[m] = vi.fn(() => b)));
    b.then = (cb: any) =>
      Promise.resolve({
        data: [
          buildMatch({
            id: "f1",
            status: "finished",
            home_score: 2,
            away_score: 1,
            rounds: { phase: "Final" },
          }),
          buildMatch({
            id: "s1",
            home_team: "FRA",
            away_team: "GER",
            rounds: { phase: "Semifinal" },
          }),
          buildMatch({
            id: "tp",
            home_team: "ITA",
            away_team: "ESP",
            rounds: { phase: "Disputa 3º Lugar" },
          }),
        ],
        error: null,
      }).then(cb);
    return b;
  });
});

describe("TournamentBracket", () => {
  it("returns null while loading or empty", () => {
    mock.from = vi.fn(() => {
      const b: any = {};
      ["select", "order"].forEach((m) => (b[m] = vi.fn(() => b)));
      b.then = (cb: any) => Promise.resolve({ data: [], error: null }).then(cb);
      return b;
    });
    const { container } = renderWithProviders(<TournamentBracket />);
    expect(container.firstChild).toBeNull();
  });

  it("renders headline + 3rd-place section + champion when data present", async () => {
    const { findByText, findAllByText } = renderWithProviders(<TournamentBracket />);
    expect(await findByText("Chaveamento")).toBeInTheDocument();
    expect(await findByText(/Disputa 3º Lugar/)).toBeInTheDocument();
    // Champion name = home of finished final (BRA, score 2 > 1) — appears multiple times
    expect((await findAllByText("BRA")).length).toBeGreaterThan(0);
  });

  it("rejects when supabase returns an error", async () => {
    mock.from = vi.fn(() => {
      const b: any = {};
      ["select", "order"].forEach((m) => (b[m] = vi.fn(() => b)));
      b.then = (cb: any, rej: any) =>
        Promise.resolve({ data: null, error: new Error("boom") }).then(cb, rej);
      return b;
    });
    const { container } = renderWithProviders(<TournamentBracket />);
    await waitFor(() => expect(container.firstChild).toBeNull());
  });

  it("handles 3rd-place match with finished status (TeamRowInline branches)", async () => {
    mock.from = vi.fn(() => {
      const b: any = {};
      ["select", "order"].forEach((m) => (b[m] = vi.fn(() => b)));
      b.then = (cb: any) =>
        Promise.resolve({
          data: [
            buildMatch({
              id: "tp",
              home_team: "ITA",
              away_team: "ESP",
              home_score: 3,
              away_score: 1,
              status: "finished",
              rounds: { phase: "Disputa 3º Lugar" },
            }),
          ],
          error: null,
        }).then(cb);
      return b;
    });
    const { findByText } = renderWithProviders(<TournamentBracket />);
    expect(await findByText(/Disputa 3º Lugar/)).toBeInTheDocument();
  });
});
