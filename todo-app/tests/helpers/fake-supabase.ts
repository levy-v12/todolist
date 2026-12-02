// Supabase giả trong bộ nhớ cho test: không có mạng, không có project thật.
type Row = Record<string, unknown>;

export type FakeState = {
  connection: Row | null;
  todos: Row[];
  // Ghi lại mọi lệnh ghi để test kiểm tra.
  writes: { table: string; op: string; values?: Row; filters: [string, unknown][] }[];
  // Cho test ép lỗi ở một bảng + thao tác, ví dụ "google_calendar_connections.update".
  failures: Set<string>;
};

class Query implements PromiseLike<{ data: Row[] | null; error: unknown }> {
  private filters: [string, unknown][] = [];
  private notNull: string[] = [];
  private returning = false;

  constructor(
    private state: FakeState,
    private table: string,
    private op: "select" | "update" | "delete" | "upsert",
    private values?: Row,
  ) {}

  select() {
    if (this.op !== "select") this.returning = true;
    return this;
  }
  eq(column: string, value: unknown) {
    this.filters.push([column, value]);
    return this;
  }
  not(column: string) {
    this.notNull.push(column);
    return this;
  }
  async maybeSingle() {
    const result = this.exec();
    return { data: result.data?.[0] ?? null, error: result.error };
  }
  then<T1 = { data: Row[] | null; error: unknown }, T2 = never>(
    onfulfilled?:
      | ((value: { data: Row[] | null; error: unknown }) => T1 | PromiseLike<T1>)
      | null,
    onrejected?: ((reason: unknown) => T2 | PromiseLike<T2>) | null,
  ): PromiseLike<T1 | T2> {
    return Promise.resolve(this.exec()).then(onfulfilled, onrejected);
  }

  private matches(row: Row) {
    return (
      this.filters.every(([c, v]) => row[c] === v || c === "user_id") &&
      this.notNull.every((c) => row[c] !== null && row[c] !== undefined)
    );
  }

  private exec(): { data: Row[] | null; error: unknown } {
    const { state, table, op } = this;
    if (op !== "select") {
      state.writes.push({ table, op, values: this.values, filters: this.filters });
      if (state.failures.has(`${table}.${op}`)) {
        return { data: null, error: { message: "boom-secret" } };
      }
    } else if (state.failures.has(`${table}.select`)) {
      return { data: null, error: { message: "boom-secret" } };
    }

    if (table === "google_calendar_connections") {
      if (op === "update") {
        // Lệnh update chỉ ghi khi dòng khớp bộ lọc (như Postgres thật).
        const hit =
          state.connection &&
          this.filters.every(([c, v]) => c === "user_id" || state.connection![c] === v);
        if (!hit) return { data: [], error: null };
        state.connection = { ...state.connection!, ...this.values };
      }
      if (op === "upsert") {
        state.connection = { ...(state.connection ?? {}), ...this.values };
      }
      return { data: state.connection ? [state.connection] : [], error: null };
    }

    const rows = state.todos.filter((row) => this.matches(row));
    if (op === "update") {
      for (const row of rows) Object.assign(row, this.values);
    }
    if (op === "delete") {
      state.todos = state.todos.filter((row) => !rows.includes(row));
    }
    return { data: rows.map((row) => ({ ...row })), error: null };
  }
}

export function createFakeSupabase(
  init: { connection?: Row | null; todos?: Row[] } = {},
) {
  const state: FakeState = {
    connection: init.connection ?? null,
    todos: init.todos ?? [],
    writes: [],
    failures: new Set(),
  };
  const client = {
    auth: {
      getUser: async () => ({ data: { user: { id: "user-1" } } }),
    },
    from: (table: string) => ({
      select: () => new Query(state, table, "select"),
      update: (values: Row) => new Query(state, table, "update", values),
      delete: () => new Query(state, table, "delete"),
      upsert: (values: Row) => new Query(state, table, "upsert", values),
    }),
  };
  return { client, state };
}

export function linkedConnection(overrides: Row = {}): Row {
  return {
    enabled: true,
    mode: "oauth",
    google_email: "user@gmail.com",
    access_token: "access-SECRET-1",
    refresh_token: "refresh-SECRET-1",
    expires_at: new Date(Date.now() + 3600_000).toISOString(),
    needs_reauth: false,
    ...overrides,
  };
}

export function jsonResponse(
  status: number,
  body: unknown = {},
  headers: Record<string, string> = {},
): Response {
  return new Response(status === 204 ? null : JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", ...headers },
  });
}

export type FetchCall = { url: string; method: string; body: unknown; headers: Record<string, string> };

// Thay fetch toàn cục. handler trả Response (hoặc ném lỗi để giả lập mạng/timeout).
export function installFetch(
  handler: (call: FetchCall, index: number) => Response | Promise<Response>,
) {
  const calls: FetchCall[] = [];
  const mock = async (input: unknown, init?: RequestInit) => {
    const raw = typeof init?.body === "string" ? init.body : undefined;
    let body: unknown = raw;
    try {
      body = raw ? JSON.parse(raw) : undefined;
    } catch {
      body = raw;
    }
    const call: FetchCall = {
      url: String(input),
      method: init?.method ?? "GET",
      body,
      headers: (init?.headers ?? {}) as Record<string, string>,
    };
    calls.push(call);
    return handler(call, calls.length - 1);
  };
  return { calls, mock };
}
