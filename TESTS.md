# Audit dan pengujian V3.0 Final

Pengujian memakai file sintetis, Chrome desktop, Node.js 24.24.0, FFmpeg dan FFprobe 7.1.6. File pengguna tidak diperlukan. Hasil ini berlaku untuk kumpulan uji di bawah. File di luar cakupan, bitstream khusus dan format dari pembuat lain dapat memberi hasil berbeda.

## Hasil batch

| Pengamatan | Chrome | Agen lokal |
| --- | ---: | ---: |
| Input | 100 | 100 |
| Salinan terverifikasi | 88 | 88 |
| Perlu diperiksa | 7 | 7 |
| Gagal | 5 | 5 |
| Anggota ZIP | 88 | 88 |

- Batch 2,83 MiB memakai 14 pasangan konten valid yang diulang dengan nama kembar dan 12 kasus negatif. Salinan terdiri atas 46 audio dengan judul, artis dan sampul baru, 24 gambar statis, 12 video dan 6 PDF. Nama dalam ZIP unik. Semua 88 salinan dari unduhan Chrome identik byte demi byte dengan hasil agen, CRC arsip valid dan hitungan laporan JSON cocok. Tidak ada penanda privat sintetis yang tertinggal pada salinan. Input uji tidak berubah.
- Tujuh file yang ditahan meliputi data tambahan MP3, blok WAV asing, kotak M4A asing, PDF terkunci, bidang tanda tangan, FLAC terpotong dan tambahan nol setelah FLAC. Lima file gagal terdiri atas WAV, MP3, MP4, PNG dan OGG terpotong. Tidak ada yang masuk ZIP.
- Chrome berhenti setelah 4 file lolos dan berhasil melanjutkan hingga 88. Percobaan ulang 12 file tertahan mempertahankan hasil yang sudah lolos. Uji agen mencakup pembatalan sebelum proses dan di tengah proses, pengulangan setelah perbaikan input, serta penolakan tugas bersamaan dan jalur di luar folder.
- Pada pengulangan lokal dengan input identik dengan Chrome, pemindaian mesin agen berlangsung 114 ms dan pembersihan termasuk FFmpeg serta ZIP 25,21 detik. Pada pengujian ulang dengan sampel yang dibuat ulang, durasinya 294 ms dan 27,94 detik. Waktu internal ini tidak menghitung pemilihan file dan waktu memulai worker. Audio sampel umumnya satu detik. Angka ini tidak mewakili 100 lagu berdurasi penuh atau perangkat lain.
- Pemeriksaan tambahan pada konten unik membandingkan PCM serta tag dan sampul via FFmpeg dan FFprobe, dua trek video via FFmpeg, piksel berorientasi via Pillow dan render PDF via PyMuPDF.
- Empat puluh sampel FLAC tambahan lolos pada 8, 16, 44,1, 48 dan 96 kHz, mono dan stereo, input s16 dan s32, sinyal derau atau hening. Uji regresi sebelumnya mencakup 14 audio positif dan 10 negatif, kemudian 14 masukan lintas format dan 8 negatif. Sebagian sampel dipakai ulang antarset.

## Perbaikan penting

- Memeriksa footer ID3v2.4 di ujung file, data tersembunyi setelah ID3 dalam WAV, panjang header Ogg, dan kesesuaian jumlah sampel dengan tabel waktu M4A serta video.
- Pemeriksaan FLAC mengikuti batas setiap subframe, menghitung sampel dan mengecek CRC per frame. Tambahan byte nol di akhir sekarang memicu penahanan.
- Membatasi panjang nama berbasis byte UTF-8 dan meningkatkan efisiensi nomor duplikat. Memakai ulang worker dalam satu batch, memisahkan pustaka PDF, menghindari satu pemindaian tambahan saat menulis tag, dan mengalirkan ZIP agen dari file lokal.
- Server MCP stdio lulus uji protokol dan enam alat lokal. Uji kontrak API tab memakai registri tiruan. Chrome uji tidak menyediakan WebMCP sehingga integrasi WebMCP langsung masih belum terverifikasi.
- Konfigurasi Vercel statis, keluaran dist, skrip tertanam dan aset offline lolos pemeriksaan lokal. Pengujian Chrome berlangsung pada pratinjau lokal. Deployment di akun Vercel belum diuji. Tidak ada kredensial di dalam paket.

## Menjalankan kembali pengujian

Jalankan dari akar proyek dengan Node.js 22.17+, Python 3, FFmpeg dan FFprobe. Pillow serta PyMuPDF diperlukan untuk pembuatan dan validasi sampel. Gunakan direktori sementara baru. Proses pembuatan sampel dapat menimpa file dengan nama yang sama. Peringatan FFmpeg pada gambar mini dan ekor APE sintetis di uji awal dapat terjadi.

```sh
node build.js
node tests/static.cjs
node tests/browser-api.cjs
python tests/fixtures.py ../dmr-test
node tests/check.js ../dmr-test
python tests/fixtures2.py ../dmr-test
node tests/check2.js ../dmr-test
python tests/mcp.py ../dmr-test
python tests/batch.py ../dmr-test ../dmr-batch
node tests/check3.cjs ../dmr-batch
python tests/matrix.py ../dmr-matrix
node agent/cli.cjs clean --root ../dmr-matrix --zip
```

Untuk pengujian manual, pilih hanya subfolder bernomor 1 sampai 7 dari dmr-batch, tanpa DMR-results. Jalankan Deep Analyze, isi judul Tes V3 dan artis Studio untuk seluruh audio lalu pilih 1/art.jpg sebagai sampul. Jalankan Deep Clean dan unduh ZIP serta laporan JSON. Gunakan ID dari baris CLEAN hasil check3.cjs pada perintah berikut. File asli harus berasal dari batch yang sama karena pembuatan ulang dapat menghasilkan nomor seri Ogg berbeda.

```sh
python tests/compare.py ../dmr-batch/DMR-results/ID_TUGAS Hasil-metadata.zip Laporan-metadata.json
python tests/validate.py ../dmr-batch ../dmr-batch/DMR-results/ID_TUGAS
```
