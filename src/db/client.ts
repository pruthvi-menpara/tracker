import sqlite3InitModule, {
  sqlite3Worker1Promiser,
} from '@sqlite.org/sqlite-wasm';

type Promiser = ReturnType<typeof sqlite3Worker1Promiser>;

type Bind = null | string | number | boolean | Uint8Array;

/**
 * Module-private driver abstraction. Both drivers expose the same minimal
 * shape; public `exec`/`query` are thin wrappers over the selected driver.
 */
interface DbDriver {
  execNoReturn(sql: string, bind: Bind[]): Promise<void>;
  queryRows<Row>(sql: string, bind: Bind[]): Promise<Row[]>;
}

let driverPromise: Promise<DbDriver> | null = null;

/**
 * The Worker1 Promiser rejects with the response envelope itself, not a real
 * Error. Pull the underlying message out so callers see something readable.
 */
function extractError(err: unknown): Error {
  if (err instanceof Error) return err;
  if (typeof err === 'object' && err !== null) {
    const e = err as {
      result?: { message?: string; name?: string };
      message?: string;
    };
    const msg = e.result?.message ?? e.message;
    if (typeof msg === 'string' && msg.length) {
      const out = new Error(msg);
      if (e.result?.name) out.name = e.result.name;
      return out;
    }
    return new Error(JSON.stringify(err));
  }
  return new Error(String(err));
}

async function getDriver(): Promise<DbDriver> {
  if (driverPromise) return driverPromise;
  driverPromise =
    typeof Worker !== 'undefined'
      ? createPromiserDriver()
      : createDirectDriver();
  return driverPromise;
}

/**
 * Browser driver: uses the Worker1 Promiser. Tries the OPFS VFS first (auto-
 * installed by the bundler-friendly worker when SharedArrayBuffer + COOP/COEP
 * are available, which gives us persistent storage). Falls back to the default
 * in-memory VFS otherwise so the app still loads — data won't survive reload
 * in that case.
 */
async function createPromiserDriver(): Promise<DbDriver> {
  const p = await new Promise<Promiser>((resolve) => {
    let promiser: Promiser;
    promiser = sqlite3Worker1Promiser({
      onready: () => resolve(promiser),
    });
  });

  let openResp: Awaited<ReturnType<Promiser>>;
  try {
    openResp = await p('open', {
      filename: 'file:habitflow.sqlite3?vfs=opfs',
      vfs: 'opfs',
    });
  } catch (err) {
    console.warn(
      'HabitFlow: OPFS unavailable, falling back to in-memory DB (data will not persist).',
      extractError(err),
    );
    openResp = await p('open', { filename: ':memory:' });
  }
  const dbId = openResp.dbId ?? null;

  async function pexec(args: Record<string, unknown>) {
    try {
      return await p('exec', { dbId: dbId ?? undefined, ...args });
    } catch (err) {
      throw extractError(err);
    }
  }

  // Enable FK constraints (needed for ON DELETE CASCADE on completions).
  await pexec({ sql: 'PRAGMA foreign_keys = ON' });

  return {
    async execNoReturn(sql, bind) {
      await pexec({ sql, bind });
    },
    async queryRows<Row>(sql: string, bind: Bind[]): Promise<Row[]> {
      const resp = await pexec({
        sql,
        bind,
        returnValue: 'resultRows',
        rowMode: 'object',
      });
      const result = resp.result as { resultRows?: Row[] } | undefined;
      return (result?.resultRows ?? []) as Row[];
    },
  };
}

/**
 * Test driver: no Worker available (happy-dom). Initializes sqlite-wasm
 * in-process and opens an in-memory database via the oo1 API.
 *
 * happy-dom's `fetch` refuses `file://` URLs, which blocks the default
 * Emscripten loader from reading `sqlite3.wasm` off disk. We pre-load the
 * binary via Node's `fs` and hand it to the init module as `wasmBinary`,
 * which bypasses the fetch entirely (see sqlite3-bundler-friendly.mjs:
 * `instantiateAsync` → `instantiateArrayBuffer` → `getBinary`).
 */
async function createDirectDriver(): Promise<DbDriver> {
  const initOpts: Record<string, unknown> = {};
  // Only attempt the fs preload if we're actually running under Node (vitest
  // always is). Keeps the code a no-op if this branch is ever reached from a
  // real browser (shouldn't happen — Worker is defined there).
  const proc = (globalThis as { process?: { versions?: { node?: string }; cwd?: () => string } })
    .process;
  if (proc?.versions?.node && proc.cwd) {
    const [{ readFile }, path] = await Promise.all([
      import('node:fs/promises'),
      import('node:path'),
    ]);
    const wasmPath = path.join(
      proc.cwd(),
      'node_modules/@sqlite.org/sqlite-wasm/sqlite-wasm/jswasm/sqlite3.wasm',
    );
    initOpts.wasmBinary = await readFile(wasmPath);
  }
  const sqlite3 = await (
    sqlite3InitModule as unknown as (
      opts?: Record<string, unknown>,
    ) => Promise<unknown>
  )(initOpts);
  // oo1.DB is present at runtime but not fully typed for all overloads; use
  // a permissive cast rather than augmenting the declaration file.
  const db = new (sqlite3 as unknown as {
    oo1: { DB: new (filename: string, flags: string) => unknown };
  }).oo1.DB(':memory:', 'c') as {
    exec: (opts: {
      sql: string;
      bind?: Bind[];
      rowMode?: 'object' | 'array';
      returnValue?: 'resultRows' | 'saveSql' | 'this';
    }) => unknown;
  };

  // Enable FK constraints (needed for ON DELETE CASCADE on completions).
  db.exec({ sql: 'PRAGMA foreign_keys = ON' });

  return {
    async execNoReturn(sql, bind) {
      db.exec({ sql, bind });
    },
    async queryRows<Row>(sql: string, bind: Bind[]): Promise<Row[]> {
      const rows = db.exec({
        sql,
        bind,
        rowMode: 'object',
        returnValue: 'resultRows',
      }) as Row[] | undefined;
      return (rows ?? []) as Row[];
    },
  };
}

export async function exec(sql: string, bind: Bind[] = []): Promise<void> {
  const d = await getDriver();
  await d.execNoReturn(sql, bind);
}

export async function query<Row = Record<string, unknown>>(
  sql: string,
  bind: Bind[] = [],
): Promise<Row[]> {
  const d = await getDriver();
  return d.queryRows<Row>(sql, bind);
}

let txChain: Promise<void> = Promise.resolve();

export function tx(fn: () => Promise<void>): Promise<void> {
  const run = txChain.then(async () => {
    await exec('BEGIN');
    try {
      await fn();
      await exec('COMMIT');
    } catch (err) {
      try {
        await exec('ROLLBACK');
      } catch {
        // Swallow rollback failure so the original error propagates.
      }
      throw err;
    }
  });
  // Don't let a caller's rejection break the chain for subsequent callers.
  txChain = run.catch(() => undefined);
  return run;
}

/** Force-open the connection. Call once during bootstrap. */
export async function openDatabase(): Promise<void> {
  await getDriver();
}
