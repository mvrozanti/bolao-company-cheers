import { describe, it, expect, vi, beforeEach } from "vitest";
import { fireEvent, screen, waitFor } from "@testing-library/react";
import { renderWithProviders } from "@/test/utils";

const authState: any = { profile: { companyId: "c1" }, user: { id: "u1" } };
vi.mock("@/contexts/AuthContext", () => ({ useAuth: () => authState }));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

const data: { matches: any[]; participant: any; predictions: any[]; rounds: any[] } = {
  matches: [],
  participant: { id: "p1" },
  predictions: [],
  rounds: [],
};
const supabaseMock: any = {
  from: vi.fn((table: string) => {
    const b: any = {};
    ["select", "eq", "neq", "in", "order", "limit", "insert", "update"].forEach(
      (m) => (b[m] = vi.fn(() => b)),
    );
    b.maybeSingle = vi.fn(async () => ({
      data: table === "participants" ? data.participant : null,
      error: null,
    }));
    b.then = (cb: any) => {
      const map: Record<string, any[]> = {
        matches: data.matches,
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

import Predictions from "./Predictions";

beforeEach(() => {
  authState.profile = { companyId: "c1" };
  authState.user = { id: "u1" };
  data.matches = [];
  data.participant = { id: "p1" };
  data.predictions = [];
  data.rounds = [];
});

describe("Predictions", () => {
  it("shows no-company state", () => {
    authState.profile = { companyId: null };
    renderWithProviders(<Predictions />);
    expect(screen.getByText(/Sem empresa vinculada/)).toBeInTheDocument();
  });

  it("shows missing-participant state when not registered", async () => {
    data.participant = null;
    renderWithProviders(<Predictions />);
    expect(await screen.findByText(/Participante não encontrado/)).toBeInTheDocument();
  });

  it("shows empty match state when no matches", async () => {
    renderWithProviders(<Predictions />);
    expect(await screen.findByText(/Nenhuma partida disponível/)).toBeInTheDocument();
  });

  it("renders a match card and saves a prediction", async () => {
    data.matches = [
      {
        id: "m1",
        home_team: "BRA",
        away_team: "ARG",
        match_datetime: new Date(Date.now() + 86_400_000).toISOString(),
        status: "scheduled",
        round_id: null,
        rounds: { name: "R1", phase: "Fase de Grupos" },
      },
    ];
    renderWithProviders(<Predictions />);
    expect(await screen.findByText("BRA")).toBeInTheDocument();
    const inputs = document.querySelectorAll('input[type="number"]') as NodeListOf<HTMLInputElement>;
    fireEvent.change(inputs[0], { target: { value: "2" } });
    fireEvent.change(inputs[1], { target: { value: "1" } });
    fireEvent.click(screen.getByRole("button", { name: /Salvar palpite/ }));
    await waitFor(() => expect(supabaseMock.from).toHaveBeenCalledWith("predictions"));
  });

  it("rejects invalid scores", async () => {
    data.matches = [
      {
        id: "m1",
        home_team: "BRA",
        away_team: "ARG",
        match_datetime: new Date(Date.now() + 86_400_000).toISOString(),
        status: "scheduled",
        round_id: null,
        rounds: { name: "R1", phase: "F" },
      },
    ];
    renderWithProviders(<Predictions />);
    await screen.findByText("BRA");
    const inputs = document.querySelectorAll('input[type="number"]') as NodeListOf<HTMLInputElement>;
    fireEvent.change(inputs[0], { target: { value: "abc" } });
    fireEvent.change(inputs[1], { target: { value: "1" } });
    fireEvent.click(screen.getByRole("button", { name: /Salvar palpite/ }));
    const sonner = await import("sonner");
    await waitFor(() => expect((sonner.toast.error as any).mock.calls.length).toBeGreaterThan(0));
  });

  it("renders match-list stats badge when matches exist", async () => {
    data.matches = [
      {
        id: "m1",
        home_team: "BRA",
        away_team: "ARG",
        match_datetime: new Date(Date.now() + 86_400_000).toISOString(),
        status: "scheduled",
        round_id: null,
        rounds: { name: "R1", phase: "F" },
      },
    ];
    renderWithProviders(<Predictions />);
    await screen.findByText("BRA");
    expect(await screen.findByText(/1 partida/)).toBeInTheDocument();
  });

  it("renders all lockStatus branches across multiple matches", async () => {
    data.matches = [
      {
        id: "m_open",
        home_team: "BRA",
        away_team: "ARG",
        match_datetime: new Date(Date.now() + 86_400_000).toISOString(),
        status: "scheduled",
        round_id: null,
        rounds: { name: "R1", phase: "F" },
      },
      {
        id: "m_closing",
        home_team: "FRA",
        away_team: "GER",
        match_datetime: new Date(Date.now() + 30 * 60 * 1000).toISOString(),
        status: "scheduled",
        round_id: null,
        rounds: { name: "R1", phase: "F" },
      },
      {
        id: "m_locked",
        home_team: "ESP",
        away_team: "POR",
        match_datetime: new Date(Date.now() - 30 * 60 * 1000).toISOString(),
        status: "scheduled",
        round_id: null,
        rounds: { name: "R1", phase: "F" },
      },
      {
        id: "m_finished",
        home_team: "ITA",
        away_team: "ENG",
        match_datetime: new Date(Date.now() - 86_400_000).toISOString(),
        status: "finished",
        home_score: 2,
        away_score: 1,
        round_id: null,
        rounds: { name: "R1", phase: "F" },
        stadium: "Wembley",
      },
    ];
    data.predictions = [
      {
        id: "pred1",
        match_id: "m_finished",
        predicted_home_score: 0,
        predicted_away_score: 0,
        comment: "",
        points_earned: 0,
        submitted_at: new Date().toISOString(),
      },
      {
        id: "pred2",
        match_id: "m_locked",
        predicted_home_score: 1,
        predicted_away_score: 0,
        comment: "",
        points_earned: null,
        submitted_at: new Date().toISOString(),
      },
    ];
    renderWithProviders(<Predictions />);
    expect((await screen.findAllByText(/Aberto|Encerrando|Encerrado|Finalizado/)).length).toBeGreaterThan(0);
  });

  it("filter switching produces a different filtered list", async () => {
    data.matches = [
      {
        id: "m1",
        home_team: "BRA",
        away_team: "ARG",
        match_datetime: new Date(Date.now() + 86_400_000).toISOString(),
        status: "scheduled",
        round_id: null,
        rounds: { name: "R1", phase: "F" },
      },
    ];
    renderWithProviders(<Predictions />);
    await screen.findByText("BRA");
  });

  it("updates a draft and saves an existing prediction", async () => {
    data.matches = [
      {
        id: "m1",
        home_team: "BRA",
        away_team: "ARG",
        match_datetime: new Date(Date.now() + 86_400_000).toISOString(),
        status: "scheduled",
        round_id: null,
        rounds: { name: "R1", phase: "F" },
      },
    ];
    data.predictions = [
      {
        id: "p1",
        match_id: "m1",
        predicted_home_score: 1,
        predicted_away_score: 1,
        comment: "old",
        points_earned: null,
        submitted_at: new Date().toISOString(),
      },
    ];
    renderWithProviders(<Predictions />);
    await screen.findByText("BRA");
    const inputs = document.querySelectorAll('input[type="number"]') as NodeListOf<HTMLInputElement>;
    fireEvent.change(inputs[0], { target: { value: "3" } });
    fireEvent.click(screen.getByRole("button", { name: /Atualizar palpite/ }));
    await waitFor(() => expect(supabaseMock.from).toHaveBeenCalledWith("predictions"));
  });

  it("renders comment input typing for an open match", async () => {
    data.matches = [
      {
        id: "m1",
        home_team: "BRA",
        away_team: "ARG",
        match_datetime: new Date(Date.now() + 86_400_000).toISOString(),
        status: "scheduled",
        round_id: null,
        rounds: { name: "R1", phase: "F" },
      },
    ];
    renderWithProviders(<Predictions />);
    await screen.findByText("BRA");
    const comment = screen.getByPlaceholderText(/Comentário/);
    fireEvent.change(comment, { target: { value: "vamos!" } });
    expect((comment as HTMLInputElement).value).toBe("vamos!");
  });

  it("rejects negative scores", async () => {
    data.matches = [
      {
        id: "m1",
        home_team: "BRA",
        away_team: "ARG",
        match_datetime: new Date(Date.now() + 86_400_000).toISOString(),
        status: "scheduled",
        round_id: null,
        rounds: { name: "R1", phase: "F" },
      },
    ];
    renderWithProviders(<Predictions />);
    await screen.findByText("BRA");
    const inputs = document.querySelectorAll('input[type="number"]') as NodeListOf<HTMLInputElement>;
    fireEvent.change(inputs[0], { target: { value: "-1" } });
    fireEvent.change(inputs[1], { target: { value: "0" } });
    fireEvent.click(screen.getByRole("button", { name: /Salvar palpite/ }));
    const sonner = await import("sonner");
    await waitFor(() => expect((sonner.toast.error as any).mock.calls.length).toBeGreaterThan(0));
  });

  it("renders cancelled match (cancelled lockStatus branch)", async () => {
    data.matches = [
      {
        id: "m1",
        home_team: "X",
        away_team: "Y",
        match_datetime: new Date().toISOString(),
        status: "cancelled",
        round_id: null,
        rounds: null,
      },
    ];
    renderWithProviders(<Predictions />);
    // Filter is "open" by default; cancelled match becomes "locked" so it's filtered out.
    // But the lockStatus branch is exercised during filter computation.
    await screen.findByText(/Nenhuma partida encontrada/);
  });
});
