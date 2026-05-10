import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook, waitFor } from "@testing-library/react";
import { ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { createSupabaseMock } from "@/test/supabaseMock";

const mock = createSupabaseMock();

vi.mock("@/integrations/supabase/client", () => ({
  get supabase() {
    return mock;
  },
}));

const profileState: { profile: any } = {
  profile: {
    companyId: null,
    companyName: null,
    role: null,
    name: null,
    avatarUrl: null,
    participantId: null,
  },
};

vi.mock("@/contexts/AuthContext", () => ({
  useAuth: () => profileState,
}));

import { BrandingProvider, useBranding } from "./BrandingContext";

const wrapper =
  () =>
  ({ children }: { children: ReactNode }) => {
    const qc = new QueryClient({
      defaultOptions: { queries: { retry: false, gcTime: 0, staleTime: 0 } },
    });
    return (
      <QueryClientProvider client={qc}>
        <BrandingProvider>{children}</BrandingProvider>
      </QueryClientProvider>
    );
  };

beforeEach(() => {
  profileState.profile = {
    companyId: null,
    companyName: null,
    role: null,
    name: null,
    avatarUrl: null,
    participantId: null,
  };
  localStorage.clear();
  mock.from = vi.fn((table: string) => {
    const b: any = {};
    ["select", "eq"].forEach((m) => (b[m] = vi.fn(() => b)));
    b.maybeSingle = vi.fn(async () => {
      if (table === "companies") {
        return {
          data: {
            name: "Acme",
            logo_url: "logo.png",
            primary_color: "#111111",
            secondary_color: "#222222",
          },
          error: null,
        };
      }
      if (table === "company_branding") {
        return {
          data: { banner_url: "banner.png", welcome_message: "Hi" },
          error: null,
        };
      }
      return { data: null, error: null };
    });
    return b;
  });
});

describe("useBranding", () => {
  it("returns defaults when no companyId", async () => {
    const { result } = renderHook(() => useBranding(), { wrapper: wrapper() });
    expect(result.current.companyName).toBe("Palpitador");
    expect(result.current.primaryColor).toBe("#1B7A4A");
    expect(result.current.logoUrl).toBeNull();
  });

  it("loads branding from db when companyId is set", async () => {
    profileState.profile = { ...profileState.profile, companyId: "c1" };
    const { result } = renderHook(() => useBranding(), { wrapper: wrapper() });
    await waitFor(() => expect(result.current.companyName).toBe("Acme"));
    expect(result.current.logoUrl).toBe("logo.png");
    expect(result.current.bannerUrl).toBe("banner.png");
    expect(result.current.welcomeMessage).toBe("Hi");
    expect(result.current.primaryColor).toBe("#111111");
  });

  it("persists fresh branding to localStorage", async () => {
    profileState.profile = { ...profileState.profile, companyId: "c1" };
    renderHook(() => useBranding(), { wrapper: wrapper() });
    await waitFor(() => {
      expect(localStorage.getItem("theme_company_c1")).not.toBeNull();
    });
    const stored = JSON.parse(localStorage.getItem("theme_company_c1")!);
    expect(stored.primaryColor).toBe("#111111");
  });

  it("uses cached branding immediately for the current company", async () => {
    localStorage.setItem(
      "theme_company_c1",
      JSON.stringify({
        companyName: "Cached",
        primaryColor: "#abcdef",
        secondaryColor: "#fedcba",
        logoUrl: null,
        bannerUrl: null,
        welcomeMessage: null,
      }),
    );
    profileState.profile = { ...profileState.profile, companyId: "c1" };
    mock.from = vi.fn(() => {
      const b: any = {};
      ["select", "eq"].forEach((m) => (b[m] = vi.fn(() => b)));
      b.maybeSingle = vi.fn(async () => ({ data: null, error: null }));
      return b;
    });
    const { result } = renderHook(() => useBranding(), { wrapper: wrapper() });
    expect(result.current.companyName).toBe("Cached");
    expect(result.current.primaryColor).toBe("#abcdef");
  });

  it("clears other companies' theme caches when current company loads", async () => {
    localStorage.setItem("theme_company_other", JSON.stringify({ primaryColor: "#000" }));
    profileState.profile = { ...profileState.profile, companyId: "c1" };
    renderHook(() => useBranding(), { wrapper: wrapper() });
    await waitFor(() => {
      expect(localStorage.getItem("theme_company_other")).toBeNull();
    });
  });

  it("ignores localStorage parse errors", async () => {
    localStorage.setItem("theme_company_c1", "{not json");
    profileState.profile = { ...profileState.profile, companyId: "c1" };
    const { result } = renderHook(() => useBranding(), { wrapper: wrapper() });
    expect(result.current.primaryColor).toBeDefined();
  });
});
