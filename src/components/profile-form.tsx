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
  examinerName: string;
  approverName: string;
  signatureImage: string | null;
};

function resizeSignature(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("read"));
    reader.onload = () => {
      const image = new Image();
      image.onerror = () => reject(new Error("image"));
      image.onload = () => {
        const maxWidth = 800;
        const scale = Math.min(1, maxWidth / image.width);
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(image.width * scale));
        canvas.height = Math.max(1, Math.round(image.height * scale));
        const context = canvas.getContext("2d");
        if (!context) {
          resolve(String(reader.result));
          return;
        }
        context.drawImage(image, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/png"));
      };
      image.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export default function ProfileForm({ profile }: { profile: Profile }) {
  const router = useRouter();
  const [form, setForm] = useState({
    name: profile.name,
    npp: profile.npp ?? "",
    divisi: profile.divisi ?? "",
    departemen: profile.departemen ?? "",
    kelompok: profile.kelompok ?? "",
    examinerName: profile.examinerName,
    approverName: profile.approverName,
  });
  const [signature, setSignature] = useState<string | null>(
    profile.signatureImage ?? null
  );
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  function update(key: keyof typeof form, value: string) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  async function onSignatureChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setError(null);
    if (!["image/png", "image/jpeg"].includes(file.type)) {
      setError("Tanda tangan harus berupa gambar PNG atau JPG.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError("Ukuran gambar maksimal 5 MB.");
      return;
    }
    try {
      const dataUrl = await resizeSignature(file);
      if (dataUrl.length > 2_400_000) {
        setError("Gambar terlalu besar setelah diproses. Coba gambar lain.");
        return;
      }
      setSignature(dataUrl);
    } catch {
      setError("Gagal membaca gambar. Coba lagi.");
    }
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
        body: JSON.stringify({ ...form, signatureImage: signature }),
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

      <div className="border-t border-slate-100 pt-4">
        <h2 className="text-sm font-semibold text-slate-900">
          Pemeriksa &amp; Penyetuju
        </h2>
        <p className="mb-3 mt-1 text-xs text-slate-500">
          Nama ini otomatis tercetak pada blok tanda tangan di file Excel.
        </p>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label" htmlFor="profile-examiner">
              Diperiksa oleh
            </label>
            <input
              id="profile-examiner"
              className="input"
              required
              value={form.examinerName}
              onChange={(event) => update("examinerName", event.target.value)}
              placeholder="Nama lengkap pemeriksa"
            />
          </div>
          <div>
            <label className="label" htmlFor="profile-approver">
              Disetujui oleh
            </label>
            <input
              id="profile-approver"
              className="input"
              required
              value={form.approverName}
              onChange={(event) => update("approverName", event.target.value)}
              placeholder="Nama lengkap penyetuju"
            />
          </div>
        </div>
      </div>

      <div className="border-t border-slate-100 pt-4">
        <p className="mb-3 text-xs text-slate-500">
          Cukup unggah sekali. Tanda tangan ini otomatis ditempel pada bagian
          Pemohon di setiap file Excel yang Anda generate.
        </p>
        {signature ? (
          <div className="mb-3 flex items-center gap-4 rounded-xl border border-slate-200 bg-slate-50 p-4">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={signature}
              alt="Pratinjau tanda tangan"
              className="h-24 w-auto max-w-[320px] object-contain"
            />
            <span className="text-xs text-slate-500">
              Tanda tangan tersimpan
            </span>
          </div>
        ) : (
          <div className="mb-3 rounded-xl border border-dashed border-slate-300 px-4 py-6 text-center text-sm text-slate-500">
            Belum ada tanda tangan.
          </div>
        )}
        <div className="flex flex-wrap gap-2">
          <label className="btn-secondary cursor-pointer">
            {signature ? "Ganti gambar" : "Unggah tanda tangan"}
            <input
              type="file"
              accept="image/png,image/jpeg"
              className="hidden"
              onChange={onSignatureChange}
            />
          </label>
          {signature ? (
            <button
              type="button"
              className="btn-secondary"
              onClick={() => setSignature(null)}
            >
              Hapus tanda tangan
            </button>
          ) : null}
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
