import { sqlite3Worker1Promiser } from '@sqlite.org/sqlite-wasm';

type Promiser = ReturnType<typeof sqlite3Worker1Promiser>;

type Bind = null | string | number | boolean | Uint8Array;

let promiserPromise: Promise<Promiser> | null = null;
let dbId: string | null = null;

async function getPromiser(): Promise<Promiser> {
  if (promiserPromise) return promiserPromise;

  promiserPromise = new Promise((resolve) => {
    let p: Promiser;
    p = sqlite3Worker1Promiser({
      onready: () => resolve(p),
    });
  });

  const p = await promiserPromise;

  // Open a persistent database using OPFS-SAH-Pool VFS (no COOP/COEP required).
  const openResp = await p('open', {
    filename: 'file:habitflow.sqlite3',
    vfs: 'opfs-sahpool',
  });
  dbId = openResp.dbId ?? null;

  return p;
}

async function call<T = unknown>(
  type: 'exec',
  args: {
    sql: string;
    bind?: Bind[];
    returnValue?: 'resultRows' | 'saveSql';
    rowMode?: 'object' | 'array';
  },
): Promise<T> {
  const p = await getPromiser();
  const resp = await p(type, { dbId: dbId ?? undefined, ...args });
  return resp.result as T;
}

export async function exec(sql: string, bind: Bind[] = []): Promise<void> {
  await call<void>('exec', { sql, bind });
}

export async function query<Row = Record<string, unknown>>(
  sql: string,
  bind: Bind[] = [],
): Promise<Row[]> {
  const result = await call<{ resultRows: Row[] }>('exec', {
    sql,
    bind,
    returnValue: 'resultRows',
    rowMode: 'object',
  });
  return (result?.resultRows ?? []) as Row[];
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
  await getPromiser();
}
