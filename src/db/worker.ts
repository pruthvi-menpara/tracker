// Worker entry. @sqlite.org/sqlite-wasm's sqlite3Worker1Promiser loads this
// indirectly via its default URL, but keeping an explicit entry here documents
// the contract and lets us customize init if needed.
import { sqlite3Worker1Promiser } from '@sqlite.org/sqlite-wasm';
export { sqlite3Worker1Promiser };
