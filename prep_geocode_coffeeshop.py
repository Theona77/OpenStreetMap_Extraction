"""
Prep + geocoding of Bandung City coffee shop data.
Stage 1 (clean): filter coffee shops, normalize addresses, dedup across years.
Stage 2 (geocode): address -> lat/lon via Nominatim (OSM), 1 request/second.
pip install pandas geopy
"""
import re, sys
import pandas as pd

SRC = "data_rumah_makan_restoran_cafe_di_kota_bandung.csv"
CLEAN = "coffeeshop_bandung_clean.csv"
GEO = "coffeeshop_bandung_geocoded.csv"

COFFEE     = r"COFFEE|COFFE|KOFFIE|KOPI|ESPRESSO|ROAST|BREW|BARISTA"
CAFE       = r"CAFE|CAFÉ|KAFE"
INCLUDE    = COFFEE + "|" + CAFE
EXCLUDE    = r"CAFETARIA|CAFETERIA|KANTIN"
# markers of places whose main product is not coffee
HYBRID     = r"RESTO|RESTAURANT|EATERY|KITCHEN|DAPUR|BAKERY|BREAD|ROTI|CAKE|DONUT|TEA\b|BISTRO|DINER|GRILL"
NON_COFFEE = (r"CHATIME|MIXUE|BOBA|XING FU|GONG CHA|TEGUK|ES TEH|THAI TEA|MILK TEA|"
              r"RAMEN|SUSHI|UDON|SHABU|YAKINIKU|BAKSO|SATE|AYAM|BEBEK|IGA|SEAFOOD|"
              r"SHISHA|SHISA|LOUNGE|\bBAR\b|KARAOKE|CATERING|BILLIARD|BOARD GAME")

def category(name: str) -> str:
    coffee = re.search(COFFEE, name) is not None
    if re.search(NON_COFFEE, name) and not coffee:
        return "non_kopi"          # drop
    if coffee and re.search(HYBRID, name):
        return "kopi_hybrid"       # coffee + food/bakery/tea
    if coffee:
        return "kopi_utama"        # clearly a coffee shop
    if re.search(HYBRID, name):
        return "non_kopi"          # "CAFE & RESTO" without a coffee word
    return "cafe_ambigu"           # only "CAFE ...", needs validation

def norm_addr(a: str) -> str:
    a = re.sub(r"\s+", " ", str(a).upper()).strip()
    # drop the tail ", KEC. ..., KOTA BANDUNG, JAWA BARAT 40xxx"
    a = re.split(r"\s[-,]\s?(?:KEC\.|KECAMATAN|KOTA BANDUNG)", a)[0]
    m = re.match(r"^(.*?NO\.?\s*[\w\-/]+)", a)   # street + number
    return (m.group(1) if m else a).replace(" .", ".").strip(" ,-")

def clean():
    df = pd.read_csv(SRC)
    name = df.nama_rumah_makan.str.upper().str.strip()
    df = df[name.str.contains(INCLUDE) & ~name.str.contains(EXCLUDE)].copy()
    df["nama"] = df.nama_rumah_makan.str.upper().str.replace(r"\s+", " ", regex=True).str.strip()
    df["alamat_norm"] = df.alamat.map(norm_addr)
    df = (df.sort_values("tahun")
            .groupby(["nama", "alamat_norm"], as_index=False)
            .agg(tahun_pertama=("tahun", "min"), tahun_terakhir=("tahun", "max"),
                 n_tahun=("tahun", "nunique"), alamat_asli=("alamat", "last")))
    df["kategori"] = df.nama.map(category)
    print(df.kategori.value_counts().to_string())
    df.to_csv(CLEAN, index=False)
    print(f"{len(df)} unique coffee shops -> {CLEAN}")

def geocode():
    from geopy.geocoders import Nominatim
    from geopy.extra.rate_limiter import RateLimiter
    df = pd.read_csv(CLEAN)
    geo = RateLimiter(Nominatim(user_agent="thesis-coffeeshop-bandung").geocode,
                      min_delay_seconds=1)
    # Bandung City bounding box so results do not drift to other cities
    box = [(-6.97, 107.54), (-6.84, 107.74)]
    def q(row):
        r = geo(f"{row.alamat_norm}, Kota Bandung, Jawa Barat, Indonesia",
                viewbox=box, bounded=True)
        return pd.Series({"lat": r.latitude if r else None,
                          "lon": r.longitude if r else None,
                          "geo_match": r.address if r else None})
    df = df.join(df.apply(q, axis=1))
    df.to_csv(GEO, index=False)
    print(f"geocoded: {df.lat.notna().sum()}/{len(df)} -> {GEO}")

if __name__ == "__main__":
    {"clean": clean, "geocode": geocode}[sys.argv[1] if len(sys.argv) > 1 else "clean"]()
