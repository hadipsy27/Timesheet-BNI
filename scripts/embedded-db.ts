import EmbeddedPostgres from "embedded-postgres";
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";

// Muat .env agar skrip CLI (dev/migrate/seed) memakai konfigurasi yang sama
// dengan Next.js. Node 20.12+ menyediakan process.loadEnvFile.
try {
  process.loadEnvFile?.(path.join(process.cwd(), ".env"));
} catch {
  // .env belum ada; pakai variabel lingkungan yang tersedia.
}

export const DB_PORT = Number(process.env.EMBEDDED_PG_PORT ?? 5433);
export const DB_NAME = "timesheet";
export const DB_USER = "postgres";
export const DB_PASSWORD = "postgres";

export const LOCAL_DATABASE_URL = `postgresql://${DB_USER}:${DB_PASSWORD}@localhost:${DB_PORT}/${DB_NAME}?schema=public`;

/** True bila DATABASE_URL menunjuk host non-lokal (mis. Supabase). */
export function isRemoteDatabase(): boolean {
  const url = process.env.DATABASE_URL;
  if (!url) return false;
  try {
    const host = new URL(url).hostname.toLowerCase();
    return !["localhost", "127.0.0.1", "::1"].includes(host);
  } catch {
    return false;
  }
}

const databaseDir = path.join(process.cwd(), ".pgdata");
const nativeBinDir = path.join(
  process.cwd(),
  "node_modules",
  "@embedded-postgres",
  "windows-x64",
  "native",
  "bin"
);
const pgCtlPath = path.join(nativeBinDir, "pg_ctl.exe");
const logPath = path.join(databaseDir, "postgres.log");

export function createEmbeddedPostgres() {
  return new EmbeddedPostgres({
    databaseDir,
    user: DB_USER,
    password: DB_PASSWORD,
    port: DB_PORT,
    persistent: true,
    autoRehydrateSymlinks: true,
    onLog: (message) => {
      if (process.env.PG_LOG === "1") console.log(`[postgres] ${message}`);
    },
    onError: (error) => {
      if (process.env.PG_LOG === "1") console.error(`[postgres] ${String(error)}`);
    },
  });
}

function removeStalePidFile() {
  const pidFile = path.join(databaseDir, "postmaster.pid");
  if (!fs.existsSync(pidFile)) return;
  const pid = Number(fs.readFileSync(pidFile, "utf8").split("\n")[0]);
  try {
    if (pid) process.kill(pid, 0);
    return; // proses masih hidup
  } catch {
    fs.rmSync(pidFile, { force: true });
  }
}

function runPgCtl(args: string[]) {
  execFileSync(pgCtlPath, ["-D", databaseDir, ...args], {
    stdio: "ignore",
  });
}

function logTail(): string {
  try {
    return fs.readFileSync(logPath, "utf8").split("\n").slice(-15).join("\n");
  } catch {
    return "(log belum tersedia)";
  }
}

export async function startDatabase() {
  const pg = createEmbeddedPostgres();
  const initialised = fs.existsSync(path.join(databaseDir, "PG_VERSION"));

  if (!initialised) {
    console.log("Menyiapkan cluster PostgreSQL lokal di .pgdata ...");
    await pg.initialise();
  }

  if (process.platform === "win32") {
    removeStalePidFile();
    try {
      runPgCtl(["-l", logPath, "-o", `-p ${DB_PORT}`, "-w", "start"]);
    } catch (error) {
      throw new Error(
        `Gagal menjalankan PostgreSQL lokal: ${String(
          error
        )}\nLihat log: ${logPath}\n${logTail()}`
      );
    }
  } else {
    await pg.start();
  }

  try {
    await pg.createDatabase(DB_NAME);
  } catch {
    // Database sudah ada.
  }
  console.log(`PostgreSQL siap di port ${DB_PORT} (database: ${DB_NAME}).`);
  return pg;
}

/**
 * Hentikan cluster. Di Windows kita pakai pg_ctl langsung karena lifecycle
 * bawaan embedded-postgres bisa meninggalkan proses anak.
 */
export async function stopDatabase(pg: EmbeddedPostgres) {
  if (process.platform === "win32") {
    try {
      runPgCtl(["-m", "fast", "-w", "stop"]);
    } catch {
      // Mungkin sudah berhenti; bersihkan pid file bila perlu.
    }
    removeStalePidFile();
    try {
      (pg as unknown as { process?: unknown }).process = undefined;
    } catch {
      // ignore
    }
    return;
  }
  try {
    await pg.stop();
  } catch {
    // ignore
  }
}
