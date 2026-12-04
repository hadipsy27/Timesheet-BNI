import { execSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { isRemoteDatabase, startDatabase, stopDatabase } from "./embedded-db";

async function main() {
  const remote = isRemoteDatabase();
  const pg = remote ? null : await startDatabase();

  if (remote) {
    console.log("Menerapkan migrasi ke database PostgreSQL eksternal ...");
  }

  const hasMigrations = fs.existsSync(
    path.join(process.cwd(), "prisma", "migrations")
  );

  try {
    if (hasMigrations) {
      execSync("npx prisma migrate deploy", { stdio: "inherit" });
    } else {
      execSync("npx prisma migrate dev --name init", { stdio: "inherit" });
    }
    execSync("npx prisma generate", { stdio: "inherit" });
  } finally {
    if (pg) await stopDatabase(pg);
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
