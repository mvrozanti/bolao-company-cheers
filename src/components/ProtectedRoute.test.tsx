import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";

const authState: any = {
  user: null,
  loading: false,
  profile: { role: null, companyId: null, companyName: null, name: null, avatarUrl: null, participantId: null },
};

vi.mock("@/contexts/AuthContext", () => ({
  useAuth: () => authState,
}));

import ProtectedRoute from "./ProtectedRoute";

const renderAt = (initial: string, route: React.ReactNode) =>
  render(
    <MemoryRouter initialEntries={[initial]}>
      <Routes>
        <Route path="/login" element={<div>login page</div>} />
        <Route path="/dashboard" element={<div>dashboard page</div>} />
        {route}
      </Routes>
    </MemoryRouter>,
  );

describe("ProtectedRoute", () => {
  it("shows spinner when loading", () => {
    Object.assign(authState, { loading: true, user: null });
    const { container } = renderAt(
      "/x",
      <Route
        path="/x"
        element={
          <ProtectedRoute>
            <div>secret</div>
          </ProtectedRoute>
        }
      />,
    );
    expect(container.querySelector(".animate-spin")).not.toBeNull();
  });

  it("redirects to /login when no user", () => {
    Object.assign(authState, { loading: false, user: null });
    renderAt(
      "/secret",
      <Route
        path="/secret"
        element={
          <ProtectedRoute>
            <div>secret</div>
          </ProtectedRoute>
        }
      />,
    );
    expect(screen.getByText("login page")).toBeInTheDocument();
  });

  it("redirects to /dashboard when admin_global required and role is wrong", () => {
    Object.assign(authState, {
      loading: false,
      user: { id: "u" },
      profile: { ...authState.profile, role: "member" },
    });
    renderAt(
      "/admin",
      <Route
        path="/admin"
        element={
          <ProtectedRoute requiredRole="admin_global">
            <div>admin</div>
          </ProtectedRoute>
        }
      />,
    );
    expect(screen.getByText("dashboard page")).toBeInTheDocument();
  });

  it("redirects to /dashboard when adminOnly and user is plain member", () => {
    Object.assign(authState, {
      loading: false,
      user: { id: "u" },
      profile: { ...authState.profile, role: "member" },
    });
    renderAt(
      "/area",
      <Route
        path="/area"
        element={
          <ProtectedRoute adminOnly>
            <div>area</div>
          </ProtectedRoute>
        }
      />,
    );
    expect(screen.getByText("dashboard page")).toBeInTheDocument();
  });

  it("renders children when user has required role", () => {
    Object.assign(authState, {
      loading: false,
      user: { id: "u" },
      profile: { ...authState.profile, role: "admin_global" },
    });
    renderAt(
      "/area",
      <Route
        path="/area"
        element={
          <ProtectedRoute requiredRole="admin_global" adminOnly>
            <div>secret content</div>
          </ProtectedRoute>
        }
      />,
    );
    expect(screen.getByText("secret content")).toBeInTheDocument();
  });

  it("renders <Outlet /> when no children", () => {
    Object.assign(authState, {
      loading: false,
      user: { id: "u" },
      profile: { ...authState.profile, role: "member" },
    });
    render(
      <MemoryRouter initialEntries={["/parent/child"]}>
        <Routes>
          <Route path="/parent" element={<ProtectedRoute />}>
            <Route path="child" element={<div>child page</div>} />
          </Route>
        </Routes>
      </MemoryRouter>,
    );
    expect(screen.getByText("child page")).toBeInTheDocument();
  });
});
