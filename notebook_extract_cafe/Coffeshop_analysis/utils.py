"""Utilitas bersama untuk notebook analisis (02 dst.).

Semua fungsi di sini hanya MEMBACA dari ``data/final/<VERSI>/``; penulisan hanya ke ``outputs/``.
"""
from pathlib import Path
import hashlib
import json

import geopandas as gpd
import matplotlib.pyplot as plt
import pandas as pd

ROOT = Path(__file__).resolve().parent
VERSI = "v1"
DATA = ROOT / "data" / "final" / VERSI
OUT = ROOT / "outputs"
CRS_METER = 32748          # UTM zona 48S
SEED = 42

_TERVERIFIKASI = False     # cek_integritas() cukup sekali per sesi


def _sha(p):
    """Sama persis dengan notebook 01: sha256 seluruh byte file, 16 karakter pertama."""
    return hashlib.sha256(Path(p).read_bytes()).hexdigest()[:16]


def info_versi():
    """Isi VERSION.json sebagai dict."""
    return json.loads((DATA / "VERSION.json").read_text(encoding="utf-8"))


def cek_integritas():
    """Bandingkan hash file di DATA dengan VERSION.json. Raise kalau ada yang berubah/hilang."""
    global _TERVERIFIKASI
    tercatat = info_versi()["sha256"]
    masalah = {}
    for nama, h in tercatat.items():
        p = DATA / nama
        if not p.exists():
            masalah[nama] = "hilang"
        elif _sha(p) != h:
            masalah[nama] = "hash berubah"
    if masalah:
        raise RuntimeError(f"Integritas data {VERSI} GAGAL: {masalah}")
    _TERVERIFIKASI = True
    return True


def _baca(nama, meter):
    if not _TERVERIFIKASI:
        cek_integritas()
    g = gpd.read_file(DATA / nama)
    return g.to_crs(CRS_METER) if meter else g


def load_coffeeshop(meter=True):
    g = _baca("coffeeshop_bandung.geojson", meter)
    # di GeoJSON kolom ini tersimpan sebagai teks; ubah ke angka (meter)
    g["ketidakpastian_m"] = pd.to_numeric(g["ketidakpastian_m"], errors="coerce")
    return g


def load_batas(meter=True):
    return _baca("batas_kota_bandung.geojson", meter)


def load_kecamatan(meter=True):
    return _baca("kecamatan_kota_bandung.geojson", meter)


def out_dir(nama):
    """Buat OUT/nama kalau belum ada, kembalikan Path-nya."""
    d = OUT / nama
    d.mkdir(parents=True, exist_ok=True)
    return d


def peta_dasar(ax=None, figsize=(8, 7), meter=True):
    """Garis kecamatan abu tipis + batas kota hitam, axis off. Mengembalikan (fig, ax)."""
    if ax is None:
        fig, ax = plt.subplots(figsize=figsize)
    else:
        fig = ax.figure
    load_kecamatan(meter).boundary.plot(ax=ax, color="0.6", linewidth=0.4, zorder=1)
    load_batas(meter).boundary.plot(ax=ax, color="black", linewidth=1.0, zorder=2)
    ax.set_axis_off()
    ax.set_aspect("equal")
    return fig, ax


def simpan_fig(fig, nama, folder):
    """Simpan PNG 300 dpi, bbox_inches='tight'. Mengembalikan Path file."""
    p = Path(folder) / (nama if nama.lower().endswith(".png") else f"{nama}.png")
    fig.savefig(p, dpi=300, bbox_inches="tight")
    return p
