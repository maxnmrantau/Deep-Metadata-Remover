# Deep Metadata Remover

**V3.0.2** · Pemrosesan lokal · 12 format · Web, CLI dan MCP

Periksa metadata tersembunyi dan bersihkan banyak file sekaligus tanpa menimpa sumber. Untuk audio, aplikasi mempertahankan data suara tanpa enkode ulang dan dapat menulis tag serta sampul baru. Hanya salinan yang lolos verifikasi yang masuk ke ZIP.

[Mulai cepat](#mulai-cepat) · [Format](#cakupan) · [Panduan agen](AGENT.md) · [Hasil audit](TESTS.md) · [GitHub dan Vercel](#github-dan-vercel)

> **Privasi** — Aplikasi web memproses file di perangkat Anda. Simpan laporan JSON secara privat karena dapat memuat nama asli, nilai tag lama dan cuplikan data. Periksa pula nama salinan sebelum membagikannya.

## Mulai cepat

Unduh dan ekstrak repositori, lalu buka `dist/index.html` di Chrome atau Edge desktop. Seluruh aplikasi sudah tersedia dalam satu file HTML. Tidak perlu instalasi, koneksi internet, atau kunci API untuk mode ini.

**Coba dalam satu menit** — Klik **Coba contoh**, buka detail WAV dan cari blok iXML. Klik **Bersihkan file**, unduh salinan, lalu pindai kembali untuk melihat hasilnya.

### Membandingkan metadata

Klik ikon metadata di samping status atau nama file untuk membuka detail. Angka 2 → 0 berarti dua temuan pada sumber dan nol pada salinan. Kolom sebelum menampilkan hasil analisis sumber. Kolom sesudah baru terisi setelah salinan akhir dipindai ulang. Tag yang sengaja ditulis akan terlihat di kolom tersebut. Laporan JSON web memuat before dan after.

### Mengolah file sendiri

1. Pilih beberapa file, satu folder, atau seret file ke halaman. **Coba contoh** membuat WAV sintetis dengan tag INFO dan iXML.
2. Jalankan **Deep Analyze** bila ingin melihat temuan terlebih dahulu. Klik baris untuk membuka detail. Setelah pemindaian, mode beralih ke **Deep Clean** dan menunggu instruksi.
3. Untuk hanya menghapus tag, langsung jalankan **Bersihkan file**. Untuk mengganti tag audio, isi **Atur tag audio** atau klik pensil di baris file. Klik **Terapkan tag** lalu **Bersihkan & tulis tag**.
4. Tinjau hasil lewat nama file. Unduh satu salinan atau ZIP. ZIP hanya memuat hasil terverifikasi. Laporan JSON terpisah memuat nama asli dan nilai tag, sehingga sebaiknya disimpan secara privat.

File sumber tetap utuh. Nama dasar tersimpan pada salinan dengan akhiran -clean atau -tagged. Nama kembar diberi nomor. Ganti nama salinan bila nama aslinya sensitif. Filter hanya mengubah tampilan, sedangkan tombol proses dan ZIP berlaku untuk seluruh antrean.

Mengganti pengaturan mengeluarkan salinan lama yang terdampak dari ZIP sampai selesai diproses kembali. Jika proses dihentikan, file yang sudah lolos tersedia untuk diunduh. Antrean dan pengaturan tag hanya berlaku selama halaman terbuka. Unduh hasil sebelum memuat ulang atau menutup halaman. Hanya preferensi tema disimpan secara lokal.

## Kontrol agen

Tombol **AI Agent** membuka panduan singkat API tab. [AGENT.md](AGENT.md) menjelaskan CLI, MCP dan API lokal dengan contoh. Gunakan Node.js 22.17+ serta FFmpeg untuk operasi tanpa browser. Versi web dan HTML offline memakai dekoder browser. Dukungan codec dan normalisasi profil sampul dapat berbeda antarlingkungan.

Antrean maksimal 5.000 file. **Hentikan proses** mempertahankan hasil yang sudah lolos. Pilih Deep Clean lalu jalankan kembali untuk melanjutkan file yang tersisa. **Ulangi tertahan** hanya menjalankan mode yang dipilih pada file gagal atau perlu diperiksa. Setelah memeriksa hasil, simpan ZIP dan unduh laporan secara terpisah.

### Contoh CLI

Jalankan dari akar proyek. Ganti `../Audio` dengan folder khusus yang berisi file yang ingin diproses.

```sh
node agent/cli.cjs scan --root ../Audio
node agent/cli.cjs clean --root ../Audio --zip
```

Setiap tugas membuat folder baru di `DMR-results/` dalam folder kerja. Perintah kedua membersihkan tanpa menambah tag. Lihat [panduan otomatisasi](AGENT.md) untuk pengaturan MCP, CSV, pembatalan dan pengulangan.

## Tag audio opsional

Mode manual menyediakan judul, artis, album, tahun, nomor trek, genre, komposer, hak cipta, komentar dan sampul. Pemrosesan selalu dimulai dari salinan yang dibersihkan. Kolom kosong tidak mempertahankan nilai lama. Tag baru hanya berlaku untuk audio. Pengaturan semua audio mengganti pengaturan sebelumnya dan berlaku pula untuk audio berikutnya selama sesi. Pengaturan satu file mengganti keseluruhan daftar untuk file itu.

Untuk satu album, gunakan **Atur tag audio** lalu **Impor CSV**. Unduh templat berdasarkan antrean. Isikan nama file termasuk ekstensi, dan satu baris untuk setiap audio yang ingin diberi tag. Gunakan UTF-8 dengan pemisah koma atau titik koma, dan tanda kutip ganda untuk teks berisi pemisah. Contoh ada di [Contoh-tag.csv](Contoh-tag.csv). Templat yang diunduh melalui aplikasi memuat nama file pilihan Anda.

- Kolom filename wajib diikuti minimal satu kolom yang didukung. Nama harus unik tanpa membedakan kapital. Nama kembar dapat diatur manual.
- Tahun empat digit. Nomor trek 1 hingga 65535. Nilai lain maksimal 240 karakter tanpa baris baru. Kolom cover diisi nama berkas sampul, misalnya Sampul.jpg.
- Pilih pula semua gambar yang tercantum pada kolom cover. Aplikasi tidak membuka alamat web atau membaca folder secara otomatis. Sampul hanya menerima JPG atau PNG sampai 5 MiB dan 16 megapiksel. Informasi foto dibersihkan sebelum sampul dimasukkan. Bila perlu, orientasi atau warna dinormalkan menjadi PNG.
- Periksa pratinjau sebelum menerapkan. Jika ada nama yang tidak cocok, perbaiki CSV terlebih dahulu. File yang tidak tercantum mempertahankan rencana tag mereka, sementara file yang cocok memakai isi baris CSV sebagai pengganti.
- Klik **Batalkan tag baru** untuk kembali ke mode pembersihan tanpa tag baru.

## Cakupan

| Format | Yang dikerjakan | Batas atau informasi teknis |
| --- | --- | --- |
| MP3 | ID3 lama, APE di ekor, Lyrics3v2, sampul, lirik dan tag privat. Menulis ID3v2.4 | MPEG Layer III. Header Xing/Info, enkoder dalam frame dan informasi jeda dipertahankan |
| WAV | INFO, bext, iXML, ID3 dan blok dikenali. Menulis INFO serta sampul ID3 APIC | RIFF PCM atau float. Sebagian pemutar tidak menampilkan sampul WAV atau kolom IMUS |
| FLAC | Komentar Vorbis, gambar, CUESHEET, padding, vendor dan tabel pencarian opsional | STREAMINFO dan frame audio dipertahankan |
| M4A | Tag iTunes, XMP yang dikenali, nama handler, bahasa dan waktu internal | AAC atau ALAC satu trek tanpa proteksi. Validasi PCM ALAC bergantung pada dukungan browser |
| OGG, Opus | Vendor, komentar Vorbis atau OpusTags, sampul. Menyusun ulang halaman header dan CRC | Satu aliran Ogg Vorbis atau Ogg Opus lengkap. Paket audio dipertahankan |
| JPG, PNG, WebP | EXIF, GPS, XMP, IPTC, komentar dan blok teks yang didukung | Gambar statis. Profil ICC untuk warna dan orientasi yang diperlukan dipertahankan |
| MP4, MOV | Metadata kontainer, waktu internal, nama pengelola dan kompresor | Kontainer standar dengan ftyp, satu mdat, tanpa fragmentasi. Informasi codec, bahasa, orientasi, watermark dan data dalam bitstream tetap ada |
| PDF | Menulis ulang objek yang dirujuk tanpa Info, XMP dan ID dokumen | PDF terenkripsi, bertanda tangan atau dengan bidang tanda tangan dilewati. Tidak menyunting halaman, formulir, anotasi atau lampiran |

M4A, MOV dan MP4 dapat mempertahankan ukuran awal karena ruang metadata dikosongkan untuk menjaga posisi data media. Beberapa blok privat dapat dikenali sebagai satu blok tanpa pembacaan semua nilai. File yang memuat watermark, steganografi atau identitas di konten utama memerlukan penanganan tersendiri. Metadata sistem berkas berada di luar cakupan.

## Cara membaca hasil

- **Dianalisis** berarti sumber sudah dipindai. Tidak ada salinan yang dihasilkan.
- **Terverifikasi** berarti struktur hasil sudah diperiksa ulang, tag yang ditargetkan sudah dibuang dan tag baru sesuai input. Audio dibandingkan melalui byte media dan sampel hasil dekode. Gambar diperiksa melalui data gambar dan dimensi hasil dekode. Video diperiksa melalui tabel sampel dan data mdat. PDF diperiksa melalui jumlah halaman dan byte aliran konten yang tetap dirujuk.
- **Perlu diperiksa** berarti ada data yang meragukan, format khusus, batas sumber daya atau dukungan dekoder yang kurang. File tidak diekspor.
- **Gagal** berarti struktur tidak valid, proses mengalami kesalahan atau hasil tidak lolos pemeriksaan. Antrean berlanjut ke file berikutnya.

Batas per file 192 MiB, PDF 48 MiB, gambar 48 MP dan 5.000 temuan. Perbandingan PCM di browser menggunakan batas 48 juta sampel gabungan, 8 kanal dan 8–96 kHz. CSV maksimal 2 MB. Tabel menampilkan 150 temuan pertama per kategori. Laporan memuat seluruh daftar dengan nilai teks maksimal 320 karakter. Penanda metadata sampul lama dipindai hingga 1 MiB pertama. Semua sampul lama yang dikenali dibuang. ZIP32 tanpa kompresi dibatasi kurang dari 4 GiB per arsip. Untuk antrean besar gunakan beberapa batch sesuai memori perangkat.

## GitHub dan Vercel

### Menyiapkan repositori

1. Buat repositori GitHub kosong. Pilih **Private** jika kode hanya untuk penggunaan sendiri.
2. Ekstrak paket sumber. Unggah isi folder hasil ekstraksi sehingga `README.md`, `vercel.json`, `build.js` dan folder `dist/` berada langsung di akar repositori. Pastikan `dist/index.html` ikut diunggah.
3. Periksa daftar file sebelum commit. Simpan audio, sampul pribadi, CSV produksi, kredensial dan laporan di luar repositori.

### Menayangkan aplikasi

Impor repositori ke Vercel. Gunakan pengaturan yang sesuai dengan [vercel.json](vercel.json).

| Pengaturan | Nilai |
| --- | --- |
| Root Directory | Folder yang memuat `vercel.json` |
| Framework Preset | Other |
| Build Command | Kosong |
| Install Command | Kosong |
| Output Directory | `dist` |
| Environment Variables | Tidak diperlukan |

Aplikasi menggunakan HTML yang sudah dibangun. CLI dan server MCP berjalan di mesin agen. Periksa akses deployment secara terpisah dari privasi repositori. Uji alur **Coba contoh** hingga unduh ZIP di Preview sebelum rilis. Paket statis sudah diuji secara lokal. Deployment langsung di Vercel belum diverifikasi.

### Mengubah kode dan menjalankan tes

Edit `src/`, lalu jalankan perintah berikut dengan Node.js 22.17 atau lebih baru. Semua dependensi build sudah disertakan.

```sh
node build.js
node tests/static.cjs
node tests/browser-api.cjs
```

Commit perubahan sumber beserta hasil build `dist/index.html` dan `agent/engine.cjs`. Untuk uji regresi lengkap, lihat [TESTS.md](TESTS.md).

## Hasil pengujian V3.0

Dari 100 input sintetis, 88 salinan lolos, 7 ditahan untuk diperiksa dan 5 file rusak ditolak. Seluruh 88 salinan yang diunduh dari Chrome identik byte demi byte dengan hasil agen lokal. Kumpulan uji mencakup file berulang dengan nama kembar dan audio pendek. Performa untuk 100 lagu berdurasi penuh belum diukur.

## Komponen pihak ketiga

Lisensi pustaka PDF tersedia di [vendor/LICENSES.txt](vendor/LICENSES.txt). Lisensi DM Sans dan Space Grotesk disertakan di folder [fonts](fonts/).
