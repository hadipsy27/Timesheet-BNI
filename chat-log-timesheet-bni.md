# Chat Log — Timesheet BNI (untuk lanjut di session lain)

> Dokumen rangkuman sesi. Tempel/berikan file ini ke session baru sebagai konteks.
> Tanggal rangkuman: 8 Desember 2026

---

## 1. Ringkasan Proyek

Aplikasi **Timesheet multi-user** untuk BNI.

- **Lokasi repo:** `D:\AI\Sumopod\Timesheet-BNI`
- **GitHub:** https://github.com/hadipsy27/Timesheet-BNI
- **Live (Vercel):** https://timesheet-bni.vercel.app
- **Stack:** Next.js 15 (App Router) + TypeScript + Tailwind CSS + Prisma + PostgreSQL (Supabase)
- **Auth:** NextAuth v5 Credentials + JWT
- **Bahasa UI:** Indonesia
- **Commit terakhir:** `8ad39dc` (sudah di-push, `main` = `origin/main`)

### Akun demo
- Email: `hadi@example.com`
- Password: `password123`

---

## 2. Aturan Bisnis Penting

1. **Excel berbasis template** — copy `docs/template/sdd.xlsx`, isi sel, logo/tanda tangan/pengaturan print dipertahankan.
2. **Surat Pernyataan Kehadiran (.docx)** — dari template tersanitasi `docs/template/surat-pernyataan.docx` + `jszip` (replace token di `document.xml`), bukan library `docx` npm.
3. **Nama pemeriksa/approver** diisi per user di Profile, tanpa default/placeholder.
4. **Lembur hari kerja (L)** dihitung sebagai **Hadir (H)** di Surat; L di weekend/hari libur tetap **Lembur**.
5. **Kegiatan boleh diisi tanpa jam masuk/pulang** (aturan baru, lihat bagian 4).
6. **Jam masuk & pulang tidak wajib berpasangan untuk menyimpan** — cukup ditandai merah sebagai pengingat; simpan & ekspor tetap diizinkan.
7. Baris H/L tanpa jam dan tanpa Kegiatan ditandai merah (non-blocking).
8. Status **C/I/S** tidak memakai jam (jam dikosongkan).
9. **DigiHC: check-out ≥ 21:30 → status L (Lembur).**
10. **Hari libur nasional & cuti bersama** diberi latar **abu-abu** di Excel (sama seperti weekend).
11. **Favicon** via `src/app/icon.svg`. Teks brand di header dihapus; logo T jadi shortcut home.
12. **SweetAlert2** untuk notifikasi/konfirmasi (`src/lib/swal.ts`, CSS global di `src/app/layout.tsx`).
13. **Auto-hapus timesheet** sebelum bulan berjalan, tanggal **10 pukul 00:00 WIB**, via Vercel Cron (`vercel.json`, `0 17 9 * *` UTC) + API terproteksi `CRON_SECRET`.
14. `Example-document/` di-gitignore; jangan commit secret.

---

## 3. Riwayat Pekerjaan (Ringkas)

Sudah selesai & ter-push:

- Aplikasi lengkap + Supabase termigrasi.
- Layout Excel, border, weekend abu-abu, header clickable.
- Impor DigiHC.
- Aturan L weekend/hari libur, generator Surat.
- Deteksi hari libur di UI (baris amber), ringkasan, Excel, DigiHC.
- SweetAlert2 di login/register/create/profile/template/timesheet + modal konfirmasi hapus.
- Favicon `src/app/icon.svg`.
- Excel: latar abu-abu hari libur nasional/cuti bersama (verified 17 & 25 Agu 2026).
- Vercel Cron auto-cleanup + dry-run live: `{"ok":true,"dryRun":true,"before":{"year":2026,"month":12},"count":4}`.
- `CRON_SECRET` sudah aktif di Vercel (nilai asli tidak disertakan di dokumen ini).

Commit yang sudah di-push:
```
8ad39dc feat: Kegiatan bisa diisi tanpa jam dan impor DigiHC mempertahankan Kegiatan
d20412a fix: beri latar abu-abu pada baris hari libur di Excel
643234c feat: auto-hapus timesheet sebelum bulan berjalan via Vercel Cron
4fd456b ...
704fef3 ...
2d08764 ...
```

---

## 4. Perubahan Terakhir (Commit 8ad39dc)

### Tujuan
1. **Kegiatan bisa diisi tanpa check-in/check-out.**
2. **Impor DigiHC tidak menghapus Kegiatan** yang sudah diisi.
3. **Jam tidak berpasangan → baris merah**, tetapi tetap bisa **disimpan** dan **diekspor** (Excel & Surat).

### File yang berubah
- `src/components/timesheet-editor.tsx`
- `src/lib/digihc.ts`
- `src/app/api/timesheets/[id]/route.ts`
- `README.md`

### 4.1 Penanda baris merah (`invalidRows`)
```ts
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
```

`incompleteRows` (H/L tanpa jam) sekarang **mengabaikan baris yang sudah ada Kegiatan**:
```ts
if (
  (row.status === "H" || row.status === "L") &&
  !row.checkIn &&
  !row.checkOut &&
  !row.activity
) {
  incomplete.add(row.day);
}
```

### 4.2 Simpan tidak diblokir
`save()` tidak lagi menolak saat ada `invalidRows`. Jika masih ada baris merah, muncul info:
> "Baris bertanda merah tetap bisa dilengkapi dan disimpan nanti."

### 4.3 Impor DigiHC hanya update jam + status
```ts
setRows((current) =>
  current.map((row) => {
    const item = byDate.get(row.date);
    if (!item || !item.status) return row;
    if (item.status === "C" || item.status === "I" || item.status === "S") {
      // Kegiatan dan kolom lain tetap dipertahankan.
      return { ...row, status: item.status, checkIn: "", checkOut: "" };
    }
    // Terapkan jam yang tersedia meskipun pasangannya belum ada; baris
    // akan ditandai merah tetapi tetap bisa disimpan/diekspor.
    return {
      ...row,
      status: item.status,
      checkIn: item.checkIn ?? row.checkIn,
      checkOut: item.checkOut ?? row.checkOut,
    };
  })
);
```
Catatan: `project`, `projectCode`, `aipFitur`, `aplikasiTerdampak`, `activity` **tidak disentuh**.

### 4.4 Peringatan impor (`src/lib/digihc.ts`)
```
`${parsedDate.date}: jam masuk/pulang belum lengkap, baris akan ditandai merah tetapi tetap bisa disimpan/diekspor.`
```

### 4.5 Validasi API dilonggarkan
Di `src/app/api/timesheets/[id]/route.ts` blok validasi "jam harus berpasangan" & "status wajib jika jam diisi" **dihapus**. Sekarang hanya memvalidasi tanggal termasuk periode timesheet:
```ts
for (const entry of entries) {
  if (!entry.date.startsWith(prefix)) {
    return jsonError("Tanggal tidak termasuk periode timesheet.", 422);
  }
}
```

---

## 5. Verifikasi yang Sudah Dilakukan

| Kasus uji | Simpan | Export Excel |
|---|---|---|
| Kegiatan saja, tanpa jam & status | **200 OK** | — |
| Kegiatan + status H tanpa jam | **200 OK** | — |
| Kegiatan + jam masuk saja | **200 OK** | **200 OK** |
| Kegiatan + jam pulang saja | **200 OK** | **200 OK** |
| Jam masuk tanpa status | **200 OK** | — |

- `npx tsc --noEmit` lolos.
- `npm run build` **Compiled successfully**.
- PDF DigiHC November 2026 menghasilkan 4 peringatan jam tidak lengkap (06, 07, 12, 18 Nov).
- Data uji dikembalikan ke kondisi awal setelah pengujian.

---

## 6. Verifikasi Hapus Data (Cascade)

Pertanyaan user: *"kalau data timesheet dihapus, apakah di DB juga ikut terhapus?"* → **Ya.**

Uji langsung Prisma:
```
Dibuat:          { timesheetId: '...', entries: 1 }
Setelah dihapus: { timesheetCount: 0, entryCount: 0 }
```

Penyebab: relasi di migrasi:
```sql
ALTER TABLE "TimesheetEntry"
  ADD CONSTRAINT "TimesheetEntry_timesheetId_fkey"
  FOREIGN KEY ("timesheetId") REFERENCES "Timesheet"("id")
  ON DELETE CASCADE;
```

Berlaku untuk:
1. Hapus dari UI → `DELETE /api/timesheets/[id]` → `prisma.timesheet.delete` → entri ikut terhapus.
2. Cron cleanup → `deleteTimesheetsBeforePeriod()` → `prisma.timesheet.deleteMany` → entri ikut terhapus.

---

## 7. File Penting

| File | Fungsi |
|---|---|
| `src/components/timesheet-editor.tsx` | Editor timesheet: `applyImport`, `save`, `invalidRows`, `incompleteRows` |
| `src/app/api/timesheets/[id]/route.ts` | PATCH upsert entri (validasi longgar), DELETE cascade |
| `src/app/api/timesheets/[id]/generate/route.ts` | Generate Excel |
| `src/lib/digihc.ts` | Parser PDF DigiHC + mapping status (≥21:30 → L) |
| `src/lib/excel/generate.ts` | Generate Excel (gray fill pakai `isNonWorking`) |
| `src/lib/docx/surat.ts` | Generate Surat (weekday L → Hadir) |
| `src/lib/holidays.ts` | Data libur statis SKB 3 Menteri 2025–2027 (perlu update tahunan) |
| `src/lib/swal.ts` | Helper SweetAlert2 |
| `src/app/layout.tsx` | CSS SweetAlert2 + metadata |
| `src/app/icon.svg` | Favicon |
| `vercel.json` | Cron `0 17 9 * *` |
| `src/app/api/cron/cleanup-timesheets/route.ts` | Endpoint cleanup + `dryRun` |
| `src/lib/timesheet-cleanup.ts` | Cutoff bulan berjalan (Asia/Jakarta) + delete |
| `.env.example` | Dokumentasi `CRON_SECRET` |
| `README.md` | Fitur, deployment, cron |

Script rebuild template:
- `node scripts/build-surat-template.cjs`
- `node scripts/build-template.cjs`

---

## 8. Catatan Environment Penting

- `npm run build` bisa gagal `EPERM ... query_engine-windows.dll.node` jika ada proses Node yang match `Timesheet-BNI`. Hentikan dulu:
  ```powershell
  Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
    Where-Object { $_.CommandLine -match 'Timesheet-BNI' } |
    ForEach-Object { Stop-Process -Id $_.ProcessId -Force }
  ```
- `src/lib/digihc.ts` di Vercel: import `pdf-parse/worker` sebelum `pdf-parse`, pakai `CanvasFactory`, externalize package, trace file.
- Dev server sengaja dihentikan; port 3000 bebas.
- `Example-document/` di-gitignore.
- User mengontrol kapan commit/push — **selalu tanya dulu** sebelum push.

---

## 9. Cara Melanjutkan di Session Baru

1. Buka `D:\AI\Sumopod\Timesheet-BNI`.
2. Cek status: `git status`, `git log --oneline -3` → harusnya di `8ad39dc`.
3. Baca file ini + `README.md`.
4. Jika perlu menguji UI/API:
   ```powershell
   cd D:\AI\Sumopod\Timesheet-BNI
   npm run dev
   ```
   lalu login `hadi@example.com` / `password123`.
5. Setelah selesai: `npx tsc --noEmit` + `npm run build`, lalu tanya user sebelum commit/push.

---

## 10. Ide/Permintaan yang Mungkin Berlanjut

- Update data hari libur tahun 2028 di `src/lib/holidays.ts`.
- Validasi tambahan Surat (nama approver kosong).
- Notifikasi/peringatan jika ada baris merah sebelum generate Surat.
- Unit test untuk parser DigiHC & mapping status.
- Optimasi penyimpanan: lihat `docs/optimization-roadmap.md`. Ide #1 (granular save — hanya baris yang berubah yang dikirim) dan #3 (optimistic concurrency + deteksi dini via BroadcastChannel/polling) sudah diterapkan; ide #2 (auto-save) dan #4 (skip record kosong) masih backlog.
