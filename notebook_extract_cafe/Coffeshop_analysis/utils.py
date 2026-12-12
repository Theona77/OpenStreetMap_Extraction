"""Shared utilities for the analysis notebooks (02 onwards).

Every function here only READS from ``data/final/<VERSION>/``; it only writes to ``outputs/``.
"""
from pathlib import Path
import hashlib
import json

import geopandas as gpd
import matplotlib.pyplot as plt
import pandas as pd

ROOT = Path(__file__).resolve().parent
VERSION = "v1"
DATA = ROOT / "data" / "final" / VERSION
OUT = ROOT / "outputs"
CRS_METER = 32748          # UTM zone 48S
SEED = 42

_VERIFIED = False          # check_integrity() only needs to run once per session


def _sha(p):
    """Same as notebook 01: sha256 of the whole file's bytes, first 16 characters."""
    return hashlib.sha256(Path(p).read_bytes()).hexdigest()[:16]


def version_info():
    """Contents of VERSION.json as a dict."""
    return json.loads((DATA / "VERSION.json").read_text(encoding="utf-8"))


def check_integrity():
    """Compare the file hashes in DATA with VERSION.json. Raise if any file changed or is missing."""
    global _VERIFIED
    recorded = version_info()["sha256"]
    problems = {}
    for name, h in recorded.items():
        p = DATA / name
        if not p.exists():
            problems[name] = "missing"
        elif _sha(p) != h:
            problems[name] = "hash changed"
    if problems:
        raise RuntimeError(f"Data integrity check for {VERSION} FAILED: {problems}")
    _VERIFIED = True
    return True


def _read(name, meter):
    if not _VERIFIED:
        check_integrity()
    g = gpd.read_file(DATA / name)
    return g.to_crs(CRS_METER) if meter else g


def load_coffeeshop(meter=True):
    g = _read("coffeeshop_bandung.geojson", meter)
    # GeoJSON stores this column as text; convert it to a number (meters)
    g["ketidakpastian_m"] = pd.to_numeric(g["ketidakpastian_m"], errors="coerce")
    return g


def load_boundary(meter=True):
    return _read("batas_kota_bandung.geojson", meter)


def load_districts(meter=True):
    return _read("kecamatan_kota_bandung.geojson", meter)


def out_dir(name):
    """Create OUT/name if it does not exist yet and return its Path."""
    d = OUT / name
    d.mkdir(parents=True, exist_ok=True)
    return d


def base_map(ax=None, figsize=(8, 7), meter=True):
    """Thin grey district lines + black city boundary, axis off. Returns (fig, ax)."""
    if ax is None:
        fig, ax = plt.subplots(figsize=figsize)
    else:
        fig = ax.figure
    load_districts(meter).boundary.plot(ax=ax, color="0.6", linewidth=0.4, zorder=1)
    load_boundary(meter).boundary.plot(ax=ax, color="black", linewidth=1.0, zorder=2)
    ax.set_axis_off()
    ax.set_aspect("equal")
    return fig, ax


def save_fig(fig, name, folder):
    """Save a 300 dpi PNG with bbox_inches='tight'. Returns the file's Path."""
    p = Path(folder) / (name if name.lower().endswith(".png") else f"{name}.png")
    fig.savefig(p, dpi=300, bbox_inches="tight")
    return p
