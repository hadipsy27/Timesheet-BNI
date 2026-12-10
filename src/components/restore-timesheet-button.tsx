"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { alertError, confirmAction, toastSuccess } from "@/lib/swal";

export default function RestoreTimesheetButton({
  archiveId,
}: {
  archiveId: string;
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function restore() {
    const confirmed = await confirmAction(
      "Seluruh data entri pada timesheet ini akan dikembalikan.",
      "Pulihkan timesheet?",
      "Ya, pulihkan"
    );
    if (!confirmed) return;

    setLoading(true);
    try {
      const response = await fetch(`/api/timesheet-archives/${archiveId}`, {
        method: "POST",
      });
      const data = (await response.json().catch(() => ({}))) as {
        timesheetId?: string;
        error?: string;
      };
      if (!response.ok || !data.timesheetId) {
        await alertError(data.error ?? "Gagal memulihkan timesheet.");
        return;
      }
      await toastSuccess("Timesheet berhasil dipulihkan.");
      router.push(`/dashboard/timesheets/${data.timesheetId}`);
    } catch {
      await alertError("Terjadi kesalahan saat memulihkan timesheet.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <button
      type="button"
      className="btn-primary"
      onClick={restore}
      disabled={loading}
    >
      {loading ? "Memulihkan..." : "Pulihkan"}
    </button>
  );
}
