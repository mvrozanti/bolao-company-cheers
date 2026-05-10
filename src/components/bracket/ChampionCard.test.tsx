import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import ChampionCard from "./ChampionCard";

describe("ChampionCard", () => {
  it("shows placeholder when no team", () => {
    render(<ChampionCard teamName={null} />);
    expect(screen.getByText("A definir")).toBeInTheDocument();
  });

  it("shows champion name when set", () => {
    render(<ChampionCard teamName="Brasil" />);
    expect(screen.getByText("Brasil")).toBeInTheDocument();
    expect(screen.getByText("Campeão")).toBeInTheDocument();
  });
});
