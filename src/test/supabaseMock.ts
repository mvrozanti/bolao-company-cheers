import { vi } from "vitest";

type TableResult = {
  data?: unknown;
  error?: unknown;
  count?: number | null;
};

type TableHandlers = Record<string, TableResult | (() => TableResult)>;

type AuthState = {
  session?: unknown;
  user?: unknown;
  signInResult?: { error: unknown };
  signUpResult?: { error: unknown };
  resetPasswordResult?: { error: unknown };
};

export type SupabaseMockOptions = {
  tables?: TableHandlers;
  auth?: AuthState;
  rpc?: Record<string, TableResult | (() => TableResult)>;
  storage?: Record<string, unknown>;
};

/**
 * Build a chainable thenable that resolves to { data, error, count }.
 * Mimics PostgREST query builder so tests can `await` partial chains.
 */
function makeQueryBuilder(getResult: () => TableResult) {
  const builder: any = {};
  const passthrough = [
    "select",
    "insert",
    "update",
    "upsert",
    "delete",
    "eq",
    "neq",
    "gt",
    "gte",
    "lt",
    "lte",
    "like",
    "ilike",
    "is",
    "in",
    "contains",
    "containedBy",
    "or",
    "and",
    "not",
    "filter",
    "match",
    "order",
    "limit",
    "range",
    "abortSignal",
    "csv",
    "geojson",
    "explain",
    "rollback",
    "returns",
    "throwOnError",
  ];
  for (const m of passthrough) {
    builder[m] = vi.fn(() => builder);
  }
  const terminal = ["single", "maybeSingle"];
  for (const m of terminal) {
    builder[m] = vi.fn(async () => {
      const res = getResult();
      const data = Array.isArray(res.data) ? (res.data[0] ?? null) : (res.data ?? null);
      return { data, error: res.error ?? null };
    });
  }
  builder.then = (onFulfilled: any, onRejected?: any) => {
    try {
      const res = getResult();
      return Promise.resolve({
        data: res.data ?? null,
        error: res.error ?? null,
        count: res.count ?? null,
      }).then(onFulfilled, onRejected);
    } catch (e) {
      return Promise.reject(e).then(onFulfilled, onRejected);
    }
  };
  return builder;
}

export function createSupabaseMock(opts: SupabaseMockOptions = {}) {
  const tables = opts.tables ?? {};
  const rpcs = opts.rpc ?? {};
  const auth = opts.auth ?? {};

  const subscriptionUnsub = vi.fn();
  const onAuthStateChange = vi.fn((_cb: any) => ({
    data: { subscription: { unsubscribe: subscriptionUnsub } },
  }));

  const mock = {
    from: vi.fn((table: string) => {
      const entry = tables[table];
      const getter = () =>
        typeof entry === "function" ? entry() : (entry ?? { data: [], error: null });
      return makeQueryBuilder(getter);
    }),
    rpc: vi.fn((name: string, _args?: unknown) => {
      const entry = rpcs[name];
      const getter = () =>
        typeof entry === "function" ? entry() : (entry ?? { data: null, error: null });
      const res = getter();
      return Promise.resolve({ data: res.data ?? null, error: res.error ?? null });
    }),
    auth: {
      getSession: vi.fn(async () => ({
        data: { session: auth.session ?? null },
        error: null,
      })),
      getUser: vi.fn(async () => ({
        data: { user: auth.user ?? null },
        error: null,
      })),
      signInWithPassword: vi.fn(async () => auth.signInResult ?? { error: null }),
      signUp: vi.fn(async () => auth.signUpResult ?? { error: null }),
      signOut: vi.fn(async () => ({ error: null })),
      resetPasswordForEmail: vi.fn(
        async () => auth.resetPasswordResult ?? { error: null },
      ),
      updateUser: vi.fn(async () => ({ data: { user: auth.user ?? null }, error: null })),
      onAuthStateChange,
    },
    storage: {
      from: vi.fn(() => ({
        upload: vi.fn(async () => ({ data: { path: "uploaded" }, error: null })),
        getPublicUrl: vi.fn(() => ({ data: { publicUrl: "https://example.com/file" } })),
        remove: vi.fn(async () => ({ data: [], error: null })),
        list: vi.fn(async () => ({ data: [], error: null })),
      })),
    },
    functions: {
      invoke: vi.fn(async () => ({ data: null, error: null })),
    },
    _subscriptionUnsub: subscriptionUnsub,
  };

  return mock;
}

export type SupabaseMock = ReturnType<typeof createSupabaseMock>;
