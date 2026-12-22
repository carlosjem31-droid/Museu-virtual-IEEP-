type Row = Record<string, any>;
type Result<T> = { data: T; error: Error | null };
export type TursoAuthChangeEvent = 'INITIAL_SESSION' | 'SIGNED_IN' | 'SIGNED_OUT' | 'TOKEN_REFRESHED' | 'PASSWORD_RECOVERY';

export interface TursoUser {
  id: string;
  email: string | null;
  app_metadata: { role?: string };
  user_metadata: Record<string, unknown>;
  aud: string;
  created_at: string;
  email_confirmed_at?: string;
  confirmed_at?: string;
}

export interface TursoSession {
  access_token: string;
  token_type: string;
  expires_in: number;
  expires_at: number;
  refresh_token: string;
  user: TursoUser;
}
type QueryPayload = {
  table: string;
  operation: 'select' | 'insert' | 'upsert' | 'update' | 'delete';
  columns?: string;
  values?: unknown;
  filters?: Array<{ column: string; operator: 'eq' | 'ilike'; value: unknown }>;
  order?: Array<{ column: string; ascending?: boolean }>;
  range?: { from: number; to: number };
  ignoreDuplicates?: boolean;
  returning?: boolean;
  single?: boolean;
};

const listeners = new Set<(event: TursoAuthChangeEvent, session: TursoSession | null) => void>();
let sessionCache: TursoSession | null = null;
const publicUrlCache = new Map<string, string>();

function notify(event: TursoAuthChangeEvent, session: TursoSession | null) {
  sessionCache = session;
  listeners.forEach((listener) => listener(event, session));
}

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, { credentials: 'same-origin', ...init });
  const payload = await response.json() as { error?: string } & T;
  if (!response.ok) throw new Error(payload.error || `A solicitação falhou (HTTP ${response.status}).`);
  return payload;
}

class TableQuery implements PromiseLike<Result<Row[]>> {
  private operation: QueryPayload['operation'] = 'select';
  private columns = '*';
  private values: unknown;
  private filters: NonNullable<QueryPayload['filters']> = [];
  private orderings: NonNullable<QueryPayload['order']> = [];
  private pageRange: QueryPayload['range'];
  private ignoreDuplicates = false;
  private returning = false;
  private singleResult = false;

  constructor(private readonly table: string) {}

  select(columns = '*') {
    this.columns = columns;
    if (this.operation !== 'select') this.returning = true;
    return this;
  }

  insert(values: unknown) {
    this.operation = 'insert';
    this.values = values;
    return this;
  }

  upsert(values: unknown, options?: { onConflict?: string; ignoreDuplicates?: boolean }) {
    this.operation = 'upsert';
    this.values = values;
    this.ignoreDuplicates = options?.ignoreDuplicates === true;
    return this;
  }

  update(values: unknown) {
    this.operation = 'update';
    this.values = values;
    return this;
  }

  delete() {
    this.operation = 'delete';
    return this;
  }

  eq(column: string, value: unknown) {
    this.filters.push({ column, operator: 'eq', value });
    return this;
  }

  ilike(column: string, value: string) {
    this.filters.push({ column, operator: 'ilike', value });
    return this;
  }

  order(column: string, options?: { ascending?: boolean }) {
    this.orderings.push({ column, ascending: options?.ascending });
    return this;
  }

  range(from: number, to: number) {
    this.pageRange = { from, to };
    return this;
  }

  maybeSingle(): PromiseLike<Result<Row | null>> {
    this.singleResult = true;
    return this.execute().then(({ data, error }) => ({
      data: Array.isArray(data) ? data[0] || null : data as Row | null,
      error
    }));
  }

  single(): PromiseLike<Result<Row | null>> {
    this.singleResult = true;
    return this.execute().then(({ data, error }) => ({
      data: Array.isArray(data) ? data[0] || null : data as Row | null,
      error
    }));
  }

  private async execute(): Promise<Result<Row[] | Row | null>> {
    try {
      const payload = await request<{ data: Row[] | Row | null }>('/api/db', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          table: this.table,
          operation: this.operation,
          columns: this.columns,
          values: this.values,
          filters: this.filters,
          order: this.orderings,
          range: this.pageRange,
          ignoreDuplicates: this.ignoreDuplicates,
          returning: this.returning,
          single: this.singleResult
        } satisfies QueryPayload)
      });
      return { data: payload.data, error: null };
    } catch (error) {
      return { data: this.singleResult ? null : [], error: error instanceof Error ? error : new Error(String(error)) };
    }
  }

  then<TResult1 = Result<Row[]>, TResult2 = never>(
    onfulfilled?: ((value: Result<Row[]>) => TResult1 | PromiseLike<TResult1>) | null,
    onrejected?: ((reason: unknown) => TResult2 | PromiseLike<TResult2>) | null
  ): PromiseLike<TResult1 | TResult2> {
    return this.execute().then(({ data, error }) => ({
      data: Array.isArray(data) ? data : data ? [data] : [],
      error
    })).then(onfulfilled, onrejected);
  }
}

function asSession(value: unknown): TursoSession | null {
  if (!value || typeof value !== 'object') return null;
  const candidate = value as { user?: TursoUser };
  if (!candidate.user?.id || !candidate.user.email) return null;
  return value as TursoSession;
}

export function createTursoBrowserClient() {
  const auth = {
    async getSession() {
      try {
        const result = await request<{ session: unknown }>('/api/auth/session');
        sessionCache = asSession(result.session);
        return { data: { session: sessionCache }, error: null };
      } catch (error) {
        return { data: { session: sessionCache }, error: error instanceof Error ? error : new Error(String(error)) };
      }
    },
    onAuthStateChange(callback: (event: TursoAuthChangeEvent, session: TursoSession | null) => void) {
      listeners.add(callback);
      void auth.getSession().then(({ data }) => callback('INITIAL_SESSION', data.session));
      return { data: { subscription: { unsubscribe: () => listeners.delete(callback) } } };
    },
    async signInWithPassword(credentials: { email: string; password: string }) {
      try {
        const result = await request<{ user: unknown }>('/api/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(credentials)
        });
        const sessionResult = await auth.getSession();
        if (sessionResult.error || !sessionResult.data.session) {
          throw sessionResult.error || new Error('A sessão não foi iniciada.');
        }
        notify('SIGNED_IN', sessionResult.data.session);
        return { data: { user: result.user as TursoUser, session: sessionResult.data.session }, error: null };
      } catch (error) {
        return { data: { user: null, session: null }, error: error instanceof Error ? error : new Error(String(error)) };
      }
    },
    async signOut() {
      try {
        await request('/api/auth/logout', { method: 'POST' });
        notify('SIGNED_OUT', null);
        return { error: null };
      } catch (error) {
        return { error: error instanceof Error ? error : new Error(String(error)) };
      }
    },
    async updateUser(attributes: { password?: string }) {
      try {
        const result = await request<{ user: unknown }>('/api/auth/password', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(attributes)
        });
        return { data: { user: result.user as TursoUser }, error: null };
      } catch (error) {
        return { data: { user: null }, error: error instanceof Error ? error : new Error(String(error)) };
      }
    }
  };

  return {
    auth,
    from: (table: string) => new TableQuery(table),
    storage: {
      from: (bucket: string) => ({
        getPublicUrl(path: string) {
          const publicUrl = /^https?:\/\//i.test(path) ? path : publicUrlCache.get(path) || path;
          return { data: { publicUrl } };
        },
        async list(folder = '', options?: { limit?: number; offset?: number; sortBy?: { column: string; order: 'asc' | 'desc' } }) {
          if (bucket === 'r2-videos') return { data: [], error: null };
          try {
            const result = await request<{ images: Array<{ path: string; publicUrl: string; size: number; createdAt: string | null }> }>('/api/media/images');
            const prefix = folder ? `${folder.replace(/\/+$/, '')}/` : '';
            const children = new Map<string, Row>();
            for (const image of result.images) {
              if (!image.path.startsWith(prefix)) continue;
              const remainder = image.path.slice(prefix.length);
              if (!remainder) continue;
              const separator = remainder.indexOf('/');
              if (separator >= 0) {
                const name = remainder.slice(0, separator);
                children.set(name, { id: null, name });
                continue;
              }
              const name = remainder;
              publicUrlCache.set(`${folder ? `${folder}/` : ''}${name}`, image.publicUrl);
              children.set(name, {
                id: `${folder ? `${folder}/` : ''}${name}`,
                name,
                created_at: image.createdAt,
                metadata: { size: image.size, mimetype: '' }
              });
            }
            let entries = [...children.values()];
            if (options?.sortBy) {
              const direction = options.sortBy.order === 'desc' ? -1 : 1;
              entries = entries.sort((left, right) => String(left.name).localeCompare(String(right.name)) * direction);
            }
            const start = options?.offset || 0;
            return { data: entries.slice(start, start + (options?.limit || 100)), error: null };
          } catch (error) {
            return { data: [], error: error instanceof Error ? error : new Error(String(error)) };
          }
        },
        async upload(path: string, file: File, options?: { contentType?: string; cacheControl?: string; upsert?: boolean }) {
          try {
            const folder = path.split('/')[0];
            const contentType = options?.contentType || file.type;
            const presign = await request<{ uploadUrl: string; publicUrl: string; path: string }>('/api/media/presign', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ folder, contentType, size: file.size })
            });
            const uploadResponse = await fetch(presign.uploadUrl, {
              method: 'PUT',
              headers: { 'Content-Type': contentType },
              body: file
            });
            if (!uploadResponse.ok) throw new Error(`O envio ao Cloudflare R2 falhou (HTTP ${uploadResponse.status}).`);
            publicUrlCache.set(path, presign.publicUrl);
            publicUrlCache.set(presign.path, presign.publicUrl);
            return { data: { path: presign.publicUrl }, error: null };
          } catch (error) {
            return { data: null, error: error instanceof Error ? error : new Error(String(error)) };
          }
        },
        async remove(paths: string[]) {
          for (const path of paths) {
            try {
              await request('/api/media/images', {
                method: 'DELETE',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ path })
              });
            } catch (error) {
              return { data: null, error: error instanceof Error ? error : new Error(String(error)) };
            }
          }
          return { data: paths.map((name) => ({ name })), error: null };
        }
      })
    },
    channel: (_name: string) => {
      const current = {
        handlers: [] as Array<(...args: unknown[]) => void>,
        timer: undefined as ReturnType<typeof setInterval> | undefined,
        stop() {
          if (current.timer) clearInterval(current.timer);
        },
        on(_event: string, _filter: unknown, handler: (...args: unknown[]) => void) {
          current.handlers.push(handler);
          return current;
        },
        subscribe(callback?: (status: string, error?: Error) => void) {
          callback?.('SUBSCRIBED');
          current.timer = setInterval(() => current.handlers.forEach((handler) => handler()), 30_000);
          return current;
        }
      };
      return current;
    },
    removeChannel: async (channel: { stop?: () => void }) => {
      channel.stop?.();
      return { error: null };
    }
  };
}
