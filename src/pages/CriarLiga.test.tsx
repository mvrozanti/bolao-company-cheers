import { describe, it, expect, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import CriarLiga from "./CriarLiga";

describe("CriarLiga", () => {
  it("renders the hero and benefits", () => {
    render(
      <MemoryRouter>
        <CriarLiga />
      </MemoryRouter>,
    );
    expect(screen.getByText(/Crie a liga/)).toBeInTheDocument();
    expect(screen.getByText(/Engajamento real/)).toBeInTheDocument();
  });

  it("opens external form and shows thank-you state on CTA click", () => {
    const open = vi.spyOn(window, "open").mockImplementation(() => null);
    render(
      <MemoryRouter>
        <CriarLiga />
      </MemoryRouter>,
    );
    fireEvent.click(screen.getByRole("button", { name: /Preencher formulário/ }));
    expect(open).toHaveBeenCalledWith("https://forms.gle/CxgifTeSvFzAPXTo8", "_blank");
    expect(screen.getByText(/Obrigado pelo interesse!/)).toBeInTheDocument();
  });
});
