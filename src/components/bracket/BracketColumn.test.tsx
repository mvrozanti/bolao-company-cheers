import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import BracketColumn from "./BracketColumn";

const baseMatch = {
  id: "m1",
  homeTeam: "BRA",
  awayTeam: "ARG",
  homeScore: null as number | null,
  awayScore: null as number | null,
  status: "scheduled",
  matchDatetime: "2026-06-15T19:00:00Z",
};

describe("BracketColumn", () => {
  it("renders column title", () => {
    render(
      <BracketColumn title="Final" matches={[baseMatch]} phaseIndex={0} totalPhases={3} />,
    );
    expect(screen.getByText("Final")).toBeInTheDocument();
  });

  it("renders multiple match cards", () => {
    render(
      <BracketColumn
        title="Quartas"
        matches={[baseMatch, { ...baseMatch, id: "m2", homeTeam: "FRA", awayTeam: "GER" }]}
        phaseIndex={1}
        totalPhases={4}
      />,
    );
    expect(screen.getByText("BRA")).toBeInTheDocument();
    expect(screen.getByText("FRA")).toBeInTheDocument();
  });

  it("marks home winner when finished and homeScore > awayScore", () => {
    const { container } = render(
      <BracketColumn
        title="Final"
        matches={[{ ...baseMatch, status: "finished", homeScore: 2, awayScore: 1 }]}
        phaseIndex={0}
        totalPhases={2}
      />,
    );
    expect(container.querySelector(".text-sport-green")).not.toBeNull();
  });

  it("marks away winner when finished and awayScore > homeScore", () => {
    const { container } = render(
      <BracketColumn
        title="Final"
        matches={[{ ...baseMatch, status: "finished", homeScore: 1, awayScore: 3 }]}
        phaseIndex={0}
        totalPhases={2}
      />,
    );
    expect(container.querySelector(".text-sport-green")).not.toBeNull();
  });
});
