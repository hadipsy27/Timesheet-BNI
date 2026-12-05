# Timesheet App

Aplikasi web multi-user untuk mencatat aktivitas kerja harian dan menghasilkan file Excel timesheet secara otomatis, mengikuti format resmi `Timesheet_{MMM}_{YYYY}_ {Template}_{Nama}.xlsx`.

## Fitur

- Registrasi, login, dan sesi aman (Auth.js / NextAuth).
- Profil pengguna (Nama, NPP BNI, Divisi, Departemen, Kelompok) untuk header Excel.
- Timesheet per periode (bulan + tahun), unik per pengguna.
- Grid entri harian otomatis sesuai jumlah hari (28–31).
- Auto-hitung total jam kerja dan rekap status H/C/I/S/L.
- **Impor PDF DigiHC**: unggah laporan kehadiran DigiHC untuk mengisi otomatis jam masuk, jam pulang, dan status kehadiran (dengan pratinjau sebelum diterapkan).
- Validasi status dan jam kerja.
- Generate Excel **template-based**: layout, logo, tanda tangan, merged cell, dan pengaturan cetak (A4 landscape, skala 55%, fit 1 halaman lebar) mengikuti template resmi.
- Nama file dan nama sheet otomatis mengikuti periode.
- Data terisolasi per pengguna (tanpa admin).

## Teknologi

| Bagian | Teknologi |
|---|---|
| Framework | Next.js 15 (App Router) + TypeScript |
| UI | Tailwind CSS |
| Database | PostgreSQL (lokal embedded atau Supabase) |
| ORM | Prisma |
| Auth | Auth.js (NextAuth v5, credentials + JWT) |
| Excel | ExcelJS (template-based) |
| PDF | pdf-parse (impor laporan DigiHC) |
| Database lokal | `embedded-postgres` (tanpa perlu install PostgreSQL) |

## Menjalankan

Prasyarat: **Node.js 20+** dan npm.

```bash
npm install
copy .env.example .env   # PowerShell/Windows (Linux/macOS: cp .env.example .env)
npm run db:migrate       # membuat database lokal + menerapkan migrasi
npm run dev              # menjalankan PostgreSQL lokal + Next.js
```

Buka <http://localhost:3000>, lalu daftar akun baru.

Opsional, buat akun demo:

```bash
npm run db:seed
# Email: hadi@example.com
# Password: password123
```

> Jika npm memblokir install script (npm 11+), jalankan:
> `npm install-scripts approve --all && npm rebuild`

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
│  │  └─ timesheets/[id]/         # editor entri harian
│  └─ api/
│     ├─ register/
│     ├─ profile/
│     ├─ auth/[...nextauth]/
│     ├─ timesheets/[id]/generate/
│     └─ timesheets/[id]/parse-digihc/
├─ components/timesheet-editor.tsx
└─ lib/
   ├─ excel/generate.ts           # pengisian template Excel
   ├─ excel/filename.ts           # penamaan file
   ├─ digihc.ts                   # parser PDF laporan DigiHC
   ├─ dates.ts
   └─ validation.ts
docs/template/sdd.xlsx
prisma/schema.prisma
scripts/                          # embedded PostgreSQL & dev runner
```

## Template Excel

Template master ada di `docs/template/sdd.xlsx` (layout mengikuti contoh timesheet resmi, datanya sudah dibersihkan). Untuk mengganti format, timpa file tersebut dengan template baru yang struktur selnya sama, lalu sesuaikan `src/lib/excel/generate.ts` bila posisi sel berubah.

Script `node scripts/build-template.cjs` dapat dipakai untuk membuat ulang template bersih dari file contoh di `Example-document/` (folder ini tidak ikut di-commit karena berisi data pribadi).

## Catatan Implementasi

- Total jam (`E`) dan rekap (`COUNTIF`) ditulis sebagai formula **dengan nilai cache**, dan `fullCalcOnLoad` diaktifkan. LibreOffice tidak wajib ada.
- Bulan 31 hari: satu baris data disisipkan sebelum baris rekap; bulan 28/29 hari: baris berlebih dihapus. Merge, gaya sel, dan posisi gambar tanda tangan ikut disesuaikan.
- Baris weekend tanpa kegiatan otomatis diberi label `Sabtu`/`Minggu` (konsisten untuk seluruh bulan).
- Formula rekap memakai kolom status yang benar: F=Hadir, G=Cuti, H=Izin, I=Sakit, J=Lembur.
