import { spawn } from "node:child_process";
import path from "node:path";
import {
  LOCAL_DATABASE_URL,
  isRemoteDatabase,
  startDatabase,
  stopDatabase,
} from "./embedded-db";

async function main() {
  const remote = isRemoteDatabase();
  const pg = remote ? null : await startDatabase();

  if (remote) {
    console.log("Menggunakan database PostgreSQL eksternal (DATABASE_URL di .env).");
  }

  let stopping = false;

  const nextBin = path.join(
    process.cwd(),
    "node_modules",
    "next",
    "dist",
    "bin",
    "next"
  );

  const child = spawn(process.execPath, [nextBin, "dev"], {
    stdio: "inherit",
    env: remote
      ? process.env
      : { ...process.env, DATABASE_URL: LOCAL_DATABASE_URL },
  });

  async function shutdown(code: number) {
    if (stopping) return;
    stopping = true;
    child.kill();
    if (pg) await stopDatabase(pg);
    process.exit(code);
  }

  process.on("SIGINT", () => void shutdown(0));
  process.on("SIGTERM", () => void shutdown(0));
  child.on("exit", (code) => void shutdown(code ?? 0));
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
