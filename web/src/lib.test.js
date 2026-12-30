// Uji unit (white box) untuk logika rekomendasi: `npm test`
import { describe, it, expect } from "vitest";
import { jarakM, selTerdekat, rekomendasi, batasKuantil, kelasKuantil, persentil, kTerdekat, BATAS_SKOR, PALET_SKOR } from "./lib.js";

const sel = [
  { id: 1, lat: -6.9, lon: 107.6, kelas_km: "potensial", skor_peluang: 0.5 },
  { id: 2, lat: -6.91, lon: 107.6, kelas_km: "potensial", skor_peluang: 1.2 },
  { id: 3, lat: -6.9, lon: 107.61, kelas_km: "kompetitif", skor_peluang: 2.0 },
  { id: 4, lat: -7.0, lon: 107.6, kelas_km: "potensial", skor_peluang: 3.0 },
];

describe("jarakM", () => {
  it("0 untuk titik yang sama", () => expect(jarakM(-6.9, 107.6, -6.9, 107.6)).toBe(0));
  it("0,01° lintang ≈ 1.112 m", () => expect(jarakM(-6.9, 107.6, -6.91, 107.6)).toBeCloseTo(1112, -1));
});

describe("selTerdekat", () => {
  it("mengembalikan sel terdekat", () => expect(selTerdekat(sel, -6.9001, 107.6001).id).toBe(1));
  it("null jika di luar kota (lebih dari 250 m)", () => expect(selTerdekat(sel, -6.5, 107.0)).toBeNull());
});

describe("rekomendasi", () => {
  it("hanya kelas potensial, dalam radius, urut skor", () => {
    const r = rekomendasi(sel, -6.9, 107.6, "km", 2000, 5);
    expect(r.map((x) => x.id)).toEqual([2, 1]); // c kompetitif, d terlalu jauh (±11 km)
  });
  it("kosong jika tidak ada sel potensial", () => expect(rekomendasi(sel, -6.9, 107.6, "hdb", 2000)).toEqual([]));
  it("membatasi jumlah hasil", () => expect(rekomendasi(sel, -6.9, 107.6, "km", 50000, 1)).toHaveLength(1));
});

describe("kuantil & persentil", () => {
  const v = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
  it("batas kuantil 5 kelas", () => expect(batasKuantil(v)).toHaveLength(4));
  it("kelas terendah & tertinggi", () => {
    const b = batasKuantil(v);
    expect(kelasKuantil(1, b)).toBe(0);
    expect(kelasKuantil(10, b)).toBe(4);
  });
  it("persentil", () => expect(persentil(5, v)).toBe(50));
  it("kelas skor peluang: nilai tepat di batas masuk kelas bawah", () => {
    expect(PALET_SKOR).toHaveLength(BATAS_SKOR.length + 1);
    expect(kelasKuantil(-0.51, BATAS_SKOR)).toBe(0);
    expect(kelasKuantil(-0.01, BATAS_SKOR)).toBe(1);
    expect(kelasKuantil(0, BATAS_SKOR)).toBe(1);
    expect(kelasKuantil(0.01, BATAS_SKOR)).toBe(2);
    expect(kelasKuantil(2.4, BATAS_SKOR)).toBe(4);
  });
});

describe("kTerdekat", () => {
  it("urut dari yang terdekat", () => expect(kTerdekat(sel, -7.0, 107.6, 2).map((x) => x.id)).toEqual([4, 2]));
});
