import { execSync } from "node:child_process";
import { isRemoteDatabase, startDatabase, stopDatabase } from "./embedded-db";

async function main() {
  const remote = isRemoteDatabase();
  const pg = remote ? null : await startDatabase();

  try {
    execSync("npx tsx prisma/seed.ts", { stdio: "inherit" });
  } finally {
    if (pg) await stopDatabase(pg);
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
