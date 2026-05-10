import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import MatchBracketCard from "./MatchBracketCard";

describe("MatchBracketCard", () => {
  it("shows match time when scheduled", () => {
    render(
      <MatchBracketCard
        homeTeam={{ name: "BRA" }}
        awayTeam={{ name: "ARG" }}
        isFinished={false}
        matchTime="16:00"
      />,
    );
    expect(screen.getByText("16:00")).toBeInTheDocument();
  });

  it("shows AO VIVO when live", () => {
    render(
      <MatchBracketCard
        homeTeam={{ name: "BRA", score: 1 }}
        awayTeam={{ name: "ARG", score: 0 }}
        isFinished={false}
        isLive
      />,
    );
    expect(screen.getByText("AO VIVO")).toBeInTheDocument();
  });

  it("shows scores and dims loser when finished", () => {
    const { container } = render(
      <MatchBracketCard
        homeTeam={{ name: "BRA", score: 2, isWinner: true }}
        awayTeam={{ name: "ARG", score: 0, isWinner: false }}
        isFinished
      />,
    );
    expect(screen.getByText("BRA")).toBeInTheDocument();
    expect(screen.getByText("ARG")).toBeInTheDocument();
    expect(container.querySelector(".opacity-40")).not.toBeNull();
  });

  it("respects compact prop (smaller minWidth)", () => {
    const { container } = render(
      <MatchBracketCard
        homeTeam={{ name: "BRA" }}
        awayTeam={{ name: "ARG" }}
        isFinished={false}
        compact
      />,
    );
    const card = container.firstElementChild as HTMLElement;
    expect(card.style.minWidth).toBe("160px");
  });

  it("hides time footer when finished", () => {
    render(
      <MatchBracketCard
        homeTeam={{ name: "BRA", score: 2 }}
        awayTeam={{ name: "ARG", score: 1 }}
        isFinished
        matchTime="16:00"
      />,
    );
    expect(screen.queryByText("16:00")).toBeNull();
  });
});
