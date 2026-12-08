# PRD — Timesheet Generator

| Field | Value |
|---|---|
| Nama Produk | Timesheet App |
| Versi Dokumen | 1.0 |
| Status | Draft |
| Tanggal | 4 Desember 2026 |
| Referensi Contoh | `D:\Timesheet\November 2026\Timesheet_Nov_2026_ SDD_Hadi-Prasetyo.xlsx` |

---

## 1. Ringkasan Produk

Timesheet App adalah aplikasi web multi-user untuk mencatat aktivitas kerja harian dan **menghasilkan file Excel timesheet** secara otomatis dalam format yang sudah ditetapkan perusahaan. Pengguna cukup mengisi data harian (jam masuk/pulang, status kehadiran, project, dan kegiatan), lalu mengunduh file `.xlsx` yang rapi, siap cetak, dan sudah terisi rekap kehadiran.

File Excel dihasilkan dengan pendekatan **template-based**: file contoh dijadikan master template, sel-selnya diisi secara terprogram, sehingga layout, logo, tanda tangan, merged cell, dan pengaturan cetak tetap identik dengan format resmi.

---

## 2. Latar Belakang & Masalah

Saat ini timesheet dibuat manual di Excel:

- Data harian harus diketik ulang setiap bulan.
- Format (merged cell, border, tanggal, jam, rekap) rawan berubah/rusak saat copy-paste.
- Rekap kehadiran masih dihitung dengan rumus yang sebagian salah (lihat bagian 10).
- Nama file dan nama sheet sering tidak konsisten dengan periode.
- Pembuatan file per orang memakan waktu dan sulit dilacak.

---

## 3. Tujuan & Non-Tujuan

### 3.1 Tujuan

1. Menyediakan form input harian yang cepat dan tervalidasi.
2. Menghasilkan file Excel dengan format **persis** seperti template resmi.
3. Menghitung total jam kerja dan rekap status secara otomatis dan benar.
4. Mendukung banyak pengguna dengan data yang terisolasi per akun.
5. Menstandarkan penamaan file dan nama sheet sesuai periode.

### 3.2 Non-Tujuan (di luar cakupan MVP)

- Approval workflow berjenjang / dashboard admin.
- Integrasi mesin absensi (fingerprint) atau HRIS.
- Generate `Surat Pernyataan Kehadiran` (PDF/DOCX) — dapat menjadi fase berikutnya.
- Aplikasi mobile native.
- Perhitungan payroll/gaji.

---

## 4. Pengguna & Peran

Aplikasi ini **multi-user tanpa admin**. Setiap pengguna memiliki peran yang sama dan hanya dapat mengakses datanya sendiri.

| Peran | Hak Akses |
|---|---|
| User | Registrasi/login, mengelola profil, membuat & mengubah timesheet miliknya, generate & unduh Excel |

Aturan isolasi data:

- Semua query timesheet difilter berdasarkan `userId` dari sesi login.
- User tidak dapat membuka, mengubah, atau mengunduh timesheet milik user lain (diverifikasi di server, bukan hanya UI).

---

## 5. Alur Utama

1. **Registrasi / Login** — email + password.
2. **Profil** — isi Nama, NPP BNI, Divisi, Departemen, Kelompok (dipakai di header Excel).
3. **Buat Timesheet** — pilih Periode (bulan & tahun) dan Template yang digunakan (mis. `SDD`).
4. **Isi Entri Harian** — daftar tanggal pada periode tersebut ditampilkan otomatis; user mengisi jam, status, project, project code, AIP fitur, dan kegiatan.
5. **Preview** — ringkasan total jam, jumlah hadir/cuti/izin/sakit/lembur, cek validasi.
6. **Generate** — sistem mengisi template Excel dan mengembalikan file untuk diunduh.
7. **Unduh** — file dengan nama `Timesheet_{MMM}_{YYYY}_ {Template}_{NamaUser}.xlsx`.

---

## 6. Cakupan Fitur

### 6.1 MVP

| ID | Fitur | Prioritas |
|---|---|---|
| F-01 | Registrasi, login, logout, sesi aman | Must |
| F-02 | Kelola profil (Nama, NPP, Divisi, Departemen, Kelompok) | Must |
| F-03 | CRUD Timesheet per periode (unik per user+bulan+tahun) | Must |
| F-04 | Grid entri harian otomatis 28–31 baris sesuai bulan | Must |
| F-05 | Auto-hitung Total Jam Kerja (`jam pulang − jam masuk`) | Must |
| F-06 | Validasi input (lihat 8.4) | Must |
| F-07 | Rekap otomatis status H/C/I/S/L | Must |
| F-08 | Generate Excel dari template + unduh | Must |
| F-09 | Nama file & nama sheet otomatis | Must |
| F-10 | Preview data sebelum generate | Should |
| F-11 | Simpan draf & edit kembali | Should |
| F-12 | Duplikasi timesheet bulan sebelumnya | Could |

### 6.2 Di Luar Cakupan

- F-13 Approval atasan, komentar, notifikasi email.
- F-14 Role admin / manajemen user.
- F-15 Ekspor PDF langsung (dapat memakai hasil Excel → PDF).
- F-16 Multi-template (hanya satu template resmi).

---

## 7. Input Data Harian

Setiap baris tanggal memiliki field berikut:

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| Tanggal | date | ya | Otomatis terisi dari periode; tidak boleh diubah |
| Jam Masuk | time | kondisional | Wajib jika status `H` atau `L` |
| Jam Pulang | time | kondisional | Harus > Jam Masuk |
| Total Jam Kerja | computed | — | `Jam Pulang − Jam Masuk`; read-only |
| Status Kehadiran | enum | ya (hari kerja) | `H` Hadir, `C` Cuti, `I` Izin, `S` Sakit, `L` Lembur |
| Project | text | tidak | Teks bebas |
| Project Code | text | tidak | Teks bebas |
| AIP Fitur | text | tidak | Teks bebas |
| Kegiatan | textarea | tidak | Deskripsi pekerjaan; mendukung teks panjang |

### 7.1 Data Header Timesheet

| Field | Sumber |
|---|---|
| NAMA | Profil user |
| NPP BNI | Profil user |
| DIVISI | Profil user |
| DEPARTEMEN | Profil user |
| KELOMPOK | Profil user |
| PERIODE | Dari bulan & tahun timesheet (format `November 2026`) |
| Template | Pilihan per timesheet (menentukan format Excel dan nama file) |

---

## 8. Aturan Bisnis

### 8.1 Periode & Tanggal

- Satu timesheet = satu bulan. Kombinasi `userId + bulan + tahun` harus unik.
- Jumlah baris data = jumlah hari dalam bulan (28, 29, 30, atau 31).
- Nama sheet Excel = nama bulan dalam huruf kapital (contoh: `NOVEMBER`). Ini memperbaiki file contoh yang masih bernama `JUNI`.

### 8.2 Hari Kerja & Weekend

- Weekend (Sabtu/Minggu) tetap ditampilkan.
- Default status weekend kosong. Jika user mengisi kegiatan/lembur, status dapat diisi.
- Untuk konsistensi, baris weekend diberi penanda `Sabtu` / `Minggu` pada kolom Kegiatan **hanya jika** tidak ada kegiatan lain. (Menyesuaikan file contoh, namun dibuat konsisten untuk semua weekend.)
- Hari libur nasional: untuk MVP tidak ada kalender libur otomatis; user dapat menandai manual sebagai `C`/`I` atau mengosongkan.

### 8.3 Perhitungan Jam

- `Total Jam Kerja = Jam Pulang − Jam Masuk`, dalam format `h:mm`.
- Jika `Jam Pulang < Jam Masuk` (shift melewati tengah malam), jam pulang dianggap hari berikutnya (`+24 jam`).
- Jam lembur **tidak** dipotong otomatis; total tetap selisih masuk–pulang. Jika kelak perlu memisahkan lembur, tambahkan field terpisah di fase berikutnya.
- Format sel jam: `h:mm`; format tanggal: `d-mmm-yy`.

### 8.4 Validasi

| Aturan | Pesan |
|---|---|
| Jam pulang harus > jam masuk | "Jam pulang harus setelah jam masuk." |
| Status `C/I/S` tidak boleh punya jam kerja | "Status Cuti/Izin/Sakit tidak memerlukan jam masuk/pulang." |
| Status `H/L` wajib punya jam masuk & pulang | "Jam masuk dan pulang wajib untuk status Hadir/Lembur." |
| Satu tanggal hanya satu entri | Dicegah oleh unique constraint |
| Kegiatan maksimal 500 karakter | "Kegiatan terlalu panjang." |
| Periode tidak boleh di masa depan lebih dari 1 bulan | "Periode tidak valid." |

### 8.5 Timezone

Semua tanggal dan jam diproses sebagai waktu lokal **Asia/Jakarta (WIB)**. Database menyimpan `date` dan `time` tanpa konversi zona waktu agar tidak bergeser.

---

## 9. Spesifikasi Template Excel

Template master: salinan file `Timesheet_Nov_2026_ SDD_Hadi-Prasetyo.xlsx`, disimpan di `docs/template/Timesheet_Template.xlsx` (tanpa data contoh).

### 9.1 Properti Dokumen

| Properti | Nilai |
|---|---|
| Ukuran kertas | A4 |
| Orientasi | Landscape |
| Skala | 70% (`fitToPage`) |
| Margin | kiri/kanan 0.7", atas/bawah 0.75" |
| Format tanggal | `d-mmm-yy` |
| Format jam | `h:mm` |
| Logo | Gambar di `A1` (anchor dari kolom 0, baris 1) |
| TTD | Gambar di blok tanda tangan (baris 45–49, kolom D–F) |

### 9.2 Pemetaan Sel

**Header identitas (baris 2–7)**

| Baris | Label (merged A:B) | Nilai (sel F) |
|---|---|---|
| 1 | `ABSENSI MANUAL` (judul) | — |
| 2 | `NAMA` | Profil. Nama |
| 3 | `NPP BNI` | Profil. NPP |
| 4 | `DIVISI` | Profil. Divisi |
| 5 | `DEPARTEMEN` | Profil. Departemen |
| 6 | `KELOMPOK` | Profil. Kelompok |
| 7 | `PERIODE ` | `{Bulan} {Tahun}` |

**Legenda (baris 9):** `H : Hadir`, `C = Cuti`, `I=Izin`, `S = Sakit`, `L = Lembur` di `F9:J9`.

**Header tabel (baris 10–11)**

| Kolom | Sel | Label | Merge |
|---|---|---|---|
| A | A10 | No | A10:A11 |
| B | B10 | Tanggal | B10:B11 |
| C | C10 | Jam Masuk | C10:C11 |
| D | D10 | Jam Pulang | D10:D11 |
| E | E10 | Total Jam Kerja | E10:E11 |
| F | F10 | Status Kehadiran | F10:J10 |
| F | F11 | Hadir | — |
| G | G11 | Cuti | — |
| H | H11 | Izin | — |
| I | I11 | Sakit | — |
| J | J11 | Lembur | — |
| K | K10 | Project | K10:K11 |
| L | L10 | Project Code | L10:L11 |
| M | M10 | AIP Fitur | M10:M11 |
| N | N10 | Kegiatan | N10:Q11 |

> Catatan: pada file contoh, kolom `K` berisi `Project` dan kolom `G–J` adalah sub-kolom status. Pastikan mapping ini diikuti.

**Baris data (12 s.d. `11 + jumlahHari`)**

| Kolom | Isi |
|---|---|
| A | Nomor urut 1..N |
| B | Tanggal (serial date) |
| C | Jam masuk |
| D | Jam pulang |
| E | Formula `=D{row}-C{row}` |
| F–J | Tanda `H`/`C`/`I`/`S`/`L` pada kolom status yang sesuai |
| K | Project |
| L | Project Code |
| M | AIP Fitur |
| N (merge N:Q) | Kegiatan |

**Baris rekap (tepat setelah baris data terakhir, contoh baris 42)**

| Sel | Isi |
|---|---|
| E | `Jumlah` |
| F | `=COUNTIF(F12:F{akhir},"H")` |
| G | `=COUNTIF(G12:G{akhir},"C")` |
| H | `=COUNTIF(H12:H{akhir},"I")` |
| I | `=COUNTIF(I12:I{akhir},"S")` |
| J | `=COUNTIF(J12:J{akhir},"L")` |

**Blok tanda tangan (3 baris setelah rekap + 2 baris kosong)**

| Area | Isi |
|---|---|
| `C45:G45` | `Pemohon` |
| `H45:K45` | `Diperiksa,` |
| `L45:M45` | `Disetujui,` |
| `C46:G50` | Area TTD Pemohon + `C51` nama user |
| `H46:K50` | Area TTD Pemeriksa + `H51` nama pemeriksa (dari profil/atasan, default tetap) |
| `L46:M50` | Area TTD Penyetuju + `L51` nama penyetuju |
| `N45:P45` | Area tanggal (opsional) |

**Nama pemeriksa & penyetuju:** untuk MVP diambil dari konfigurasi aplikasi (env/default), bukan input user, karena belum ada alur approval.

### 9.3 Strategi Generate

1. Muat `Timesheet_Template.xlsx` ke memori (ExcelJS).
2. Ganti nama sheet menjadi nama bulan.
3. Isi header identitas, tanggal, jam, status, project, kegiatan.
4. Tulis formula `E` dan rekap.
5. Simpan buffer.
6. **Recalculate** formula dengan LibreOffice headless (`--convert-to xlsx`) agar nilai cache formula benar saat file dibuka di viewer yang tidak menghitung ulang.
7. Kirim buffer sebagai unduhan.

### 9.4 Penamaan File

```
Timesheet_{MMM}_{YYYY}_ {Template}_{NamaUser}.xlsx
```

- `MMM` = 3 huruf bulan bahasa Inggris (`Jan`, `Feb`, …, `Nov`, `Dec`).
- `YYYY` = tahun 4 digit.
- `Template` = nama template yang dipilih (mis. `SDD`).
- Terdapat **satu spasi** setelah `_{YYYY}_` sebelum `Template` (mengikuti file contoh).
- Spasi pada komponen diganti `-`, karakter ilegal `\ / : * ? " < > |` dibersihkan.
- Contoh: `Timesheet_Nov_2026_ SDD_Hadi-Prasetyo.xlsx`.

---

## 10. Perbaikan Dibanding File Contoh

| No | Masalah pada contoh | Perbaikan di aplikasi |
|---|---|---|
| 1 | Sheet bernama `JUNI` pada periode November | Nama sheet otomatis = bulan periode |
| 2 | Rekap Cuti memakai `COUNTIF(H12:H41,"C")` (kolom salah) | Rekap memakai kolom status yang benar (F=H, G=C, H=I, I=S, J=L) |
| 3 | Rekap Izin memakai `COUNTIF(H...)` | Diperbaiki ke kolom `H` untuk Izin, `G` untuk Cuti |
| 4 | Label `Sabtu`/`Minggu` hanya di sebagian weekend | Aturan konsisten untuk semua weekend |
| 5 | Baris berisi jam tetapi status kosong | Validasi memaksa status terisi jika jam diisi |
| 6 | Rentang rumus hard-coded ke baris 41 | Rentang menyesuaikan jumlah hari bulan berjalan |

---

## 11. Arsitektur Teknis

### 11.1 Stack

- **Framework:** Next.js (App Router) + TypeScript
- **UI:** Tailwind CSS + komponen form/tabel
- **Database:** PostgreSQL
- **ORM:** Prisma
- **Auth:** Auth.js (NextAuth) credentials + session
- **Excel:** ExcelJS (template-based)
- **Recalculate:** LibreOffice headless (`soffice`) di server/worker
- **Storage:** file tidak disimpan permanen; generate on-demand dan langsung diunduh (opsional simpan cache di object storage pada fase berikutnya)

### 11.2 Struktur Folder

```
timesheet/
├─ prisma/
│  └─ schema.prisma
├─ src/
│  ├─ app/
│  │  ├─ (auth)/login/
│  │  ├─ (auth)/register/
│  │  ├─ dashboard/
│  │  ├─ timesheets/
│  │  │  ├─ page.tsx
│  │  │  └─ [id]/page.tsx
│  │  └─ api/
│  │     ├─ auth/[...nextauth]/route.ts
│  │     ├─ timesheets/route.ts
│  │     ├─ timesheets/[id]/route.ts
│  │     └─ timesheets/[id]/generate/route.ts
│  ├─ components/
│  ├─ lib/
│  │  ├─ auth.ts
│  │  ├─ prisma.ts
│  │  ├─ validation.ts
│  │  └─ excel/
│  │     ├─ generate.ts
│  │     └─ filename.ts
│  └─ types/
├─ docs/
│  ├─ template/Timesheet_Template.xlsx
│  └─ PRD.md
├─ public/
├─ .env.example
└─ package.json
```

### 11.3 Environment Variables

```
DATABASE_URL=postgresql://...
AUTH_SECRET=...
AUTH_URL=http://localhost:3000
SOFFICE_PATH=soffice
```

Nama pemeriksa, penyetuju, dan tanda tangan diatur per pengguna melalui menu **Profil** (bukan environment variable).

---

## 12. Model Data (Prisma)

```prisma
model User {
  id           String      @id @default(cuid())
  email        String      @unique
  passwordHash String
  name         String
  npp          String?
  divisi       String?
  departemen   String?
  kelompok     String?
  createdAt    DateTime    @default(now())
  updatedAt    DateTime    @updatedAt
  timesheets   Timesheet[]
}

model Timesheet {
  id         String           @id @default(cuid())
  userId     String
  month      Int              // 1-12
  year       Int
  code       String           // teks bebas, mis. "SDD"
  status     String           @default("DRAFT") // tidak dipakai (fitur Final/Draft dihapus)
  createdAt  DateTime         @default(now())
  updatedAt  DateTime         @updatedAt
  user       User             @relation(fields: [userId], references: [id])
  entries    TimesheetEntry[]

  @@unique([userId, month, year])
  @@index([userId])
}

model TimesheetEntry {
  id           String    @id @default(cuid())
  timesheetId  String
  date         DateTime  @db.Date
  checkIn      String?   // "08:00"
  checkOut     String?   // "17:00"
  status       String?   // H | C | I | S | L
  project      String?
  projectCode  String?
  aipFitur     String?
  activity     String?
  timesheet    Timesheet @relation(fields: [timesheetId], references: [id], onDelete: Cascade)

  @@unique([timesheetId, date])
  @@index([timesheetId])
}
```

---

## 13. API

| Method | Endpoint | Fungsi |
|---|---|---|
| POST | `/api/auth/register` | Registrasi user |
| POST | `/api/auth/[...nextauth]` | Login/logout |
| GET | `/api/profile` | Ambil profil |
| PATCH | `/api/profile` | Update profil |
| GET | `/api/timesheets` | Daftar timesheet milik user |
| POST | `/api/timesheets` | Buat timesheet (periode + template) |
| GET | `/api/timesheets/:id` | Detail + entri |
| PATCH | `/api/timesheets/:id` | Update header/entri (bulk upsert) |
| DELETE | `/api/timesheets/:id` | Hapus drafts |
| POST | `/api/timesheets/:id/generate` | Generate & unduh `.xlsx` |

Semua endpoint memverifikasi `session.user.id === resource.userId`.

---

## 14. Non-Fungsional

| Aspek | Target |
|---|---|
| Performa generate | < 5 detik untuk 31 baris |
| Ukuran file | < 1 MB |
| Keamanan | Password di-hash (bcrypt/argon2); session HttpOnly; validasi server-side; rate limit login |
| Isolasi data | Setiap query difilter `userId` |
| Kompatibilitas Excel | Microsoft Excel 2016+, LibreOffice Calc, Google Sheets |
| Aksesibilitas | Form dapat dioperasikan keyboard; label jelas |
| Bahasa UI | Indonesia |
| Logging | Error generate dicatat tanpa menyimpan data pribadi |

---

## 15. Acceptance Criteria

1. User dapat registrasi, login, dan logout.
2. User hanya melihat timesheet miliknya; akses ke ID milik user lain menghasilkan 404/403.
3. Membuat timesheet November 2026 menampilkan 30 baris tanggal 1–30.
4. Mengisi `08:00`–`17:00` menghasilkan Total Jam Kerja `9:00`.
5. Status `H` tersimpan di kolom F, `C` di G, `I` di H, `S` di I, `L` di J.
6. Rekap menghasilkan jumlah yang benar untuk masing-masing status.
7. File terunduh bernama `Timesheet_Nov_2026_ SDD_{Nama}.xlsx`.
8. Nama sheet pada file hasil = `NOVEMBER`.
9. Header Excel berisi Nama, NPP, Divisi, Departemen, Kelompok, Periode dari data yang benar.
10. Layout, logo, merged cell, dan pengaturan cetak (A4 landscape, skala 70%) sama dengan template.
11. Formula total jam dan rekap memiliki nilai cache yang benar saat dibuka.
12. Validasi menolak jam pulang ≤ jam masuk dan status tanpa jam yang sesuai.
13. Nama file membersihkan karakter ilegal dan spasi berlebih.
14. Generate ulang dengan data yang diedit menghasilkan file terbaru.

---

## 16. Roadmap

| Fase | Isi |
|---|---|
| Fase 1 (MVP) | Auth, profil, CRUD timesheet, grid harian, validasi, generate Excel, unduh |
| Fase 2 | Preview in-app, duplikasi bulan sebelumnya, penyimpanan riwayat file |
| Fase 3 | Ekspor PDF, kalender hari libur, template kedua, approval opsional |

---

## 17. Open Questions

1. Apakah `NPP BNI` wajib diisi saat registrasi atau boleh dilengkapi belakangan?
2. Apakah nama pemeriksa/penyetuju harus bisa dikonfigurasi per user (bukan global)?
3. Apakah file hasil perlu disimpan di server (riwayat unduhan) atau cukup on-demand?
4. Apakah perlu dukungan tanda tangan digital (upload gambar TTD) atau tetap gambar statis dari template?
5. Apakah periode mendatang boleh dibuat sebagai draft?
6. Apakah jam lembur perlu field terpisah (bukan sekadar status `L`)?

---

## 18. Lampiran — Contoh Data

Contoh entri (mengacu file referensi):

| Tanggal | Masuk | Pulang | Total | Status | Project | Kegiatan |
|---|---|---|---|---|---|---|
| 26-Nov-26 | 11:20 | 17:14 | 5:54 | H | — | Onboarding BNI Team ITG2 |
| 27-Nov-26 | 07:57 | 17:16 | 9:19 | H | — | Reading Document 1.1_ITG2_Overview_v4 |
| 30-Nov-26 | 07:32 | 17:13 | 9:41 | H | — | Reading Document DAC Global Nostro 23102026 |

Contoh nama file:

```
Timesheet_Nov_2026_ SDD_Hadi-Prasetyo.xlsx
```
