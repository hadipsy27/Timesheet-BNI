"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  daysInMonth,
  formatMinutes,
  minutesBetween,
  periodLabel,
} from "@/lib/dates";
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
  code: string;
  template: string;
  status: string;
};

type Row = {
  day: number;
  date: string;
  weekday: string;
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
  const [code, setCode] = useState(timesheet.code);
  const [template, setTemplate] = useState(timesheet.template);
  const [status, setStatus] = useState(timesheet.status);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [generating, setGenerating] = useState(false);

  const summary = useMemo(() => {
    const counts: Record<string, number> = { H: 0, C: 0, I: 0, S: 0, L: 0 };
    let totalMinutes = 0;
    for (const row of rows) {
      if (row.status) counts[row.status] = (counts[row.status] ?? 0) + 1;
      const minutes = minutesBetween(row.checkIn, row.checkOut);
      if (minutes !== null) totalMinutes += minutes;
    }
    return { counts, totalMinutes };
  }, [rows]);

  const invalidRows = useMemo(() => {
    const invalid = new Set<number>();
    for (const row of rows) {
      const hasTime = Boolean(row.checkIn && row.checkOut);
      if ((row.status === "H" || row.status === "L") && !hasTime) {
        invalid.add(row.day);
      }
      if (!row.status && (row.checkIn || row.checkOut)) {
        invalid.add(row.day);
      }
    }
    return invalid;
  }, [rows]);

  function updateRow(day: number, patch: Partial<Row>) {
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

  function payload() {
    return {
      code,
      template,
      status,
      entries: rows.map((row) => ({
        date: row.date,
        checkIn: row.checkIn || null,
        checkOut: row.checkOut || null,
        status: row.status || null,
        project: row.project || null,
        projectCode: row.projectCode || null,
        aipFitur: row.aipFitur || null,
        aplikasiTerdampak: row.aplikasiTerdampak || null,
        activity: row.activity || null,
      })),
    };
  }

  async function save(): Promise<boolean> {
    setMessage(null);
    setError(null);
    if (invalidRows.size > 0) {
      setError(
        "Beberapa baris belum lengkap. Periksa status dan jam kerja yang ditandai merah."
      );
      return false;
    }
    setSaving(true);
    try {
      const response = await fetch(`/api/timesheets/${timesheet.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload()),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        setError(data.error ?? "Gagal menyimpan timesheet.");
        return false;
      }
      setMessage("Timesheet berhasil disimpan.");
      router.refresh();
      return true;
    } catch {
      setError("Terjadi kesalahan saat menyimpan.");
      return false;
    } finally {
      setSaving(false);
    }
  }

  async function generate() {
    setError(null);
    setMessage(null);
    const saved = await save();
    if (!saved) return;
    setGenerating(true);
    try {
      const response = await fetch(
        `/api/timesheets/${timesheet.id}/generate`,
        { method: "POST" }
      );
      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        setError(data.error ?? "Gagal membuat file Excel.");
        return;
      }
      const blob = await response.blob();
      const disposition = response.headers.get("Content-Disposition") ?? "";
      const match = /filename\*=UTF-8''([^;]+)/i.exec(disposition);
      const filename = match
        ? decodeURIComponent(match[1])
        : `Timesheet_${timesheet.year}_${timesheet.month}.xlsx`;
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
      setMessage(`File ${filename} berhasil dibuat.`);
    } catch {
      setError("Terjadi kesalahan saat membuat file Excel.");
    } finally {
      setGenerating(false);
    }
  }

  async function remove() {
    if (!window.confirm("Hapus timesheet ini beserta seluruh entrinya?")) return;
    setError(null);
    const response = await fetch(`/api/timesheets/${timesheet.id}`, {
      method: "DELETE",
    });
    if (!response.ok) {
      setError("Gagal menghapus timesheet.");
      return;
    }
    router.push("/dashboard");
    router.refresh();
  }

  async function toggleFinal() {
    setStatus((current) => (current === "FINAL" ? "DRAFT" : "FINAL"));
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
            {userName} · {rows.length} hari · Status{" "}
            {status === "FINAL" ? "Final" : "Draft"}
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
          <div>
            <label className="label" htmlFor="code">
              Kode
            </label>
            <input
              id="code"
              className="input w-32"
              value={code}
              maxLength={30}
              onChange={(event) => setCode(event.target.value)}
            />
          </div>
          <button
            type="button"
            className="btn-secondary"
            onClick={toggleFinal}
          >
            {status === "FINAL" ? "Jadikan draft" : "Tandai final"}
          </button>
          <button
            type="button"
            className="btn-secondary"
            onClick={save}
            disabled={saving || generating}
          >
            {saving ? "Menyimpan..." : "Simpan"}
          </button>
          <button
            type="button"
            className="btn-primary"
            onClick={generate}
            disabled={saving || generating}
          >
            {generating ? "Membuat..." : "Generate Excel"}
          </button>
          <button
            type="button"
            className="btn-danger"
            onClick={remove}
            disabled={saving || generating}
          >
            Hapus
          </button>
        </div>
      </div>

      {message ? (
        <p className="mb-4 rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
          {message}
        </p>
      ) : null}
      {error ? (
        <p className="mb-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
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

      <div className="card overflow-hidden">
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
                <th className="px-3 py-3">Project</th>
                <th className="px-3 py-3">Project Code</th>
                <th className="px-3 py-3">AIP Fitur</th>
                <th className="px-3 py-3">Aplikasi Terdampak</th>
                <th className="px-3 py-3">Kegiatan</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => {
                const weekend =
                  row.weekday === "Sabtu" || row.weekday === "Minggu";
                const invalid = invalidRows.has(row.day);
                const total = minutesBetween(row.checkIn, row.checkOut);
                return (
                  <tr
                    key={row.day}
                    className={`border-t border-slate-100 ${
                      weekend ? "bg-slate-50/70" : "bg-white"
                    }`}
                  >
                    <td className="px-3 py-2 text-slate-500">{row.day}</td>
                    <td className="whitespace-nowrap px-3 py-2">
                      <span className="font-medium text-slate-800">
                        {formatDateParts(
                          timesheet.year,
                          timesheet.month,
                          row.day
                        ).short}
                      </span>
                      <span className="ml-1 text-xs text-slate-400">
                        {row.weekday}
                      </span>
                    </td>
                    <td className="px-3 py-2">
                      <input
                        type="time"
                        step={60}
                        className={`input w-[104px] ${
                          invalid ? "border-red-400 bg-red-50" : ""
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
                          invalid ? "border-red-400 bg-red-50" : ""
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
                          invalid ? "border-red-400 bg-red-50" : ""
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
                        className="input w-[150px]"
                        value={row.project}
                        onChange={(event) =>
                          updateRow(row.day, { project: event.target.value })
                        }
                      />
                    </td>
                    <td className="px-3 py-2">
                      <input
                        className="input w-[120px]"
                        value={row.projectCode}
                        onChange={(event) =>
                          updateRow(row.day, {
                            projectCode: event.target.value,
                          })
                        }
                      />
                    </td>
                    <td className="px-3 py-2">
                      <input
                        className="input w-[150px]"
                        value={row.aipFitur}
                        onChange={(event) =>
                          updateRow(row.day, { aipFitur: event.target.value })
                        }
                      />
                    </td>
                    <td className="px-3 py-2">
                      <input
                        className="input w-[150px]"
                        value={row.aplikasiTerdampak}
                        maxLength={200}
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
