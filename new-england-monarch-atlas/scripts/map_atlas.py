import os
import json

os.makedirs("data", exist_ok=True)

# 1. Export yearly GeoJSON dictionary
with open("data/atlas_data.json", "w", encoding="utf-8") as f:
    json.dump(year_geojson, f, separators=(",", ":"), allow_nan=False)

# 2. Export map bounds, thresholds, and fixed color-scale maxima
atlas_config = {
    "bounds": bounds,
    "min_pop": int(MIN_POP),
    "years": YEARS,
    "limits": {
        "monarch": MONARCH_MAX,
        "milkweed": MILKWEED_MAX,
        "population": POPULATION_MAX,
        "normalized_monarch": NORMALIZED_MONARCH_MAX,
        "normalized_milkweed": NORMALIZED_MILKWEED_MAX,
    },
}

with open("data/atlas_config.json", "w", encoding="utf-8") as f:
    json.dump(atlas_config, f, indent=2, allow_nan=False)

print("Exported data/atlas_data.json and data/atlas_config.json successfully.")