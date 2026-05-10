import { ReactElement, ReactNode } from "react";
import { render, RenderOptions } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router-dom";

export function makeQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: { retry: false, gcTime: 0, staleTime: 0 },
      mutations: { retry: false },
    },
  });
}

interface ProvidersProps {
  children: ReactNode;
  route?: string;
  client?: QueryClient;
}

export function AllProviders({ children, route = "/", client }: ProvidersProps) {
  const qc = client ?? makeQueryClient();
  return (
    <QueryClientProvider client={qc}>
      <MemoryRouter initialEntries={[route]}>{children}</MemoryRouter>
    </QueryClientProvider>
  );
}

export function renderWithProviders(
  ui: ReactElement,
  opts: { route?: string; client?: QueryClient } & Omit<RenderOptions, "wrapper"> = {},
) {
  const { route, client, ...rest } = opts;
  return render(ui, {
    wrapper: ({ children }) => (
      <AllProviders route={route} client={client}>
        {children}
      </AllProviders>
    ),
    ...rest,
  });
}

export const fixtures = {
  user: () => ({
    id: "user-1",
    email: "user@example.com",
    aud: "authenticated",
    app_metadata: {},
    user_metadata: {},
    created_at: new Date().toISOString(),
  }),
  session: (overrides: Record<string, unknown> = {}) => ({
    access_token: "token",
    refresh_token: "refresh",
    expires_in: 3600,
    expires_at: Math.floor(Date.now() / 1000) + 3600,
    token_type: "bearer",
    user: fixtures.user(),
    ...overrides,
  }),
  company: (overrides: Record<string, unknown> = {}) => ({
    id: "company-1",
    name: "Acme Inc",
    logo_url: null,
    primary_color: "#1B7A4A",
    secondary_color: "#E5A100",
    ...overrides,
  }),
  participant: (overrides: Record<string, unknown> = {}) => ({
    id: "participant-1",
    user_id: "user-1",
    company_id: "company-1",
    name: "Alice",
    avatar_url: null,
    ...overrides,
  }),
  match: (overrides: Record<string, unknown> = {}) => ({
    id: "match-1",
    home_team: "BRA",
    away_team: "ARG",
    home_score: null,
    away_score: null,
    match_date: new Date(Date.now() + 86_400_000).toISOString(),
    stage: "group",
    status: "scheduled",
    ...overrides,
  }),
  prediction: (overrides: Record<string, unknown> = {}) => ({
    id: "prediction-1",
    match_id: "match-1",
    participant_id: "participant-1",
    home_score: 2,
    away_score: 1,
    points: 0,
    ...overrides,
  }),
};
