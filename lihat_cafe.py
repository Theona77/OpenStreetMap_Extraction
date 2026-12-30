# Usage:  pip install osmium pandas
#         python lihat_cafe.py file_name.osm.pbf
import sys, osmium, pandas as pd

pbf = sys.argv[1]
rows = []

class CafeHandler(osmium.SimpleHandler):
    def collect(self, obj, osm_type, lon, lat):
        t = dict(obj.tags)                      # all OSM tags of this object
        if t.get("amenity") == "cafe":           # <-- filter: amenity=cafe only
            rows.append({
                "osm_type": osm_type, "osm_id": obj.id,
                "name": t.get("name", ""), "brand": t.get("brand", ""),
                "cuisine": t.get("cuisine", ""), "lat": lat, "lon": lon,
                "alamat": t.get("addr:street", ""), "semua_tag": t,
            })

    def node(self, n):                          # point (cafe mapped as a pin)
        self.collect(n, "node", n.location.lon, n.location.lat)

    def way(self, w):                           # polygon (cafe drawn as a building)
        try:
            pts = [(nd.lon, nd.lat) for nd in w.nodes]
            lon = sum(p[0] for p in pts) / len(pts)   # rough center point
            lat = sum(p[1] for p in pts) / len(pts)
        except osmium.InvalidLocationError:
            lon = lat = None
        self.collect(w, "way", lon, lat)

    def relation(self, r):
        self.collect(r, "relation", None, None)

CafeHandler().apply_file(pbf, locations=True)   # locations=True so that ways have coordinates
df = pd.DataFrame(rows)
print("Total amenity=cafe:", len(df))
print(df["osm_type"].value_counts())
print(df["name"].value_counts().head(15))
df.drop(columns="semua_tag").to_csv("cafe_bandung.csv", index=False)
print("Saved to cafe_bandung.csv")
