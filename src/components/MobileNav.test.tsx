import { describe, it, expect, vi, beforeEach } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";

const authState: any = {
  profile: { role: null, companyId: "c1", companyName: "Acme" },
  signOut: vi.fn(),
};
const branding: any = { logoUrl: null, companyName: "Acme" };

vi.mock("@/contexts/AuthContext", () => ({ useAuth: () => authState }));
vi.mock("@/contexts/BrandingContext", () => ({ useBranding: () => branding }));

import MobileNav from "./MobileNav";

beforeEach(() => {
  authState.signOut = vi.fn();
  authState.profile = { role: null };
  branding.logoUrl = null;
  branding.companyName = "Acme";
});

const renderNav = () =>
  render(
    <MemoryRouter>
      <MobileNav />
    </MemoryRouter>,
  );

describe("MobileNav", () => {
  it("starts closed (only header visible)", () => {
    renderNav();
    expect(screen.queryByText("Dashboard")).toBeNull();
  });

  it("opens menu on toggle and shows member-only links", () => {
    renderNav();
    fireEvent.click(screen.getByRole("button"));
    expect(screen.getByText("Dashboard")).toBeInTheDocument();
    expect(screen.getByText("Palpites")).toBeInTheDocument();
    expect(screen.queryByText("Participantes")).toBeNull();
  });

  it("shows admin-company links when role is admin_company", () => {
    authState.profile = { role: "admin_company" };
    renderNav();
    fireEvent.click(screen.getByRole("button"));
    expect(screen.getByText("Participantes")).toBeInTheDocument();
    expect(screen.getByText("Pontuação")).toBeInTheDocument();
    expect(screen.queryByText("Admin Global")).toBeNull();
  });

  it("shows Admin Global when role is admin_global", () => {
    authState.profile = { role: "admin_global" };
    renderNav();
    fireEvent.click(screen.getByRole("button"));
    expect(screen.getByText("Admin Global")).toBeInTheDocument();
  });

  it("renders logo when branding.logoUrl present", () => {
    branding.logoUrl = "https://x/logo.png";
    renderNav();
    const img = screen.getByAltText("Logo") as HTMLImageElement;
    expect(img.src).toContain("logo.png");
  });

  it("clicking Sair calls signOut", () => {
    renderNav();
    fireEvent.click(screen.getByRole("button"));
    fireEvent.click(screen.getByRole("button", { name: /Sair/ }));
    expect(authState.signOut).toHaveBeenCalled();
  });

  it("clicking a link closes the menu", () => {
    renderNav();
    fireEvent.click(screen.getByRole("button"));
    fireEvent.click(screen.getByText("Dashboard"));
    expect(screen.queryByText("Palpites")).toBeNull();
  });
});
