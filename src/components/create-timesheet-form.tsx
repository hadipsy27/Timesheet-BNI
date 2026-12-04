"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { MONTH_NAMES_ID } from "@/lib/dates";
import type { TimesheetTemplate } from "@/lib/templates";

export default function CreateTimesheetForm({
  templates,
  defaultTemplate,
}: {
  templates: TimesheetTemplate[];
  defaultTemplate: string;
}) {
  const router = useRouter();
  const now = new Date();
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());
  const [code, setCode] = useState("SDD");
  const [template, setTemplate] = useState(defaultTemplate);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const years = [now.getFullYear() + 1, now.getFullYear(), now.getFullYear() - 1];

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const response = await fetch("/api/timesheets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ month, year, code, template }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        setError(data.error ?? "Gagal membuat timesheet.");
        return;
      }
      router.push(`/dashboard/timesheets/${data.timesheet.id}`);
      router.refresh();
    } catch {
      setError("Terjadi kesalahan. Coba lagi.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      {error ? (
        <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      ) : null}
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="label" htmlFor="month">
            Bulan
          </label>
          <select
            id="month"
            className="input"
            value={month}
            onChange={(event) => setMonth(Number(event.target.value))}
          >
            {MONTH_NAMES_ID.map((name, index) => (
              <option key={name} value={index + 1}>
                {name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="year">
            Tahun
          </label>
          <select
            id="year"
            className="input"
            value={year}
            onChange={(event) => setYear(Number(event.target.value))}
          >
            {years.map((value) => (
              <option key={value} value={value}>
                {value}
              </option>
            ))}
          </select>
        </div>
      </div>
      <div>
        <label className="label" htmlFor="template">
          Template
        </label>
        <select
          id="template"
          className="input"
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
          Kode (muncul di nama file)
        </label>
        <input
          id="code"
          className="input"
          value={code}
          maxLength={30}
          onChange={(event) => setCode(event.target.value)}
          placeholder="SDD"
        />
      </div>
      <button type="submit" className="btn-primary w-full" disabled={loading}>
        {loading ? "Membuat..." : "Buat timesheet"}
      </button>
    </form>
  );
}
