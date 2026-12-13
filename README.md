# Timesheet App

Aplikasi web multi-user untuk mencatat aktivitas kerja harian dan menghasilkan file Excel timesheet secara otomatis, mengikuti format resmi `Timesheet_{MMM}_{YYYY}_ {Template}_{Nama}.xlsx`.

## Fitur

- Registrasi, login, dan sesi aman (Auth.js / NextAuth).
- Profil pengguna (Nama, NPP BNI, Divisi, Departemen, Kelompok) untuk header Excel.
- Timesheet per periode (bulan + tahun), unik per pengguna.
- Grid entri harian otomatis sesuai jumlah hari (28–31).
- Auto-hitung total jam kerja dan rekap status H/C/I/S/L.
- **Deteksi hari libur**: menandai hari libur nasional dan cuti bersama (SKB 3 Menteri) pada tabel timesheet. Jika ada jam masuk di hari libur, statusnya dihitung **Lembur (L)**, bukan Hadir.
- **Impor PDF DigiHC**: unggah laporan kehadiran DigiHC untuk mengisi otomatis jam masuk, jam pulang, dan status kehadiran (dengan pratinjau sebelum diterapkan). Jam pulang **21.30 atau lebih** otomatis dihitung **Lembur (L)**.
- **Kegiatan fleksibel**: Kegiatan boleh diisi lebih dulu tanpa jam masuk/pulang. Impor DigiHC hanya memperbarui jam dan status tanpa menghapus Kegiatan. Jam yang belum berpasangan ditandai merah, tetapi tetap bisa disimpan dan diekspor.
- **Pemulihan timesheet bulan berjalan**: timesheet periode bulan berjalan yang dihapus otomatis dicadangkan dan bisa dipulihkan beserta seluruh entrinya dari dashboard. Timesheet periode lama tetap dihapus permanen.
- Validasi status dan jam kerja.
- Generate Excel **template-based**: layout, logo, tanda tangan, merged cell, dan pengaturan cetak (A4 landscape, skala 55%, fit 1 halaman lebar) mengikuti template resmi.
- **Surat Pernyataan Kehadiran**: generate surat `.docx` dari data timesheet (tanggal, hari, jam datang, jam pulang, keterangan) mengikuti template resmi, lengkap dengan tanda tangan pemohon. Lembur pada hari kerja ditulis **Hadir**; lembur di akhir pekan/hari libur tetap **Lembur**.
- Nama file dan nama sheet otomatis mengikuti periode.
- Data terisolasi per pengguna (tanpa admin).

## Teknologi

| Bagian | Teknologi |
|---|---|
| Framework | Next.js 15 (App Router) + TypeScript |
| UI | Tailwind CSS + SweetAlert2 |
| Database | PostgreSQL (lokal embedded atau Supabase) |
| ORM | Prisma |
| Auth | Auth.js (NextAuth v5, credentials + JWT) |
| Excel | ExcelJS (template-based) |
| Surat (DOCX) | JSZip (template-based) |
| PDF | pdf-parse (impor laporan DigiHC) |
| Database lokal | `embedded-postgres` (tanpa perlu install PostgreSQL) |

## Instalasi di Lingkungan Lokal

Panduan ini menjalankan aplikasi beserta database PostgreSQL lokal (embedded) di komputer sendiri, tanpa perlu meng-install PostgreSQL secara terpisah.

### 1. Prasyarat

- **Node.js 20+** dan **npm** (cek dengan `node -v` dan `npm -v`).
- **Git** untuk meng-clone repositori.
- Port **3000** (aplikasi) dan **5433** (PostgreSQL embedded) tidak dipakai proses lain.

### 2. Clone repositori

```bash
git clone https://github.com/hadipsy27/Timesheet-BNI.git
cd Timesheet-BNI
```

### 3. Install dependensi

```bash
npm install
```

> Jika npm memblokir install script (npm 11+), jalankan:
> `npm install-scripts approve --all && npm rebuild`

### 4. Siapkan file environment

Salin template `.env.example` menjadi `.env`:

```bash
# Windows (PowerShell)
copy .env.example .env

# Linux/macOS
cp .env.example .env
```

Buka `.env`, lalu sesuaikan minimal:

```env
DATABASE_URL="postgresql://postgres:postgres@localhost:5433/timesheet?schema=public"
AUTH_SECRET="ganti-dengan-string-acak-minimal-32-karakter"
AUTH_URL="http://localhost:3000"
```

Buat `AUTH_SECRET` acak (opsional, bisa juga isi manual):

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Biarkan `DATABASE_URL` seperti di atas untuk memakai PostgreSQL embedded. Untuk memakai Supabase, lihat bagian [Menggunakan Supabase](#menggunakan-supabase-postgresql).

### 5. Terapkan skema database

```bash
npm run db:migrate
```

Perintah ini menyalakan PostgreSQL embedded sementara (jika perlu), membuat database `timesheet`, lalu menerapkan seluruh migrasi Prisma.

### 6. (Opsional) Buat akun demo

```bash
npm run db:seed
# Email: hadi@example.com
# Password: password123
```

### 7. Jalankan aplikasi

```bash
npm run dev
```

Perintah ini otomatis menyalakan PostgreSQL embedded lalu Next.js. Buka <http://localhost:3000>, lalu daftar akun baru atau login dengan akun demo.

### 8. Build untuk produksi (opsional)

```bash
npm run build
npm start
```

Database harus sudah aktif sebelum `npm start` dijalankan.

### Troubleshooting lokal

| Masalah | Solusi |
|---|---|
| `EPERM ... query_engine-windows.dll.node` saat build | Hentikan dulu proses `npm run dev`/Node lain yang memakai folder project, lalu ulangi `npm run build`. |
| Port 3000 sudah dipakai | Hentikan aplikasi lain di port tersebut, atau jalankan `npm run dev:next -- -p 3001` (sesuaikan `AUTH_URL`). |
| Install script diblokir npm | `npm install-scripts approve --all && npm rebuild` |
| Database gagal dibuat | Pastikan port 5433 bebas dan folder project punya izin tulis; hapus folder data embedded jika ada lalu ulangi `npm run db:migrate`. |
| Login gagal setelah ganti `.env` | Hentikan lalu jalankan ulang `npm run dev` agar variabel environment terbaca. |

## Menggunakan Supabase (PostgreSQL)

Aplikasi ini memakai **Prisma** untuk mengakses PostgreSQL, bukan Supabase Data API. Jadi yang dibutuhkan hanyalah **connection string PostgreSQL** dari Supabase — paket `@supabase/supabase-js` / `@supabase/ssr` **tidak diperlukan** selama autentikasi tetap memakai NextAuth.

1. Buka Supabase Dashboard → **Project Settings** → **Database** → **Connection string** → tab **URI**.
2. Salin URI tersebut, ganti `[YOUR-PASSWORD]` dengan password database project Anda, lalu isi ke `.env`:

```env
DATABASE_URL="postgresql://postgres:PASSWORD@db.ynnnvxsymgyzggxevqyc.supabase.co:5432/postgres?sslmode=require"
```

3. Terapkan skema dan (opsional) akun demo:

```bash
npm run db:migrate
npm run db:seed
npm run dev
```

`npm run dev` otomatis mendeteksi bahwa `DATABASE_URL` menunjuk host non-lokal, sehingga **tidak** menyalakan PostgreSQL embedded. Jika memakai connection pooler Supabase (port `6543`), gunakan **Session pooler** atau tambahkan `?pgbouncer=true`; untuk aplikasi ini koneksi langsung port `5432` paling sederhana.

> Jangan memakai `service_role` key di aplikasi. `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` bersifat publik dan hanya relevan bila nanti memakai Supabase Auth/Storage.

### PostgreSQL eksternal selain Supabase

Prinsipnya sama: ubah `DATABASE_URL` di `.env`, jalankan `npx prisma migrate deploy`, lalu `npm run dev`. Aplikasi tidak menyalakan database lokal bila host bukan `localhost`/`127.0.0.1`.

## Script

| Script | Fungsi |
|---|---|
| `npm run dev` | Jalankan PostgreSQL lokal (bila DATABASE_URL lokal) + Next.js |
| `npm run dev:next` | Jalankan Next.js saja |
| `npm run build` | Generate Prisma Client + build produksi |
| `npm start` | Jalankan hasil build (PostgreSQL harus sudah aktif) |
| `npm run db:migrate` | Terapkan migrasi (menyalakan DB lokal sementara) |
| `npm run db:seed` | Buat akun demo |
| `npm run db:studio` | Prisma Studio |
| `npx tsx scripts/sample-generate.ts` | Buat file Excel contoh di `docs/sample-output.xlsx` |

## Struktur Penting

```
src/
├─ app/
│  ├─ (auth)/login, (auth)/register
│  ├─ dashboard/
│  │  ├─ page.tsx                 # daftar timesheet
│  │  ├─ profile/                 # profil pengguna
│  │  ├─ templates/               # preferensi template default
│  │  ├─ how-to-use/              # panduan pengguna in-app
│  │  └─ timesheets/[id]/         # editor entri harian
│  └─ api/
│     ├─ register/
│     ├─ profile/
│     ├─ auth/[...nextauth]/
│     ├─ timesheets/[id]/generate/
│     ├─ timesheets/[id]/generate-surat/
│     └─ timesheets/[id]/parse-digihc/
├─ components/timesheet-editor.tsx
└─ lib/
   ├─ excel/generate.ts           # pengisian template Excel
   ├─ excel/filename.ts           # penamaan file
   ├─ docx/surat.ts               # pengisian template Surat Pernyataan
   ├─ docx/filename.ts            # penamaan file surat
   ├─ digihc.ts                   # parser PDF laporan DigiHC
   ├─ dates.ts
   └─ validation.ts
docs/template/sdd.xlsx
docs/template/surat-pernyataan.docx
prisma/schema.prisma
scripts/                          # embedded PostgreSQL & dev runner
```

## Auto-Hapus Timesheet (Vercel Cron)

Setiap **tanggal 10 pukul 00.00 WIB**, **semua timesheet sebelum bulan berjalan** dihapus otomatis untuk seluruh user. Contoh: pada 10 Desember 2026, timesheet **Januari–November 2026** (dan semua tahun sebelumnya) dihapus. Timesheet bulan Desember 2026 tetap disimpan.

- Endpoint: `src/app/api/cron/cleanup-timesheets/route.ts`
- Jadwal: `vercel.json` → `0 17 9 * *` (UTC), artinya 00.00 WIB tanggal 10.
- Logika bulan berjalan: `src/lib/timesheet-cleanup.ts` (zona waktu `Asia/Jakarta`).
- Entri harian ikut terhapus karena relasi `onDelete: Cascade`.
- Cadangan lama (`TimesheetArchive`) yang periodenya sudah lewat ikut dibersihkan.

### Pemulihan Timesheet Bulan Berjalan

Saat pengguna menghapus timesheet **periode bulan berjalan**, data dicadangkan lebih dulu ke tabel `TimesheetArchive` (seluruh entri disimpan sebagai JSON). Cadangan tersebut muncul di dashboard pada panel **Data terhapus bulan ini** dan bisa dipulihkan kapan saja selama masih bulan berjalan.

- Hapus timesheet periode lama → langsung permanen, tanpa cadangan.
- Pulihkan → timesheet dan seluruh entri dibuat ulang, cadangan dihapus.
- Pemulihan ditolak (409) jika timesheet periode tersebut sudah ada.
- Cadangan otomatis dibersihkan oleh cron setelah bulan berjalan lewat.
- Kode: `src/lib/timesheet-archive.ts`, API `src/app/api/timesheet-archives/[id]/route.ts`.

Tambahkan environment variable berikut di **Vercel** (Project → Settings → Environment Variables):

```env
CRON_SECRET="string-acak-minimal-16-karakter"
```

Vercel Cron otomatis mengirim header `Authorization: Bearer <CRON_SECRET>`. Untuk menguji tanpa menghapus data:

```bash
curl -H "Authorization: Bearer $CRON_SECRET" \
  "https://timesheet-bni.vercel.app/api/cron/cleanup-timesheets?dryRun=1"
```

Respons `dryRun` menampilkan periode, jumlah timesheet yang akan dihapus (`count`), dan jumlah cadangan lama (`archives`).

## Template Excel

Template master ada di `docs/template/sdd.xlsx` (layout mengikuti contoh timesheet resmi, datanya sudah dibersihkan). Untuk mengganti format, timpa file tersebut dengan template baru yang struktur selnya sama, lalu sesuaikan `src/lib/excel/generate.ts` bila posisi sel berubah.

Script `node scripts/build-template.cjs` dapat dipakai untuk membuat ulang template bersih dari file contoh di `Example-document/` (folder ini tidak ikut di-commit karena berisi data pribadi).

## Template Surat Pernyataan Kehadiran

Template master ada di `docs/template/surat-pernyataan.docx` (sudah dibersihkan dari data pribadi, memakai placeholder transparan untuk tanda tangan). Generate surat mengambil data dari entri timesheet pada periode terkait.

Untuk membuat ulang template dari file contoh:

```bash
node scripts/build-surat-template.cjs
```

Script tersebut menyalin gaya/stylesheet dari file contoh, mengganti isi dokumen dengan placeholder, dan menghapus nama serta gambar tanda tangan pribadi. Folder `Example-document/` tidak ikut di-commit.

## Data Hari Libur

Hari libur nasional dan cuti bersama disimpan di `src/lib/holidays.ts` (data 2025–2027, mengikuti SKB 3 Menteri). Setiap awal tahun, tambahkan data tahun baru di file tersebut agar deteksi tetap berjalan.

## Catatan Implementasi

- Total jam (`E`) dan rekap (`COUNTIF`) ditulis sebagai formula **dengan nilai cache**, dan `fullCalcOnLoad` diaktifkan. LibreOffice tidak wajib ada.
- Bulan 31 hari: satu baris data disisipkan sebelum baris rekap; bulan 28/29 hari: baris berlebih dihapus. Merge, gaya sel, dan posisi gambar tanda tangan ikut disesuaikan.
- Baris weekend tanpa kegiatan otomatis diberi label `Sabtu`/`Minggu` (konsisten untuk seluruh bulan).
- Formula rekap memakai kolom status yang benar: F=Hadir, G=Cuti, H=Izin, I=Sakit, J=Lembur.
