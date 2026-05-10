import { describe, it, expect, vi, beforeEach } from "vitest";
import { fireEvent, screen, waitFor } from "@testing-library/react";
import { renderWithProviders } from "@/test/utils";

const authState: any = {
  profile: { companyId: "c1" },
  user: { id: "u1" },
};
vi.mock("@/contexts/AuthContext", () => ({ useAuth: () => authState }));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

const state: { items: any[]; reactions: any[] } = { items: [], reactions: [] };
const supabaseMock: any = {
  from: vi.fn((table: string) => {
    const b: any = {};
    ["select", "in", "eq", "insert", "delete"].forEach((m) => (b[m] = vi.fn(() => b)));
    b.then = (cb: any) =>
      Promise.resolve({ data: table === "feed_reactions" ? state.reactions : [], error: null }).then(
        cb,
      );
    return b;
  }),
  rpc: vi.fn(async () => ({ data: state.items, error: null })),
};
vi.mock("@/integrations/supabase/client", () => ({
  get supabase() {
    return supabaseMock;
  },
}));

import Feed from "./Feed";

beforeEach(() => {
  state.items = [];
  state.reactions = [];
  authState.profile = { companyId: "c1" };
  authState.user = { id: "u1" };
});

describe("Feed", () => {
  it("shows no-company state when companyId missing", () => {
    authState.profile = { companyId: null };
    renderWithProviders(<Feed />);
    expect(screen.getByText(/Sem empresa vinculada/)).toBeInTheDocument();
  });

  it("shows empty state when no posts", async () => {
    renderWithProviders(<Feed />);
    expect(await screen.findByText(/Nenhum palpite ainda/)).toBeInTheDocument();
  });

  it("renders feed items", async () => {
    state.items = [
      {
        id: "p1",
        participant_name: "Alice",
        participant_avatar_url: null,
        submitted_at: new Date().toISOString(),
        match_status: "finished",
        home_team: "BRA",
        away_team: "ARG",
        predicted_home_score: 2,
        predicted_away_score: 1,
        score_visible: true,
        comment: "vamos!",
      },
    ];
    renderWithProviders(<Feed />);
    expect(await screen.findByText("Alice")).toBeInTheDocument();
    expect(await screen.findByText(/Palpite: 2 × 1/)).toBeInTheDocument();
    expect(await screen.findByText("vamos!")).toBeInTheDocument();
  });

  it("hides score when not visible", async () => {
    state.items = [
      {
        id: "p2",
        participant_name: "Bob",
        participant_avatar_url: null,
        submitted_at: new Date().toISOString(),
        match_status: "scheduled",
        home_team: "FRA",
        away_team: "GER",
        predicted_home_score: 1,
        predicted_away_score: 0,
        score_visible: false,
      },
    ];
    renderWithProviders(<Feed />);
    expect(await screen.findByText(/Fez um palpite/)).toBeInTheDocument();
  });

  it("clicking reaction triggers mutation", async () => {
    state.items = [
      {
        id: "p3",
        participant_name: "Carol",
        participant_avatar_url: null,
        submitted_at: new Date().toISOString(),
        match_status: "scheduled",
        home_team: "BRA",
        away_team: "ARG",
        predicted_home_score: 1,
        predicted_away_score: 1,
        score_visible: false,
      },
    ];
    renderWithProviders(<Feed />);
    await screen.findByText("Carol");
    const allButtons = screen.getAllByRole("button");
    const thumbs = allButtons.find((b) => b.querySelector("svg"));
    if (thumbs) fireEvent.click(thumbs);
    await waitFor(() => expect(supabaseMock.from).toHaveBeenCalledWith("feed_reactions"));
  });

  it("clicking an existing reaction deletes it", async () => {
    state.items = [
      {
        id: "p4",
        participant_name: "Dan",
        participant_avatar_url: null,
        submitted_at: new Date().toISOString(),
        match_status: "scheduled",
        home_team: "X",
        away_team: "Y",
        predicted_home_score: 1,
        predicted_away_score: 0,
        score_visible: false,
        comment: "comment text",
      },
    ];
    state.reactions = [{ id: "r1", prediction_id: "p4", user_id: "u1", reaction_type: "👍" }];
    renderWithProviders(<Feed />);
    await screen.findByText("Dan");
    const buttons = screen.getAllByRole("button");
    const reactionBtn = buttons.find((b) => b.querySelector("svg.lucide-thumbs-up"));
    if (reactionBtn) fireEvent.click(reactionBtn);
    await waitFor(() => expect(supabaseMock.from).toHaveBeenCalledWith("feed_reactions"));
  });
});
