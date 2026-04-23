// Type augmentation for @sqlite.org/sqlite-wasm.
// The shipped index.d.ts declares the default init export but omits
// `sqlite3Worker1Promiser`, which is exported at runtime from index.mjs.
// We declare a permissive shape here so client.ts can import it directly.
declare module '@sqlite.org/sqlite-wasm' {
  /**
   * Response from the Worker1 promiser. The real shape varies by message
   * type; we keep it loose and narrow at call sites.
   */
  interface Sqlite3Worker1PromiserResponse {
    type?: string;
    dbId?: string;
    result?: unknown;
    [key: string]: unknown;
  }

  interface Sqlite3Worker1PromiserConfig {
    onready?: () => void;
    worker?: Worker | (() => Worker);
    generateMessageId?: (msg: unknown) => string;
    debug?: (...args: unknown[]) => void;
    [key: string]: unknown;
  }

  type Sqlite3Worker1Promiser = (
    messageType: string,
    messageArgs?: Record<string, unknown>,
  ) => Promise<Sqlite3Worker1PromiserResponse>;

  export function sqlite3Worker1Promiser(
    config?: Sqlite3Worker1PromiserConfig,
  ): Sqlite3Worker1Promiser;

  /**
   * In-process init used for environments without a Worker (e.g. vitest +
   * happy-dom). Returns the sqlite3 namespace, including `oo1.DB`. The
   * upstream types ship this as a default export too, but because this
   * ambient module declaration overrides the package's own, we re-declare it
   * here with a permissive shape.
   */
  const sqlite3InitModule: (opts?: {
    locateFile?: (path: string, prefix: string) => string;
    print?: (msg: string) => void;
    printErr?: (msg: string) => void;
  }) => Promise<unknown>;
  export default sqlite3InitModule;
}
