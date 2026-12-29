// Uji black box: website diuji lewat antarmuka (browser) dan HTTP saja, tanpa melihat kode.
// Hasil yang diharapkan (oracle) dihitung langsung dari file data dan rumus yang didokumentasikan.
import { test, expect } from "@playwright/test";
import { readFileSync } from "node:fs";
import { KASUS, judul } from "./kasus.js";

const baca = (f) => JSON.parse(readFileSync(new URL(`../public/data/${f}`, import.meta.url), "utf-8"));
const GRID = baca("grid.geojson").features.map((f) => f.properties);
const KOPI = baca("coffee_shop.json");
const FAS = baca("fasilitas.json");
const META = baca("meta.json");
const KEC = baca("kecamatan_stat.json").kecamatan;

const PUSAT = { lat: -6.9175, lon: 107.6191 };
const BOBOT_AWAL = { dekat_kampus: 2, dekat_kantor: 2, dekat_mall: 1, kde_demand: 1, population_density: 0 };

function jarakM(lat1, lon1, lat2, lon2) {
  const R = 6371000, r = Math.PI / 180;
  const a = Math.sin(((lat2 - lat1) * r) / 2) ** 2 + Math.cos(lat1 * r) * Math.cos(lat2 * r) * Math.sin(((lon2 - lon1) * r) / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}
const angkaID = (s) => Number(String(s).trim().replace(/[−–]/g, "-").replace(/\./g, "").replace(",", "."));
const jutaan = (v) => `Rp${(v / 1e6).toLocaleString("id-ID", { maximumFractionDigits: 1 })} jt`;
const hitung = (arr, f) => arr.reduce((o, x) => ((o[f(x)] = (o[f(x)] || 0) + 1), o), {});

/** Skor kecamatan sesuai rumus yang ditulis di halaman: permintaan − λ·kompetisi + 0,5·porsi potensial. */
function urutanOracle(bobot, lambda) {
  const e = Object.entries(bobot).filter(([, w]) => w > 0);
  const tw = e.reduce((a, [, w]) => a + w, 0) || 1;
  return KEC.map((k) => ({
    nama: k.kecamatan,
    skor: e.reduce((a, [f, w]) => a + w * (k.z[f] ?? 0), 0) / tw - lambda * (k.z.kde_supply ?? 0) + 0.5 * ((k.pct_km?.potensial ?? 0) / 100),
  })).sort((a, b) => b.skor - a.skor).map((k) => k.nama);
}

/** Modal awal = investasi + 12×sewa + 3×biaya operasional (asumsi tertulis di halaman Data & Metode). */
function modalOracle(tipe, sewa) {
  const T = { kedai: { karyawan: 4, sewa: 8e6, util: 3e6, capex: 165e6 }, kafe: { karyawan: 8, sewa: 20e6, util: 7e6, capex: 430e6 } }[tipe];
  const s = sewa ?? T.sewa;
  const opex = T.karyawan * 4.5e6 + s + T.util;
  return { modal: T.capex + 12 * s + 3 * opex, opex };
}

async function setRange(loc, v) {
  await loc.evaluate((el, val) => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(el, String(val));
    el.dispatchEvent(new Event("input", { bubbles: true }));
    el.dispatchEvent(new Event("change", { bubbles: true }));
  }, v);
}

const seksi = (page, h3) => page.locator("section").filter({ has: page.locator("h3", { hasText: h3 }) });
const urutanUI = async (page, n = 5) =>
  (await page.locator("table.rank tbody tr td:nth-child(2)").allInnerTexts()).slice(0, n).map((t) => t.split("\n")[0].trim());
const kartu = (page) => page.locator(".kartu.rincian");
const nilaiKartu = (page, label) => kartu(page).locator("tr", { hasText: label }).locator("td.angka").first().innerText();

test.beforeEach(async ({ page }, info) => {
  const id = info.title.split(" ")[0];
  if (KASUS[id]) info.annotations.push({ type: "kasus", description: id });
  await page.addInitScript(() => { window.__dicetak = false; window.print = () => { window.__dicetak = true; }; });
});

// bukti: screenshot halaman di akhir setiap tes browser, dilampirkan ke hasil Playwright
// (notebook 05_pengujian_website.ipynb menyalinnya ke outputs/05_pengujian/bukti/)
test.afterEach(async ({ page }, info) => {
  const id = info.title.split(" ")[0];
  if (["BB-38", "BB-39", "BB-40"].includes(id) || page.url() === "about:blank") return;
  const path = info.outputPath(`${id}.png`);
  await page.screenshot({ path, fullPage: false });
  await info.attach(id, { path, contentType: "image/png" });
});

// ------------------------------------------------------------------ memuat
test(judul("BB-01"), async ({ page }) => {
  const galat = [];
  page.on("pageerror", (e) => galat.push(e.message));
  await page.goto("/");
  await expect(page.locator("h1")).toHaveText("Peta Rekomendasi Lokasi Coffee Shop");
  await expect(page.locator("header nav button")).toHaveCount(4);
  await expect(page.locator(".leaflet-container")).toBeVisible();
  await expect(page.locator(".legenda", { hasText: `Coffee shop (${KOPI.length})` })).toBeVisible();
  expect(KOPI.length).toBe(578);
  expect(galat).toEqual([]);
});

test(judul("BB-02"), async ({ page }) => {
  await page.route("**/data/grid.geojson", (r) => r.fulfill({ status: 404, body: "tidak ada" }));
  await page.goto("/");
  await expect(page.locator(".pesan.error")).toContainText("Gagal memuat data");
});

// ------------------------------------------------------------------ peta
test(judul("BB-03"), async ({ page }) => {
  await page.goto("/");
  const n = hitung(GRID, (s) => s.kelas_km);
  for (const [kelas, label] of [["potensial", "Kawasan peluang"], ["kompetitif", "Kawasan jenuh / persaingan tinggi"], ["rendah", "Kawasan belum berkembang"]]) {
    await expect(page.locator(".legenda", { hasText: label })).toContainText(`${label}: ${n[kelas].toLocaleString("id-ID")} sel`);
  }
});

test(judul("BB-04"), async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "HDBSCAN", exact: true }).click();
  const n = hitung(GRID, (s) => s.kelas_hdb);
  await expect(page.locator(".legenda", { hasText: "noise" })).toContainText(`${n.noise.toLocaleString("id-ID")} sel`);
  await expect(page).toHaveURL(/alg=hdb/);
});

test(judul("BB-05"), async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("Nomor cluster").check();
  await expect(page.locator(".legenda", { hasText: /^Cluster \d/ })).toHaveCount(META.profil["K-Means"].length);
  expect(META.profil["K-Means"].length).toBe(3);
});

test(judul("BB-06"), async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("Nilai fitur").check();
  const pilih = seksi(page, "Warna sel").locator("select");
  await expect(pilih.locator("option")).toHaveCount(7);
  await pilih.selectOption("dist_campus");
  await expect(seksi(page, "Legenda").locator(".catatan")).toContainText("Jarak ke kampus terdekat (m)");
  // hanya baris kelas warna (berkotak); baris ★ rekomendasi utama tidak dihitung
  await expect(seksi(page, "Legenda").locator(".legenda", { has: page.locator(".kotak") })).toHaveCount(5);
});

test(judul("BB-07"), async ({ page }) => {
  await page.goto("/");
  await page.locator(".leaflet-container").click();
  await expect(page.locator(".detail h2")).toHaveText(/^Kec\. /);
  await expect(page.locator(".detail .lencana")).toBeVisible();
  await expect(page.locator(".detail table.fitur")).toBeVisible();
});

test(judul("BB-08"), async ({ page }) => {
  await page.goto(`/?titik=${PUSAT.lat},${PUSAT.lon}`);
  const sel = GRID.map((s) => ({ ...s, d: jarakM(PUSAT.lat, PUSAT.lon, s.lat, s.lon) })).sort((a, b) => a.d - b.d)[0];
  await expect(page.locator(".detail h2")).toHaveText(`Kec. ${sel.kecamatan}`);
  await expect(page.locator(".detail")).toContainText(`sel grid #${sel.id}`);
  const tiga = KOPI.map((k) => ({ ...k, d: jarakM(PUSAT.lat, PUSAT.lon, k.lat, k.lon) })).sort((a, b) => a.d - b.d).slice(0, 3);
  const li = await page.locator(".detail ul.polos li").allInnerTexts();
  expect(li).toHaveLength(3);
  tiga.forEach((k, i) => expect(li[i].startsWith(k.nama)).toBeTruthy());
});

test(judul("BB-09"), async ({ page }) => {
  await page.goto("/?titik=-6.80,107.45");
  await expect(page.locator(".detail h2")).toHaveText("Di luar wilayah analisis");
});

async function bacaRekomendasi(page) {
  const li = await page.locator(".detail ol.rek li").allInnerTexts();
  return li.map((t) => ({ km: angkaID(t.match(/·\s*([\d.,]+) km/)[1]), skor: angkaID(t.match(/skor peluang\s*(-?[\d.,]+)/)[1]) }));
}

test(judul("BB-10"), async ({ page }) => {
  await page.goto(`/?titik=${PUSAT.lat},${PUSAT.lon}`);
  await setRange(seksi(page, "Radius pencarian").locator("input[type=range]"), 500);
  await expect(seksi(page, "Radius pencarian").locator("h3")).toContainText("0,5 km");
  const r = await bacaRekomendasi(page);
  expect(r.length).toBeLessThanOrEqual(5);
  r.forEach((x) => expect(x.km).toBeLessThanOrEqual(0.5));
});

test(judul("BB-11"), async ({ page }) => {
  await page.goto(`/?titik=${PUSAT.lat},${PUSAT.lon}`);
  await setRange(seksi(page, "Radius pencarian").locator("input[type=range]"), 5000);
  await expect(seksi(page, "Radius pencarian").locator("h3")).toContainText("5,0 km");
  await expect(page.locator(".detail ol.rek li")).toHaveCount(5);
  const r = await bacaRekomendasi(page);
  r.forEach((x) => expect(x.km).toBeLessThanOrEqual(5));
  for (let i = 1; i < r.length; i++) expect(r[i].skor).toBeLessThanOrEqual(r[i - 1].skor);
  // oracle: 5 sel potensial K-Means dengan skor tertinggi dalam 5 km
  const harap = GRID.filter((s) => s.kelas_km === "potensial" && jarakM(PUSAT.lat, PUSAT.lon, s.lat, s.lon) <= 5000)
    .sort((a, b) => b.skor_peluang - a.skor_peluang).slice(0, 5).map((s) => s.skor_peluang);
  r.forEach((x, i) => expect(x.skor).toBeCloseTo(harap[i], 2));
});

test(judul("BB-12"), async ({ page }) => {
  await page.goto(`/?titik=${PUSAT.lat},${PUSAT.lon}`);
  const awal = page.url();
  await page.locator(".detail ol.rek li").first().click();
  await expect.poll(() => page.url()).not.toBe(awal);
  expect(decodeURIComponent(page.url())).toMatch(/titik=-6\.\d{5},107\.\d{5}/);
});

test(judul("BB-13"), async ({ page }) => {
  await page.goto("/");
  await seksi(page, "Kecamatan").locator("select").selectOption("Coblong");
  await expect(seksi(page, "Legenda").locator(".legenda").first()).toBeVisible();
  const teks = await seksi(page, "Legenda").locator(".legenda").allInnerTexts();
  const total = teks.map((t) => t.match(/: ([\d.]+) sel/)).filter(Boolean).reduce((a, m) => a + angkaID(m[1]), 0);
  expect(total).toBe(GRID.filter((s) => s.kecamatan === "Coblong").length);
});

test(judul("BB-14"), async ({ page }) => {
  await page.goto("/");
  const n = hitung(FAS, (f) => f.kategori);
  const stasiun = page.locator("label", { hasText: "Stasiun kereta" });
  const kampus = page.locator("label", { hasText: /^\s*Kampus/ });
  await stasiun.locator("input").check();
  await kampus.locator("input").check();
  await expect(stasiun.locator("input")).toBeChecked();
  await expect(kampus.locator("input")).toBeChecked();
  await expect(stasiun).toContainText(`(${n.stasiun})`);
  await expect(kampus).toContainText(`(${n.kampus})`);
  expect(n.stasiun + n.kampus).toBe(FAS.filter((f) => ["stasiun", "kampus"].includes(f.kategori)).length);
});

test(judul("BB-15"), async ({ page }) => {
  await page.goto(`/?titik=${PUSAT.lat},${PUSAT.lon}`);
  await page.locator(".detail button.tutup").click();
  await expect(page.locator(".detail h2")).toHaveText("Ringkasan K-Means");
});

// ------------------------------------------------------------------ analisis
test(judul("BB-16"), async ({ page }) => {
  await page.goto("/#analisis");
  await expect(page.locator("table.rank tbody tr")).toHaveCount(30);
  const rank = await page.locator("table.rank tbody tr td:first-child").allInnerTexts();
  expect(rank.map(Number)).toEqual(Array.from({ length: 30 }, (_, i) => i + 1));
  expect(await urutanUI(page)).toEqual(urutanOracle(BOBOT_AWAL, 0.5).slice(0, 5));
});

test(judul("BB-17"), async ({ page }) => {
  await page.goto("/#analisis");
  const bobot = { dekat_kampus: 3, dekat_kantor: 0, dekat_mall: 0, kde_demand: 0, population_density: 0 };
  const label = { dekat_kampus: "Mahasiswa", dekat_kantor: "Pekerja kantoran", dekat_mall: "Pengunjung mall", kde_demand: "Keramaian umum", population_density: "Warga sekitar" };
  for (const [k, w] of Object.entries(bobot)) {
    await setRange(page.locator(".slider-baris", { hasText: label[k] }).locator("input"), w);
  }
  await expect.poll(() => urutanUI(page)).toEqual(urutanOracle(bobot, 0.5).slice(0, 5));
});

test(judul("BB-18"), async ({ page }) => {
  await page.goto("/#analisis");
  await page.locator("label", { hasText: "Tidak masalah ramai" }).locator("input").check();
  await expect.poll(() => urutanUI(page)).toEqual(urutanOracle(BOBOT_AWAL, 0).slice(0, 5));
});

test(judul("BB-19"), async ({ page }) => {
  await page.goto("/#analisis");
  await page.locator('input[placeholder^="asumsi"]').fill("5000000");
  const { modal } = modalOracle("kedai", 5e6);
  await expect.poll(() => nilaiKartu(page, "Modal awal")).toBe(jutaan(modal));
  expect(jutaan(modal)).toBe("Rp303 jt");
});

test(judul("BB-20"), async ({ page }) => {
  await page.goto("/#analisis");
  const isian = page.locator('input[placeholder^="asumsi"]');
  await isian.fill("-1000000");
  await expect(isian).toHaveValue("");
  await expect.poll(() => nilaiKartu(page, "Modal awal")).toBe(jutaan(modalOracle("kedai", null).modal));
});

test(judul("BB-21"), async ({ page }) => {
  await page.goto("/#analisis");
  await page.locator('input[placeholder="transaksi/hari"]').fill("1");
  await expect(kartu(page)).toContainText("1 transaksi/hari");
  expect(angkaID((await nilaiKartu(page, "Laba bersih")).replace(/Rp| jt/g, ""))).toBeLessThan(0);
  await expect(kartu(page).locator("tr", { hasText: "Balik modal" })).toContainText("tidak tercapai");
});

test(judul("BB-22"), async ({ page }) => {
  await page.goto("/#analisis");
  const isian = page.locator('input[placeholder="transaksi/hari"]');
  await isian.fill("0");
  await expect(isian).toHaveValue("");
  await expect(kartu(page)).toContainText("80 transaksi/hari"); // skenario awal "sedang"
});

test(judul("BB-23"), async ({ page }) => {
  await page.goto("/#analisis");
  await page.locator('input[placeholder="transaksi/hari"]').fill("1000");
  await expect(kartu(page)).toContainText("1000 transaksi/hari");
  const harga = angkaID((await nilaiKartu(page, "Harga rata-rata")).split(" ")[0].replace("Rp", ""));
  const { modal, opex } = modalOracle("kedai", null);
  const bep = modal / (harga * 1000 * 30 * 0.65 - opex);
  await expect(kartu(page).locator("tr", { hasText: "Balik modal" })).toContainText(
    `±${bep.toLocaleString("id-ID", { maximumFractionDigits: 1, minimumFractionDigits: 1 })} bulan`);
});

test(judul("BB-24"), async ({ page }) => {
  await page.goto("/#analisis");
  await seksi(page, "Segmen harga").locator("select").selectOption("3");
  await expect.poll(() => nilaiKartu(page, "Harga rata-rata")).toContain("Rp70.000");
});

test(judul("BB-25"), async ({ page }) => {
  await page.goto("/#analisis");
  await seksi(page, "Tipe usaha").locator("select").selectOption("kafe");
  const { modal } = modalOracle("kafe", null);
  await expect.poll(() => nilaiKartu(page, "Modal awal")).toBe(jutaan(modal));
  expect(jutaan(modal)).toBe("Rp859 jt");
});

test(judul("BB-26"), async ({ page }) => {
  await page.goto("/#analisis");
  await seksi(page, "Tipe usaha").locator("select").selectOption("kafe");
  await page.locator('input[placeholder="transaksi/hari"]').fill("200");
  await setRange(page.locator(".slider-baris", { hasText: "Mahasiswa" }).locator("input"), 0);
  await page.getByRole("button", { name: "Kembalikan ke awal" }).click();
  await expect(seksi(page, "Tipe usaha").locator("select")).toHaveValue("kedai");
  await expect(page.locator('input[placeholder="transaksi/hari"]')).toHaveValue("");
  await expect(page.locator(".slider-baris", { hasText: "Mahasiswa" }).locator("input")).toHaveValue("2");
});

test(judul("BB-27"), async ({ page }) => {
  await page.goto("/#analisis");
  await setRange(page.locator(".slider-baris", { hasText: "Warga sekitar" }).locator("input"), 3);
  await expect(page.locator(".slider-baris", { hasText: "Warga sekitar" }).locator("b")).toHaveText("3");
  await page.reload();
  await expect(page.locator(".slider-baris", { hasText: "Warga sekitar" }).locator("input")).toHaveValue("3");
});

test(judul("BB-28"), async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("preferensi",
    JSON.stringify({ bobot: { kde_kampus: 3, kerapatan_jalan: 2, penduduk_km2: 1 }, toleransi: "rendah", alg: "km" })));
  const galat = [];
  page.on("pageerror", (e) => galat.push(e.message));
  await page.goto("/#analisis");
  await expect(page.locator(".slider-baris")).toHaveCount(5);
  await expect(page.locator("table.rank tbody tr")).toHaveCount(30);
  expect(await urutanUI(page)).toEqual(urutanOracle(BOBOT_AWAL, 1.0).slice(0, 5)); // toleransi "rendah" tetap dipakai
  expect(galat).toEqual([]);
});

// ------------------------------------------------------------------ laporan & chatbot
test(judul("BB-29"), async ({ page }) => {
  await page.goto("/#analisis");
  await page.getByRole("button", { name: /Buat laporan/ }).click();
  const lap = page.locator(".laporan-cetak");
  for (const h of ["1. Preferensi pengguna", "2. Kecamatan yang direkomendasikan", "3. Perkiraan finansial kasar", "4. Peringkat seluruh kecamatan", "5. Metode & keandalan"]) {
    await expect(lap.locator("h2", { hasText: h })).toBeVisible();
  }
  await expect(lap.locator("ol.top5 li")).toHaveCount(5);
  await page.getByRole("button", { name: /Cetak/ }).click();
  expect(await page.evaluate(() => window.__dicetak)).toBe(true);
});

test(judul("BB-30"), async ({ page }) => {
  await page.goto("/#laporan");
  await expect(page.getByRole("button", { name: /ringkasan AI/ })).toBeDisabled();
});

test(judul("BB-31"), async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: /Tanya AI/ }).click();
  await expect(page.locator(".chat-panel .peringatan")).toContainText("GEMINI_API_KEY");
  await page.locator(".chat-input textarea").fill("Kecamatan mana yang paling cocok?");
  await page.locator(".chat-input textarea").press("Enter");
  await expect(page.locator(".chat-bubble.assistant.galat")).toContainText("GEMINI_API_KEY belum diisi");
});

async function chatTiruan(page, balas) {
  const tertangkap = [];
  await page.route("**/api/status", (r) => r.fulfill({ json: { ok: true, punya_api_key: true, model: "tiruan" } }));
  await page.route("**/api/chat", async (r) => {
    tertangkap.push(r.request().postDataJSON());
    await r.fulfill(balas);
  });
  return tertangkap;
}

test(judul("BB-32"), async ({ page }) => {
  const req = await chatTiruan(page, { json: { jawaban: "**Jawaban uji**: kecamatan teratas cocok untuk mahasiswa.", model: "tiruan" } });
  await page.goto("/");
  await page.getByRole("button", { name: /Tanya AI/ }).click();
  await page.locator(".chat-input textarea").fill("Bandingkan peringkat 1 dan 2");
  await page.getByRole("button", { name: "Kirim" }).click();
  await expect(page.locator(".chat-bubble.assistant strong")).toHaveText("Jawaban uji");
  expect(req).toHaveLength(1);
  expect(req[0].pesan.at(-1).text).toBe("Bandingkan peringkat 1 dan 2");
  expect(req[0].konteks.preferensi_pengguna).toBeTruthy();
  expect(req[0].konteks.sistem.algoritma_utama_hasil_uji).toBe("K-Means");
  expect(req[0].konteks.peringkat_kecamatan_top10).toHaveLength(10);
});

test(judul("BB-33"), async ({ page }) => {
  await chatTiruan(page, { json: { jawaban: 'aman <img src="x" onerror="window.__xss=1"> <script>window.__xss=2</script>' } });
  await page.goto("/");
  await page.getByRole("button", { name: /Tanya AI/ }).click();
  await page.locator(".chat-input textarea").fill("uji keamanan");
  await page.getByRole("button", { name: "Kirim" }).click();
  await expect(page.locator(".chat-bubble.assistant")).toContainText("aman");
  await page.waitForTimeout(300);
  expect(await page.evaluate(() => window.__xss)).toBeUndefined();
  expect(await page.locator(".chat-bubble.assistant img[onerror]").count()).toBe(0);
  expect(await page.locator(".chat-bubble.assistant script").count()).toBe(0);
});

test(judul("BB-34"), async ({ page }) => {
  await chatTiruan(page, { status: 429, json: { error: "Gemini: kuota habis, coba lagi nanti" } });
  await page.goto("/");
  await page.getByRole("button", { name: /Tanya AI/ }).click();
  await page.locator(".chat-input textarea").fill("halo");
  await page.getByRole("button", { name: "Kirim" }).click();
  await expect(page.locator(".chat-bubble.assistant.galat")).toContainText("kuota habis");
});

// ------------------------------------------------------------------ halaman lain
test(judul("BB-35"), async ({ page }) => {
  await page.goto("/#banding");
  await expect(page.locator("h2").first()).toContainText("Keputusan: K-Means");
  const kepala = await page.locator("table.data").first().locator("thead th").allInnerTexts();
  expect(kepala.slice(1)).toEqual(["K-Means", "HDBSCAN", "HDBSCAN + noise→terdekat"]);
  const tabK = page.locator("h2", { hasText: "Pemilihan k" }).locator("xpath=following-sibling::table[1]");
  await expect(tabK.locator("tbody tr")).toHaveCount(9);
  await expect(tabK.locator("tr.sorot td").first()).toHaveText(String(META.parameter.kmeans.n_clusters));
  const top10 = page.locator("h3", { hasText: "10 konfigurasi teratas" }).locator("xpath=following-sibling::table[1]");
  await expect(top10.locator("tbody tr")).toHaveCount(10);
});

test(judul("BB-36"), async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Data & Metode" }).click();
  await expect(page.locator("h2", { hasText: "Fitur model (6 fitur)" })).toBeVisible();
  await expect(page.locator(".halaman")).toContainText("250 m × 250 m");
  await expect(page.locator(".halaman")).toContainText("Dataset v4");
});

test(judul("BB-37"), async ({ page }) => {
  await page.goto("/#laporan");
  await expect(page.locator(".laporan-cetak h1")).toHaveText("Laporan Rekomendasi Lokasi Coffee Shop");
});

// ------------------------------------------------------------------ skor per sel & rekomendasi utama
// batas kelas skor (sama dengan BATAS_SKOR di lib.js); nilai tepat di batas masuk kelas bawah
const BATAS_SKOR = [-0.5, 0, 0.5, 1];
const kelasSkor = (v) => BATAS_SKOR.filter((b) => v > b).length;

test(judul("BB-41"), async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("Skor peluang per sel").check();
  const leg = seksi(page, "Legenda").locator(".legenda", { has: page.locator(".kotak") });
  await expect(leg).toHaveCount(5);
  const n = hitung(GRID, (s) => kelasSkor(s.skor_peluang));
  for (let i = 0; i < 5; i++) await expect(leg.nth(i)).toContainText(`${(n[i] ?? 0).toLocaleString("id-ID")} sel`);
  // sel bagus tetap terlihat di luar kawasan peluang: kelas skor tertinggi juga ada di cluster lain
  expect(GRID.some((s) => kelasSkor(s.skor_peluang) >= 3 && s.kelas_km !== "potensial")).toBe(true);
});

test(judul("BB-42"), async ({ page }) => {
  const harapan = [...GRID].sort((a, b) => b.skor_peluang - a.skor_peluang).slice(0, 50);
  const utama = GRID.filter((s) => s.peringkat_peluang).sort((a, b) => a.peringkat_peluang - b.peringkat_peluang);
  expect(utama.map((s) => s.id)).toEqual(harapan.map((s) => s.id));
  await page.goto("/");
  await expect(page.locator(".leaflet-marker-icon.bintang-ikon")).toHaveCount(50);
  const daftar = page.locator(".rek-utama ol.rek li");
  await expect(daftar).toHaveCount(10);
  await expect(daftar.first()).toContainText(`Kec. ${utama[0].kecamatan}`);
  await daftar.first().click();
  await expect(page.locator(".lencana.utama")).toContainText("Rekomendasi utama #1");
  await expect(page).toHaveURL(new RegExp(`titik=${utama[0].lat.toFixed(5)}`));
});

// ------------------------------------------------------------------ API
test(judul("BB-38"), async ({ request }) => {
  const r = await request.get("/api/status");
  expect(r.status()).toBe(200);
  const js = await r.json();
  expect(js.ok).toBe(true);
  expect(js.punya_api_key).toBe(false);
});

test(judul("BB-39"), async ({ request }) => {
  const r = await request.get("/api/tidak-ada");
  expect(r.status()).toBe(404);
  expect((await r.json()).error).toBeTruthy();
});

test(judul("BB-40"), async ({ request }) => {
  for (const p of ["/%2e%2e/server/prompt.js", "/..%2fserver%2fprompt.js", "/%2e%2e%2f.env"]) {
    const r = await request.get(p);
    expect([200, 403, 404]).toContain(r.status());
    const isi = await r.text();
    expect(isi).not.toContain("SYSTEM_PROMPT");
    expect(isi).not.toContain("GEMINI_API_KEY=");
  }
});
