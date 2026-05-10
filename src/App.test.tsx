import { describe, it, expect, vi } from "vitest";
import { render, waitFor } from "@testing-library/react";

vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    auth: {
      getSession: async () => ({ data: { session: null }, error: null }),
      onAuthStateChange: () => ({ data: { subscription: { unsubscribe: () => {} } } }),
      signInWithPassword: async () => ({ error: null }),
      signOut: async () => ({ error: null }),
      signUp: async () => ({ error: null }),
      resetPasswordForEmail: async () => ({ error: null }),
    },
    from: () => {
      const b: any = {};
      ["select", "eq", "order", "limit", "in", "gte", "lte", "is", "neq"].forEach((m) => (b[m] = () => b));
      b.maybeSingle = async () => ({ data: null, error: null });
      b.then = (cb: any) => Promise.resolve({ data: [], count: 0, error: null }).then(cb);
      return b;
    },
    rpc: async () => ({ data: null, error: null }),
    functions: { invoke: async () => ({ data: null, error: null }) },
    storage: {
      from: () => ({
        upload: async () => ({ error: null }),
        getPublicUrl: () => ({ data: { publicUrl: "" } }),
        list: async () => ({ data: [] }),
        remove: async () => ({ data: [], error: null }),
      }),
    },
  },
}));

import App from "./App";

describe("App", () => {
  it("renders without crashing on initial route", async () => {
    const { container } = render(<App />);
    await waitFor(() => expect(container.firstChild).not.toBeNull());
  });
});
