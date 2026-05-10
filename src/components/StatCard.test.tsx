import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { Trophy } from "lucide-react";
import StatCard from "./StatCard";

describe("StatCard", () => {
  it("renders label and value", () => {
    render(<StatCard icon={Trophy} label="Pontos" value={42} />);
    expect(screen.getByText("Pontos")).toBeInTheDocument();
    expect(screen.getByText("42")).toBeInTheDocument();
  });

  it("renders trend when provided", () => {
    render(<StatCard icon={Trophy} label="L" value="v" trend="+5%" />);
    expect(screen.getByText("+5%")).toBeInTheDocument();
  });

  it("uses custom colorClass when provided", () => {
    const { container } = render(
      <StatCard icon={Trophy} label="L" value="v" colorClass="bg-red-500" />,
    );
    expect(container.querySelector(".bg-red-500")).not.toBeNull();
  });

  it("falls back to bg-primary when no colorClass", () => {
    const { container } = render(<StatCard icon={Trophy} label="L" value="v" />);
    expect(container.querySelector(".bg-primary")).not.toBeNull();
  });
});
