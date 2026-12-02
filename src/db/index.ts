import fs from "node:fs";
import path from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { drizzle as drizzleNodePg, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { drizzle as drizzlePglite, type PgliteDatabase } from "drizzle-orm/pglite";
import { Pool } from "pg";
import * as schema from "./schema";
import { SCHEMA_SQL } from "./ensure-schema";

export type AppDatabase = NodePgDatabase<typeof schema>;

type DbState = {
  db: AppDatabase;
  pglite?: PGlite;
  pool?: Pool;
  readyPromise?: Promise<void>;
};

const globalForDb = globalThis as unknown as {
  __learningHubDbState?: DbState;
};

function createDbState(): DbState {
  const databaseUrl = process.env.DATABASE_URL?.trim();
  if (databaseUrl) {
    const pool = new Pool({
      connectionString: databaseUrl,
      ssl: databaseUrl.includes("neon.tech") ? { rejectUnauthorized: false } : undefined,
    });
    return {
      db: drizzleNodePg(pool, { schema }),
      pool,
    };
  }

  const dataDir = path.resolve(process.cwd(), "data/pglite");
  fs.mkdirSync(dataDir, { recursive: true });
  const pglite = new PGlite(dataDir);
  return {
    db: drizzlePglite(pglite, { schema }) as unknown as AppDatabase,
    pglite,
  };
}

function getDbState(): DbState {
  if (!globalForDb.__learningHubDbState) {
    globalForDb.__learningHubDbState = createDbState();
  }
  return globalForDb.__learningHubDbState;
}

export const db: AppDatabase = new Proxy({} as AppDatabase, {
  get(_target, prop, receiver) {
    const realDb = getDbState().db;
    const value = Reflect.get(realDb, prop, receiver);
    return typeof value === "function" ? value.bind(realDb) : value;
  },
});

export async function ensureDbSchemaOnly(): Promise<void> {
  const state = getDbState();
  if (state.pglite) {
    await state.pglite.exec(SCHEMA_SQL);
  }
}

export async function ensureDbReady(): Promise<void> {
  const state = getDbState();
  if (!state.readyPromise) {
    state.readyPromise = (async () => {
      if (state.pglite) {
        await state.pglite.exec(SCHEMA_SQL);
      }
      const { seedDatabaseIfEmpty } = await import("./seed-data");
      await seedDatabaseIfEmpty();
    })().catch((err) => {
      state.readyPromise = undefined;
      throw err;
    });
  }
  return state.readyPromise;
}
