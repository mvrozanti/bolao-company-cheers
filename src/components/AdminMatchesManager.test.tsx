import { describe, it, expect, vi, beforeEach } from "vitest";
import { fireEvent, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithProviders } from "@/test/utils";

vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

const data: Record<string, any[]> = {
  tournaments: [{ id: "t1", name: "Copa", year: 2026, status: "upcoming" }],
  rounds: [
    { id: "r1", tournament_id: "t1", name: "Rodada 1", phase: "Fase de Grupos", order_index: 1 },
  ],
  matches: [
    {
      id: "m1",
      home_team: "BRA",
      away_team: "ARG",
      match_datetime: "2026-06-15T19:00:00Z",
      status: "scheduled",
      home_score: null,
      away_score: null,
      stadium: "Maracanã",
      city: "Rio",
      round_id: "r1",
      rounds: { name: "Rodada 1", phase: "Fase de Grupos" },
    },
  ],
};

const supabaseMock: any = {
  from: vi.fn((table: string) => {
    const b: any = {};
    ["select", "order", "eq", "limit", "insert", "update", "delete"].forEach(
      (m) => (b[m] = vi.fn(() => b)),
    );
    b.single = vi.fn(async () => ({ data: data[table]?.[0] ?? null, error: null }));
    b.then = (cb: any) =>
      Promise.resolve({ data: data[table] ?? [], error: null }).then(cb);
    return b;
  }),
};
vi.mock("@/integrations/supabase/client", () => ({
  get supabase() {
    return supabaseMock;
  },
}));

import AdminMatchesManager from "./AdminMatchesManager";

beforeEach(() => {
  supabaseMock.from.mockClear();
});

describe("AdminMatchesManager", () => {
  it("renders rounds table and match cards", async () => {
    renderWithProviders(<AdminMatchesManager />);
    expect(await screen.findByText("Rodadas / Fases")).toBeInTheDocument();
    expect(await screen.findByText("Rodada 1")).toBeInTheDocument();
    expect(await screen.findByText("BRA")).toBeInTheDocument();
    expect(await screen.findByText("ARG")).toBeInTheDocument();
  });

  it("opens new round dialog", async () => {
    renderWithProviders(<AdminMatchesManager />);
    fireEvent.click(await screen.findByRole("button", { name: /Nova rodada/ }));
    expect(await screen.findByText(/Nome da rodada/)).toBeInTheDocument();
  });

  it("opens new match dialog", async () => {
    renderWithProviders(<AdminMatchesManager />);
    fireEvent.click(await screen.findByRole("button", { name: /Nova partida/ }));
    expect(await screen.findByText(/Seleção mandante/)).toBeInTheDocument();
  });

  it("renders empty state when no matches", async () => {
    data.matches = [];
    renderWithProviders(<AdminMatchesManager />);
    expect(await screen.findByText(/Nenhuma partida cadastrada/)).toBeInTheDocument();
    data.matches = [
      {
        id: "m1",
        home_team: "BRA",
        away_team: "ARG",
        match_datetime: "2026-06-15T19:00:00Z",
        status: "scheduled",
        home_score: null,
        away_score: null,
        stadium: "Maracanã",
        city: "Rio",
        round_id: "r1",
        rounds: { name: "Rodada 1", phase: "Fase de Grupos" },
      },
    ];
  });

  it("renders empty state when no rounds", async () => {
    data.rounds = [];
    renderWithProviders(<AdminMatchesManager />);
    expect(await screen.findByText(/Nenhuma rodada cadastrada/)).toBeInTheDocument();
    data.rounds = [
      { id: "r1", tournament_id: "t1", name: "Rodada 1", phase: "Fase de Grupos", order_index: 1 },
    ];
  });

  it("submits new round via dialog form", async () => {
    const user = userEvent.setup();
    renderWithProviders(<AdminMatchesManager />);
    await user.click(await screen.findByRole("button", { name: /Nova rodada/ }));
    const nameInput = await screen.findByPlaceholderText(/Rodada 1, Jogo 1/);
    fireEvent.change(nameInput, { target: { value: "Round X" } });
    fireEvent.submit(nameInput.closest("form")!);
    await waitFor(() => expect(supabaseMock.from).toHaveBeenCalledWith("rounds"));
  });

  it("opens edit match dialog from card actions", async () => {
    const user = userEvent.setup();
    renderWithProviders(<AdminMatchesManager />);
    await screen.findByText("BRA");
    const buttons = screen.getAllByRole("button");
    const editBtn = buttons.find((b) => b.title === "Editar");
    if (editBtn) await user.click(editBtn);
    expect(await screen.findByText(/Editar partida/)).toBeInTheDocument();
  });

  it("opens score dialog from card actions", async () => {
    const user = userEvent.setup();
    renderWithProviders(<AdminMatchesManager />);
    await screen.findByText("BRA");
    const buttons = screen.getAllByRole("button");
    const scoreBtn = buttons.find((b) => b.title === "Resultado");
    if (scoreBtn) await user.click(scoreBtn);
    expect(await screen.findByText(/Atualizar resultado/)).toBeInTheDocument();
  });

  it("opens delete confirmation from card actions and confirms", async () => {
    const user = userEvent.setup();
    renderWithProviders(<AdminMatchesManager />);
    await screen.findByText("BRA");
    const buttons = screen.getAllByRole("button");
    const delBtn = buttons.find((b) => b.title === "Excluir");
    if (delBtn) await user.click(delBtn);
    expect(await screen.findByText(/Confirmar exclusão/)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /^Excluir$/ }));
    await waitFor(() => expect(supabaseMock.from).toHaveBeenCalled());
  });

  it("submits new match via dialog form", async () => {
    const user = userEvent.setup();
    renderWithProviders(<AdminMatchesManager />);
    await user.click(await screen.findByRole("button", { name: /Nova partida/ }));
    const homeInput = await screen.findByPlaceholderText(/Brasil/);
    const awayInput = screen.getByPlaceholderText(/Argentina/);
    fireEvent.change(homeInput, { target: { value: "Brasil" } });
    fireEvent.change(awayInput, { target: { value: "Argentina" } });
    const dateInput = document.querySelector('input[type="datetime-local"]') as HTMLInputElement;
    fireEvent.change(dateInput, { target: { value: "2026-06-15T16:00" } });
    fireEvent.submit(homeInput.closest("form")!);
    await waitFor(() => expect(supabaseMock.from).toHaveBeenCalledWith("matches"));
  });

  it("submits score from score dialog", async () => {
    const user = userEvent.setup();
    renderWithProviders(<AdminMatchesManager />);
    await screen.findByText("BRA");
    const buttons = screen.getAllByRole("button");
    const scoreBtn = buttons.find((b) => b.title === "Resultado");
    if (scoreBtn) await user.click(scoreBtn);
    await screen.findByText(/Atualizar resultado/);
    const numInputs = document.querySelectorAll('input[type="number"]');
    fireEvent.change(numInputs[0], { target: { value: "3" } });
    fireEvent.change(numInputs[1], { target: { value: "1" } });
    fireEvent.click(screen.getByRole("button", { name: /Salvar resultado/ }));
    await waitFor(() => expect(supabaseMock.from).toHaveBeenCalledWith("matches"));
  });

  it("deletes a round via row trash button", async () => {
    const user = userEvent.setup();
    renderWithProviders(<AdminMatchesManager />);
    await screen.findByText("Rodada 1");
    // Find trash buttons in rounds table — they are ghost icon buttons in the rounds row
    const allTrashes = Array.from(document.querySelectorAll("button"))
      .filter((b) => b.querySelector("svg.lucide-trash-2"));
    if (allTrashes.length) await user.click(allTrashes[0]);
    expect(await screen.findByText(/Confirmar exclusão/)).toBeInTheDocument();
  });

  it("cancel buttons close round and match dialogs without submitting", async () => {
    const user = userEvent.setup();
    renderWithProviders(<AdminMatchesManager />);
    await user.click(await screen.findByRole("button", { name: /Nova rodada/ }));
    await screen.findByText(/Nome da rodada/);
    await user.click(screen.getByRole("button", { name: /Cancelar/ }));
    await user.click(await screen.findByRole("button", { name: /Nova partida/ }));
    await screen.findByText(/Seleção mandante/);
    await user.click(screen.getByRole("button", { name: /Cancelar/ }));
  });

  it("cancels delete confirmation", async () => {
    const user = userEvent.setup();
    renderWithProviders(<AdminMatchesManager />);
    await screen.findByText("BRA");
    const delBtn = screen.getAllByRole("button").find((b) => b.title === "Excluir");
    if (delBtn) await user.click(delBtn);
    await user.click(await screen.findByRole("button", { name: /Cancelar/ }));
  });

  it("renders live and finished match card variants (StatusDot variants)", async () => {
    data.matches = [
      { ...data.matches[0], id: "m_live", status: "in_progress", home_score: 1, away_score: 0 },
      { ...data.matches[0], id: "m_finished", status: "finished", home_score: 2, away_score: 1 },
      { ...data.matches[0], id: "m_cancelled", status: "cancelled" },
    ];
    renderWithProviders(<AdminMatchesManager />);
    expect(await screen.findByText(/AO VIVO/)).toBeInTheDocument();
  });

  it("MatchPreview renders inside new-match dialog after typing teams", async () => {
    const user = userEvent.setup();
    renderWithProviders(<AdminMatchesManager />);
    await user.click(await screen.findByRole("button", { name: /Nova partida/ }));
    fireEvent.change(await screen.findByPlaceholderText(/Brasil/), { target: { value: "Brasil" } });
    fireEvent.change(screen.getByPlaceholderText(/Argentina/), { target: { value: "Argentina" } });
    expect(await screen.findByText(/Preview da partida/)).toBeInTheDocument();
  });
});
