import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { Inbox } from "lucide-react";
import EmptyState from "./EmptyState";

describe("EmptyState", () => {
  it("renders title and description", () => {
    render(<EmptyState icon={Inbox} title="Nada aqui" description="Sem dados" />);
    expect(screen.getByText("Nada aqui")).toBeInTheDocument();
    expect(screen.getByText("Sem dados")).toBeInTheDocument();
  });

  it("renders the action when provided", () => {
    render(
      <EmptyState
        icon={Inbox}
        title="t"
        description="d"
        action={<button>do it</button>}
      />,
    );
    expect(screen.getByRole("button", { name: "do it" })).toBeInTheDocument();
  });
});
