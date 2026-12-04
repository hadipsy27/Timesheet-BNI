import fs from "node:fs/promises";
import path from "node:path";
import { generateWorkbook } from "@/lib/excel/generate";
import { buildFileName } from "@/lib/excel/filename";

async function main() {
  const buffer = await generateWorkbook({
    profile: {
      name: "Hadi Prasetyo",
      npp: "123456789",
      divisi: "ADV",
      departemen: "ITG",
      kelompok: "ITG2",
    },
    month: 11,
    year: 2026,
    entries: [
      {
        date: "2026-11-26",
        checkIn: "11:20",
        checkOut: "17:14",
        status: "H",
        activity: "Onboarding BNI Team ITG2",
      },
      {
        date: "2026-11-27",
        checkIn: "07:57",
        checkOut: "17:16",
        status: "H",
        activity: "Reading Document 1.1_ITG2_Overview_v4",
      },
      {
        date: "2026-11-30",
        checkIn: "07:32",
        checkOut: "17:13",
        status: "H",
        activity: "Reading Document DAC Global Nostro 23102026",
      },
    ],
  });

  const output = path.join(process.cwd(), "docs", "sample-output.xlsx");
  await fs.writeFile(output, buffer);
  console.log("File contoh dibuat:", output);
  console.log("Nama file:", buildFileName(11, 2026, "SDD", "Hadi Prasetyo"));
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
