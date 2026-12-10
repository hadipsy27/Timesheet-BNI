"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  daysInMonth,
  formatMinutes,
  minutesBetween,
  periodLabel,
} from "@/lib/dates";
import { getHoliday, holidayLabel, type Holiday } from "@/lib/holidays";
import { alertConflict, alertError, confirmDelete, toastInfo, toastSuccess } from "@/lib/swal";
import type { TimesheetTemplate } from "@/lib/templates";

type Entry = {
  date: string;
  checkIn: string | null;
  checkOut: string | null;
  status: string | null;
  project: string | null;
  projectCode: string | null;
  aipFitur: string | null;
  aplikasiTerdampak: string | null;
  activity: string | null;
};

type Timesheet = {
  id: string;
  month: number;
  year: number;
  template: string;
  updatedAt: string;
};

type Row = {
  day: number;
  date: string;
  weekday: string;
  holiday: Holiday | null;
  checkIn: string;
  checkOut: string;
  status: string;
  project: string;
  projectCode: string;
  aipFitur: string;
  aplikasiTerdampak: string;
  activity: string;
};

const STATUS_OPTIONS = [
  { value: "", label: "—" },
  { value: "H", label: "H · Hadir" },
  { value: "C", label: "C · Cuti" },
  { value: "I", label: "I · Izin" },
  { value: "S", label: "S · Sakit" },
  { value: "L", label: "L · Lembur" },
];

type AssignmentField =
  | "project"
  | "projectCode"
  | "aipFitur"
  | "aplikasiTerdampak";

type FillSnapshot = { value: string; dates: string[] };

const ASSIGNMENT_FIELDS: Array<{
  key: AssignmentField;
  label: string;
}> = [
  { key: "project", label: "Project" },
  { key: "projectCode", label: "Project Code" },
  { key: "aipFitur", label: "AIP Fitur" },
  { key: "aplikasiTerdampak", label: "Aplikasi Terdampak" },
];

// Project dan kolom terkait hanya berlaku pada hari kerja, atau saat lembur
// di Sabtu/Minggu/hari libur (status Hadir di akhir pekan dihitung lembur).
function isWorkingDay(row: Row) {
  return row.weekday !== "Sabtu" && row.weekday !== "Minggu" && !row.holiday;
}

function allowsAssignment(row: Row) {
  return isWorkingDay(row) || row.status === "H" || row.status === "L";
}

function fillStorageKey(timesheetId: string, field: AssignmentField) {
  return `timesheet-fill:${timesheetId}:${field}`;
}

type DigiHcPreviewRow = {
  date: string;
  day: number;
  checkIn: string | null;
  checkOut: string | null;
  status: "H" | "C" | "I" | "S" | "L" | null;
  rawStatus: string;
};

const PREVIEW_STATUS_LABEL: Record<string, string> = {
  H: "Hadir",
  C: "Cuti",
  I: "Izin",
  S: "Sakit",
  L: "Lembur",
};

function buildRows(timesheet: Timesheet, entries: Entry[]): Row[] {
  const map = new Map(entries.map((entry) => [entry.date.slice(0, 10), entry]));
  const total = daysInMonth(timesheet.year, timesheet.month);
  const rows: Row[] = [];
  for (let day = 1; day <= total; day += 1) {
    const date = `${timesheet.year}-${String(timesheet.month).padStart(
      2,
      "0"
    )}-${String(day).padStart(2, "0")}`;
    const entry = map.get(date);
    const weekday = new Date(
      Date.UTC(timesheet.year, timesheet.month - 1, day)
    ).toLocaleDateString("id-ID", { weekday: "long", timeZone: "UTC" });
    rows.push({
      day,
      date,
      weekday,
      holiday: getHoliday(date),
      checkIn: entry?.checkIn ?? "",
      checkOut: entry?.checkOut ?? "",
      status: entry?.status ?? "",
      project: entry?.project ?? "",
      projectCode: entry?.projectCode ?? "",
      aipFitur: entry?.aipFitur ?? "",
      aplikasiTerdampak: entry?.aplikasiTerdampak ?? "",
      activity: entry?.activity ?? "",
    });
  }
  return rows;
}

function formatDateParts(year: number, month: number, day: number) {
  const date = new Date(Date.UTC(year, month - 1, day));
  return {
    short: date.toLocaleDateString("id-ID", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      timeZone: "UTC",
    }),
  };
}

async function downloadResponse(
  response: Response,
  fallback: string
): Promise<string> {
  const blob = await response.blob();
  const disposition = response.headers.get("Content-Disposition") ?? "";
  const match = /filename\*=UTF-8''([^;]+)/i.exec(disposition);
  const filename = match ? decodeURIComponent(match[1]) : fallback;
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
  return filename;
}

export default function TimesheetEditor({
  userName,
  templates,
  timesheet,
  initialEntries,
}: {
  userName: string;
  templates: TimesheetTemplate[];
  timesheet: Timesheet;
  initialEntries: Entry[];
}) {
  const router = useRouter();
  const [rows, setRows] = useState<Row[]>(() =>
    buildRows(timesheet, initialEntries)
  );
  const [template, setTemplate] = useState(timesheet.template);
  const [saving, setSaving] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [generatingSurat, setGeneratingSurat] = useState(false);
  const [importing, setImporting] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [preview, setPreview] = useState<DigiHcPreviewRow[] | null>(null);
  const [importWarnings, setImportWarnings] = useState<string[]>([]);
  const [fillHistory, setFillHistory] = useState<
    Partial<Record<AssignmentField, FillSnapshot>>
  >({});
  const rowsRef = useRef(rows);
  rowsRef.current = rows;

  // Pulihkan riwayat isi otomatis agar tombol checkbox tetap bisa di-undo
  // setelah halaman dimuat ulang atau data sudah tersimpan di database.
  useEffect(() => {
    try {
      const current = rowsRef.current;
      const restored: Partial<Record<AssignmentField, FillSnapshot>> = {};
      for (const { key } of ASSIGNMENT_FIELDS) {
        const raw = window.sessionStorage.getItem(
          fillStorageKey(timesheet.id, key)
        );
        if (!raw) continue;
        const parsed = JSON.parse(raw) as Partial<FillSnapshot>;
        if (
          typeof parsed.value !== "string" ||
          !parsed.value ||
          !Array.isArray(parsed.dates)
        ) {
          window.sessionStorage.removeItem(fillStorageKey(timesheet.id, key));
          continue;
        }
        const dates = parsed.dates.filter((date) => {
          const row = current.find((item) => item.date === date);
          return row ? row[key] === parsed.value : false;
        });
        if (dates.length === 0) {
          window.sessionStorage.removeItem(fillStorageKey(timesheet.id, key));
          continue;
        }
        restored[key] = { value: parsed.value, dates };
      }
      if (Object.keys(restored).length > 0) {
        setFillHistory((history) => ({ ...restored, ...history }));
      }
    } catch {
      // Riwayat undo hanya pelengkap; abaikan bila storage tidak tersedia.
    }
  }, [timesheet.id]);

  // Baris yang berubah sejak simpan terakhir: date -> versi edit. Hanya baris
  // ini yang dikirim ke API sehingga penyimpanan menjadi granular dan tidak
  // menulis ulang seluruh bulan setiap kali menyimpan.
  const dirtyEntriesRef = useRef<Map<string, number>>(new Map());
  const editVersionRef = useRef(0);
  const savedTemplateRef = useRef(timesheet.template);
  // Versi terakhir timesheet yang diketahui client. Dikirim ke API agar server
  // menolak simpan dari tab/perangkat yang datanya sudah kedaluwarsa.
  const updatedAtRef = useRef(timesheet.updatedAt);
  const [staleNotice, setStaleNotice] = useState(false);
  const staleRef = useRef(false);
  const savingRef = useRef(false);
  const syncEpochRef = useRef(0);
  const conflictOpenRef = useRef(false);
  const stalePromptedRef = useRef(false);
  const syncChannelRef = useRef<BroadcastChannel | null>(null);

  function showConflict(message?: string, force = false) {
    if (conflictOpenRef.current) return;
    if (!force && stalePromptedRef.current) return;
    stalePromptedRef.current = true;
    conflictOpenRef.current = true;
    void alertConflict(
      message ??
        "Timesheet sudah diubah di tab/perangkat lain. Muat ulang halaman untuk melihat data terbaru."
    ).finally(() => {
      conflictOpenRef.current = false;
    });
  }

  function flagStale() {
    if (staleRef.current) return;
    staleRef.current = true;
    setStaleNotice(true);
    void toastInfo(
      "Timesheet sudah diubah di tab/perangkat lain.",
      "Muat ulang halaman sebelum mengubah data."
    );
  }

  useEffect(() => {
    let active = true;
    const channel =
      typeof BroadcastChannel !== "undefined"
        ? new BroadcastChannel(`timesheet-sync-${timesheet.id}`)
        : null;
    syncChannelRef.current = channel;

    if (channel) {
      channel.onmessage = (event: MessageEvent) => {
        const next = event.data?.updatedAt;
        if (typeof next === "string" && next !== updatedAtRef.current) {
          flagStale();
        }
      };
    }

    async function checkVersion() {
      if (savingRef.current) return;
      if (document.visibilityState !== "visible") return;
      const epoch = syncEpochRef.current;
      try {
        const response = await fetch(
          `/api/timesheets/${timesheet.id}/version`,
          { cache: "no-store" }
        );
        if (!response.ok) return;
        const data = await response.json().catch(() => ({}));
        // Abaikan hasil yang sudah kedaluwarsa karena ada simpan lokal.
        if (!active || epoch !== syncEpochRef.current) return;
        if (
          typeof data.updatedAt === "string" &&
          data.updatedAt !== updatedAtRef.current
        ) {
          flagStale();
        }
      } catch {
        // Abaikan gangguan jaringan sementara; pengecekan akan diulang.
      }
    }

    void checkVersion();
    const interval = window.setInterval(() => void checkVersion(), 8000);
    const onFocus = () => void checkVersion();
    const onVisibility = () => {
      if (document.visibilityState === "visible") void checkVersion();
    };
    window.addEventListener("focus", onFocus);
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      active = false;
      window.clearInterval(interval);
      window.removeEventListener("focus", onFocus);
      document.removeEventListener("visibilitychange", onVisibility);
      channel?.close();
      syncChannelRef.current = null;
    };
  }, [timesheet.id]);

  const summary = useMemo(() => {
    const counts: Record<string, number> = { H: 0, C: 0, I: 0, S: 0, L: 0 };
    let totalMinutes = 0;
    for (const row of rows) {
      const status = row.status;
      const nonWorking =
        row.weekday === "Sabtu" ||
        row.weekday === "Minggu" ||
        Boolean(row.holiday);
      if (status === "H" || status === "L") {
        if (nonWorking) {
          // Masuk di akhir pekan/hari libur dihitung lembur saja, bukan hadir.
          counts.L += 1;
        } else if (status === "L") {
          // Lembur di hari kerja juga dihitung hadir.
          counts.H += 1;
          counts.L += 1;
        } else {
          counts.H += 1;
        }
      } else if (status) {
        counts[status] = (counts[status] ?? 0) + 1;
      }
      const minutes = minutesBetween(row.checkIn, row.checkOut);
      if (minutes !== null) totalMinutes += minutes;
    }
    return { counts, totalMinutes };
  }, [rows]);

  const holidayCount = useMemo(
    () => rows.filter((row) => row.holiday).length,
    [rows]
  );

  // Sabtu, Minggu, dan hari libur hanya memakai Project/Project Code/AIP
  // Fitur/Aplikasi Terdampak bila diisi lembur.
  const workingRows = useMemo(() => rows.filter(allowsAssignment), [rows]);

  // Baris yang ditandai merah sebagai pengingat: jam masuk dan jam pulang
  // belum berpasangan, atau jam terisi tetapi status belum dipilih. Baris
  // bertanda merah tetap boleh disimpan dan diekspor.
  const invalidRows = useMemo(() => {
    const invalid = new Set<number>();
    for (const row of rows) {
      if (row.status === "C" || row.status === "I" || row.status === "S") {
        continue;
      }
      const hasIn = Boolean(row.checkIn);
      const hasOut = Boolean(row.checkOut);
      if (hasIn !== hasOut) {
        invalid.add(row.day);
      } else if ((hasIn || hasOut) && !row.status) {
        invalid.add(row.day);
      }
    }
    return invalid;
  }, [rows]);

  // Baris Hadir/Lembur tanpa jam tetap boleh kosong (mis. cuti atau tanggal
  // merah), tetapi ditandai merah sebagai pengingat. Baris yang sudah berisi
  // Kegiatan tidak ditandai karena Kegiatan boleh diisi tanpa jam kerja.
  const incompleteRows = useMemo(() => {
    const incomplete = new Set<number>();
    for (const row of rows) {
      if (
        (row.status === "H" || row.status === "L") &&
        !row.checkIn &&
        !row.checkOut &&
        !row.activity
      ) {
        incomplete.add(row.day);
      }
    }
    return incomplete;
  }, [rows]);

  function markEntryDirty(date: string) {
    editVersionRef.current += 1;
    dirtyEntriesRef.current.set(date, editVersionRef.current);
  }

  function updateRow(day: number, patch: Partial<Row>) {
    const target = rows.find((row) => row.day === day);
    if (!target) return;
    const changed = (Object.keys(patch) as (keyof Row)[]).some(
      (key) => patch[key] !== target[key]
    );
    if (!changed) return;
    markEntryDirty(target.date);
    setRows((current) =>
      current.map((row) => (row.day === day ? { ...row, ...patch } : row))
    );
  }

  function onStatusChange(row: Row, value: string) {
    if (value === "C" || value === "I" || value === "S") {
      updateRow(row.day, { status: value, checkIn: "", checkOut: "" });
      return;
    }
    updateRow(row.day, { status: value });
  }

  function withColumnValue(
    row: Row,
    field: AssignmentField,
    value: string
  ): Row {
    switch (field) {
      case "project":
        return { ...row, project: value };
      case "projectCode":
        return { ...row, projectCode: value };
      case "aipFitur":
        return { ...row, aipFitur: value };
      case "aplikasiTerdampak":
        return { ...row, aplikasiTerdampak: value };
    }
  }

  // Isi semua baris dengan nilai paling atas. Baris yang sudah berisi nilai
  // berbeda ikut disamakan. Uncheck akan mengosongkan semua baris kecuali
  // baris paling atas.
  function fillColumn(field: AssignmentField) {
    if (staleRef.current) {
      showConflict();
      return;
    }

    const value = workingRows.find((row) => row[field].trim())?.[field].trim();
    if (!value) {
      void toastInfo(
        "Isi salah satu baris dulu, lalu centang untuk mengisi semua baris."
      );
      return;
    }

    const changed = workingRows.filter((row) => row[field] !== value);
    if (changed.length === 0) {
      void toastInfo("Semua baris sudah berisi nilai yang sama.");
      return;
    }

    for (const row of changed) markEntryDirty(row.date);
    setRows((current) =>
      current.map((row) =>
        allowsAssignment(row) ? withColumnValue(row, field, value) : row
      )
    );
    const snapshot = {
      value,
      dates: workingRows.map((row) => row.date),
    };
    setFillHistory((current) => ({ ...current, [field]: snapshot }));
    try {
      window.sessionStorage.setItem(
        fillStorageKey(timesheet.id, field),
        JSON.stringify(snapshot)
      );
    } catch {
      // Riwayat undo tidak wajib tersedia.
    }
    void toastSuccess(
      `${changed.length} baris diisi. Hilangkan centang untuk menghapus semua kecuali baris paling atas.`
    );
  }

  // Kosongkan semua baris pada kolom ini kecuali baris paling atas.
  function undoFill(field: AssignmentField) {
    if (staleRef.current) {
      showConflict();
      return;
    }

    setFillHistory((current) => {
      const next = { ...current };
      delete next[field];
      return next;
    });
    try {
      window.sessionStorage.removeItem(fillStorageKey(timesheet.id, field));
    } catch {
      // Riwayat undo tidak wajib tersedia.
    }

    const top = workingRows[0];
    if (!top) return;

    const targets = workingRows.filter(
      (row) => row.date !== top.date && row[field].trim()
    );
    if (targets.length === 0) return;

    for (const row of targets) markEntryDirty(row.date);
    setRows((current) =>
      current.map((row) =>
        allowsAssignment(row) && row.date !== top.date
          ? withColumnValue(row, field, "")
          : row
      )
    );
    void toastInfo(
      `${targets.length} baris dihapus. Baris paling atas tetap dipertahankan.`
    );
  }

  async function onImportPdf(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    setPreview(null);
    setImportWarnings([]);
    setImporting(true);
    try {
      const form = new FormData();
      form.append("file", file);
      const response = await fetch(
        `/api/timesheets/${timesheet.id}/parse-digihc`,
        { method: "POST", body: form }
      );
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        await alertError(data.error ?? "Gagal membaca PDF DigiHC.");
        return;
      }
      setPreview(data.rows ?? []);
      setImportWarnings(data.warnings ?? []);
      if ((data.outside ?? 0) > 0) {
        setImportWarnings((current) => [
          ...current,
          `${data.outside} baris di luar periode ${timesheet.month}/${timesheet.year} diabaikan.`,
        ]);
      }
    } catch {
      await alertError("Terjadi kesalahan saat membaca PDF.");
    } finally {
      setImporting(false);
    }
  }

  function applyImport() {
    if (!preview) return;
    const applicable = preview.filter((row) => row.status !== null);
    const byDate = new Map(applicable.map((row) => [row.date, row]));

    const changedDates: string[] = [];
    const nextRows = rows.map((row) => {
      const item = byDate.get(row.date);
      if (!item || !item.status) return row;

      const next: Row =
        item.status === "C" || item.status === "I" || item.status === "S"
          ? // Kegiatan dan kolom lain tetap dipertahankan.
            { ...row, status: item.status, checkIn: "", checkOut: "" }
          : // Terapkan jam yang tersedia meskipun pasangannya belum ada; baris
            // akan ditandai merah tetapi tetap bisa disimpan/diekspor.
            {
              ...row,
              status: item.status,
              checkIn: item.checkIn ?? row.checkIn,
              checkOut: item.checkOut ?? row.checkOut,
            };

      if (
        next.status !== row.status ||
        next.checkIn !== row.checkIn ||
        next.checkOut !== row.checkOut
      ) {
        changedDates.push(row.date);
      }
      return next;
    });

    setRows(nextRows);
    for (const date of changedDates) markEntryDirty(date);

    setPreview(null);
    setImportWarnings([]);
    void toastSuccess(
      "Data DigiHC diterapkan.",
      `${applicable.length} tanggal terisi. Klik Simpan untuk menyimpan perubahan.`
    );
  }

  function entryPayload(row: Row) {
    const withAssignment = allowsAssignment(row);
    return {
      date: row.date,
      checkIn: row.checkIn || null,
      checkOut: row.checkOut || null,
      status: row.status || null,
      project: withAssignment ? row.project || null : null,
      projectCode: withAssignment ? row.projectCode || null : null,
      aipFitur: withAssignment ? row.aipFitur || null : null,
      aplikasiTerdampak: withAssignment ? row.aplikasiTerdampak || null : null,
      activity: row.activity || null,
    };
  }

  // Baris Sabtu/Minggu/hari libur tanpa lembur yang masih menyimpan nilai
  // project di database. Nilai ini ikut dikirim kosong saat menyimpan agar
  // data lama benar-benar terhapus.
  function hasStaleAssignment(row: Row) {
    return (
      !allowsAssignment(row) &&
      Boolean(
        row.project ||
          row.projectCode ||
          row.aipFitur ||
          row.aplikasiTerdampak
      )
    );
  }

  function clearAssignmentValues(row: Row): Row {
    return {
      ...row,
      project: "",
      projectCode: "",
      aipFitur: "",
      aplikasiTerdampak: "",
    };
  }

  async function save(notify = true): Promise<boolean> {
    if (staleRef.current) {
      showConflict(undefined, true);
      return false;
    }

    const dirtySnapshot = new Map(dirtyEntriesRef.current);
    const templateSnapshot = template;
    const templateChanged = templateSnapshot !== savedTemplateRef.current;
    const staleDates = new Set(
      rows.filter(hasStaleAssignment).map((row) => row.date)
    );

    if (
      dirtySnapshot.size === 0 &&
      !templateChanged &&
      staleDates.size === 0
    ) {
      if (notify) await toastInfo("Tidak ada perubahan untuk disimpan.");
      return true;
    }

    // Baris yang berubah dikirim, ditambah baris non-kerja yang masih punya
    // nilai project lama supaya ikut dibersihkan di database.
    const entries = rows
      .filter((row) => dirtySnapshot.has(row.date) || staleDates.has(row.date))
      .map(entryPayload);

    savingRef.current = true;
    setSaving(true);
    try {
      const response = await fetch(`/api/timesheets/${timesheet.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...(templateChanged ? { template: templateSnapshot } : {}),
          entries,
          updatedAt: updatedAtRef.current,
        }),
      });
      const data = await response.json().catch(() => ({}));
      if (response.status === 409) {
        flagStale();
        showConflict(data.error, true);
        return false;
      }
      if (!response.ok) {
        await alertError(data.error ?? "Gagal menyimpan timesheet.");
        return false;
      }
      if (typeof data.timesheet?.updatedAt === "string") {
        syncEpochRef.current += 1;
        updatedAtRef.current = data.timesheet.updatedAt;
        syncChannelRef.current?.postMessage({
          updatedAt: data.timesheet.updatedAt,
        });
      }
      // Hapus hanya baris yang belum diedit lagi selama request berjalan.
      for (const [date, version] of dirtySnapshot) {
        if (dirtyEntriesRef.current.get(date) === version) {
          dirtyEntriesRef.current.delete(date);
        }
      }
      savedTemplateRef.current = templateSnapshot;
      if (staleDates.size > 0) {
        setRows((current) =>
          current.map((row) =>
            staleDates.has(row.date) && hasStaleAssignment(row)
              ? clearAssignmentValues(row)
              : row
          )
        );
      }
      if (notify) {
        await toastSuccess(
          "Timesheet berhasil disimpan.",
          invalidRows.size > 0 || incompleteRows.size > 0
            ? "Baris bertanda merah tetap bisa dilengkapi dan disimpan nanti."
            : undefined
        );
      }
      router.refresh();
      return true;
    } catch {
      await alertError("Terjadi kesalahan saat menyimpan.");
      return false;
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  }

  async function generate() {
    const saved = await save(false);
    if (!saved) return;
    setGenerating(true);
    try {
      const response = await fetch(
        `/api/timesheets/${timesheet.id}/generate`,
        { method: "POST" }
      );
      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        await alertError(data.error ?? "Gagal membuat file Excel.");
        return;
      }
      const filename = await downloadResponse(
        response,
        `Timesheet_${timesheet.year}_${timesheet.month}.xlsx`
      );
      await toastSuccess(`File ${filename} berhasil dibuat.`);
    } catch {
      await alertError("Terjadi kesalahan saat membuat file Excel.");
    } finally {
      setGenerating(false);
    }
  }

  async function generateSurat() {
    const saved = await save(false);
    if (!saved) return;
    setGeneratingSurat(true);
    try {
      const response = await fetch(
        `/api/timesheets/${timesheet.id}/generate-surat`,
        { method: "POST" }
      );
      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        await alertError(data.error ?? "Gagal membuat Surat Pernyataan Kehadiran.");
        return;
      }
      const filename = await downloadResponse(
        response,
        `Surat Pernyataan Kehadiran - ${userName}.docx`
      );
      await toastSuccess(`File ${filename} berhasil dibuat.`);
    } catch {
      await alertError("Terjadi kesalahan saat membuat Surat Pernyataan Kehadiran.");
    } finally {
      setGeneratingSurat(false);
    }
  }

  async function remove() {
    if (deleting) return;
    const confirmed = await confirmDelete(
      "Timesheet ini beserta seluruh entrinya akan dihapus permanen."
    );
    if (!confirmed) return;
    setDeleting(true);
    try {
      const response = await fetch(`/api/timesheets/${timesheet.id}`, {
        method: "DELETE",
      });
      const data = (await response.json().catch(() => ({}))) as {
        archived?: boolean;
      };
      if (!response.ok) {
        await alertError("Gagal menghapus timesheet.");
        return;
      }
      await toastSuccess(
        "Timesheet berhasil dihapus.",
        data.archived
          ? "Data bulan berjalan masih bisa dipulihkan dari dashboard."
          : undefined
      );
      router.push("/dashboard");
      router.refresh();
    } catch {
      await alertError("Terjadi kesalahan saat menghapus timesheet.");
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div>
      <div className="mb-6 flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
        <div>
          <button
            type="button"
            onClick={() => router.push("/dashboard")}
            className="mb-2 text-sm font-medium text-slate-500 hover:text-slate-800"
          >
            ← Kembali ke dashboard
          </button>
          <h1 className="text-2xl font-bold text-slate-900">
            Timesheet {periodLabel(timesheet.month, timesheet.year)}
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            {userName} · {rows.length} hari · {holidayCount} hari libur
          </p>
        </div>
        <div className="flex flex-wrap items-end gap-3">
          <div>
            <label className="label" htmlFor="template">
              Template
            </label>
            <select
              id="template"
              className="input w-36"
              value={template}
              onChange={(event) => setTemplate(event.target.value)}
            >
              {templates.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </select>
          </div>
          <label
            className={`btn-secondary cursor-pointer ${
              importing || deleting ? "pointer-events-none opacity-60" : ""
            }`}
          >
            {importing ? "Membaca PDF..." : "Impor DigiHC"}
            <input
              type="file"
              accept="application/pdf,.pdf"
              className="hidden"
              onChange={onImportPdf}
              disabled={
                deleting || importing || saving || generating || generatingSurat
              }
            />
          </label>
          <button
            type="button"
            className="btn-secondary"
            onClick={() => save()}
            disabled={deleting || saving || generating || generatingSurat}
          >
            {saving ? "Menyimpan..." : "Simpan"}
          </button>
          <button
            type="button"
            className="btn-primary"
            onClick={generate}
            disabled={deleting || saving || generating || generatingSurat}
          >
            {generating ? "Membuat..." : "Generate Excel"}
          </button>
          <button
            type="button"
            className="btn-secondary"
            onClick={generateSurat}
            disabled={deleting || saving || generating || generatingSurat}
          >
            {generatingSurat ? "Membuat..." : "Generate Surat Kehadiran"}
          </button>
          <button
            type="button"
            className="btn-danger"
            onClick={remove}
            disabled={deleting || saving || generating || generatingSurat}
          >
            {deleting ? "Menghapus..." : "Hapus"}
          </button>
        </div>
      </div>

      {staleNotice ? (
        <div className="mb-4 flex flex-col gap-3 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-semibold text-amber-900">
              Timesheet sudah diubah di tab/perangkat lain
            </p>
            <p className="mt-1 text-xs text-amber-800">
              Muat ulang halaman untuk melihat data terbaru sebelum mengubah atau
              menyimpan.
            </p>
          </div>
          <button
            type="button"
            className="btn-secondary shrink-0"
            onClick={() => window.location.reload()}
          >
            Muat ulang
          </button>
        </div>
      ) : null}

      {preview ? (
        <div className="card mb-4 p-4">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Pratinjau Data DigiHC
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                {preview.filter((row) => row.status !== null).length} tanggal akan
                diisi. Tanggal berstatus libur (LIB) dilewati.
              </p>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                className="btn-primary"
                onClick={applyImport}
              >
                Terapkan ke tabel
              </button>
              <button
                type="button"
                className="btn-secondary"
                onClick={() => {
                  setPreview(null);
                  setImportWarnings([]);
                }}
              >
                Batal
              </button>
            </div>
          </div>

          {importWarnings.length > 0 ? (
            <ul className="mt-3 list-disc space-y-1 rounded-lg bg-amber-50 px-5 py-3 text-xs text-amber-800">
              {importWarnings.map((warning, index) => (
                <li key={index}>{warning}</li>
              ))}
            </ul>
          ) : null}

          <div className="mt-3 max-h-72 overflow-auto rounded-lg border border-slate-200">
            <table className="w-full border-collapse text-sm">
              <thead className="sticky top-0 bg-slate-100 text-left text-xs uppercase tracking-wide text-slate-600">
                <tr>
                  <th className="px-3 py-2">Tanggal</th>
                  <th className="px-3 py-2">Masuk</th>
                  <th className="px-3 py-2">Pulang</th>
                  <th className="px-3 py-2">Status</th>
                </tr>
              </thead>
              <tbody>
                {preview.map((row) => (
                  <tr
                    key={row.date}
                    className="border-t border-slate-100"
                  >
                    <td className="px-3 py-2 text-slate-700">
                      {new Date(`${row.date}T00:00:00.000Z`).toLocaleDateString(
                        "id-ID",
                        {
                          day: "2-digit",
                          month: "short",
                          year: "numeric",
                          timeZone: "UTC",
                        }
                      )}
                    </td>
                    <td className="px-3 py-2 text-slate-700">
                      {row.checkIn ?? "—"}
                    </td>
                    <td className="px-3 py-2 text-slate-700">
                      {row.checkOut ?? "—"}
                    </td>
                    <td className="px-3 py-2">
                      {row.status ? (
                        <span className="badge bg-brand-50 text-brand-700">
                          {row.status} · {PREVIEW_STATUS_LABEL[row.status]}
                        </span>
                      ) : (
                        <span className="text-xs text-slate-400">
                          Libur ({row.rawStatus || "—"})
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : null}

      <div className="mb-4 grid gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <div className="card p-3">
          <p className="text-xs text-slate-500">Total jam</p>
          <p className="text-lg font-bold text-slate-900">
            {formatMinutes(summary.totalMinutes)}
          </p>
        </div>
        {(["H", "C", "I", "S", "L"] as const).map((key) => (
          <div key={key} className="card p-3">
            <p className="text-xs text-slate-500">
              {key === "H"
                ? "Hadir"
                : key === "C"
                ? "Cuti"
                : key === "I"
                ? "Izin"
                : key === "S"
                ? "Sakit"
                : "Lembur"}
            </p>
            <p className="text-lg font-bold text-slate-900">
              {summary.counts[key] ?? 0}
            </p>
          </div>
        ))}
      </div>

      <div
        className="card overflow-hidden"
        onFocusCapture={() => {
          if (staleRef.current) showConflict();
        }}
      >
        <div className="max-h-[70vh] overflow-auto">
          <table className="min-w-[1360px] w-full border-collapse text-sm">
            <thead className="sticky top-0 z-10 bg-slate-100 text-left text-xs uppercase tracking-wide text-slate-600">
              <tr>
                <th className="px-3 py-3">No</th>
                <th className="px-3 py-3">Tanggal</th>
                <th className="px-3 py-3">Masuk</th>
                <th className="px-3 py-3">Pulang</th>
                <th className="px-3 py-3">Total</th>
                <th className="px-3 py-3">Status</th>
                {ASSIGNMENT_FIELDS.map(({ key, label }) => {
                  const values = workingRows.map((row) => row[key].trim());
                  const topValue = values.find(Boolean) ?? "";
                  const allSame =
                    Boolean(topValue) && values.every((value) => value === topValue);
                  const filled = Boolean(fillHistory[key]) || allSame;
                  return (
                    <th key={key} className="px-3 py-3">
                      <div className="flex items-center justify-between gap-3">
                        <span className="whitespace-nowrap">{label}</span>
                        <input
                          type="checkbox"
                          checked={filled}
                          onChange={() =>
                            filled ? undoFill(key) : fillColumn(key)
                          }
                          aria-label={`Isi semua baris ${label}`}
                          title={
                            filled
                              ? "Hilangkan centang untuk menghapus semua baris kecuali baris paling atas"
                              : `Centang untuk mengisi semua baris dengan nilai ${label} paling atas`
                          }
                          className="h-3.5 w-3.5 cursor-pointer accent-brand-600"
                        />
                      </div>
                    </th>
                  );
                })}
                <th className="px-3 py-3">Kegiatan</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => {
                const weekend =
                  row.weekday === "Sabtu" || row.weekday === "Minggu";
                const assignmentLocked = !allowsAssignment(row);
                const assignmentTitle = assignmentLocked
                  ? "Isi status Lembur terlebih dahulu untuk mengisi kolom ini"
                  : undefined;
                const invalid = invalidRows.has(row.day);
                const incomplete = incompleteRows.has(row.day);
                const marked = invalid || incomplete;
                const total = minutesBetween(row.checkIn, row.checkOut);
                return (
                  <tr
                    key={row.day}
                    className={`border-t border-slate-100 ${
                      weekend
                        ? "bg-slate-50/70"
                        : row.holiday
                        ? "bg-amber-50/60"
                        : "bg-white"
                    }`}
                  >
                    <td className="px-3 py-2 text-slate-500">{row.day}</td>
                    <td className="px-3 py-2">
                      <span className="whitespace-nowrap font-medium text-slate-800">
                        {formatDateParts(
                          timesheet.year,
                          timesheet.month,
                          row.day
                        ).short}
                      </span>
                      <span className="ml-1 text-xs text-slate-400">
                        {row.weekday}
                      </span>
                      {row.holiday ? (
                        <span
                          className="mt-0.5 block max-w-[220px] truncate text-[11px] font-medium text-amber-700"
                          title={row.holiday.name}
                        >
                          {holidayLabel(row.holiday.type)} · {row.holiday.name}
                        </span>
                      ) : null}
                    </td>
                    <td className="px-3 py-2">
                      <input
                        type="time"
                        step={60}
                        className={`input w-[104px] ${
                          marked ? "border-red-400 bg-red-50" : ""
                        }`}
                        value={row.checkIn}
                        onChange={(event) =>
                          updateRow(row.day, { checkIn: event.target.value })
                        }
                      />
                    </td>
                    <td className="px-3 py-2">
                      <input
                        type="time"
                        step={60}
                        className={`input w-[104px] ${
                          marked ? "border-red-400 bg-red-50" : ""
                        }`}
                        value={row.checkOut}
                        onChange={(event) =>
                          updateRow(row.day, { checkOut: event.target.value })
                        }
                      />
                    </td>
                    <td className="whitespace-nowrap px-3 py-2 font-medium text-slate-700">
                      {total === null ? "—" : formatMinutes(total)}
                    </td>
                    <td className="px-3 py-2">
                      <select
                        className={`input w-[124px] ${
                          marked ? "border-red-400 bg-red-50" : ""
                        }`}
                        value={row.status}
                        onChange={(event) =>
                          onStatusChange(row, event.target.value)
                        }
                      >
                        {STATUS_OPTIONS.map((option) => (
                          <option key={option.value} value={option.value}>
                            {option.label}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-3 py-2">
                      <input
                        className="input w-[150px] disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-400"
                        value={assignmentLocked ? "" : row.project}
                        disabled={assignmentLocked}
                        placeholder={assignmentLocked ? "—" : undefined}
                        title={
                          assignmentLocked
                            ? "Isi status Lembur terlebih dahulu untuk mengisi kolom ini"
                            : undefined
                        }
                        onChange={(event) =>
                          updateRow(row.day, { project: event.target.value })
                        }
                      />
                    </td>
                    <td className="px-3 py-2">
                      <input
                        className="input w-[120px] disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-400"
                        value={assignmentLocked ? "" : row.projectCode}
                        disabled={assignmentLocked}
                        placeholder={assignmentLocked ? "—" : undefined}
                        title={
                          assignmentLocked
                            ? "Isi status Lembur terlebih dahulu untuk mengisi kolom ini"
                            : undefined
                        }
                        onChange={(event) =>
                          updateRow(row.day, {
                            projectCode: event.target.value,
                          })
                        }
                      />
                    </td>
                    <td className="px-3 py-2">
                      <input
                        className="input w-[150px] disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-400"
                        value={assignmentLocked ? "" : row.aipFitur}
                        disabled={assignmentLocked}
                        placeholder={assignmentLocked ? "—" : undefined}
                        title={
                          assignmentLocked
                            ? "Isi status Lembur terlebih dahulu untuk mengisi kolom ini"
                            : undefined
                        }
                        onChange={(event) =>
                          updateRow(row.day, { aipFitur: event.target.value })
                        }
                      />
                    </td>
                    <td className="px-3 py-2">
                      <input
                        className="input w-[150px] disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-400"
                        value={assignmentLocked ? "" : row.aplikasiTerdampak}
                        disabled={assignmentLocked}
                        maxLength={200}
                        placeholder={assignmentLocked ? "—" : undefined}
                        title={
                          assignmentLocked
                            ? "Isi status Lembur terlebih dahulu untuk mengisi kolom ini"
                            : undefined
                        }
                        onChange={(event) =>
                          updateRow(row.day, {
                            aplikasiTerdampak: event.target.value,
                          })
                        }
                      />
                    </td>
                    <td className="px-3 py-2">
                      <input
                        className="input w-[260px]"
                        value={row.activity}
                        maxLength={500}
                        placeholder={
                          weekend ? "Kosongkan untuk label Sabtu/Minggu" : ""
                        }
                        onChange={(event) =>
                          updateRow(row.day, { activity: event.target.value })
                        }
                      />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
