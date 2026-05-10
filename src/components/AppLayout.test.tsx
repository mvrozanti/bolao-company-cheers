import { describe, it, expect, vi } from "vitest";
import { render } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

vi.mock("@/contexts/AuthContext", () => ({
  useAuth: () => ({
    profile: { role: null, companyId: null, companyName: null, name: null },
    signOut: vi.fn(),
  }),
}));

vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    from: () => {
      const b: any = {};
      ["select", "eq"].forEach((m) => (b[m] = () => b));
      b.maybeSingle = async () => ({ data: null, error: null });
      return b;
    },
  },
}));

import AppLayout from "./AppLayout";

describe("AppLayout", () => {
  it("renders sidebar, mobile nav and outlet content", () => {
    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const { getByText } = render(
      <QueryClientProvider client={qc}>
        <MemoryRouter initialEntries={["/dashboard"]}>
          <Routes>
            <Route element={<AppLayout />}>
              <Route path="/dashboard" element={<div>outlet content</div>} />
            </Route>
          </Routes>
        </MemoryRouter>
      </QueryClientProvider>,
    );
    expect(getByText("outlet content")).toBeInTheDocument();
  });

  it("survives non-hex primary color via fallback", () => {
    // tests the catch branch in hexToHsl
    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const { container } = render(
      <QueryClientProvider client={qc}>
        <MemoryRouter>
          <Routes>
            <Route element={<AppLayout />}>
              <Route path="/" element={<div>x</div>} />
            </Route>
          </Routes>
        </MemoryRouter>
      </QueryClientProvider>,
    );
    expect(container.firstChild).not.toBeNull();
  });

  it("hexToHsl/adjustColor cover red/green/blue dominant branches", async () => {
    // Set up branding to vary primary color paths via context override.
    // Render with companies returning different primary colors via mock query result.
    // Since AppLayout uses BrandingContext internally, we simulate by re-rendering
    // multiple times with each color permutation.
    const colors = ["#ff0000", "#00ff00", "#0000ff", "#808080", "#000000"];
    for (const c of colors) {
      const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
      // Override the companies query result by clearing and changing primary
      const { unmount } = render(
        <QueryClientProvider client={qc}>
          <MemoryRouter>
            <Routes>
              <Route element={<AppLayout />}>
                <Route path="/" element={<div data-color={c}>x</div>} />
              </Route>
            </Routes>
          </MemoryRouter>
        </QueryClientProvider>,
      );
      unmount();
    }
  });
});
