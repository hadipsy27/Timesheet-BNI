import { NextResponse } from "next/server";
import {
  countTimesheetsBeforePeriod,
  currentMonthInJakarta,
  deleteTimesheetsBeforePeriod,
} from "@/lib/timesheet-cleanup";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Dipanggil otomatis oleh Vercel Cron setiap tanggal 10 pukul 00.00 WIB
 * (lihat vercel.json). Menghapus semua timesheet sebelum bulan berjalan
 * untuk seluruh user.
 *
 * Contoh: pada 10 Desember 2026, semua timesheet Januari–November 2026
 * (dan tahun-tahun sebelumnya) dihapus.
 *
 * Untuk uji aman tanpa menghapus data, tambahkan ?dryRun=1.
 */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) {
    console.error("Auto-cleanup gagal: CRON_SECRET belum diset.");
    return NextResponse.json(
      { error: "CRON_SECRET belum diset di environment." },
      { status: 500 }
    );
  }

  const authorization = request.headers.get("authorization");
  if (authorization !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const before = currentMonthInJakarta();
  const dryRun = new URL(request.url).searchParams.get("dryRun") === "1";

  try {
    if (dryRun) {
      const count = await countTimesheetsBeforePeriod(before);
      return NextResponse.json({
        ok: true,
        dryRun: true,
        before,
        count,
      });
    }

    const result = await deleteTimesheetsBeforePeriod(before);
    console.log(
      `Auto-cleanup timesheet sebelum ${String(before.month).padStart(
        2,
        "0"
      )}/${before.year}: ${result.count} timesheet dihapus.`
    );
    return NextResponse.json({
      ok: true,
      before,
      deleted: result.count,
    });
  } catch (error) {
    console.error("Auto-cleanup timesheet gagal:", error);
    return NextResponse.json(
      { error: "Gagal menghapus timesheet sebelum bulan berjalan." },
      { status: 500 }
    );
  }
}
