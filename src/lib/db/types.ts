export type Params = unknown[];

/** Minimal SQL interface shared by Supabase Postgres (postgres.js) and local PGlite. */
export interface Db {
  query<T = Record<string, unknown>>(text: string, params?: Params): Promise<T[]>;
  /** Runs fn inside one transaction; any throw rolls everything back. */
  tx<T>(fn: (q: Db) => Promise<T>): Promise<T>;
  readonly kind: "postgres" | "pglite";
}
