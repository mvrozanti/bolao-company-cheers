import { describe, it, expect, vi, beforeEach } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";

const authState: any = {
  profile: { role: null, name: null },
  signOut: vi.fn(),
};
const branding: any = { logoUrl: null, companyName: "Acme" };

vi.mock("@/contexts/AuthContext", () => ({ useAuth: () => authState }));
vi.mock("@/contexts/BrandingContext", () => ({ useBranding: () => branding }));

import AppSidebar from "./AppSidebar";

beforeEach(() => {
  authState.profile = { role: null, name: null };
  authState.signOut = vi.fn();
  branding.logoUrl = null;
});

const renderSidebar = (path = "/dashboard") =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <AppSidebar />
    </MemoryRouter>,
  );

describe("AppSidebar", () => {
  it("renders core member links", () => {
    renderSidebar();
    expect(screen.getByText("Dashboard")).toBeInTheDocument();
    expect(screen.getByText("Palpites")).toBeInTheDocument();
    expect(screen.queryByText("Participantes")).toBeNull();
  });

  it("shows admin links when role is admin_company", () => {
    authState.profile = { role: "admin_company", name: "Admin" };
    renderSidebar();
    expect(screen.getByText("Participantes")).toBeInTheDocument();
    expect(screen.getByText("Personalização")).toBeInTheDocument();
    expect(screen.getByText("Admin")).toBeInTheDocument();
  });

  it("shows Admin Global link in footer when admin_global", () => {
    authState.profile = { role: "admin_global", name: null };
    renderSidebar();
    // logo wrapper + footer both link to /admin-related routes; ensure we have a link to /admin
    const adminLinks = screen
      .getAllByRole("link")
      .filter((l) => (l as HTMLAnchorElement).getAttribute("href") === "/admin");
    expect(adminLinks.length).toBeGreaterThan(0);
  });

  it("shows logo image when branding.logoUrl present", () => {
    branding.logoUrl = "https://x/l.png";
    renderSidebar();
    expect(screen.getByAltText("Logo")).toBeInTheDocument();
  });

  it("Sair button calls signOut", () => {
    renderSidebar();
    fireEvent.click(screen.getByRole("button", { name: /Sair/ }));
    expect(authState.signOut).toHaveBeenCalled();
  });

  it("highlights the active link based on route", () => {
    renderSidebar("/predictions");
    const palpites = screen.getByText("Palpites").closest("a")!;
    expect(palpites.className).toContain("bg-sidebar-accent");
  });
});
