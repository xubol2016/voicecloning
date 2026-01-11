import { drizzle } from "drizzle-orm/better-sqlite3";
import Database from "better-sqlite3";
import * as schema from "./schema";
import { join } from "path";

const dbPath = join(process.cwd(), "sqlite.db");
const sqlite = new Database(dbPath);

// 启用 WAL 模式以提高并发性能
sqlite.pragma("journal_mode = WAL");

export const db = drizzle(sqlite, { schema });
