import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import CompanySettings from "./CompanySettings";

describe("CompanySettings", () => {
  it("renders the form fields", () => {
    render(<CompanySettings />);
    expect(screen.getByText("Configurações")).toBeInTheDocument();
    expect(screen.getByText("Dados da Empresa")).toBeInTheDocument();
    expect(screen.getByText(/Nome da empresa/)).toBeInTheDocument();
    expect(screen.getByText(/Slug/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Salvar/ })).toBeInTheDocument();
  });
});
