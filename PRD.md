# PRD — Timesheet Generator (BNI)

| Field | Value |
|---|---|
| Nama Produk | Timesheet App |
| Versi Dokumen | 2.0 (as-built) |
| Status | Selaras dengan implementasi |
| Tanggal | 13 Desember 2026 |
| Repositori | `D:\AI\Sumopod\Timesheet-BNI` |
| GitHub | https://github.com/hadipsy27/Timesheet-BNI |
| Live | https://timesheet-bni.vercel.app |
| Referensi Contoh | `Example-document/` (lokal, tidak di-commit) |

> Dokumen ini menggantikan **PRD v1.0 (4 Desember 2026)**. Banyak keputusan berubah
> selama implementasi (kolom Excel, validasi, generator Surat, arsip, cron).
> Daftar deviasi terhadap v1.0 ada di [bagian 22](#22-catatan-deviasi-terhadap-prd-v10).

Dokumen terkait:

- `README.md` — instalasi, deployment, Supabase, cron, dan troubleshooting.
- `docs/optimization-roadmap.md` — backlog performa (auto-save, record kosong).
- `chat-log-timesheet-bni.md` — snapshot sesi 8 Desember 2026 (historis, bukan acuan
  implementasi terbaru).

---

## 1. Ringkasan Produk

Timesheet App adalah aplikasi web **multi-user tanpa admin** untuk mencatat aktivitas
kerja harian dan **menghasilkan file Excel timesheet** secara otomatis dalam format
resmi perusahaan. Pengguna mengisi data harian (jam masuk/pulang, status kehadiran,
project, AIP fitur, aplikasi terdampak, kegiatan), lalu mengunduh file `.xlsx` yang
rapi, siap cetak, dan sudah terisi rekap kehadiran.

Selain Excel, aplikasi dapat menghasilkan **Surat Pernyataan Kehadiran** (`.docx`) dari
data timesheet yang sama, mengimpor laporan kehadiran **DigiHC** (PDF), menandai
**hari libur nasional/cuti bersama**, serta menyediakan **arsip pemulihan** timesheet
bulan berjalan.

File Excel dihasilkan dengan pendekatan **template-based**: file resmi dijadikan master
template, sel-selnya diisi secara terprogram, sehingga layout, logo, tanda tangan,
merged cell, dan pengaturan cetak tetap identik dengan format resmi.

---

## 2. Latar Belakang & Masalah

Sebelumnya timesheet dibuat manual di Excel:

- Data harian harus diketik ulang setiap bulan.
- Jam kehadiran harus disalin manual dari laporan DigiHC.
- Format (merged cell, border, tanggal, jam, rekap) rawan berubah/rusak saat copy-paste.
- Rekap kehadiran memakai rumus yang sebagian salah (lihat [bagian 13](#13-perbaikan-dibanding-file-contoh)).
- Nama file dan nama sheet sering tidak konsisten dengan periode.
- Penandaan Sabtu/Minggu/hari libur tidak konsisten.
- Pembuatan file per orang memakan waktu dan sulit dilacak.
- Surat Pernyataan Kehadiran harus dibuat ulang secara manual.

---

## 3. Tujuan & Non-Tujuan

### 3.1 Tujuan

1. Menyediakan form input harian yang cepat, tervalidasi, dan tidak memblokir pekerjaan.
2. Menghasilkan file Excel dengan format **persis** seperti template resmi.
3. Menghitung total jam kerja dan rekap status secara otomatis dan benar.
4. Mendukung banyak pengguna dengan data yang terisolasi per akun.
5. Menstandarkan penamaan file dan nama sheet sesuai periode.
6. Mengotomatiskan impor kehadiran dari DigiHC dan pembuatan Surat Pernyataan Kehadiran.
7. Menjaga data tetap aman saat diedit dari beberapa tab/perangkat (optimistic concurrency).
8. Menyediakan pemulihan untuk timesheet bulan berjalan yang terhapus.

### 3.2 Non-Tujuan (di luar cakupan saat ini)

- Approval workflow berjenjang / dashboard admin / manajemen user.
- Integrasi mesin absensi (fingerprint) atau HRIS secara langsung.
- Perhitungan payroll/gaji atau pemisahan field lembur tersendiri.
- Aplikasi mobile native.
- Notifikasi email / komentar atasan.
- Penyimpanan riwayat file hasil generate (file dibuat on-demand dan langsung diunduh).
- Ekspor PDF langsung (dapat dilakukan dari Excel).
- Multi-template aktif: katalog template sudah ada, tetapi saat ini hanya satu template
  resmi (`sdd`).

---

## 4. Pengguna & Peran

Aplikasi ini **multi-user tanpa admin**. Setiap pengguna memiliki peran yang sama dan
hanya dapat mengakses datanya sendiri.

| Peran | Hak Akses |
|---|---|
| User | Registrasi/login, mengelola profil & tanda tangan, membuat/mengubah/menghapus timesheet miliknya, impor DigiHC, generate Excel & Surat |

Aturan isolasi data:

- Semua query timesheet difilter berdasarkan `userId` dari sesi login.
- User tidak dapat membuka, mengubah, menghapus, atau mengunduh timesheet milik user lain
  (diverifikasi di server, bukan hanya UI).
- Akses ke ID milik user lain menghasilkan `404`.

---

## 5. Alur Utama

1. **Registrasi / Login** — email + password.
2. **Profil** — isi Nama, NPP BNI, Divisi, Departemen, Kelompok, nama Pemeriksa,
   nama Penyetuju, dan (opsional) unggah gambar tanda tangan.
3. **Buat Timesheet** — pilih Periode (bulan & tahun) dan Template (default dari
   preferensi pengguna).
4. **Isi Entri Harian** — daftar tanggal periode otomatis; user mengisi jam, status,
   project, project code, AIP fitur, aplikasi terdampak, dan kegiatan.
5. **(Opsional) Impor DigiHC** — unggah PDF, lihat pratinjau, terapkan ke tabel.
6. **Simpan** — hanya baris yang berubah dikirim; konflik versi dideteksi lebih awal.
7. **Generate** — Excel (`POST .../generate`) dan/atau Surat (`POST .../generate-surat`).
8. **Hapus / Pulihkan** — timesheet bulan berjalan diarsipkan dan dapat dipulihkan dari
   dashboard.
9. **Auto-cleanup** — cron menghapus timesheet sebelum bulan berjalan setiap tanggal
   10 pukul 00.00 WIB.

---

## 6. Cakupan Fitur

### 6.1 Fitur yang sudah tersedia

| ID | Fitur | Status |
|---|---|---|
| F-01 | Registrasi, login, logout, sesi JWT | Selesai |
| F-02 | Profil (Nama, NPP, Divisi, Departemen, Kelompok) | Selesai |
| F-03 | Nama Pemeriksa & Penyetuju per user | Selesai |
| F-04 | Unggah & simpan gambar tanda tangan (PNG/JPG) | Selesai |
| F-05 | CRUD timesheet per periode (unik per user+bulan+tahun) | Selesai |
| F-06 | Grid entri harian otomatis 28–31 baris | Selesai |
| F-07 | Auto-hitung total jam kerja (mendukung shift lewat tengah malam) | Selesai |
| F-08 | Rekap otomatis status H/C/I/S/L | Selesai |
| F-09 | Generate Excel dari template + unduh | Selesai |
| F-10 | Nama file & nama sheet otomatis | Selesai |
| F-11 | Pemilihan template per timesheet + template default di preferensi | Selesai |
| F-12 | Deteksi hari libur nasional & cuti bersama (SKB 3 Menteri) | Selesai |
| F-13 | Impor PDF DigiHC dengan pratinjau dan peringatan | Selesai |
| F-14 | Generate Surat Pernyataan Kehadiran (.docx) | Selesai |
| F-15 | Arsip + pemulihan timesheet bulan berjalan | Selesai |
| F-16 | Auto-hapus timesheet sebelum bulan berjalan (Vercel Cron) | Selesai |
| F-17 | Penyimpanan granular (hanya baris berubah) | Selesai |
| F-18 | Optimistic concurrency + deteksi konflik antar-tab | Selesai |
| F-19 | Penanda baris merah non-blocking (jam tidak lengkap) | Selesai |
| F-20 | Isi satu kolom sekaligus + undo per kolom | Selesai |
| F-21 | Ringkasan total jam & rekap status di editor | Selesai |
| F-22 | Pratinjau data DigiHC sebelum diterapkan | Selesai |
| F-23 | Halaman panduan pengguna in-app (`/dashboard/how-to-use`) | Selesai |

Catatan:

- **F-21**: tidak ada halaman pratinjau timesheet terpisah. Ringkasan total jam dan rekap
  ditampilkan sebagai kartu di editor; pratinjau hanya tersedia untuk impor DigiHC (F-13/F-22).
- **Draft/Final**: kolom `status` pada `Timesheet` dipertahankan untuk kompatibilitas,
  tetapi fitur Draft/Final sudah dihapus dan tidak dipakai.
- **Duplikasi bulan sebelumnya**: belum diimplementasikan.

### 6.2 Di luar cakupan

- Approval atasan, komentar, notifikasi email.
- Role admin / manajemen user.
- Ekspor PDF langsung.
- Multi-template aktif (hanya `sdd`).

---

## 7. Input Data

### 7.1 Data harian

Setiap baris tanggal memiliki field berikut:

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| Tanggal | date | ya | Otomatis dari periode; tidak dapat diubah |
| Jam Masuk | time | kondisional | `HH:MM`; boleh kosong (lihat 8.4) |
| Jam Pulang | time | kondisional | `HH:MM`; boleh kosong |
| Total Jam Kerja | computed | — | `Jam Pulang − Jam Masuk`; read-only |
| Status Kehadiran | enum | tidak | `H` Hadir, `C` Cuti, `I` Izin, `S` Sakit, `L` Lembur |
| Project | text | tidak | Maks. 200 karakter |
| Project Code | text | tidak | Maks. 100 karakter |
| AIP Fitur | text | tidak | Maks. 200 karakter |
| Aplikasi Terdampak | text | tidak | Maks. 200 karakter |
| Kegiatan | text | tidak | Maks. 500 karakter; boleh diisi tanpa jam |

Perilaku khusus:

- Status `C`/`I`/`S` otomatis mengosongkan jam di UI, dan server juga mengosongkan
  `checkIn`/`checkOut` saat menyimpan status tersebut.
- Jam masuk/pulang **tidak wajib berpasangan** untuk menyimpan atau mengekspor.
  Baris dengan jam tidak lengkap hanya ditandai merah.
- Field Project/Project Code/AIP Fitur/Aplikasi Terdampak hanya dapat diisi pada hari
  kerja, atau pada Sabtu/Minggu/hari libur yang berstatus `H`/`L` (dihitung lembur).
- Baris H/L tanpa jam **dan** tanpa Kegiatan ditandai merah sebagai pengingat.

### 7.2 Data header timesheet

| Field | Sumber |
|---|---|
| NAMA | Profil user |
| NPP BNI | Profil user |
| DIVISI | Profil user |
| DEPARTEMEN | Profil user |
| KELOMPOK | Profil user |
| PERIODE | Bulan & tahun timesheet (format `November 2026`) |
| Template | Pilihan per timesheet (menentukan format Excel dan nama file) |
| Nama Pemeriksa | Profil user (`examinerName`) |
| Nama Penyetuju | Profil user (`approverName`) |
| Tanda tangan | Gambar yang diunggah di Profil (`signatureImage`) |

Jika nama pemeriksa/penyetuju kosong, file Excel tetap dibuat dan hanya menulis
`Nama :` tanpa nilai. Form Profil mewajibkan field ini di UI.

---

## 8. Aturan Bisnis

### 8.1 Periode & Tanggal

- Satu timesheet = satu bulan. Kombinasi `userId + bulan + tahun` harus unik.
- Jumlah baris data = jumlah hari dalam bulan (28, 29, 30, atau 31).
- Nama sheet Excel = nama bulan dalam huruf kapital (contoh: `NOVEMBER`), mengikuti
  nama bulan bahasa Indonesia.
- Validasi schema menerima tahun `2000–2100` dan bulan `1–12`. UI pembuatan timesheet
  hanya menawarkan tahun berjalan ± 1.
- **Belum ada** aturan penolakan periode masa depan (lihat [bagian 20](#20-open-questions--keputusan-tertunda)).

### 8.2 Hari Kerja, Weekend, dan Hari Libur

- Weekend (Sabtu/Minggu) tetap ditampilkan.
- Default status weekend kosong. User dapat mengisi status/lembur.
- Hari libur nasional dan cuti bersama dideteksi otomatis dari `src/lib/holidays.ts`
  (data statis 2025–2027, mengikuti SKB 3 Menteri).
- Di UI, baris weekend diberi latar abu-abu dan baris hari libur diberi latar amber
  beserta label jenis & nama libur.
- Di Excel, baris weekend **dan** hari libur diberi latar abu-abu penuh (`A:R`).
- Baris weekend/hari libur tanpa Kegiatan otomatis diberi label, dengan prioritas:
  1. `Lembur` (bila status H/L menghasilkan status efektif `L` di luar hari kerja),
  2. `Sabtu`,
  3. `Minggu`,
  4. nama hari libur.

  Konsekuensinya, hari libur yang jatuh pada Sabtu/Minggu diberi label `Sabtu`/`Minggu`,
  bukan nama liburnya.
- Status `C`/`I`/`S` pada weekend/hari libur dihitung apa adanya (bukan diubah menjadi `L`).
- Status `H` atau `L` pada weekend/hari libur dihitung **Lembur (L)**, bukan Hadir.

### 8.3 Perhitungan Jam

- `Total Jam Kerja = Jam Pulang − Jam Masuk`, dalam format `h:mm`.
- Jika `Jam Pulang < Jam Masuk`, jam pulang dianggap hari berikutnya (`+1 hari`).
- Jam lembur tidak dipotong otomatis; total tetap selisih masuk–pulang.
- Format sel jam: `h:mm`; format tanggal: `d-mmm-yy`.
- Baris dengan jam tidak lengkap tetap dapat disimpan dan diekspor (ditandai merah di UI).

### 8.4 Validasi & Penanda

Validasi server (Zod + pengecekan tambahan):

| Aturan | Respons |
|---|---|
| Email valid, password minimal 6 karakter saat registrasi | 422 |
| Email sudah terdaftar | 409 |
| Template tidak dikenal | 422 |
| Tanggal entri tidak berawalan periode timesheet | 422 |
| Lebih dari 31 entri dalam satu PATCH | 422 |
| Format jam bukan `HH:MM` | 422 |
| Status bukan H/C/I/S/L | 422 |
| Kegiatan > 500 karakter | 422 |
| `PATCH` tanpa `updatedAt` | 428 |
| `PATCH` dengan versi lama / sudah diubah tab lain | 409 |
| Timesheet tidak ditemukan / bukan milik user | 404 |

Penanda merah di UI (**tidak memblokir** simpan/ekspor):

- Jam masuk terisi tetapi jam pulang kosong (atau sebaliknya).
- Jam terisi tetapi status belum dipilih.
- Status `H`/`L` tanpa jam **dan** tanpa Kegiatan.

Catatan: validasi tanggal hanya memeriksa prefix `YYYY-MM`; tanggal seperti
`2026-02-30` belum ditolak secara eksplisit (lihat backlog).

### 8.5 Timezone

- Semua tanggal disimpan sebagai `date` (UTC midnight) dan jam sebagai string `HH:MM`
  tanpa konversi zona waktu.
- Penentuan "bulan berjalan" untuk arsip & cron memakai **Asia/Jakarta (WIB)** melalui
  `Intl.DateTimeFormat` di `src/lib/timesheet-cleanup.ts`.
- Tanggal di UI diformat dengan `timeZone: "UTC"` agar tidak bergeser.

### 8.6 Status Efektif (UI, Excel, Surat)

| Kondisi | Tersimpan | Sel Excel | Rekap | Surat |
|---|---|---|---|---|
| Hari kerja, `H` | H | F | H+1 | Hadir |
| Hari kerja, `L` | L | F dan J | H+1, L+1 | Hadir |
| Weekend/libur, `H` atau `L` | H/L | J | L+1 | Lembur |
| `C` | C | G | C+1 | Cuti |
| `I` | I | H | I+1 | Izin |
| `S` | S | I | S+1 | Sakit |
| Kosong/tidak diisi | — | — | — | — |

### 8.7 Penyimpanan Granular & Concurrency

- Editor mencatat tanggal yang benar-benar berubah (`dirtyEntriesRef`).
- Saat Simpan, payload hanya berisi baris yang berubah; jika tidak ada perubahan, tidak
  ada request `PATCH` dan muncul info "Tidak ada perubahan untuk disimpan".
- Template hanya dikirim bila ikut berubah.
- Baris non-kerja yang masih menyimpan nilai project lama ikut dikirim kosong agar data
  lama terhapus.
- Client mengirim `updatedAt` versi terakhir. Server melakukan `updateMany` dengan syarat
  `id` + `updatedAt` di dalam transaksi; jika versi berbeda → **409** tanpa menulis entri.
- Deteksi konflik lebih awal:
  - `BroadcastChannel` memberi tahu tab lain di browser yang sama setelah simpan berhasil.
  - Polling `GET /api/timesheets/[id]/version` setiap 8 detik, saat tab kembali fokus,
    dan saat tab kembali terlihat.
- Setelah simpan berhasil, client memperbarui `updatedAt` dari respons server.
- Tombol **Generate Excel/Surat** otomatis menyimpan perubahan yang belum tersimpan lebih
  dulu; jika terjadi konflik versi, proses generate dibatalkan.

---

## 9. Spesifikasi Template Excel

Template master: **`docs/template/sdd.xlsx`** (layout mengikuti contoh timesheet resmi,
data pribadi sudah dibersihkan). Template berisi **30 baris data** (baris 12–41), baris
`Jumlah` di 42, dan blok tanda tangan mulai baris 45.

### 9.1 Properti Dokumen

| Properti | Nilai |
|---|---|
| Ukuran kertas | A4 (`paperSize = 9`) |
| Orientasi | Landscape |
| Skala | **55%** (`scale = 55`) |
| Fit | 1 halaman lebar, tinggi otomatis (`fitToWidth = 1`, `fitToHeight = 0`) |
| Area cetak | `A1:R{baris nama}` |
| Baris judul cetak | 10–11 |
| Zoom saat dibuka | 55% |
| Format tanggal | `d-mmm-yy` |
| Format jam | `h:mm` |
| Logo | Gambar bawaan template dipertahankan |
| TTD | Gambar `signatureImage` pengguna (3,02 cm × 2,57 cm) di tengah blok Pemohon |
| Kalkulasi | Formula ditulis dengan **nilai cache** + `fullCalcOnLoad = true` |
| Nama sheet | Nama bulan bahasa Indonesia huruf kapital (`NOVEMBER`) |

Tidak ada ketergantungan pada LibreOffice.

### 9.2 Pemetaan Sel

**Header identitas**

| Sel | Label template | Nilai di sel sebelahnya |
|---|---|---|
| B1 | `ABSENSI MANUAL` | Tetap |
| D2 | `NAMA` | `F2 = : {name}` |
| D3 | `NPP BNI` | `F3 = : {npp}` |
| D4 | `DIVISI` | `F4 = : {divisi}` |
| D5 | `DEPARTEMEN` | `F5 = : {departemen}` |
| D6 | `KELOMPOK` | `F6 = : {kelompok}` |
| D7 | `PERIODE ` | `F7 = : {Bulan} {Tahun}` |

Label tetap dari template (kolom D); nilai ditulis ke kolom F. Bila data profil kosong,
nilai ditulis `": "` (titik dua + spasi).

**Legenda (baris 9):** `F9 = H : Hadir`, `G9 = C = Cuti`, `H9 = I = Izin`,
`I9 = S = Sakit`, `J9 = L = Lembur`.

**Header tabel (baris 10–11)**

| Kolom | Label | Merge/isi |
|---|---|---|
| A–E | No, Tanggal, Jam Masuk, Jam Pulang, Total Jam Kerja | merge vertikal 10:11 |
| F–J | Status Kehadiran → Hadir, Cuti, Izin, Sakit, Lembur | F10:J10 merge judul |
| K | Project Name | merge vertikal |
| L | Project Code | merge vertikal |
| M | AIP Fitur | merge vertikal |
| N | Aplikasi Terdampak | merge vertikal |
| O:R | Kegiatan | O10:R10 merge |

**Baris data (12 s.d. `11 + jumlah hari`)**

| Kolom | Isi |
|---|---|
| A | Nomor urut 1..N |
| B | Tanggal (serial Excel + format `d-mmm-yy`) |
| C | Jam masuk (fraksi hari + format `h:mm`) |
| D | Jam pulang (fraksi hari + format `h:mm`) |
| E | Formula `=IF(Dn<Cn,Dn-Cn+1,Dn-Cn)` + nilai cache |
| F–J | Huruf status pada kolom yang sesuai |
| K | Project Name |
| L | Project Code |
| M | AIP Fitur |
| N | Aplikasi Terdampak |
| O (merge O:R) | Kegiatan |

Aturan tambahan pada baris data:

- Tinggi baris dihitung dari perkiraan jumlah baris teks Kegiatan (±46 karakter/baris)
  dan Aplikasi Terdampak (±18 karakter/baris), minimum 14,4 poin.
- Baris weekend/hari libur diberi latar abu-abu `A:R`.
- Nilai status F–J dirata-tengahkan.

**Baris rekap**

| Sel | Isi |
|---|---|
| E | `Jumlah` |
| F | `=COUNTIF(F12:F{akhir},"H")` |
| G | `=COUNTIF(G12:G{akhir},"C")` |
| H | `=COUNTIF(H12:H{akhir},"I")` |
| I | `=COUNTIF(I12:I{akhir},"S")` |
| J | `=COUNTIF(J12:J{akhir},"L")` |

Formula disertai nilai cache yang dihitung dari data saat generate.

### 9.3 Blok Tanda Tangan

Baris tanda tangan dicari dari teks `Pemohon` di kolom C (dinamis mengikuti jumlah hari).
Baris nama = `signRow + 6`.

| Area | Isi |
|---|---|
| `C{signRow}:G{signRow}` | `Pemohon` |
| `H{signRow}:K{signRow}` | `Diperiksa,` |
| `L{signRow}:M{signRow}` | `Disetujui,` |
| `O{signRow}:Q{signRow}` | Area tanggal (opsional) |
| `C{signRow+1}:G{namesRow-1}` | Area TTD Pemohon (merge, center) |
| `H{signRow+1}:K{namesRow-1}` | Area TTD Pemeriksa |
| `L{signRow+1}:M{namesRow-1}` | Area TTD Penyetuju |
| `C{namesRow}` | `Nama : {user.name}` |
| `H{namesRow}` | `Nama : {examinerName}` |
| `L{namesRow}` | `Nama : {approverName}` |

Perilaku gambar tanda tangan:

- Gambar placeholder bawaan template dihapus bila user belum mengunggah tanda tangan.
- Bila ada, media placeholder diganti dengan gambar user, diposisikan di tengah kotak
  `C:G` dengan ukuran tetap 3,02 × 2,57 cm (`editAs = oneCell`).
- Border diterapkan pada blok tanda tangan `C:M` mulai baris judul sampai baris nama.

### 9.4 Merge & Border

- Merge yang ada di template dari baris 12 ke bawah dibersihkan lebih dulu, lalu dibangun
  ulang sesuai jumlah hari.
- Setiap baris data: `O:R` digabung.
- Baris `Jumlah`: border hanya pada `F:J`.
- Baris header dan baris data yang berisi nilai: border penuh `A:R`.
- Area tanda tangan: border `C:M`.
- Merge dan gaya sel disesuaikan saat jumlah hari bukan 30 (penambahan/penghapusan baris).

### 9.5 Strategi Generate

1. Muat `docs/template/sdd.xlsx` ke memori (ExcelJS).
2. Sesuaikan jumlah baris data: 31 hari → sisipkan 1 baris; 28/29 hari → hapus baris
   berlebih. Tinggi baris, gaya sel, merge, dan posisi gambar ikut disesuaikan.
3. Buka semua baris data yang tersembunyi pada template.
4. Ganti nama sheet menjadi nama bulan.
5. Isi header identitas, data harian, rekap, dan blok tanda tangan.
6. Terapkan border, latar abu-abu, dan gambar tanda tangan.
7. Atur properti cetak dan `fullCalcOnLoad`.
8. Tulis buffer dan kirim sebagai unduhan (tidak disimpan di server).

### 9.6 Penamaan File

```
Timesheet_{MMM}_{YYYY}_ {Template}_{Nama}.xlsx
```

- `MMM` = 3 huruf bulan bahasa Inggris (`Jan`…`Dec`).
- `YYYY` = tahun 4 digit.
- `Template` = nama template (mis. `SDD`).
- Terdapat **satu spasi** setelah `_{YYYY}_` sebelum nama template.
- Spasi pada komponen diganti `-`; karakter ilegal `\ / : * ? " < > |` dibersihkan.
- Contoh: `Timesheet_Nov_2026_ SDD_Hadi-Prasetyo.xlsx`.

---

## 10. Surat Pernyataan Kehadiran (.docx)

Template: **`docs/template/surat-pernyataan.docx`** (sudah dibersihkan dari data pribadi,
memakai placeholder transparan untuk tanda tangan). Generate dilakukan dengan `jszip`
dengan mengganti token pada `word/document.xml` (bukan library `docx` npm).

Token yang didukung:

| Token | Nilai |
|---|---|
| `{{divisi}}` | Divisi user |
| `{{nama}}` | Nama user |
| `{{npp}}` | NPP user |
| `{{departemen}}` | Departemen user |
| `{{kelompok}}` | Kelompok user |
| `{{tanggal}}` | Tanggal entri (`d Bulan YYYY`) |
| `{{hari}}` | Nama hari bahasa Indonesia |
| `{{datang}}` | Jam masuk |
| `{{pulang}}` | Jam pulang |
| `{{keterangan}}` | Status (lihat aturan lembur) |
| `{{examiner}}` | Nama pemeriksa |
| `{{pemohon}}` | Nama user |
| `{{approver}}` | Nama penyetuju |

Aturan:

- Baris tabel template direplikasi untuk setiap entri yang memiliki status/jam.
- Entri diurutkan berdasarkan tanggal.
- Lembur pada hari kerja ditulis **Hadir**; lembur di weekend/hari libur tetap **Lembur**.
- `C`/`I`/`S` ditulis Cuti/Izin/Sakit.
- Gambar tanda tangan user menggantikan `word/media/image1.png`; ukuran disesuaikan agar
  rasio aspek terjaga di dalam kotak TTD, dan `[Content_Types].xml` disesuaikan bila
  gambar berupa JPEG.
- Bila user belum punya tanda tangan, elemen drawing dihapus.
- Surat ditolak (400) jika timesheet belum memiliki entri berstatus/jam.
- Nama file: `Surat Pernyataan Kehadiran OS BNI - {Nama} - {Bulan} {Tahun}.docx`.
- Periode tidak dicetak di badan surat; periode hanya muncul pada nama file dan
  tanggal-tanggal di tabel.

---

## 11. Impor PDF DigiHC

Endpoint: `POST /api/timesheets/[id]/parse-digihc` (Node runtime, `maxDuration = 60`).

Batasan:

- File harus PDF (MIME diperiksa bila dikirim browser); ukuran maksimal **10 MB**.
- Hanya baris yang tanggalnya sesuai periode timesheet yang dikembalikan; baris di luar
  periode dilaporkan (`outside`) dan diabaikan.

Pemetaan status dari kolom `Ket`:

| Kode DigiHC | Status aplikasi |
|---|---|
| `H`, `T`, `TK` | H |
| `C`, `CB`, `CH`, `CT1`, `CT2`, `CTT`, `CLT`, `PCT` | C |
| `S`, `SK1`, `SK2`, `SK3` | S |
| `I`, `IB`, `P`, `PF`, `D1`, `DP`, `DT`, `D`, `KD`, `PB` | I |
| `L` | L |
| `LIB`, `HI`, `LF` | null (libur, dilewati) |
| Kode lain | null + peringatan |

Aturan khusus:

- Masuk pada Sabtu/Minggu/hari libur → **L** (bukan H).
- Jam pulang **≥ 21:30** pada baris berstatus H/L → **L**.
- Jam hanya disimpan untuk status H/L; status C/I/S tidak menyimpan jam.
- Jika jam masuk/pulang tidak lengkap, muncul peringatan; baris tetap dapat disimpan.
- Saat diterapkan, impor **tidak menghapus** Kegiatan, Project, Project Code, AIP Fitur,
  maupun Aplikasi Terdampak.
- Bila ada beberapa baris untuk tanggal yang sama, baris terakhir yang menang (belum ada
  peringatan khusus).

Teknis: `pdf-parse` membutuhkan `pdf-parse/worker` + `CanvasFactory` dari
`@napi-rs/canvas`; paket di-externalize di `next.config.ts` dan file-nya di-trace untuk
Vercel.

---

## 12. Arsip & Auto-Cleanup

### 12.1 Arsip Pemulihan

- Saat pengguna menghapus timesheet **periode bulan berjalan** (Asia/Jakarta), data
  dicadangkan lebih dulu ke `TimesheetArchive` (seluruh entri sebagai JSON).
- Cadangan muncul di dashboard pada panel **Data terhapus bulan ini**.
- Pemulihan membuat ulang timesheet + seluruh entri, lalu menghapus cadangan.
- Pemulihan ditolak (409) jika timesheet periode tersebut sudah ada.
- Hapus timesheet periode lama → langsung permanen, tanpa cadangan.
- Hanya cadangan bulan berjalan yang dapat dipulihkan; cadangan lama dibersihkan cron.
- API `DELETE /api/timesheet-archives/[id]` tersedia untuk menghapus cadangan tanpa
  memulihkan, tetapi belum dipakai di UI.

### 12.2 Auto-Cleanup (Vercel Cron)

- Endpoint: `GET /api/cron/cleanup-timesheets`
- Jadwal: `vercel.json` → `0 17 9 * *` (UTC) = **tanggal 10 pukul 00.00 WIB**.
- Menghapus **semua timesheet sebelum bulan berjalan untuk seluruh user**, beserta entri
  hariannya (`onDelete: Cascade`), dan membersihkan cadangan lama.
- Contoh: pada 10 Desember 2026, timesheet Januari–November 2026 dan tahun sebelumnya
  dihapus; timesheet Desember 2026 tetap disimpan.
- Proteksi: header `Authorization: Bearer <CRON_SECRET>`.
- Mode aman: `?dryRun=1` hanya mengembalikan periode, jumlah timesheet (`count`), dan
  jumlah cadangan (`archives`).

Environment yang diperlukan di Vercel:

```env
CRON_SECRET="string-acak-minimal-16-karakter"
```

---

## 13. Perbaikan Dibanding File Contoh

| No | Masalah pada contoh | Perbaikan di aplikasi |
|---|---|---|
| 1 | Sheet bernama `JUNI` pada periode November | Nama sheet otomatis = bulan periode |
| 2 | Rekap Cuti memakai `COUNTIF(H…)` (kolom salah) | Rekap memakai kolom status yang benar (F=H, G=C, H=I, I=S, J=L) |
| 3 | Rekap Izin memakai kolom yang salah | Diperbaiki ke kolom H untuk Izin, G untuk Cuti |
| 4 | Label `Sabtu`/`Minggu` hanya di sebagian weekend | Aturan konsisten untuk semua weekend |
| 5 | Baris berisi jam tetapi status kosong | Diberi penanda merah (non-blocking) |
| 6 | Rentang rumus hard-coded ke baris 41 | Rentang menyesuaikan jumlah hari bulan berjalan |
| 7 | Weekend/libur tidak dibedakan visual | Latar abu-abu di Excel dan penanda di UI |
| 8 | Status lembur tidak konsisten | Aturan status efektif terpusat di Excel, UI, dan Surat |
| 9 | Kolom `Aplikasi Terdampak` (N) tidak terdokumentasi di PRD v1.0 | Diimplementasikan sebagai field tersendiri; Kegiatan dipindah ke `O:R` |
| 10 | Tanda tangan pada template masih milik contoh | Placeholder dibersihkan; TTD user menggantikan |

---

## 14. Arsitektur Teknis

### 14.1 Stack

| Bagian | Teknologi |
|---|---|
| Framework | Next.js 15 (App Router) + TypeScript |
| UI | Tailwind CSS + SweetAlert2 |
| Database | PostgreSQL (Supabase atau embedded lokal) |
| ORM | Prisma 6.19 |
| Auth | Auth.js / NextAuth v5 (credentials + JWT) |
| Excel | ExcelJS (template-based) |
| Surat (DOCX) | JSZip (template-based) |
| PDF | `pdf-parse` + `@napi-rs/canvas` |
| Database lokal | `embedded-postgres` (tanpa instalasi PostgreSQL) |
| Deploy | Vercel + Vercel Cron |

### 14.2 Struktur Folder

```
timesheet/
├─ prisma/
│  ├─ schema.prisma
│  ├─ migrations/
│  └─ seed.ts
├─ src/
│  ├─ auth.ts
│  ├─ app/
│  │  ├─ (auth)/login, (auth)/register
│  │  ├─ dashboard/
│  │  │  ├─ page.tsx                  # daftar timesheet + arsip
│  │  │  ├─ profile/                  # profil + TTD
│  │  │  ├─ templates/                # preferensi template default
│  │  │  ├─ how-to-use/               # panduan pengguna in-app
│  │  │  └─ timesheets/[id]/          # editor
│  │  └─ api/
│  │     ├─ register/
│  │     ├─ profile/
│  │     ├─ preferences/
│  │     ├─ auth/[...nextauth]/
│  │     ├─ timesheets/               # list + create
│  │     ├─ timesheets/[id]/          # detail, update, delete
│  │     ├─ timesheets/[id]/version/
│  │     ├─ timesheets/[id]/generate/
│  │     ├─ timesheets/[id]/generate-surat/
│  │     ├─ timesheets/[id]/parse-digihc/
│  │     ├─ timesheet-archives/[id]/
│  │     └─ cron/cleanup-timesheets/
│  ├─ components/                     # editor, form, header, dll
│  ├─ lib/
│  │  ├─ dates.ts
│  │  ├─ holidays.ts
│  │  ├─ digihc.ts
│  │  ├─ validation.ts
│  │  ├─ templates.ts
│  │  ├─ timesheet-archive.ts
│  │  ├─ timesheet-cleanup.ts
│  │  ├─ excel/{generate,filename}.ts
│  │  └─ docx/{surat,filename}.ts
│  └─ types/
├─ docs/
│  ├─ template/sdd.xlsx
│  └─ template/surat-pernyataan.docx
├─ scripts/                           # embedded DB & dev runner
├─ public/
├─ .env.example
├─ next.config.ts
├─ vercel.json
└─ package.json
```

### 14.3 Environment Variables

```env
# Database (pilih salah satu)
DATABASE_URL="postgresql://postgres:postgres@localhost:5433/timesheet?schema=public"
# DATABASE_URL="postgresql://postgres:PASSWORD@db.<ref>.supabase.co:5432/postgres?sslmode=require"

# Auth
AUTH_SECRET="string-acak-minimal-32-karakter"
AUTH_URL="http://localhost:3000"

# Cron
CRON_SECRET="string-acak-minimal-16-karakter"

# Opsional (embedded postgres)
EMBEDDED_PG_PORT=5433
PG_LOG=1
```

Nama pemeriksa, penyetuju, dan tanda tangan diatur per pengguna melalui menu **Profil**
(bukan environment variable). Tidak ada `SOFFICE_PATH`.

### 14.4 Menjalankan & Deploy

| Script | Fungsi |
|---|---|
| `npm run dev` | Jalankan PostgreSQL lokal (bila `DATABASE_URL` lokal) + Next.js |
| `npm run dev:next` | Jalankan Next.js saja |
| `npm run build` | `prisma generate` + build produksi |
| `npm start` | Jalankan hasil build (DB harus aktif) |
| `npm run db:migrate` | Terapkan migrasi (menyalakan DB lokal sementara) |
| `npm run db:seed` | Buat akun demo (`hadi@example.com` / `password123`) |
| `npm run db:studio` | Prisma Studio |
| `npx tsx scripts/sample-generate.ts` | Buat contoh Excel di `docs/sample-output.xlsx` |

Catatan deployment:

- `next.config.ts` mengecualikan `exceljs`, `@prisma/client`, `pdf-parse`, `pdfjs-dist`,
  dan `@napi-rs/canvas` dari bundling server.
- File pendukung `pdf-parse` di-trace untuk route `parse-digihc`.
- Template Excel/Surat dibaca dari `docs/template` saat runtime.
- Di Windows, `npm run build` dapat gagal `EPERM query_engine-windows.dll.node` jika ada
  proses Node lain yang memakai folder proyek; hentikan proses tersebut lalu ulangi.

---

## 15. Model Data (Prisma)

```prisma
model User {
  id              String   @id @default(cuid())
  email           String   @unique
  passwordHash    String
  name            String
  npp             String?
  divisi          String?
  departemen      String?
  kelompok        String?
  examinerName    String   @default("")
  approverName    String   @default("")
  defaultTemplate String   @default("sdd")
  signatureImage  String?  @db.Text
  createdAt       DateTime @default(now())
  updatedAt       DateTime @updatedAt
  timesheets      Timesheet[]
  timesheetArchives TimesheetArchive[]
}

model Timesheet {
  id        String   @id @default(cuid())
  userId    String
  month     Int      // 1-12
  year      Int
  code      String   // nama template saat dibuat
  template  String   @default("sdd")
  status    String   @default("DRAFT") // tidak dipakai
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt
  user      User     @relation(fields: [userId], references: [id], onDelete: Cascade)
  entries   TimesheetEntry[]

  @@unique([userId, month, year])
  @@index([userId])
  @@index([userId, year, month])
}

model TimesheetEntry {
  id                String    @id @default(cuid())
  timesheetId       String
  date              DateTime  @db.Date
  checkIn           String?   // "08:00"
  checkOut          String?   // "17:00"
  status            String?   // H | C | I | S | L
  project           String?
  projectCode       String?
  aipFitur          String?
  aplikasiTerdampak String?
  activity          String?
  timesheet         Timesheet @relation(fields: [timesheetId], references: [id], onDelete: Cascade)

  @@unique([timesheetId, date])
  @@index([timesheetId])
}

model TimesheetArchive {
  id         String   @id @default(cuid())
  userId     String
  month      Int
  year       Int
  code       String
  template   String   @default("sdd")
  entries    Json
  entryCount Int      @default(0)
  deletedAt  DateTime @default(now())
  user       User     @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@index([userId, year, month])
  @@index([year, month])
}
```

Catatan implementasi:

- `Timesheet.code` menyimpan nama template saat timesheet dibuat dan **tidak** ikut
  diperbarui ketika template diganti di editor; generate & penamaan file memakai
  `Timesheet.template`, sehingga tidak memengaruhi hasil.
- `status` pada `Timesheet` tidak dipakai.
- Tidak ada admin/role.

---

## 16. API

| Method | Endpoint | Fungsi | Catatan |
|---|---|---|---|
| POST | `/api/register` | Registrasi user | Email unik, password di-hash bcrypt |
| POST/GET | `/api/auth/[...nextauth]` | Login/logout/sesi | NextAuth credentials |
| GET/PATCH | `/api/profile` | Ambil/ubah profil | Termasuk TTD & nama pemeriksa/penyetuju |
| PATCH | `/api/preferences` | Set template default | Template harus terdaftar |
| GET | `/api/timesheets` | Daftar timesheet user | Termasuk jumlah entri |
| POST | `/api/timesheets` | Buat timesheet | 409 jika periode sudah ada |
| GET | `/api/timesheets/[id]` | Detail + entri | Hanya milik user |
| PATCH | `/api/timesheets/[id]` | Simpan perubahan | Wajib `updatedAt` (428), cek versi (409) |
| DELETE | `/api/timesheets/[id]` | Hapus timesheet | Bulan berjalan → arsip; selain itu permanen |
| GET | `/api/timesheets/[id]/version` | Cek versi ringan | `Cache-Control: no-store` |
| POST | `/api/timesheets/[id]/generate` | Generate & unduh `.xlsx` | On-demand |
| POST | `/api/timesheets/[id]/generate-surat` | Generate & unduh `.docx` | 400 jika belum ada entri |
| POST | `/api/timesheets/[id]/parse-digihc` | Parse PDF DigiHC | Maks 10 MB |
| POST | `/api/timesheet-archives/[id]` | Pulihkan cadangan | Hanya bulan berjalan |
| DELETE | `/api/timesheet-archives/[id]` | Hapus cadangan permanen | Belum dipakai UI |
| GET | `/api/cron/cleanup-timesheets` | Auto-cleanup | `CRON_SECRET`; `?dryRun=1` |

Semua endpoint non-publik memverifikasi `session.user.id` dan memfilter data berdasarkan
`userId`.

---

## 17. Non-Fungsional & Keamanan

| Aspek | Target / Implementasi |
|---|---|
| Performa generate | Beberapa detik untuk 31 baris; dibatasi timeout transaksi 15 detik untuk simpan |
| Ukuran file | Umumnya < 1 MB |
| Penyimpanan file | Tidak disimpan; generate on-demand |
| Password | bcrypt (cost 10) |
| Sesi | JWT HttpOnly (NextAuth) |
| Validasi | Zod di server + validasi UI |
| Isolasi data | Semua query difilter `userId` |
| Kompatibilitas Excel | Excel 2016+, LibreOffice Calc, Google Sheets |
| Aksesibilitas | Form dapat dioperasikan keyboard; label jelas |
| Bahasa UI | Indonesia |
| Logging | `console.error` tanpa menyimpan data pribadi |
| Rate limit | **Belum ada** untuk register/login/generate/parse |
| Email verification | **Belum ada** |

---

## 18. Acceptance Criteria

1. User dapat registrasi, login, dan logout.
2. User hanya melihat timesheet miliknya; akses ke ID user lain menghasilkan 404.
3. Membuat timesheet November 2026 menampilkan 30 baris tanggal 1–30.
4. Mengisi `08:00`–`17:00` menghasilkan Total Jam Kerja `9:00`.
5. Shift lewat tengah malam (`22:00`–`06:00`) dihitung `8:00`.
6. Status `H` tersimpan di kolom F, `C` di G, `I` di H, `S` di I, `L` di J.
7. Rekap menghasilkan jumlah yang benar untuk masing-masing status.
8. File terunduh bernama `Timesheet_Nov_2026_ SDD_{Nama}.xlsx`.
9. Nama sheet pada file hasil = `NOVEMBER`.
10. Header Excel berisi Nama, NPP, Divisi, Departemen, Kelompok, Periode.
11. Layout, logo, merged cell, dan pengaturan cetak (A4 landscape, skala 55%) sesuai template.
12. Formula total jam dan rekap memiliki nilai cache yang benar saat dibuka.
13. Baris Sabtu/Minggu/hari libur diberi latar abu-abu; label konsisten.
14. Lembur di hari kerja mengisi F dan J; lembur di weekend/hari libur hanya J.
15. Impor DigiHC mengisi jam & status tanpa menghapus Kegiatan.
16. Pulang ≥ 21:30 dari DigiHC menjadi status L.
17. Surat Pernyataan Kehadiran dibuat dengan baris sesuai entri berstatus.
18. Lembur hari kerja tertulis "Hadir" pada Surat; lembur weekend/libur "Lembur".
19. Menghapus timesheet bulan berjalan membuat arsip yang dapat dipulihkan.
20. PATCH dengan `updatedAt` lama ditolak 409 tanpa menulis entri; tanpa `updatedAt` 428.
21. Simpan hanya mengirim baris yang berubah; tanpa perubahan tidak ada request.
22. Cron `dryRun` mengembalikan periode, jumlah timesheet, dan jumlah cadangan.
23. Nama file membersihkan karakter ilegal dan spasi berlebih.
24. Generate ulang setelah edit menghasilkan file terbaru.

---

## 19. Roadmap & Backlog

| Fase | Isi | Status |
|---|---|---|
| Fase 1 | Auth, profil, CRUD timesheet, grid harian, generate Excel, unduh | Selesai |
| Fase 2 | Impor DigiHC, hari libur, Surat, arsip, concurrency, granular save | Selesai |
| Fase 3 | Template kedua, approval opsional, admin | Belum |
| Backlog | Auto-save per sel (debounce) + indikator "Menyimpan…/Tersimpan" | Belum |
| Backlog | Jangan buat record kosong untuk baris yang diisi lalu dikosongkan | Belum |
| Backlog | Unit test parser DigiHC & mapping status; test generate Excel/DOCX | Belum |
| Backlog | Update data hari libur 2028 di `src/lib/holidays.ts` | Rutin tahunan |
| Backlog | Trace `docs/template/**` di `next.config.ts` untuk memastikan aman di Vercel | Verifikasi |
| Backlog | Batas periode masa depan (mis. maksimal 1 bulan ke depan) | Belum |
| Backlog | Rate limit login/register/generate/parse | Belum |
| Backlog | Batch upsert entri (kurangi query berurutan) | Belum |
| Backlog | Sinkronkan `Timesheet.code` saat template diganti | Belum |
| Backlog | UI hapus cadangan (endpoint DELETE sudah ada) | Belum |
| Backlog | Peringatan sebelum generate Surat jika ada baris merah | Belum |
| Backlog | Validasi tanggal eksplisit (tolak 2026-02-30, dsb.) | Belum |

---

## 20. Open Questions / Keputusan Tertunda

Sudah diputuskan:

| Pertanyaan v1.0 | Keputusan |
|---|---|
| Apakah NPP wajib saat registrasi? | Tidak; dilengkapi di Profil |
| Nama pemeriksa/penyetuju global atau per user? | Per user (Profil) |
| File hasil disimpan di server? | Tidak; on-demand |
| Dukungan tanda tangan digital? | Upload gambar per user |
| Lembur perlu field terpisah? | Tidak; cukup status `L` |

Belum diputuskan:

1. Apakah periode masa depan boleh dibuat (dan seberapa jauh)?
2. Apakah record kosong (baris yang sempat diisi lalu dikosongkan) perlu dihapus?
3. Apakah nama pemeriksa/penyetuju wajib di server (saat ini hanya wajib di UI)?
4. Apakah perlu halaman riwayat unduhan file?
5. Apakah perlu template kedua (struktur sel berbeda) dan bagaimana katalognya?

---

## 21. Lampiran — Contoh Data

Contoh entri (mengacu file referensi):

| Tanggal | Masuk | Pulang | Total | Status | Project | Kegiatan |
|---|---|---|---|---|---|---|
| 26-Nov-26 | 11:20 | 17:14 | 5:54 | H | — | Onboarding BNI Team ITG2 |
| 27-Nov-26 | 07:57 | 17:16 | 9:19 | H | — | Reading Document 1.1_ITG2_Overview_v4 |
| 30-Nov-26 | 07:32 | 17:13 | 9:41 | H | — | Reading Document DAC Global Nostro 23102026 |

Contoh nama file:

```
Timesheet_Nov_2026_ SDD_Hadi-Prasetyo.xlsx
Surat Pernyataan Kehadiran OS BNI - Hadi-Prasetyo - November 2026.docx
```

---

## 22. Catatan Deviasi terhadap PRD v1.0

| No | PRD v1.0 | Implementasi (v2.0) |
|---|---|---|
| 1 | Skala cetak 70% | **55%** |
| 2 | Recalculate dengan LibreOffice headless | Dihilangkan; formula + nilai cache + `fullCalcOnLoad` |
| 3 | Kolom Kegiatan `N:Q`, tanpa Aplikasi Terdampak | `N` = Aplikasi Terdampak; Kegiatan `O:R` |
| 4 | Status H/L wajib jam; C/I/S tidak boleh punya jam (hard validation) | Tidak memblokir; hanya penanda merah. C/I/S tetap mengosongkan jam di server |
| 5 | Surat Pernyataan Kehadiran di luar cakupan | Sudah diimplementasikan |
| 6 | Hari libur ditandai manual oleh user | Otomatis dari data SKB 3 Menteri 2025–2027 |
| 7 | File template `Timesheet_Template.xlsx` | `docs/template/sdd.xlsx` |
| 8 | Nama pemeriksa/penyetuju dari konfigurasi/env (v1.0 kontradiktif dengan bagian 11.3) | Per user di Profil, tanpa default |
| 9 | `entrySchema` tanpa `aplikasiTerdampak` | Field ditambahkan; batas panjang per field (project 200, kode 100, AIP/aplikasi 200, kegiatan 500) |
| 10 | Belum ada arsip, cron cleanup, concurrency, granular save | Semua sudah diimplementasikan |
| 11 | Lembur hari kerja tidak dibahas untuk Excel/Surat | Excel mengisi F+J; Surat menulis "Hadir" |
| 12 | Status di weekend/hari libur tidak diatur | `H`/`L` di weekend/hari libur dihitung `L` saja; `C`/`I`/`S` apa adanya |
| 13 | Preview sebelum generate (halaman terpisah) | Ringkasan di editor + pratinjau khusus DigiHC |
| 14 | Duplikasi timesheet bulan sebelumnya | Belum diimplementasikan |
