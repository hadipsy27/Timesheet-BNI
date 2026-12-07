"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { alertError, toastSuccess } from "@/lib/swal";
import type { TimesheetTemplate } from "@/lib/templates";

export default function TemplateList({
  templates,
  defaultTemplate,
}: {
  templates: TimesheetTemplate[];
  defaultTemplate: string;
}) {
  const router = useRouter();
  const [current, setCurrent] = useState(defaultTemplate);
  const [loading, setLoading] = useState<string | null>(null);

  async function choose(id: string) {
    setLoading(id);
    try {
      const response = await fetch("/api/preferences", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ defaultTemplate: id }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        await alertError(data.error ?? "Gagal menyimpan template default.");
        return;
      }
      setCurrent(id);
      await toastSuccess("Template default berhasil diperbarui.");
      router.refresh();
    } catch {
      await alertError("Terjadi kesalahan. Coba lagi.");
    } finally {
      setLoading(null);
    }
  }

  return (
    <div>
      <div className="grid gap-4 sm:grid-cols-2">
        {templates.map((template) => {
          const active = current === template.id;
          return (
            <div
              key={template.id}
              className={`card flex flex-col p-5 ${
                active ? "border-brand-300 ring-2 ring-brand-100" : ""
              }`}
            >
              <div className="mb-2 flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-lg font-semibold text-slate-900">
                    {template.name}
                  </h2>
                  <p className="mt-1 text-sm text-slate-500">
                    {template.description}
                  </p>
                </div>
                {active ? (
                  <span className="badge bg-brand-50 text-brand-700">
                    Default
                  </span>
                ) : null}
              </div>
              <div className="mt-auto pt-4">
                <button
                  type="button"
                  className={active ? "btn-secondary w-full" : "btn-primary w-full"}
                  disabled={active || loading !== null}
                  onClick={() => choose(template.id)}
                >
                  {active
                    ? "Sedang digunakan"
                    : loading === template.id
                    ? "Menyimpan..."
                    : "Jadikan default"}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
