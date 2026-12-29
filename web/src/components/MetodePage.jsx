import { FITUR, fmt } from "../lib.js";
import { TIPE_USAHA, ASUMSI_UMUM, HARGA_LEVEL, rupiah } from "../bisnis.js";

const ALUR = [
  ["Dataset coffee shop v4", "Gabungan data Disbudpar Kota Bandung 2020–2024 dan OpenStreetMap, dengan geocoding bertingkat dan koreksi manual koordinat (notebook 01)."],
  ["Analisis pola sebaran", "Clark–Evans dan Ripley's K menunjukkan coffee shop mengelompok secara signifikan (notebook 02)."],
  ["Grid kandidat", "Kota Bandung dibagi menjadi sel bujur sangkar 250 m × 250 m (EPSG:32748); setiap sel = satu kandidat lokasi (notebook 03)."],
  ["KDE", "Kepadatan coffee shop (kde_supply) dan POI keramaian (kde_demand) dengan kernel Gaussian; bandwidth dipilih dengan 10-fold cross-validation."],
  ["KNN", "Jarak dari titik tengah sel ke kampus, mall, dan kantor terdekat (NearestNeighbors, k = 1)."],
  ["Seleksi & normalisasi fitur", "Fitur berkorelasi Spearman |ρ| > 0,8 dibuang (dist_coffee); log1p untuk fitur kde_/dist_, lalu Min-Max 0–1."],
  ["Clustering & uji coba", "K-Means (k dipilih dari silhouette) dan HDBSCAN (grid search) dibandingkan dengan metrik internal, stabilitas, sensitivitas, koherensi spasial, AUC hold-out, dan AUC temporal (notebook 04)."],
  ["Interpretasi & website", "Cluster diberi label kawasan peluang / jenuh / belum berkembang; 50 sel dengan skor peluang tertinggi ditandai sebagai rekomendasi utama; kecamatan diperingkat sesuai preferensi pengguna."],
];

export default function MetodePage({ meta, kecStat }) {
  const p = meta.parameter;
  const b = meta.benchmark;
  return (
    <div className="halaman">
      <h2>Alur pipeline</h2>
      <ol className="alur">
        {ALUR.map(([j, d]) => <li key={j}><b>{j}</b><span>{d}</span></li>)}
      </ol>

      <h2>Sumber data</h2>
      <table className="data">
        <tbody>
          {Object.entries(meta.sumber).map(([k, v]) => <tr key={k}><td>{k.replace("_", " ")}</td><td>{v}</td></tr>)}
          <tr><td>jumlah POI keramaian (dalam kota)</td><td>{Object.entries(meta.jumlah.poi).map(([k, v]) => `${k} ${v}`).join(" · ")}
            {meta.jumlah.poi_mentah ? ` (${fmt(meta.jumlah.poi_mentah)} mentah → ${fmt(meta.jumlah.poi_setelah_digabung)} setelah duplikat nama + kategori ≤ 300 m digabung)` : ""}</td></tr>
          <tr><td>coffee shop di dalam sel grid</td><td>{fmt(meta.jumlah.coffee_shop_di_grid)} dari {fmt(meta.jumlah.coffee_shop)}</td></tr>
        </tbody>
      </table>

      <h2>Aturan jenis kawasan</h2>
      <table className="data">
        <thead><tr><th>Kawasan</th><th>Syarat (rata-rata cluster)</th></tr></thead>
        <tbody>
          <tr><td>Kawasan belum berkembang</td><td>indeks pendukung &lt; 0 (di bawah rata-rata kota)</td></tr>
          <tr><td>Kawasan peluang</td><td>indeks pendukung ≥ 0 dan skor peluang (pendukung − kompetisi) ≥ 0</td></tr>
          <tr><td>Kawasan jenuh / persaingan tinggi</td><td>indeks pendukung ≥ 0 dan skor peluang &lt; 0</td></tr>
          <tr><td>Tidak terklasifikasi</td><td>sel noise HDBSCAN</td></tr>
        </tbody>
      </table>
      <p className="catatan">
        Indeks pendukung = rata-rata z-score {Object.entries(p.f_pendukung).map(([k, s]) => (s < 0 ? `−${k}` : k)).join(", ")} (jarak diberi tanda minus: makin dekat makin mendukung).
        Indeks kompetisi = z-score {p.f_kompetisi}. Skor peluang = indeks pendukung − indeks kompetisi.
        Kepadatan penduduk tidak masuk indeks pendukung karena nilainya per kecamatan
        {meta.dominasi_top50 ? ` (kalau dimasukkan, ${meta.dominasi_top50.dengan_penduduk["Bojongloa Kaler"] ?? 0} dari 50 sel teratas berada di Bojongloa Kaler)` : ""};
        penduduk tetap bisa dipilih sebagai target pasar &quot;warga sekitar&quot; di halaman Analisis.
      </p>

      <h2>Fitur model ({p.fitur.length} fitur)</h2>
      <table className="data">
        <thead><tr><th>Kode</th><th>Blok</th><th>Arti</th><th>Satuan asli</th></tr></thead>
        <tbody>
          {p.fitur.map((kode) => {
            const k = kode.replace(/_norm$/, "");
            return <tr key={kode}><td><code>{kode}</code></td><td>{FITUR[k]?.blok}</td><td>{FITUR[k]?.label}</td><td>{FITUR[k]?.satuan}</td></tr>;
          })}
        </tbody>
      </table>
      <p className="catatan">Fitur dibuang: {Object.entries(p.fitur_dibuang).map(([k, v]) => `${k} (${v})`).join("; ")}.</p>

      <h2>Parameter</h2>
      <table className="data kecil">
        <tbody>
          <tr><td>Grid</td><td>{p.grid_m} m × {p.grid_m} m ({fmt(p.luas_sel_km2, 4)} km²/sel, {fmt(meta.jumlah.sel)} sel)</td></tr>
          <tr><td>Bandwidth KDE</td><td>{p.bandwidth_m} m (10-fold cross-validation, batas bawah 270 m)</td></tr>
          <tr><td>K-Means</td><td>{JSON.stringify(p.kmeans)}</td></tr>
          <tr><td>HDBSCAN</td><td>{JSON.stringify(p.hdbscan)} (aturan tingkat {p.hdbscan_tingkat_aturan})</td></tr>
        </tbody>
      </table>

      <h2>Waktu proses pipeline</h2>
      <p className="catatan">Diukur saat notebook dijalankan (Python {b.python}). Total {fmt(b.total_detik, 1)} detik, puncak memori {b.puncak_memori_mb} MB.</p>
      <table className="data kecil">
        <thead><tr><th>Tahap</th><th>Detik</th><th>Puncak RAM (MB)</th></tr></thead>
        <tbody>{b.tahap.map((t) => <tr key={t.tahap}><td>{t.tahap}</td><td className="angka">{fmt(t.detik, 2)}</td><td className="angka">{t.puncak_memori_mb}</td></tr>)}</tbody>
      </table>

      <h2>Perkiraan revenue & modal (asumsi)</h2>
      <p className="catatan">
        Harga rata-rata per transaksi = titik tengah tingkat harga GoFood ({Object.values(HARGA_LEVEL).map((h) => `${h.label}: ${rupiah(h.tengah)}`).join(" · ")}).
        {kecStat?.sumber_harga ? ` Data harga: ${kecStat.harga_kota?.n ?? 0} coffee shop GoFood, diambil ${kecStat.diambil_harga}.` : " Data harga GoFood belum diambil."}
        {" "}Komponen biaya di bawah adalah asumsi awal peneliti (ubah di <code>web/src/bisnis.js</code>) dan perlu divalidasi lewat wawancara pemilik coffee shop.
      </p>
      <table className="data kecil">
        <thead><tr><th>Komponen</th>{Object.values(TIPE_USAHA).map((t) => <th key={t.label}>{t.label}</th>)}</tr></thead>
        <tbody>
          <tr><td>Karyawan</td>{Object.values(TIPE_USAHA).map((t) => <td key={t.label} className="angka">{t.karyawan}</td>)}</tr>
          <tr><td>Sewa/bulan</td>{Object.values(TIPE_USAHA).map((t) => <td key={t.label} className="angka">{rupiah(t.sewa_bulan)}</td>)}</tr>
          <tr><td>Utilitas/bulan</td>{Object.values(TIPE_USAHA).map((t) => <td key={t.label} className="angka">{rupiah(t.utilitas_bulan)}</td>)}</tr>
          <tr><td>Investasi awal</td>{Object.values(TIPE_USAHA).map((t) => <td key={t.label} className="angka">{rupiah(Object.values(t.capex).reduce((a, b) => a + b, 0))}</td>)}</tr>
        </tbody>
      </table>
      <p className="catatan">Gaji {rupiah(ASUMSI_UMUM.gaji_per_karyawan)}/orang/bulan · HPP {ASUMSI_UMUM.hpp_persen}% · {ASUMSI_UMUM.hari_buka_bulan} hari buka/bulan ·
        sewa {ASUMSI_UMUM.bulan_sewa_dimuka} bulan di muka · modal kerja {ASUMSI_UMUM.bulan_modal_kerja} bulan · skenario {Object.entries(ASUMSI_UMUM.transaksi_hari).map(([k, v]) => `${k} ${v}`).join("/")} transaksi/hari.</p>

      <h2>Keterbatasan</h2>
      <ul>
        <li>Hanya {fmt(meta.jumlah.coffee_shop)} coffee shop berkoordinat cukup tepat yang dihitung sebagai kompetitor; toko yang koordinatnya belum bisa dipastikan belum masuk, jadi kepadatan kompetitor bisa lebih rendah dari kenyataan.</li>
        <li>Kepadatan penduduk tersedia per kecamatan, sehingga semua sel dalam satu kecamatan memiliki nilai yang sama (batas kecamatan terlihat pada peta cluster). Karena itu penduduk tidak dipakai di indeks pendukung.</li>
        <li>Uji AUC menunjukkan kawasan mencerminkan lokasi komersial yang sudah ada; uji ini bukan bukti bahwa kawasan peluang pasti menguntungkan.</li>
        <li>Coffee shop di luar batas kota tidak dihitung → sel di tepi kota tampak lebih sepi kompetitor.</li>
        <li>Kelengkapan data OSM (kantor, sekolah) bervariasi antar kawasan; semua POI keramaian diberi bobot sama.</li>
        <li>Rekomendasi menunjukkan kecocokan karakter kawasan, bukan jaminan profit (harga sewa, daya beli, dan lalu lintas pejalan kaki tidak tersedia).</li>
      </ul>
      <p className="catatan">Data dibuat {meta.dibuat}. © OpenStreetMap contributors (ODbL), Open Data Kota Bandung (Disbudpar), Disdukcapil Kota Bandung.</p>
    </div>
  );
}
