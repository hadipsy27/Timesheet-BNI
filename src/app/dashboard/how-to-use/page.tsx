import type { Metadata } from "next";
import type { ReactNode } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import AppHeader from "@/components/app-header";
import { supportedHolidayYears } from "@/lib/holidays";
import { TIMESHEET_TEMPLATES } from "@/lib/templates";

export const metadata: Metadata = { title: "Cara Pakai — Timesheet App" };

const CONTENTS = [
  { id: "mulai", label: "Mulai & login" },
  { id: "profil", label: "Lengkapi profil" },
  { id: "buat", label: "Buat timesheet" },
  { id: "isi", label: "Isi tabel harian" },
  { id: "digihc", label: "Impor DigiHC" },
  { id: "simpan", label: "Simpan & konflik" },
  { id: "excel", label: "Generate Excel" },
  { id: "surat", label: "Generate Surat" },
  { id: "hapus", label: "Hapus & pulihkan" },
  { id: "cleanup", label: "Auto-cleanup" },
  { id: "tips", label: "Tips cepat" },
  { id: "masalah", label: "Troubleshooting" },
  { id: "faq", label: "FAQ" },
];

const STATUSES = [
  {
    code: "H",
    label: "Hadir",
    badge: "bg-emerald-50 text-emerald-700",
    when: "Hari kerja, dengan jam masuk & pulang.",
    result: "Excel: kolom F. Surat: Hadir.",
  },
  {
    code: "C",
    label: "Cuti",
    badge: "bg-sky-50 text-sky-700",
    when: "Cuti tahunan atau keperluan pribadi.",
    result: "Jam dikosongkan otomatis. Excel: G. Surat: Cuti.",
  },
  {
    code: "I",
    label: "Izin",
    badge: "bg-amber-50 text-amber-700",
    when: "Izin tidak masuk kerja.",
    result: "Jam dikosongkan otomatis. Excel: H. Surat: Izin.",
  },
  {
    code: "S",
    label: "Sakit",
    badge: "bg-rose-50 text-rose-700",
    when: "Sakit dengan/tanpa surat dokter.",
    result: "Jam dikosongkan otomatis. Excel: I. Surat: Sakit.",
  },
  {
    code: "L",
    label: "Lembur",
    badge: "bg-violet-50 text-violet-700",
    when: "Bekerja di luar jam kerja, atau masuk di weekend/hari libur.",
    result:
      "Hari kerja: Excel F+J, Surat Hadir. Weekend/libur: Excel J, Surat Lembur.",
  },
];

const TROUBLESHOOTING = [
  {
    symptom: "Baris berwarna merah",
    cause: "Jam masuk/pulang belum lengkap, jam tanpa status, atau H/L tanpa jam & kegiatan.",
    solution:
      "Lengkapi jam/status/kegiatan. Baris merah tetap bisa disimpan dan diekspor.",
  },
  {
    symptom: "Muncul “Data sudah berubah”",
    cause: "Timesheet yang sama dibuka/diubah di tab atau perangkat lain.",
    solution: "Klik Muat ulang, lalu ulangi perubahan yang belum tersimpan.",
  },
  {
    symptom: "Timesheet untuk periode tersebut sudah ada",
    cause: "Satu periode hanya boleh punya satu timesheet.",
    solution: "Buka timesheet yang sudah ada dari dashboard.",
  },
  {
    symptom: "PDF tidak berisi data untuk periode ini",
    cause: "PDF DigiHC yang diunggah bukan untuk bulan/tahun timesheet tersebut.",
    solution: "Pastikan periode PDF sama dengan periode timesheet.",
  },
  {
    symptom: "Gagal membuat Surat Kehadiran",
    cause: "Belum ada entri yang memiliki status atau jam.",
    solution: "Isi tabel terlebih dahulu, lalu generate ulang.",
  },
  {
    symptom: "Header Excel kosong",
    cause: "Profil belum lengkap (NPP, divisi, departemen, kelompok).",
    solution: "Lengkapi menu Profil, lalu generate ulang.",
  },
  {
    symptom: "Hari libur tidak terdeteksi",
    cause: "Data hari libur untuk tahun tersebut belum tersedia.",
    solution:
      "Hubungi pengelola aplikasi untuk menambahkan data SKB tahun terkait.",
  },
];

const FAQS = [
  {
    question: "Apakah jam masuk dan pulang wajib diisi?",
    answer:
      "Tidak wajib untuk menyimpan. Baris yang jamnya belum lengkap hanya ditandai merah sebagai pengingat, tetapi tetap bisa disimpan dan diekspor.",
  },
  {
    question: "Bisakah membuat dua timesheet untuk bulan yang sama?",
    answer:
      "Tidak. Kombinasi pengguna, bulan, dan tahun bersifat unik. Buka timesheet yang sudah ada dari dashboard.",
  },
  {
    question: "Apakah impor DigiHC menghapus Kegiatan yang sudah saya tulis?",
    answer:
      "Tidak. Impor hanya memperbarui jam masuk, jam pulang, dan status. Project, Project Code, AIP Fitur, Aplikasi Terdampak, dan Kegiatan tetap dipertahankan.",
  },
  {
    question: "Apakah file Excel/Surat disimpan di server?",
    answer:
      "Tidak. File dibuat saat tombol Generate ditekan, langsung diunduh, lalu tidak disimpan sebagai riwayat.",
  },
  {
    question: "Bagaimana jika saya bekerja melewati tengah malam?",
    answer:
      "Total jam dihitung otomatis sebagai hari berikutnya. Contoh 22:00–06:00 menghasilkan 8:00.",
  },
  {
    question: "Apakah saya bisa mengedit setelah file dibuat?",
    answer:
      "Bisa. Perubahan tersimpan di database; tekan Generate lagi untuk mendapatkan file terbaru.",
  },
  {
    question: "Kenapa status Lembur di hari kerja juga dihitung Hadir?",
    answer:
      "Sesuai aturan perusahaan: lembur di hari kerja tetap dihitung hadir (Excel kolom F dan J). Di weekend/hari libur, status dihitung lembur saja.",
  },
  {
    question: "Apakah data timesheet bulan lalu bisa dipulihkan?",
    answer:
      "Hanya timesheet bulan berjalan yang dihapus yang bisa dipulihkan. Timesheet periode lama dihapus permanen, dan cron juga membersihkan data lama.",
  },
];

const CALLOUT_STYLES = {
  info: "border-brand-200 bg-brand-50/70 text-brand-900",
  warning: "border-amber-200 bg-amber-50/80 text-amber-900",
  success: "border-emerald-200 bg-emerald-50/80 text-emerald-900",
  danger: "border-red-200 bg-red-50/80 text-red-900",
} as const;

type CalloutTone = keyof typeof CALLOUT_STYLES;

function Callout({
  tone = "info",
  title,
  children,
}: {
  tone?: CalloutTone;
  title: string;
  children: ReactNode;
}) {
  return (
    <div className={`rounded-xl border px-4 py-3 text-sm ${CALLOUT_STYLES[tone]}`}>
      <p className="font-semibold">{title}</p>
      <div className="mt-1 space-y-1 text-[13px] leading-relaxed">{children}</div>
    </div>
  );
}

function Step({
  id,
  number,
  title,
  summary,
  children,
}: {
  id: string;
  number: number;
  title: string;
  summary?: string;
  children: ReactNode;
}) {
  return (
    <section id={id} className="card scroll-mt-20 p-5 sm:p-6">
      <div className="flex items-start gap-3">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-600 text-sm font-bold text-white">
          {number}
        </span>
        <div className="min-w-0">
          <h2 className="text-lg font-semibold text-slate-900">{title}</h2>
          {summary ? (
            <p className="mt-1 text-sm leading-relaxed text-slate-500">{summary}</p>
          ) : null}
        </div>
      </div>
      <div className="mt-4 space-y-3 text-sm leading-relaxed text-slate-700">
        {children}
      </div>
    </section>
  );
}

function ContentsNav({ className = "" }: { className?: string }) {
  return (
    <nav className={`grid grid-cols-2 gap-1 text-sm lg:grid-cols-1 ${className}`}>
      {CONTENTS.map((item, index) => (
        <a
          key={item.id}
          href={`#${item.id}`}
          className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
        >
          <span className="w-5 shrink-0 text-[11px] font-semibold text-slate-400">
            {String(index + 1).padStart(2, "0")}
          </span>
          {item.label}
        </a>
      ))}
    </nav>
  );
}

export default async function HowToUsePage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const userName = session.user.name ?? "Pengguna";
  const holidayYears = supportedHolidayYears();
  const holidayInfo = holidayYears.length > 0 ? holidayYears.join(", ") : "belum tersedia";
  const templateNames = TIMESHEET_TEMPLATES.map((template) => template.name).join(", ");

  return (
    <div className="min-h-screen">
      <AppHeader userName={userName} active="how-to-use" />

      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
        <section className="card mb-6 overflow-hidden">
          <div className="bg-gradient-to-br from-brand-600 via-brand-700 to-brand-800 px-5 py-7 text-white sm:px-8 sm:py-8">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-brand-100">
              Panduan Pengguna
            </p>
            <h1 className="mt-2 text-2xl font-bold sm:text-3xl">
              Cara Pakai Timesheet App
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-brand-100">
              Panduan singkat dari membuat akun sampai mengunduh file Excel dan Surat
              Pernyataan Kehadiran. Ikuti langkahnya sesuai urutan, atau lompat ke bagian
              yang Anda butuhkan.
            </p>
            <div className="mt-5 flex flex-col gap-2 sm:flex-row sm:flex-wrap">
              <Link
                href="/dashboard"
                className="btn w-full bg-white text-brand-700 hover:bg-brand-50 focus:ring-white/60 sm:w-auto"
              >
                Buka dashboard
              </Link>
              <Link
                href="/dashboard/profile"
                className="btn w-full border border-white/30 bg-white/10 text-white hover:bg-white/20 focus:ring-white/40 sm:w-auto"
              >
                Lengkapi profil
              </Link>
            </div>
            <div className="mt-6 flex flex-wrap gap-2 text-xs text-brand-50">
              <span className="rounded-full border border-white/20 bg-white/10 px-3 py-1">
                1 periode = 1 timesheet
              </span>
              <span className="rounded-full border border-white/20 bg-white/10 px-3 py-1">
                Hanya baris berubah yang dikirim
              </span>
              <span className="rounded-full border border-white/20 bg-white/10 px-3 py-1">
                Excel dari template resmi
              </span>
              <span className="rounded-full border border-white/20 bg-white/10 px-3 py-1">
                Bisa dipulihkan di bulan berjalan
              </span>
            </div>
          </div>
        </section>

        <div className="grid gap-6 lg:grid-cols-[230px_minmax(0,1fr)] lg:items-start">
          <aside className="lg:sticky lg:top-6">
            <details className="card p-4 lg:hidden">
              <summary className="cursor-pointer text-sm font-semibold text-slate-700">
                Daftar isi
              </summary>
              <ContentsNav className="mt-3" />
            </details>
            <div className="card hidden p-4 lg:block">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                Daftar isi
              </p>
              <ContentsNav className="mt-2" />
            </div>
            <div className="card mt-3 hidden p-4 text-xs leading-relaxed text-slate-500 lg:block">
              <p className="font-semibold text-slate-700">Alur kilat</p>
              <p className="mt-1">
                Profil → buat timesheet → isi tabel → simpan → generate Excel/Surat.
              </p>
              <Link
                href="/dashboard"
                className="mt-3 inline-flex font-semibold text-brand-700 hover:underline"
              >
                Buka dashboard →
              </Link>
            </div>
          </aside>

          <div className="space-y-5">
            <Step
              id="mulai"
              number={1}
              title="Mulai & login"
              summary="Siapkan akun lalu masuk ke aplikasi."
            >
              <ol className="list-decimal space-y-1.5 pl-5">
                <li>
                  Buka halaman <strong>Daftar</strong> dan isi nama, email, serta password
                  (minimal 6 karakter).
                </li>
                <li>
                  Setelah akun dibuat, masuk melalui halaman <strong>Login</strong>.
                </li>
                <li>
                  Anda akan diarahkan ke dashboard berisi daftar timesheet dan panel
                  pembuatan timesheet.
                </li>
              </ol>
              <Callout tone="info" title="Email tidak dapat diubah">
                <p>
                  Email dipakai sebagai identitas login. Pastikan penulisannya benar saat
                  mendaftar.
                </p>
              </Callout>
            </Step>

            <Step
              id="profil"
              number={2}
              title="Lengkapi profil"
              summary="Data profil mengisi header Excel dan blok tanda tangan."
            >
              <p>Buka menu <strong>Profil</strong>, lalu lengkapi:</p>
              <ul className="list-disc space-y-1.5 pl-5">
                <li>
                  <strong>Nama lengkap</strong>, <strong>NPP BNI</strong>,{" "}
                  <strong>Divisi</strong>, <strong>Departemen</strong>, dan{" "}
                  <strong>Kelompok</strong>.
                </li>
                <li>
                  <strong>Diperiksa oleh</strong> dan <strong>Disetujui oleh</strong> —
                  nama ini tercetak pada blok tanda tangan Excel.
                </li>
                <li>
                  <strong>Tanda tangan</strong> (opsional): unggah gambar PNG/JPG maksimal
                  5 MB. Gambar otomatis diperkecil agar ringan.
                </li>
              </ul>
              <Callout tone="warning" title="Lengkapi sebelum generate">
                <p>
                  NPP, divisi, departemen, dan kelompok yang kosong membuat header Excel
                  tidak lengkap. Tanda tangan hanya ditempel pada bagian Pemohon.
                </p>
              </Callout>
            </Step>

            <Step
              id="buat"
              number={3}
              title="Buat timesheet"
              summary="Satu bulan satu timesheet."
            >
              <ol className="list-decimal space-y-1.5 pl-5">
                <li>
                  Di dashboard, buka panel <strong>Buat timesheet</strong>.
                </li>
                <li>
                  Pilih <strong>bulan</strong>, <strong>tahun</strong>, dan{" "}
                  <strong>template</strong>.
                </li>
                <li>
                  Klik <strong>Buat timesheet</strong>. Anda langsung masuk ke editor
                  dengan jumlah baris sesuai jumlah hari pada bulan tersebut.
                </li>
              </ol>
              <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-[13px] text-slate-600">
                <p>
                  Template yang tersedia saat ini:{" "}
                  <strong>{templateNames || "—"}</strong>. Template default dapat diatur
                  di menu <strong>Template</strong>.
                </p>
                <p className="mt-1">
                  Hari libur nasional dan cuti bersama terdeteksi otomatis (data saat ini:{" "}
                  <strong>{holidayInfo}</strong>).
                </p>
              </div>
              <Callout tone="info" title="Periode sudah ada?">
                <p>
                  Kombinasi pengguna + bulan + tahun bersifat unik. Jika timesheet periode
                  tersebut sudah dibuat, buka dari daftar di dashboard.
                </p>
              </Callout>
            </Step>

            <Step
              id="isi"
              number={4}
              title="Isi tabel harian"
              summary="Isi jam, status, project, dan kegiatan sesuai aktivitas."
            >
              <ul className="list-disc space-y-1.5 pl-5">
                <li>
                  <strong>Jam masuk/pulang</strong> diisi format 24 jam. Total jam kerja
                  dihitung otomatis; shift lewat tengah malam tetap dihitung benar.
                </li>
                <li>
                  <strong>Status kehadiran</strong> dipilih dari daftar. Status C/I/S
                  otomatis mengosongkan jam.
                </li>
                <li>
                  <strong>Project, Project Code, AIP Fitur, Aplikasi Terdampak</strong>{" "}
                  hanya aktif pada hari kerja atau saat status H/L di weekend/hari libur.
                </li>
                <li>
                  <strong>Kegiatan</strong> boleh diisi tanpa jam masuk/pulang (contoh:
                  cuti, dinas luar, atau aktivitas yang jamnya menyusul).
                </li>
              </ul>

              <div className="space-y-2 md:hidden">
                {STATUSES.map((status) => (
                  <div
                    key={status.code}
                    className="rounded-xl border border-slate-200 p-3"
                  >
                    <div className="flex items-center gap-2">
                      <span className={`badge ${status.badge}`}>{status.code}</span>
                      <span className="text-sm font-semibold text-slate-800">
                        {status.label}
                      </span>
                    </div>
                    <p className="mt-2 text-[13px] leading-relaxed text-slate-600">
                      <span className="font-medium text-slate-500">Kapan: </span>
                      {status.when}
                    </p>
                    <p className="mt-1 text-[13px] leading-relaxed text-slate-600">
                      <span className="font-medium text-slate-500">Hasil: </span>
                      {status.result}
                    </p>
                  </div>
                ))}
              </div>

              <div className="hidden overflow-x-auto rounded-xl border border-slate-200 md:block">
                <table className="w-full min-w-[640px] border-collapse text-sm">
                  <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
                    <tr>
                      <th className="px-3 py-2">Kode</th>
                      <th className="px-3 py-2">Status</th>
                      <th className="px-3 py-2">Kapan dipakai</th>
                      <th className="px-3 py-2">Hasil di Excel/Surat</th>
                    </tr>
                  </thead>
                  <tbody>
                    {STATUSES.map((status) => (
                      <tr key={status.code} className="border-t border-slate-100 align-top">
                        <td className="px-3 py-2">
                          <span className={`badge ${status.badge}`}>{status.code}</span>
                        </td>
                        <td className="px-3 py-2 font-medium text-slate-800">
                          {status.label}
                        </td>
                        <td className="px-3 py-2 text-slate-600">{status.when}</td>
                        <td className="px-3 py-2 text-slate-600">{status.result}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-[13px] text-slate-600">
                <p className="font-semibold text-slate-700">Isi cepat satu kolom</p>
                <p className="mt-1">
                  Centang kotak di header kolom <strong>Project</strong>,{" "}
                  <strong>Project Code</strong>, <strong>AIP Fitur</strong>, atau{" "}
                  <strong>Aplikasi Terdampak</strong> untuk menyalin nilai teratas ke semua
                  baris yang diizinkan. Hilangkan centang untuk mengosongkan semua baris
                  kecuali baris paling atas.
                </p>
              </div>

              <Callout tone="warning" title="Baris merah = pengingat, bukan larangan">
                <p>
                  Baris ditandai merah bila jam belum berpasangan, jam terisi tetapi status
                  kosong, atau status H/L belum punya jam dan Kegiatan. Baris tersebut tetap
                  bisa disimpan dan diekspor.
                </p>
              </Callout>

              <Callout tone="info" title="Weekend dan hari libur">
                <p>
                  Baris Sabtu/Minggu diberi latar abu-abu, hari libur diberi latar amber
                  beserta namanya. Masuk pada weekend/hari libur dihitung{" "}
                  <strong>Lembur (L)</strong>, bukan Hadir. Isi status H/L terlebih dahulu
                  agar kolom project aktif.
                </p>
              </Callout>
            </Step>

            <Step
              id="digihc"
              number={5}
              title="Impor DigiHC (opsional)"
              summary="Isi jam dan status otomatis dari laporan kehadiran PDF."
            >
              <ol className="list-decimal space-y-1.5 pl-5">
                <li>
                  Klik <strong>Impor DigiHC</strong>, lalu pilih file PDF (maksimal 10 MB).
                </li>
                <li>
                  Periksa <strong>pratinjau</strong>: tanggal, jam masuk, jam pulang, dan
                  status. Peringatan ditampilkan bila ada jam tidak lengkap atau kode tidak
                  dikenal.
                </li>
                <li>
                  Klik <strong>Terapkan ke tabel</strong>, lalu <strong>Simpan</strong>.
                </li>
              </ol>
              <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-[13px] text-slate-600">
                <p className="font-semibold text-slate-700">Aturan impor</p>
                <ul className="mt-1 list-disc space-y-1 pl-5">
                  <li>Hanya baris sesuai periode timesheet yang diterapkan.</li>
                  <li>Kode libur (LIB) tidak memberi status; jam pada weekend/hari libur dihitung Lembur (L).</li>
                  <li>Pulang pukul 21:30 atau lebih dihitung Lembur (L).</li>
                  <li>Masuk di weekend/hari libur dihitung Lembur (L).</li>
                  <li>Kegiatan dan kolom project yang sudah ada tidak dihapus.</li>
                </ul>
              </div>
              <Callout tone="info" title="Periksa sebelum menerapkan">
                <p>
                  Pratinjau adalah kesempatan terakhir untuk memeriksa data. Setelah
                  diterapkan, perubahan tetap bisa diedit manual sebelum disimpan.
                </p>
              </Callout>
            </Step>

            <Step
              id="simpan"
              number={6}
              title="Simpan & tangani konflik"
              summary="Simpan hanya mengirim baris yang berubah."
            >
              <ul className="list-disc space-y-1.5 pl-5">
                <li>
                  Klik <strong>Simpan</strong>. Hanya baris yang berubah yang dikirim ke
                  server; jika tidak ada perubahan, muncul info dan tidak ada request.
                </li>
                <li>
                  <strong>Generate Excel/Surat</strong> otomatis menyimpan perubahan yang
                  belum tersimpan lebih dulu.
                </li>
                <li>
                  Jika timesheet diubah di tab/perangkat lain, muncul banner dan dialog{" "}
                  <strong>Data sudah berubah</strong>. Klik <strong>Muat ulang</strong>{" "}
                  untuk mengambil data terbaru.
                </li>
              </ul>
              <Callout tone="warning" title="Hindari dua tab sekaligus">
                <p>
                  Perubahan dari tab lama tidak digabung otomatis. Muat ulang sebelum
                  melanjutkan agar pekerjaan tidak tertimpa.
                </p>
              </Callout>
            </Step>

            <Step
              id="excel"
              number={7}
              title="Generate Excel"
              summary="Unduh timesheet siap cetak sesuai template resmi."
            >
              <ol className="list-decimal space-y-1.5 pl-5">
                <li>
                  Klik <strong>Generate Excel</strong>. File langsung terunduh.
                </li>
                <li>
                  Buka dengan Excel/LibreOffice. Layout, logo, tanda tangan, dan pengaturan
                  cetak mengikuti template.
                </li>
              </ol>
              <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-[13px] text-slate-600">
                <p className="font-semibold text-slate-700">Nama file</p>
                <code className="mt-1 block overflow-x-auto rounded-lg bg-slate-900 px-3 py-2 text-xs text-slate-100">
                  Timesheet_Nov_2026_ SDD_Nama-Anda.xlsx
                </code>
                <p className="mt-2">Isi file:</p>
                <ul className="mt-1 list-disc space-y-1 pl-5">
                  <li>Header Nama, NPP, Divisi, Departemen, Kelompok, dan Periode.</li>
                  <li>
                    Baris harian sesuai jumlah hari, dengan status, project, dan kegiatan.
                  </li>
                  <li>Rekap jumlah H/C/I/S/L yang dihitung otomatis.</li>
                  <li>Blok tanda tangan Pemohon, Diperiksa, dan Disetujui.</li>
                  <li>A4 landscape, 1 halaman lebar, siap cetak.</li>
                </ul>
              </div>
              <Callout tone="info" title="Perlu revisi?">
                <p>
                  Edit tabel lalu generate ulang. File lama tidak berubah; file baru dibuat
                  dari data terbaru.
                </p>
              </Callout>
            </Step>

            <Step
              id="surat"
              number={8}
              title="Generate Surat Pernyataan Kehadiran"
              summary="Buat surat .docx dari data timesheet yang sama."
            >
              <ol className="list-decimal space-y-1.5 pl-5">
                <li>
                  Klik <strong>Generate Surat Kehadiran</strong>.
                </li>
                <li>
                  File <strong>.docx</strong> langsung terunduh dan dapat diedit di Word.
                </li>
              </ol>
              <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-[13px] text-slate-600">
                <p className="font-semibold text-slate-700">Nama file</p>
                <code className="mt-1 block overflow-x-auto rounded-lg bg-slate-900 px-3 py-2 text-xs text-slate-100">
                  Surat Pernyataan Kehadiran OS BNI - Nama-Anda - November 2026.docx
                </code>
                <p className="mt-2">
                  Hanya entri yang memiliki status atau jam yang dimasukkan ke tabel surat.
                  Lembur di hari kerja ditulis <strong>Hadir</strong>; lembur di
                  weekend/hari libur tetap <strong>Lembur</strong>.
                </p>
              </div>
              <Callout tone="warning" title="Belum ada data kehadiran">
                <p>
                  Surat tidak dapat dibuat jika tabel belum berisi status atau jam. Isi
                  timesheet terlebih dahulu.
                </p>
              </Callout>
            </Step>

            <Step
              id="hapus"
              number={9}
              title="Hapus & pulihkan timesheet"
              summary="Timesheet bulan berjalan masih bisa dikembalikan."
            >
              <ul className="list-disc space-y-1.5 pl-5">
                <li>
                  Klik <strong>Hapus</strong> di editor, lalu konfirmasi.
                </li>
                <li>
                  Timesheet <strong>bulan berjalan</strong> dicadangkan dan muncul di
                  dashboard pada panel <strong>Data terhapus bulan ini</strong>.
                </li>
                <li>
                  Klik <strong>Pulihkan</strong> untuk membuat ulang timesheet beserta
                  seluruh entrinya.
                </li>
                <li>Timesheet periode lama dihapus permanen tanpa cadangan.</li>
              </ul>
              <Callout tone="danger" title="Pemulihan hanya untuk bulan berjalan">
                <p>
                  Pemulihan ditolak jika timesheet periode tersebut sudah ada. Cadangan lama
                  dibersihkan otomatis setelah bulan berjalan lewat.
                </p>
              </Callout>
            </Step>

            <Step
              id="cleanup"
              number={10}
              title="Auto-cleanup timesheet"
              summary="Data lama dihapus otomatis setiap awal bulan."
            >
              <p>
                Setiap <strong>tanggal 10 pukul 00.00 WIB</strong>, sistem menghapus semua
                timesheet <strong>sebelum bulan berjalan</strong> untuk seluruh pengguna.
                Contoh: pada 10 Desember 2026, timesheet Januari–November 2026 dihapus;
                timesheet Desember 2026 tetap disimpan.
              </p>
              <Callout tone="danger" title="Unduh sebelum tanggal 10">
                <p>
                  File Excel dan Surat yang dibutuhkan harus sudah diunduh sebelum jadwal
                  tersebut. Data yang dihapus cron tidak dapat dipulihkan.
                </p>
              </Callout>
            </Step>

            <section id="tips" className="card scroll-mt-20 p-5 sm:p-6">
              <h2 className="text-lg font-semibold text-slate-900">Tips cepat</h2>
              <p className="mt-1 text-sm text-slate-500">
                Kebiasaan kecil yang membuat pengisian lebih cepat dan aman.
              </p>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                {[
                  {
                    title: "Isi Kegiatan lebih dulu",
                    text: "Kegiatan boleh diisi tanpa jam. Lengkapi jam kapan pun tersedia.",
                  },
                  {
                    title: "Manfaatkan checkbox kolom",
                    text: "Isi satu baris, lalu centang header untuk menyalin ke semua baris.",
                  },
                  {
                    title: "Jangan takut baris merah",
                    text: "Penanda merah hanya pengingat; simpan dan ekspor tetap diizinkan.",
                  },
                  {
                    title: "Perbarui profil & TTD",
                    text: "Header dan tanda tangan Excel diambil dari profil saat generate.",
                  },
                  {
                    title: "Periksa pratinjau DigiHC",
                    text: "Pastikan tanggal, jam, dan status sudah benar sebelum diterapkan.",
                  },
                  {
                    title: "Satu tab saja",
                    text: "Hindari membuka timesheet yang sama di beberapa tab/perangkat.",
                  },
                ].map((tip) => (
                  <div
                    key={tip.title}
                    className="rounded-xl border border-slate-200 bg-slate-50 p-4"
                  >
                    <p className="text-sm font-semibold text-slate-800">{tip.title}</p>
                    <p className="mt-1 text-[13px] leading-relaxed text-slate-600">
                      {tip.text}
                    </p>
                  </div>
                ))}
              </div>
            </section>

            <section id="masalah" className="card scroll-mt-20 p-5 sm:p-6">
              <h2 className="text-lg font-semibold text-slate-900">Troubleshooting</h2>
              <p className="mt-1 text-sm text-slate-500">
                Gejala yang sering muncul beserta solusinya.
              </p>
              <div className="mt-4 space-y-2 md:hidden">
                {TROUBLESHOOTING.map((item) => (
                  <div
                    key={item.symptom}
                    className="rounded-xl border border-slate-200 p-3"
                  >
                    <p className="text-sm font-semibold text-slate-800">
                      {item.symptom}
                    </p>
                    <p className="mt-2 text-[13px] leading-relaxed text-slate-600">
                      <span className="font-medium text-slate-500">Penyebab: </span>
                      {item.cause}
                    </p>
                    <p className="mt-1 text-[13px] leading-relaxed text-slate-600">
                      <span className="font-medium text-slate-500">Solusi: </span>
                      {item.solution}
                    </p>
                  </div>
                ))}
              </div>
              <div className="mt-4 hidden overflow-x-auto rounded-xl border border-slate-200 md:block">
                <table className="w-full min-w-[640px] border-collapse text-sm">
                  <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
                    <tr>
                      <th className="px-3 py-2">Gejala</th>
                      <th className="px-3 py-2">Penyebab</th>
                      <th className="px-3 py-2">Solusi</th>
                    </tr>
                  </thead>
                  <tbody>
                    {TROUBLESHOOTING.map((item) => (
                      <tr
                        key={item.symptom}
                        className="border-t border-slate-100 align-top"
                      >
                        <td className="px-3 py-2 font-medium text-slate-800">
                          {item.symptom}
                        </td>
                        <td className="px-3 py-2 text-slate-600">{item.cause}</td>
                        <td className="px-3 py-2 text-slate-600">{item.solution}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            <section id="faq" className="card scroll-mt-20 p-5 sm:p-6">
              <h2 className="text-lg font-semibold text-slate-900">FAQ</h2>
              <p className="mt-1 text-sm text-slate-500">
                Pertanyaan yang paling sering ditanyakan.
              </p>
              <div className="mt-4 space-y-2">
                {FAQS.map((faq) => (
                  <details
                    key={faq.question}
                    className="rounded-xl border border-slate-200 bg-white px-4 py-3"
                  >
                    <summary className="cursor-pointer text-sm font-semibold text-slate-800">
                      {faq.question}
                    </summary>
                    <p className="mt-2 text-[13px] leading-relaxed text-slate-600">
                      {faq.answer}
                    </p>
                  </details>
                ))}
              </div>
            </section>

            <section className="card flex flex-col items-start justify-between gap-4 p-5 sm:flex-row sm:items-center sm:p-6">
              <div>
                <h2 className="text-lg font-semibold text-slate-900">Siap mulai?</h2>
                <p className="mt-1 text-sm text-slate-500">
                  Buat timesheet pertama atau lengkapi profil Anda terlebih dahulu.
                </p>
              </div>
              <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:flex-wrap">
                <Link
                  href="/dashboard"
                  className="btn-primary w-full sm:w-auto"
                >
                  Buka dashboard
                </Link>
                <Link
                  href="/dashboard/profile"
                  className="btn-secondary w-full sm:w-auto"
                >
                  Lengkapi profil
                </Link>
              </div>
            </section>
          </div>
        </div>
      </main>
    </div>
  );
}
