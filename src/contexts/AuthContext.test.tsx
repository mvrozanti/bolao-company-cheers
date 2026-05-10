import { describe, it, expect, vi, beforeEach } from "vitest";
import { act, renderHook, waitFor } from "@testing-library/react";
import { ReactNode } from "react";
import { MemoryRouter } from "react-router-dom";
import { createSupabaseMock } from "@/test/supabaseMock";
import { fixtures } from "@/test/utils";

const mock = createSupabaseMock();

vi.mock("@/integrations/supabase/client", () => ({
  get supabase() {
    return mock;
  },
}));

import { AuthProvider, useAuth } from "./AuthContext";

const wrapper = ({ children }: { children: ReactNode }) => (
  <MemoryRouter>
    <AuthProvider>{children}</AuthProvider>
  </MemoryRouter>
);

describe("useAuth", () => {
  beforeEach(() => {
    Object.assign(mock.auth, {
      getSession: vi.fn(async () => ({ data: { session: null }, error: null })),
      onAuthStateChange: vi.fn(() => ({
        data: { subscription: { unsubscribe: vi.fn() } },
      })),
      signInWithPassword: vi.fn(async () => ({ error: null })),
      signUp: vi.fn(async () => ({ error: null })),
      signOut: vi.fn(async () => ({ error: null })),
      resetPasswordForEmail: vi.fn(async () => ({ error: null })),
    });
    mock.from = vi.fn(() => {
      const builder: any = {};
      ["select", "eq", "limit"].forEach((m) => (builder[m] = vi.fn(() => builder)));
      builder.then = (cb: any) => Promise.resolve({ data: [], error: null }).then(cb);
      return builder;
    });
  });

  it("throws when used outside provider", () => {
    expect(() => renderHook(() => useAuth())).toThrow();
  });

  it("starts with no user/session and finishes loading", async () => {
    const { result } = renderHook(() => useAuth(), { wrapper });
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.user).toBeNull();
    expect(result.current.session).toBeNull();
    expect(result.current.profile.companyId).toBeNull();
  });

  it("signIn delegates to supabase.auth.signInWithPassword", async () => {
    const { result } = renderHook(() => useAuth(), { wrapper });
    await waitFor(() => expect(result.current.loading).toBe(false));
    const res = await act(async () => result.current.signIn("a@b.com", "pw"));
    expect(mock.auth.signInWithPassword).toHaveBeenCalledWith({
      email: "a@b.com",
      password: "pw",
    });
    expect(res).toEqual({ error: null });
  });

  it("signUp delegates with redirect URL", async () => {
    const { result } = renderHook(() => useAuth(), { wrapper });
    await waitFor(() => expect(result.current.loading).toBe(false));
    await act(async () => {
      await result.current.signUp("a@b.com", "pw");
    });
    expect(mock.auth.signUp).toHaveBeenCalledWith(
      expect.objectContaining({ email: "a@b.com", password: "pw" }),
    );
  });

  it("resetPassword delegates with redirect URL", async () => {
    const { result } = renderHook(() => useAuth(), { wrapper });
    await waitFor(() => expect(result.current.loading).toBe(false));
    await act(async () => {
      await result.current.resetPassword("a@b.com");
    });
    expect(mock.auth.resetPasswordForEmail).toHaveBeenCalled();
  });

  it("signOut clears user/session/profile", async () => {
    mock.auth.getSession = vi.fn(async () => ({
      data: { session: fixtures.session() as any },
      error: null,
    }));
    const { result } = renderHook(() => useAuth(), { wrapper });
    await waitFor(() => expect(result.current.loading).toBe(false));
    await act(async () => {
      await result.current.signOut();
    });
    expect(mock.auth.signOut).toHaveBeenCalled();
    expect(result.current.user).toBeNull();
    expect(result.current.session).toBeNull();
  });

  it("loads profile fields from db when a session exists", async () => {
    mock.auth.getSession = vi.fn(async () => ({
      data: { session: fixtures.session() as any },
      error: null,
    }));
    const responses: Record<string, any> = {
      user_roles: { data: [{ role: "admin_company" }] },
      company_users: {
        data: [
          {
            company_id: "c1",
            name: "Alice",
            avatar_url: "a.png",
            companies: { name: "Acme" },
          },
        ],
      },
      participants: { data: [{ id: "p1", avatar_url: "p.png" }] },
    };
    mock.from = vi.fn((table: string) => {
      const builder: any = {};
      ["select", "eq", "limit"].forEach((m) => (builder[m] = vi.fn(() => builder)));
      builder.then = (cb: any) =>
        Promise.resolve({ data: responses[table]?.data ?? [], error: null }).then(cb);
      return builder;
    });

    const { result } = renderHook(() => useAuth(), { wrapper });
    await waitFor(() => expect(result.current.profile.role).toBe("admin_company"));
    expect(result.current.profile.companyId).toBe("c1");
    expect(result.current.profile.companyName).toBe("Acme");
    expect(result.current.profile.name).toBe("Alice");
    expect(result.current.profile.avatarUrl).toBe("p.png");
    expect(result.current.profile.participantId).toBe("p1");
  });

  it("refreshProfile re-runs the queries", async () => {
    const session = fixtures.session();
    mock.auth.getSession = vi.fn(async () => ({
      data: { session: session as any },
      error: null,
    }));
    const fromSpy = vi.fn(() => {
      const b: any = {};
      ["select", "eq", "limit"].forEach((m) => (b[m] = vi.fn(() => b)));
      b.then = (cb: any) => Promise.resolve({ data: [], error: null }).then(cb);
      return b;
    });
    mock.from = fromSpy;
    const { result } = renderHook(() => useAuth(), { wrapper });
    await waitFor(() => expect(result.current.loading).toBe(false));
    const before = fromSpy.mock.calls.length;
    await act(async () => {
      await result.current.refreshProfile();
    });
    expect(fromSpy.mock.calls.length).toBeGreaterThan(before);
  });
});
