import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import MatchTeams, { TeamFlag } from "./MatchTeams";

describe("TeamFlag", () => {
  it("renders an img for known team", () => {
    const { container } = render(<TeamFlag team="Brasil" />);
    const img = container.querySelector("img")!;
    expect(img).not.toBeNull();
    expect(img.getAttribute("src")).toContain("flagcdn.com");
    expect(img.getAttribute("alt")).toBe("Brasil");
  });

  it("renders globe fallback for unknown team", () => {
    render(<TeamFlag team="Atlantis" />);
    expect(screen.getByText("🌍")).toBeInTheDocument();
  });
});

describe("MatchTeams", () => {
  it("shows VS when no score", () => {
    render(<MatchTeams homeTeam="BRA" awayTeam="ARG" />);
    expect(screen.getByText("VS")).toBeInTheDocument();
  });

  it("shows scores when showScore is true and both provided", () => {
    render(<MatchTeams homeTeam="BRA" awayTeam="ARG" homeScore={2} awayScore={1} showScore />);
    expect(screen.getByText("2")).toBeInTheDocument();
    expect(screen.getByText("1")).toBeInTheDocument();
  });

  it("falls back to VS when showScore=true but a score is null", () => {
    render(<MatchTeams homeTeam="BRA" awayTeam="ARG" homeScore={null} awayScore={1} showScore />);
    expect(screen.getByText("VS")).toBeInTheDocument();
  });

  it("renders home and away team names", () => {
    render(<MatchTeams homeTeam="Brasil" awayTeam="Argentina" />);
    expect(screen.getByText("Brasil")).toBeInTheDocument();
    expect(screen.getByText("Argentina")).toBeInTheDocument();
  });
});
