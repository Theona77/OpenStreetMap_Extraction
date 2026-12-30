# Hasil pengujian black box

Dijalankan 30-12-2026 01:32 oleh `05_pengujian_website.ipynb` (Playwright 1.66.1, Node v24.21.0, Chrome headless).

**42 dari 42 kasus berhasil.**

| ID | Fitur | Teknik | Skenario | Langkah / masukan | Hasil yang diharapkan | Hasil | Bukti |
|---|---|---|---|---|---|---|---|
| BB-01 | Memuat website | EP valid | Membuka halaman utama | Buka / | Judul, 4 tab, peta, legenda, dan jumlah coffee shop (578) tampil tanpa error | Berhasil | BB-01.png |
| BB-02 | Memuat website | EP tidak valid | File data gagal dimuat | Buka / dengan grid.geojson dibuat 404 | Muncul pesan "Gagal memuat data" | Berhasil | BB-02.png |
| BB-03 | Peta · jenis kawasan | EP valid | Legenda K-Means sesuai data | Buka /, mode warna Jenis kawasan, algoritma K-Means | Jumlah sel per kawasan di legenda = jumlah di grid.geojson | Berhasil | BB-03.png |
| BB-04 | Peta · ganti algoritma | EP valid | Beralih ke HDBSCAN | Klik tombol HDBSCAN | Legenda memuat kawasan noise sesuai data dan URL berisi alg=hdb | Berhasil | BB-04.png |
| BB-05 | Peta · nomor cluster | EP valid | Mode warna Nomor cluster | Pilih radio Nomor cluster | Legenda berisi satu baris per cluster K-Means (3 baris) | Berhasil | BB-05.png |
| BB-06 | Peta · nilai fitur | EP valid | Mewarnai sel menurut fitur | Pilih Nilai fitur → Jarak ke kampus terdekat | Dropdown berisi 7 fitur, legenda berganti ke fitur terpilih dengan 5 kelas kuantil | Berhasil | BB-06.png |
| BB-07 | Peta · klik lokasi | EP valid | Klik peta di dalam kota | Klik tengah peta | Panel detail menampilkan kecamatan, jenis kawasan, skor, dan tabel fitur | Berhasil | BB-07.png |
| BB-08 | Peta · detail lokasi | EP valid | Detail lokasi lewat tautan ?titik= | Buka /?titik=-6.9175,107.6191 | Kecamatan dan 3 coffee shop terdekat sama dengan hasil hitung haversine dari data | Berhasil | BB-08.png |
| BB-09 | Peta · detail lokasi | EP tidak valid | Titik di luar Kota Bandung | Buka /?titik=-6.80,107.45 | Panel menampilkan "Di luar wilayah analisis" | Berhasil | BB-09.png |
| BB-10 | Peta · radius rekomendasi | BVA batas bawah | Radius minimum 0,5 km | Geser radius ke 0,5 km pada titik pusat kota | Maksimal 5 rekomendasi dan semuanya berjarak ≤ 0,5 km | Berhasil | BB-10.png |
| BB-11 | Peta · radius rekomendasi | BVA batas atas | Radius maksimum 5 km | Geser radius ke 5 km | Tepat 5 rekomendasi, semuanya ≤ 5 km, urut skor peluang menurun | Berhasil | BB-11.png |
| BB-12 | Peta · rekomendasi | EP valid | Memilih salah satu rekomendasi | Klik rekomendasi pertama | Titik terpilih pindah ke sel rekomendasi (URL ?titik= berubah) | Berhasil | BB-12.png |
| BB-13 | Peta · filter kecamatan | EP valid | Filter satu kecamatan | Pilih kecamatan Coblong | Total sel di legenda = jumlah sel Coblong di data | Berhasil | BB-13.png |
| BB-14 | Peta · lapisan | EP valid | Menampilkan lapisan fasilitas | Centang Stasiun kereta dan Kampus | Checkbox aktif, label menampilkan jumlah POI sesuai data fasilitas.json (stasiun 8, kampus 106 setelah duplikat digabung) | Berhasil | BB-14.png |
| BB-15 | Peta · panel | EP valid | Menutup panel detail | Klik × pada panel | Panel kembali ke ringkasan cluster K-Means | Berhasil | BB-15.png |
| BB-16 | Analisis · peringkat | EP valid | Peringkat 30 kecamatan | Buka tab Analisis & Laporan | Tabel berisi 30 kecamatan dengan peringkat 1–30 | Berhasil | BB-16.png |
| BB-17 | Analisis · target pasar | EP valid | Target hanya mahasiswa | Bobot Mahasiswa = 3, target lain = 0 | Urutan 5 teratas sama dengan hasil rumus skor kecamatan dari data | Berhasil | BB-17.png |
| BB-18 | Analisis · toleransi kompetisi | EP valid | Tidak masalah ramai (λ = 0) | Pilih toleransi "Tidak masalah ramai" | Urutan 5 teratas sama dengan rumus tanpa penalti kompetisi | Berhasil | BB-18.png |
| BB-19 | Analisis · sewa | EP valid | Mengisi sewa sendiri | Sewa = 5.000.000 | Modal awal = investasi + 12×sewa + 3×biaya operasional (Rp303 jt untuk kedai) | Berhasil | BB-19.png |
| BB-20 | Analisis · sewa | EP tidak valid | Sewa negatif | Sewa = -1000000 | Isian ditolak (kosong) dan modal kembali memakai asumsi sewa | Berhasil | BB-20.png |
| BB-21 | Analisis · penjualan | BVA batas bawah | Penjualan 1 transaksi/hari | Isi sendiri = 1 | Laba bersih negatif dan balik modal "tidak tercapai" | Berhasil | BB-21.png |
| BB-22 | Analisis · penjualan | BVA di bawah batas | Penjualan 0 transaksi/hari | Isi sendiri = 0 | Isian ditolak (kosong), perhitungan kembali ke skenario terpilih | Berhasil | BB-22.png |
| BB-23 | Analisis · penjualan | EP valid | Penjualan sangat tinggi | Isi sendiri = 1000 | Balik modal tercapai dan sesuai rumus modal ÷ laba bersih | Berhasil | BB-23.png |
| BB-24 | Analisis · segmen harga | EP valid | Memilih segmen Rp40–100rb | Segmen harga = Rp40–100rb | Harga rata-rata pada rincian = Rp70.000 | Berhasil | BB-24.png |
| BB-25 | Analisis · tipe usaha | EP valid | Memilih tipe Kafe | Tipe usaha = Kafe (±50 kursi) | Modal awal = rumus untuk kafe (Rp859 jt) | Berhasil | BB-25.png |
| BB-26 | Analisis · preferensi | EP valid | Kembalikan ke awal | Ubah beberapa isian lalu klik "Kembalikan ke awal" | Semua isian kembali ke nilai awal | Berhasil | BB-26.png |
| BB-27 | Analisis · preferensi | EP valid | Preferensi tersimpan | Ubah bobot lalu muat ulang halaman | Bobot yang diubah tetap ada | Berhasil | BB-27.png |
| BB-28 | Analisis · preferensi | EP tidak valid | Preferensi versi lama di browser | localStorage berisi kunci fitur lama (kde_kampus, kerapatan_jalan) | Halaman tetap tampil, hanya 5 target pasar versi baru | Berhasil | BB-28.png |
| BB-29 | Laporan PDF | EP valid | Membuat laporan | Klik "Buat laporan (PDF)" lalu "Cetak" | Bagian 1–5 dan 5 kecamatan teratas tampil; dialog cetak dipanggil | Berhasil | BB-29.png |
| BB-30 | Laporan PDF | EP tidak valid | Ringkasan AI tanpa API key | Buka #laporan saat server tanpa GEMINI_API_KEY | Tombol ringkasan AI nonaktif | Berhasil | BB-30.png |
| BB-31 | Chatbot | EP tidak valid | Bertanya tanpa API key | Buka chat, kirim pertanyaan | Peringatan API key tampil dan jawaban berupa pesan galat 503 | Berhasil | BB-31.png |
| BB-32 | Chatbot | EP valid | Bertanya dengan server AI aktif (respons tiruan) | Kirim pertanyaan; /api/chat dibalas tiruan | Jawaban tampil; permintaan membawa pertanyaan dan konteks preferensi | Berhasil | BB-32.png |
| BB-33 | Chatbot · keamanan | EP tidak valid | Jawaban AI berisi HTML berbahaya | Balasan tiruan berisi <img onerror> | Skrip tidak dijalankan (disaring DOMPurify) | Berhasil | BB-33.png |
| BB-34 | Chatbot | EP tidak valid | Kuota AI habis (429) | /api/chat dibalas 429 | Pesan galat kuota tampil di chat | Berhasil | BB-34.png |
| BB-35 | K-Means vs HDBSCAN | EP valid | Halaman perbandingan | Buka /#banding | Keputusan K-Means, 3 kolom algoritma, tabel k (k = 3 disorot), 10 konfigurasi HDBSCAN | Berhasil | BB-35.png |
| BB-36 | Data & Metode | EP valid | Halaman metode | Buka tab Data & Metode | 6 fitur model, grid 250 m, dataset v4 | Berhasil | BB-36.png |
| BB-37 | Navigasi | EP valid | Tautan langsung ke laporan | Buka /#laporan | Laporan langsung terbuka | Berhasil | BB-37.png |
| BB-38 | API server | EP valid | Status server | GET /api/status | 200, ok = true, punya_api_key = false | Berhasil | respons HTTP |
| BB-39 | API server | EP tidak valid | Endpoint tidak dikenal | GET /api/tidak-ada | 404 JSON | Berhasil | respons HTTP |
| BB-40 | API server · keamanan | EP tidak valid | Path traversal | GET /%2e%2e/server/prompt.js, /..%2fserver%2fprompt.js, /%2e%2e%2f.env | Isi file di luar folder dist (kode server, .env) tidak pernah dikirim; server membalas 403/404 atau halaman utama | Berhasil | respons HTTP |
| BB-41 | Peta · skor peluang per sel | EP valid | Mode warna Skor peluang per sel | Pilih radio Skor peluang per sel | Legenda 5 kelas skor (batas −0,5; 0; 0,5; 1) dengan jumlah sel per kelas sama dengan grid.geojson | Berhasil | BB-41.png |
| BB-42 | Peta · rekomendasi utama | EP valid | 50 sel skor peluang tertinggi | Buka /, lihat penanda ★ dan daftar rekomendasi utama, klik peringkat 1 | 50 penanda ★ = 50 sel skor tertinggi di data; daftar 10 teratas; klik membuka detail sel dengan lencana "Rekomendasi utama #1" | Berhasil | BB-42.png |

## Rekap per fitur

| fitur_utama | jumlah_kasus | berhasil |
|---|---|---|
| Memuat website | 2 | 2 |
| Peta | 15 | 15 |
| Analisis | 13 | 13 |
| Laporan PDF | 2 | 2 |
| Chatbot | 4 | 4 |
| K-Means vs HDBSCAN | 1 | 1 |
| Data & Metode | 1 | 1 |
| Navigasi | 1 | 1 |
| API server | 3 | 3 |
| Total | 42 | 42 |

# Hasil unit test (white box)

**25 dari 25 berhasil.**

| No | file | kelompok | uji | status | durasi_ms |
|---|---|---|---|---|---|
| 1 | bisnis.test.js | skorKecamatan | kampus tinggi menang kalau target mahasiswa | Berhasil | 0.61 |
| 2 | bisnis.test.js | skorKecamatan | toleransi rendah menghukum kompetisi, toleransi tinggi tidak | Berhasil | 0.1 |
| 3 | bisnis.test.js | skorKecamatan | porsi kawasan peluang menambah skor 0,5 × porsi | Berhasil | 0.06 |
| 4 | bisnis.test.js | skorKecamatan | peringkat berurutan 1..n | Berhasil | 0.27 |
| 5 | bisnis.test.js | estimasi | rumus revenue, laba, modal sesuai asumsi | Berhasil | 0.1 |
| 6 | bisnis.test.js | estimasi | memakai harga pasar kecamatan bila ≥ 3 outlet GoFood | Berhasil | 0.05 |
| 7 | bisnis.test.js | estimasi | jatuh ke median kota bila data kecamatan < 3 outlet | Berhasil | 0.05 |
| 8 | bisnis.test.js | estimasi | BEP null bila laba bersih ≤ 0 | Berhasil | 0.07 |
| 9 | bisnis.test.js | estimasi | sewa isian pengguna menggantikan asumsi | Berhasil | 0.05 |
| 10 | bisnis.test.js | rapikanPref | membuang kunci bobot versi lama sehingga tidak mengencerkan skor | Berhasil | 0.11 |
| 11 | bisnis.test.js | rapikanPref | kunci lama yang terlanjur ada di pref diabaikan skorKecamatan | Berhasil | 0.04 |
| 12 | bisnis.test.js | rapikanPref | nilai tidak valid dikembalikan ke default | Berhasil | 0.08 |
| 13 | bisnis.test.js | rapikanPref | null → preferensi awal | Berhasil | 0.03 |
| 14 | lib.test.js | jarakM | 0 untuk titik yang sama | Berhasil | 0.4 |
| 15 | lib.test.js | jarakM | 0,01° lintang ≈ 1.112 m | Berhasil | 0.07 |
| 16 | lib.test.js | selTerdekat | mengembalikan sel terdekat | Berhasil | 0.06 |
| 17 | lib.test.js | selTerdekat | null jika di luar kota (lebih dari 250 m) | Berhasil | 0.05 |
| 18 | lib.test.js | rekomendasi | hanya kelas potensial, dalam radius, urut skor | Berhasil | 0.24 |
| 19 | lib.test.js | rekomendasi | kosong jika tidak ada sel potensial | Berhasil | 0.05 |
| 20 | lib.test.js | rekomendasi | membatasi jumlah hasil | Berhasil | 0.27 |
| 21 | lib.test.js | kuantil & persentil | batas kuantil 5 kelas | Berhasil | 0.08 |
| 22 | lib.test.js | kuantil & persentil | kelas terendah & tertinggi | Berhasil | 0.06 |
| 23 | lib.test.js | kuantil & persentil | persentil | Berhasil | 0.05 |
| 24 | lib.test.js | kuantil & persentil | kelas skor peluang: nilai tepat di batas masuk kelas bawah | Berhasil | 0.11 |
| 25 | lib.test.js | kTerdekat | urut dari yang terdekat | Berhasil | 0.06 |