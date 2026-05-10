import { describe, it, expect, vi, beforeEach } from "vitest";
import { fireEvent, screen, waitFor } from "@testing-library/react";
import { renderWithProviders } from "@/test/utils";

const authState: any = { profile: { companyId: "c1" } };
vi.mock("@/contexts/AuthContext", () => ({ useAuth: () => authState }));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

const data: { rules: any } = { rules: null };
const supabaseMock: any = {
  from: vi.fn(() => {
    const b: any = {};
    ["select", "eq", "insert", "update"].forEach((m) => (b[m] = vi.fn(() => b)));
    b.maybeSingle = vi.fn(async () => ({ data: data.rules, error: null }));
    b.then = (cb: any) => Promise.resolve({ data: null, error: null }).then(cb);
    return b;
  }),
  rpc: vi.fn(async () => ({ error: null })),
};
vi.mock("@/integrations/supabase/client", () => ({
  get supabase() {
    return supabaseMock;
  },
}));

import Scoring from "./Scoring";

beforeEach(() => {
  data.rules = null;
  authState.profile = { companyId: "c1" };
});

describe("Scoring", () => {
  it("shows empty state initially", async () => {
    renderWithProviders(<Scoring />);
    expect(await screen.findByText(/Nenhuma regra/)).toBeInTheDocument();
  });

  it("clicking Configurar shows form", async () => {
    renderWithProviders(<Scoring />);
    fireEvent.click(await screen.findByRole("button", { name: /Configurar/ }));
    expect(await screen.findByText(/Configuração de Pontos/)).toBeInTheDocument();
  });

  it("loads existing rules into the form", async () => {
    data.rules = {
      id: "r1",
      exact_score_points: 99,
      winner_points: 7,
      total_goals_points: 4,
      draw_points: 6,
      tiebreaker_rule: "earliest_submission",
    };
    renderWithProviders(<Scoring />);
    await waitFor(() => {
      const inputs = document.querySelectorAll('input[type="number"]');
      expect(inputs.length).toBeGreaterThan(0);
    });
    expect(await screen.findByText(/Resumo da pontuação/)).toBeInTheDocument();
    expect(await screen.findByText("99")).toBeInTheDocument();
  });

  it("save button submits", async () => {
    data.rules = {
      id: "r1",
      exact_score_points: 10,
      winner_points: 5,
      total_goals_points: 3,
      draw_points: 5,
      tiebreaker_rule: "most_exact_scores",
    };
    renderWithProviders(<Scoring />);
    fireEvent.click(await screen.findByRole("button", { name: /Salvar regras/ }));
    await waitFor(() => expect(supabaseMock.from).toHaveBeenCalledWith("scoring_rules"));
  });

  it("recalcular triggers RPC", async () => {
    data.rules = {
      id: "r1",
      exact_score_points: 10,
      winner_points: 5,
      total_goals_points: 3,
      draw_points: 5,
      tiebreaker_rule: "most_exact_scores",
    };
    renderWithProviders(<Scoring />);
    fireEvent.click(await screen.findByRole("button", { name: /Recalcular/ }));
    await waitFor(() => expect(supabaseMock.rpc).toHaveBeenCalled());
  });

  it("create-mode (no rules yet) submits insert", async () => {
    data.rules = null;
    renderWithProviders(<Scoring />);
    fireEvent.click(await screen.findByRole("button", { name: /Configurar/ }));
    fireEvent.click(await screen.findByRole("button", { name: /Salvar regras/ }));
    await waitFor(() => expect(supabaseMock.from).toHaveBeenCalledWith("scoring_rules"));
  });

  it("number input changes update form state", async () => {
    data.rules = {
      id: "r1",
      exact_score_points: 10,
      winner_points: 5,
      total_goals_points: 3,
      draw_points: 5,
      tiebreaker_rule: "most_exact_scores",
    };
    renderWithProviders(<Scoring />);
    await screen.findByText(/Resumo da pontuação/);
    const inputs = document.querySelectorAll('input[type="number"]');
    fireEvent.change(inputs[0], { target: { value: "20" } });
    fireEvent.change(inputs[1], { target: { value: "8" } });
    fireEvent.change(inputs[2], { target: { value: "4" } });
    fireEvent.change(inputs[3], { target: { value: "6" } });
  });

});
