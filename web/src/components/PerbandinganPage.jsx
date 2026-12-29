import { KELAS, fmt } from "../lib.js";

// [kunci, label, arah (1 = makin besar makin baik, -1 = makin kecil, 0 = informasi), desimal]
const METRIK = [
  ["n_cluster", "Jumlah cluster", 0, 0],
  ["noise_pct", "Noise (% sel tanpa label)", -1, 1],
  ["cluster_terbesar_pct", "Cluster terbesar (% sel)", 0, 1],
  ["silhouette", "Silhouette (tanpa noise)", 1, 3],
  ["silhouette_noise_ikut", "Silhouette (noise ikut dihitung)", 1, 3],
  ["davies_bouldin", "Davies-Bouldin", -1, 3],
  ["calinski_harabasz", "Calinski-Harabasz", 1, 1],
  ["tetangga_sama_label", "Sel bertetangga berlabel sama", 0, 3],
  ["koherensi_null", "…pada derau acak dihaluskan 400 m (pembanding)", 0, 3],
  ["z_spasial", "Koherensi spasial (z terhadap derau halus)", 1, 1],
  ["ARI_mean", "Stabilitas bootstrap (ARI)", 1, 3],
  ["AUC_holdout", "AUC hold-out 5-fold (kawasan komersial)", 1, 3],
  ["AUC_temporal", "AUC validasi temporal (kawasan komersial)", 1, 3],
  ["lift_temporal", "Lift coffee shop baru di kawasan potensial+kompetitif", 1, 2],
];

function terbaik(nilai, arah) {
  const ada = nilai.filter((v) => v != null && Number.isFinite(v));
  if (!arah || ada.length < 2) return null;
  return arah > 0 ? Math.max(...ada) : Math.min(...ada);
}

export default function PerbandinganPage({ meta }) {
  const ev = meta.evaluasi;
  const p = meta.parameter;
  const gs = meta.gridsearch_hdbscan;
  const sens = meta.sensitivitas;
  const kesepakatan = meta.kesepakatan;
  const kolomHdb = Object.keys(kesepakatan[0]).filter((k) => k !== "K-Means");
  const kTerpilih = p.kmeans.n_clusters;

  return (
    <div className="halaman">
      <h2>Keputusan: {meta.keputusan.algoritma_utama} dipakai sebagai algoritma utama</h2>
      <div className="kartu keputusan">
        <ul>{meta.keputusan.alasan.map((a) => <li key={a}>{a}</li>)}</ul>
        <p className="catatan">Semua kalimat di atas disusun otomatis dari hasil uji di notebook <code>04_clustering_rekomendasi.ipynb</code> (dataset {meta.versi_dataset}, {fmt(meta.jumlah.sel)} sel grid 250 m).</p>
      </div>

      <h2>Hasil uji pada data dan fitur yang sama</h2>
      <p className="catatan">
        Metrik internal HDBSCAN dihitung tanpa sel noise (praktik umum), ditambah versi "noise ikut dihitung" sebagai pembanding jujur.
        Varian <i>HDBSCAN + noise→terdekat</i> memberi setiap sel noise label cluster dari sel non-noise terdekat di ruang fitur.
        AUC: 0,5 = setara tebakan acak, 1 = sempurna. AUC mengukur apakah cluster mengenali tempat coffee shop berada
        (kawasan komersial), <b>bukan</b> bukti peluang. Koherensi spasial HDBSCAN tidak menghitung pasangan sel noise.
        Nilai terbaik per baris ditebalkan.
      </p>
      <table className="data">
        <thead><tr><th>Metrik</th>{ev.map((r) => <th key={r.algoritma}>{r.algoritma}</th>)}</tr></thead>
        <tbody>
          <tr><td>Parameter</td>{ev.map((r) => <td key={r.algoritma} className="kecil-font">{r.parameter}</td>)}</tr>
          {METRIK.map(([k, l, arah, d]) => {
            const best = terbaik(ev.map((r) => r[k]), arah);
            return (
              <tr key={k}>
                <td>{l}{arah ? <span className="abu"> ({arah > 0 ? "↑" : "↓"} lebih baik)</span> : null}</td>
                {ev.map((r) => (
                  <td key={r.algoritma} className="angka">
                    {r[k] === best ? <b>{fmt(r[k], d)}</b> : fmt(r[k], d)}
                    {k === "AUC_temporal" && r.AUC_temporal_ci_lo != null && (
                      <div className="abu kecil-font">IK95% {fmt(r.AUC_temporal_ci_lo, 3)}–{fmt(r.AUC_temporal_ci_hi, 3)}</div>
                    )}
                  </td>
                ))}
              </tr>
            );
          })}
          <tr>
            <td>Coffee shop baru (2023–2024) di kawasan potensial + kompetitif</td>
            {ev.map((r) => (
              <td key={r.algoritma} className="angka">{fmt(r.pct_baru_di_potensial_kompetitif, 1)}% <span className="abu">(luas {fmt(r.pct_luas_potensial_kompetitif, 1)}%)</span></td>
            ))}
          </tr>
          <tr>
            <td>Coffee shop baru yang jatuh di sel noise</td>
            {ev.map((r) => <td key={r.algoritma} className="angka">{fmt(r.pct_baru_di_noise, 1)}%</td>)}
          </tr>
        </tbody>
      </table>

      {meta.baseline_auc && (
        <>
          <h3>Baseline tanpa clustering</h3>
          <p className="catatan">Sel langsung diurutkan menurut satu fitur. Kalau baseline setara atau lebih tinggi, clustering tidak menambah kemampuan mengenali lokasi coffee shop; AUC hanya dipakai untuk membandingkan algoritma.</p>
          <table className="data kecil">
            <thead><tr><th>Baseline</th><th>AUC hold-out</th><th>AUC temporal</th></tr></thead>
            <tbody>
              {meta.baseline_auc.map((b) => (
                <tr key={b.baseline}><td>{b.baseline}</td><td className="angka">{fmt(b.AUC_holdout, 3)}</td>
                  <td className="angka">{fmt(b.AUC_temporal, 3)} <span className="abu kecil-font">IK95% {fmt(b.AUC_temporal_ci_lo, 3)}–{fmt(b.AUC_temporal_ci_hi, 3)}</span></td></tr>
              ))}
            </tbody>
          </table>
        </>
      )}

      <h2>Pemilihan k untuk K-Means</h2>
      <p className="catatan">Aturan: silhouette tertinggi pada k = 3–8. Terpilih k = {kTerpilih}.</p>
      {meta.profil_k2 && (
        <p className="catatan">
          k = 2 memiliki silhouette tertinggi tetapi hanya memisahkan {meta.profil_k2.map((p) =>
            `${p.kelompok} (${fmt(p.n_sel)} sel, median kepadatan coffee shop ${fmt(p.kde_supply, 1)}/km², kantor terdekat ${fmt(p.dist_office)} m)`).join(" dan ")}.
          Kawasan potensial dan kompetitif sama-sama berada di pusat ramai, jadi k = 2 tidak bisa membedakannya.
        </p>
      )}
      <table className="data kecil">
        <thead><tr><th>k</th><th>Inertia</th><th>Silhouette</th><th>DBI</th><th>CH</th><th>Cluster terkecil (sel)</th><th>ARI bootstrap</th></tr></thead>
        <tbody>
          {meta.pemilihan_k.map((r) => (
            <tr key={r.k} className={r.k === kTerpilih ? "sorot" : ""}>
              <td className="angka">{r.k}</td><td className="angka">{fmt(r.inertia, 1)}</td><td className="angka">{fmt(r.silhouette, 3)}</td>
              <td className="angka">{fmt(r.davies_bouldin, 3)}</td><td className="angka">{fmt(r.calinski_harabasz, 1)}</td>
              <td className="angka">{r.cluster_terkecil}</td><td className="angka">{fmt(r.ARI_bootstrap, 3)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <h2>Grid search HDBSCAN ({p.hdbscan_grid.n_konfigurasi} konfigurasi)</h2>
      <p className="catatan">
        min_cluster_size {p.hdbscan_grid.min_cluster_size.join(", ")} × min_samples {p.hdbscan_grid.min_samples.join(", ")} × metode {p.hdbscan_grid.metode.join("/")}.
        Tingkat 1 = ≥3 cluster, noise ≤30%, cluster terbesar ≤80%; tingkat 2 = ≥3 cluster, noise ≤50%; tingkat 3 = ≥2 cluster; tingkat 4 = &lt;2 cluster.
      </p>
      <table className="data kecil">
        <tbody>
          <tr><td>Jumlah konfigurasi per tingkat</td><td>{Object.entries(gs.per_tingkat).map(([t, n]) => `tingkat ${t}: ${n}`).join(" · ")}</td></tr>
          <tr><td>Konfigurasi dengan noise ≤ 30%</td><td>{fmt(gs.pct_noise_le_30, 1)}%</td></tr>
          <tr><td>Konfigurasi dengan cluster terbesar &gt; 80% sel</td><td>{fmt(gs.pct_cluster_terbesar_gt_80, 1)}%</td></tr>
          <tr><td>Rentang jumlah cluster / noise di seluruh grid</td><td>{sens.hdbscan_n_cluster_min}–{sens.hdbscan_n_cluster_max} cluster · noise {fmt(sens.hdbscan_noise_min_pct, 1)}–{fmt(sens.hdbscan_noise_max_pct, 1)}%</td></tr>
          <tr><td>Konfigurasi wakil (dipakai di peta)</td><td><code>{JSON.stringify(p.hdbscan)}</code> (tingkat {p.hdbscan_tingkat_aturan})</td></tr>
        </tbody>
      </table>
      <h3>10 konfigurasi teratas (urut tingkat, lalu silhouette)</h3>
      <table className="data kecil">
        <thead><tr><th>min_cluster_size</th><th>min_samples</th><th>Metode</th><th>Cluster</th><th>Noise %</th><th>Cluster terbesar %</th><th>Silhouette</th><th>Silhouette (noise ikut)</th><th>Tingkat</th></tr></thead>
        <tbody>
          {gs.teratas.map((r, i) => (
            <tr key={i}>
              <td className="angka">{r.min_cluster_size}</td><td className="angka">{r.min_samples}</td><td>{r.metode}</td>
              <td className="angka">{r.n_cluster}</td><td className="angka">{fmt(r.noise_pct, 1)}</td><td className="angka">{fmt(r.cluster_terbesar_pct, 1)}</td>
              <td className="angka">{fmt(r.silhouette, 3)}</td><td className="angka">{fmt(r.silhouette_noise_ikut, 3)}</td><td className="angka">{r.tingkat}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="catatan">Silhouette tertinggi HDBSCAN hanya tercapai ketika sebagian besar sel dibuang sebagai noise; begitu noise ikut dihitung, nilainya negatif.</p>

      <h2>Sensitivitas parameter</h2>
      <table className="data kecil">
        <tbody>
          <tr><td>K-Means: ARI antar-10 random seed (rata-rata / minimum)</td><td className="angka">{fmt(sens.kmeans_ari_antar_seed_mean, 3)} / {fmt(sens.kmeans_ari_antar_seed_min, 3)}</td></tr>
          <tr><td>HDBSCAN: ARI antar-min_cluster_size berurutan (median / minimum)</td><td className="angka">{fmt(sens.hdbscan_ari_parameter_tetangga_median, 3)} / {fmt(sens.hdbscan_ari_parameter_tetangga_min, 3)}</td></tr>
          <tr><td>HDBSCAN: pasangan parameter berurutan dengan ARI &lt; 0,5</td><td className="angka">{fmt(sens.hdbscan_pct_pasangan_ari_kurang_05, 1)}%</td></tr>
          {Object.entries(sens).filter(([k]) => k.endsWith("_ari_tanpa_penduduk")).map(([k, v]) => (
            <tr key={k}><td>K-Means k = {k.match(/k(\d+)_/)[1]}: ARI dengan vs tanpa kepadatan penduduk</td><td className="angka">{fmt(v, 3)}</td></tr>
          ))}
        </tbody>
      </table>

      <h2>Profil cluster</h2>
      {Object.entries(meta.profil).map(([alg, prof]) => (
        <div key={alg}>
          <h3>{alg}</h3>
          <table className="data">
            <thead>
              <tr><th>Cluster</th><th>Kawasan</th><th>Sel</th><th>km²</th><th>Coffee shop</th><th>Jarak kopi terdekat (m)</th>
                <th>POI keramaian/km²</th><th>Penduduk/km²</th><th>Ind. pendukung</th><th>Ind. kompetisi</th><th>Skor peluang</th><th>Kecamatan utama</th></tr>
            </thead>
            <tbody>
              {prof.map((r) => (
                <tr key={r.cluster}>
                  <td className="angka">{r.cluster}</td>
                  <td><span className="kotak" style={{ background: KELAS[r.kelas].warna }} /> {KELAS[r.kelas].label}</td>
                  <td className="angka">{r.n_sel}</td><td className="angka">{fmt(r.luas_km2, 1)}</td>
                  <td className="angka">{r.n_coffee_shop}</td><td className="angka">{fmt(r.dist_coffee_median_m)}</td>
                  <td className="angka">{fmt(r.kde_demand_median, 1)}</td><td className="angka">{fmt(r.population_density_median)}</td>
                  <td className="angka">{fmt(r.z_pendukung, 2)}</td><td className="angka">{fmt(r.z_kompetisi, 2)}</td>
                  <td className="angka">{fmt(r.skor_peluang, 2)}</td><td>{r.kecamatan_utama}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ))}

      <h2>Kesepakatan jenis kawasan (jumlah sel)</h2>
      <table className="data kecil">
        <thead><tr><th>K-Means ↓ / HDBSCAN →</th>{kolomHdb.map((k) => <th key={k}>{KELAS[k]?.label ?? k}</th>)}</tr></thead>
        <tbody>
          {kesepakatan.map((r) => (
            <tr key={r["K-Means"]}><td>{KELAS[r["K-Means"]]?.label}</td>{kolomHdb.map((k) => <td className="angka" key={k}>{r[k]}</td>)}</tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
