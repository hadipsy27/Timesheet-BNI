"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

type Profile = {
  name: string;
  email: string;
  npp: string | null;
  divisi: string | null;
  departemen: string | null;
  kelompok: string | null;
};

export default function ProfileForm({ profile }: { profile: Profile }) {
  const router = useRouter();
  const [form, setForm] = useState({
    name: profile.name,
    npp: profile.npp ?? "",
    divisi: profile.divisi ?? "",
    departemen: profile.departemen ?? "",
    kelompok: profile.kelompok ?? "",
  });
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  function update(key: keyof typeof form, value: string) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setMessage(null);
    setError(null);
    setLoading(true);
    try {
      const response = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        setError(data.error ?? "Gagal menyimpan profil.");
        return;
      }
      setMessage("Profil berhasil disimpan.");
      router.refresh();
    } catch {
      setError("Terjadi kesalahan. Coba lagi.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      {message ? (
        <p className="rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
          {message}
        </p>
      ) : null}
      {error ? (
        <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      ) : null}

      <div>
        <label className="label">Email</label>
        <input className="input" value={profile.email} disabled />
        <p className="mt-1 text-xs text-slate-400">
          Email tidak dapat diubah.
        </p>
      </div>

      <div>
        <label className="label" htmlFor="profile-name">
          Nama lengkap
        </label>
        <input
          id="profile-name"
          className="input"
          required
          value={form.name}
          onChange={(event) => update("name", event.target.value)}
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="profile-npp">
            NPP BNI
          </label>
          <input
            id="profile-npp"
            className="input"
            value={form.npp}
            onChange={(event) => update("npp", event.target.value)}
          />
        </div>
        <div>
          <label className="label" htmlFor="profile-divisi">
            Divisi
          </label>
          <input
            id="profile-divisi"
            className="input"
            value={form.divisi}
            onChange={(event) => update("divisi", event.target.value)}
            placeholder="ADV"
          />
        </div>
        <div>
          <label className="label" htmlFor="profile-departemen">
            Departemen
          </label>
          <input
            id="profile-departemen"
            className="input"
            value={form.departemen}
            onChange={(event) => update("departemen", event.target.value)}
            placeholder="ITG"
          />
        </div>
        <div>
          <label className="label" htmlFor="profile-kelompok">
            Kelompok
          </label>
          <input
            id="profile-kelompok"
            className="input"
            value={form.kelompok}
            onChange={(event) => update("kelompok", event.target.value)}
            placeholder="ITG2"
          />
        </div>
      </div>

      <div className="flex justify-end">
        <button type="submit" className="btn-primary" disabled={loading}>
          {loading ? "Menyimpan..." : "Simpan profil"}
        </button>
      </div>
    </form>
  );
}
