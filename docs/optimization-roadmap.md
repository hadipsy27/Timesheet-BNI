# Roadmap Optimasi Timesheet

Dicatat: 8 Desember 2026
Konteks: saat menyimpan, aplikasi sebelumnya mengirim **seluruh baris (28–31 hari)** sehingga semua entri di-upsert ulang meskipun hanya satu sel yang diubah.

## Ide 1 — Kirim hanya baris yang berubah (granular save)

**Status: DITERAPKAN (8 Desember 2026)**

- Editor mencatat tanggal yang benar-benar berubah (`dirtyEntriesRef`) saat sel diedit atau hasil impor DigiHC diterapkan.
- Saat Simpan, payload `entries` hanya berisi baris yang berubah. Baris lain tidak disentuh di database.
- Template/status hanya dikirim jika ikut berubah.
- Jika tidak ada perubahan, tidak ada request PATCH (muncul info "Tidak ada perubahan untuk disimpan").
- Versi edit disimpan per tanggal agar perubahan yang terjadi saat request berjalan tidak ikut terhapus dari antrean.
- Efek samping positif: hari yang tidak pernah disentuh tidak lagi dibuatkan record kosong saat simpan pertama.

## Ide 2 — Auto-save per sel dengan debounce

- Simpan otomatis beberapa saat setelah user berhenti mengetik (mis. 800 ms), per baris/sel.
- Tampilkan indikator "Menyimpan…" / "Tersimpan" di dekat tabel.
- Tetap sediakan tombol Simpan manual sebagai fallback.
- Perlu penanganan antrean request agar perubahan berurutan tidak saling menimpa.

## Ide 3 — Optimistic concurrency (cegah tab lama menimpa data baru)

**Status: DITERAPKAN (8 Desember 2026)**

- Client menyimpan `updatedAt` terakhir (`updatedAtRef`) dan mengirimkannya pada setiap PATCH.
- Server melakukan `updateMany` dengan syarat `id` + `updatedAt` yang sama, lalu menaikkan `updatedAt` secara atomik di dalam transaksi.
- Jika versi sudah berbeda, server membalas **409** dan tidak menulis entri apa pun.
- Jika `updatedAt` tidak dikirim, server membalas **428**.
- Client menampilkan dialog "Data sudah berubah" dengan opsi **Muat ulang**.
- Deteksi lebih awal tanpa menunggu Simpan:
  - **BroadcastChannel** memberi tahu tab lain di browser yang sama seketika setelah simpan berhasil.
  - **Polling ringan** ke `GET /api/timesheets/[id]/version` setiap 8 detik, saat tab kembali fokus, dan saat tab kembali terlihat.
  - Saat terdeteksi, muncul banner + toast; begitu pengguna mencoba mengubah sel atau menyimpan, muncul dialog konflik.
- Setelah simpan berhasil, client memperbarui `updatedAtRef` dari respons server.
- Melindungi dari kasus dua tab/perangkat membuka timesheet yang sama.

Catatan pengujian:
- PATCH dengan `updatedAt` benar → 200, `updatedAt` berubah.
- PATCH berikutnya memakai `updatedAt` lama → 409, tidak ada entri yang ikut tertulis.
- PATCH dengan `updatedAt` terbaru → 200.
- PATCH tanpa `updatedAt` → 428.

## Ide 4 — Jangan buat record kosong

- Saat ini baris yang pernah disentuh lalu dikosongkan tetap di-upsert sebagai record berisi `null`.
- Opsi: hapus record jika semua field kosong, atau jangan kirim baris yang seluruh nilainya kosong.
- Sebagian sudah teratasi oleh Ide 1 untuk hari yang tidak pernah disentuh; Ide 4 menangani baris yang sempat diisi lalu dikosongkan.
- Perlu keputusan bisnis: apakah baris kosong memang perlu disimpan untuk penanda "sudah diperiksa".

## Catatan pengujian Ide 1

- Ubah satu sel (mis. jam pulang tanggal 12) → request hanya berisi 1 entri.
- Ubah beberapa hari → hanya tanggal tersebut yang dikirim.
- Impor DigiHC → hanya tanggal yang nilainya berubah yang dikirim.
- Ganti template/status tanpa mengubah entri → PATCH tetap mengirim perubahan meta.
- Simpan tanpa perubahan → tidak ada request, muncul toast info.
- Generate Excel/Surat tetap menyimpan perubahan yang belum tersimpan sebelum ekspor.
