# Where Monarchs Meet Milkweed: New England Spatial Atlas (2020–2025)

An interactive spatial analysis and web atlas examining the relationship between **Monarch butterfly (*Danaus plexippus*)** and **Common milkweed (*Asclepias syriaca*)** observations across New England and New York (CT, MA, ME, NH, NY, RI, VT) from 2020 to 2025, controlling for human population density.

---

## 1. How to Download the Data from GBIF

The biodiversity occurrence records used in this project come from the **Global Biodiversity Information Facility (GBIF)**. Because GBIF occurrence exports use tab-separated formatting, follow these steps to replicate the raw input files (`milkweed.csv` and `monarch.csv`):

### Step 1: Create a Free GBIF Account
1. Go to [gbif.org](https://www.gbif.org/) and sign in or register for a free account (required to generate downloadable occurrence archives).

### Step 2: Download Common Milkweed Records (`milkweed.csv`)
1. Navigate to **Data → Occurrences** on GBIF.
2. Apply the following filters in the left sidebar:
   * **Scientific Name:** `Asclepias syriaca L.`
   * **Country or Area:** `United States of America`
   * **Administrative Area (State/Province):** Select `Connecticut`, `Maine`, `Massachusetts`, `New Hampshire`, `New York`, `Rhode Island`, and `Vermont` (or filter by bounding box).
   * **Year:** `2020` to `2025`
   * **Occurrence Status:** `Present`
   * **Location:** Check `Including coordinates` (exclude records with geospatial issues if desired).
3. Click the **Download** tab above the search results and select **Simple** (Tab-delimited CSV).
4. Wait for the download archive (`.zip`) to finish processing, extract the `.csv` file, and rename it to **`milkweed.csv`**.
5. *Important:* Record the unique **DOI** assigned to your download on the GBIF download page for citation purposes.

### Step 3: Download Monarch Butterfly Records (`monarch.csv`)
1. Clear the Scientific Name filter and set **Scientific Name** to `Danaus plexippus (Linnaeus, 1758)`.
2. Keep the identical **Country**, **State/Province**, **Year (2020–2025)**, and **Occurrence Status (`Present`)** filters.
3. Click **Download → Simple (Tab-delimited CSV)**, extract the archive, and rename the file to **`monarch.csv`**.

### Step 4: U.S. Census Bureau Data (Automated in Script)
* **TIGER/Line Boundaries:** State (`tl_2024_us_state.zip`) and Census Tract (`tl_2024_<FIPS>_tract.zip`) shapefiles are downloaded automatically by `scripts/build_atlas.py`.
* **ACS 5-Year Population Estimates:** Request a free API key at [api.census.gov/data/key_signup.html](https://api.census.gov/data/key_signup.html) and paste it into `CENSUS_API_KEY` in `scripts/build_atlas.py`.

---

## 2. Methodology & Spatial Workflow

1. **Data Cleaning & Filtering:**
   * Filters records strictly to *Asclepias syriaca* and *Danaus plexippus* (`occurrenceStatus == "PRESENT"`), valid WGS84 coordinates (`EPSG:4326`), and removes duplicate `gbifID` entries.
   * Clips observations to the dissolved 7-state study boundary.
2. **Equal-Area Hexagonal Tessellation (`EPSG:5070`):**
   * Projects all spatial layers to **NAD83 / Conus Albers (`EPSG:5070`)** and generates a flat-top hexagonal grid with a 50 km width (~2,165 km² per full hexagon), clipped to coastlines and state borders.
3. **Dasymetric / Area-Weighted Population Allocation:**
   * Intersects 2024 ACS 5-Year census tracts (`B01003_001E`) with the hexagonal grid and allocates tract population proportionally based on intersection area:
     $$\text{Allocated Population} = \text{Tract Population} \times \frac{\text{Area}_{\text{intersection}}}{\text{Area}_{\text{tract}}}$$
4. **Observer-Effort Normalization & Statistical Modeling:**
   * Computes **records per 10,000 residents** for hexagons with $\ge 100$ residents to prevent small-denominator distortion.
   * Evaluates spatial concordance using **Pearson ($r$)** and **Spearman ($\rho$)** rank correlations across all hexagons and individual years.
   * Fits a **Negative Binomial Generalized Linear Model (GLM)** with a log-population offset (`offset = log(population)`) to test whether milkweed abundance predicts monarch observations independently of human observer density.

---

## 3. Running the Python Pipeline

```bash
pip install geopandas shapely pyogrio pyarrow pandas numpy scipy statsmodels requests
python scripts/build_atlas.py
