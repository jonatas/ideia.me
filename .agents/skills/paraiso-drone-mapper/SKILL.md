---
name: paraiso-drone-mapper
description: Processes DJI Mini 5 Pro aerial flights of the Paraíso lot using air-gapped local OpenDroneMap (Docker --network none), registers orthophotos and Canopy Height Models (CHM = DSM - DTM) to the 10px/m Domo 6m coordinate frame, strips 100% EXIF/GPS metadata, extracts construction footprints and fruit tree canopy diameters/heights (copa_d_m, altura_m), and publishes historical snapshots to _data/lote_snapshots.json and _data/lote.csv.
---

# Paraíso DJI Mini 5 Pro Aerial Mapper & Snapshot Pipeline (`/lote/`)

Use this skill whenever the user wants to prepare a DJI Mini 5 Pro flight over Paraíso, process a new folder of drone photos into an orthomosaic snapshot, recalibrate construction footprints, or remap fruit tree positions, canopy diameters (`copa_d_m`), and heights (`altura_m`) in `/lote/`.

## 1. Security, Privacy & Repository Hygiene (Mandatory)

1. **Air-Gapped Local Docker Execution (`--network none`):**
   - Always run `opendronemap/odm` locally with `--network none --rm --security-opt=no-new-privileges` and mount **only** the specific external flight directory (e.g., `~/Pictures/Paraiso-Drone/YYYY-MM-DD`). Raw property imagery and GPS EXIF logs never leave the Mac or touch any cloud service.
2. **Zero Ad-Hoc Scripts or Raw Rasters in Repo (`ideia_me_rules.md`):**
   - NEVER store `.DNG`, raw `.JPG`, `.TIF` GeoTIFFs, `.KMZ` routes, `.venv/`, or `.py` scripts inside `/Users/jonatas/code/ideia.me`.
   - Run all Python registration, WPML `.KMZ` generation, and Canopy Height Model (`CHM`) extraction scripts exclusively inside the current conversation's `scratch/` directory (`<appDataDir>/brain/<conversation-id>/scratch/`).
3. **100% EXIF, XMP & GPS Stripping:**
   - Every image written to `images/lote/snapshots/` or `images/lote-aereo.jpg` MUST be re-encoded from a clean RGB pixel buffer (Pillow `Image.fromarray(rgb_array)` without `exif` or `xmp` arguments) and verified to contain zero EXIF/GPS tags before staging.

---

## 2. DJI Mini 5 Pro + `DJI RC-N3` Repeatable Flight Protocol

### Camera & Gimbal Checklist
- **Weather Window:** Bright overcast ("cloud softbox" — eliminates hard building/tree shadows) or solar noon (`11:30–13:00`), wind `< 15 km/h`.
- **Optics:** Remove dark video ND filters so the fixed `f/1.8` lens achieves crisp **`1/1000 s – 1/3200 s`** shutter speeds at **locked `ISO 100`**.
- **White Balance:** Manual locked (`5600K` sunny / `6200K` overcast); **Dewarp: OFF**; **Aspect Ratio: `4:3`**.
- **Mini 5 Pro Buffer Rule:** Use **12 MP 4:3 JPEG (`3 s` Timed Shot at `3.2 m/s`)** for continuous grid flight (RAW/50MP enforces a `5–10 s` minimum timed interval). Use **50 MP DNG+JPEG** for single hover frames or stop-and-shoot waypoints.

### Standard 1-Battery 3-Pass Mission (~14 Minutes)
1. **Pass A — `100 m` AGL Master Anchor Frame (`-90°` gimbal, `50 MP DNG+JPEG`):**
   - Hover over mid-lot `(X=75m, Y=22m)`, align heading with *Limite Oeste*, take 1 frame (`150 m × 112 m` footprint at `1.8 cm/px`). Serves as a color baseline and zero-Docker fast-track fallback.
2. **Pass B — `45 m` AGL Nadir Orthomosaic Grid (`-90°` gimbal, `12 MP 4:3 JPEG`, `3 s` timer @ `3.2 m/s`):**
   - `80%` front overlap (`~10 m` spacing) / `75%` side overlap (`~16.5 m` line spacing) across `145 m × 90 m` (`6 parallel passes`, `~84 photos`, `1.67 cm/px` GSD).
3. **Pass C — `35 m` AGL Oblique Construction & Trunk Orbit (`-60°` gimbal, `12 MP 4:3 JPEG`, `~45 photos`):**
   - Perimeter orbit facing inward around the built core (Domo 6m, Casa A-Frame, Lago, Bambu & Redes, Casinha, Ateliê, Domo de Telhas 5m, Depósito) to resolve roof overhangs, vertical walls, and under-canopy tree trunks.

### Repeatable Route Loading on `DJI RC-N3` (Phone Controller)
- **iOS (`iPhone` + AirDrop/Finder):**
  1. In DJI Fly → **Waypoints**, drop 2 dummy points, save as `"Paraiso 45m Ortho"`, and **force-close DJI Fly**.
  2. Open iPhone **Files** → `On My iPhone → DJI Fly → wayline_mission/<newest-UUID>/`.
  3. Rename the generated `.kmz` to match `<newest-UUID>.kmz` and tap **Replace**. Re-open DJI Fly to fly the exact grid anytime.
- **Android (`RC-N3`):** Replace `/Android/data/dji.go.v5/files/waypoint/<UUID>/<UUID>.kmz`.
- **Zero-Sideload Alternative:** Fly the 12 snake-grid corners once manually at `45 m` (`-90°` gimbal), tap `+ Waypoint` at each corner, and save natively in DJI Fly.

---

## 3. Air-Gapped OpenDroneMap Processing on macOS (Apple Silicon)

1. Pull the official image once (while online):
   ```bash
   docker pull opendronemap/odm:latest
   ```
2. Put Pass B + Pass C photos into `~/Pictures/Paraiso-Drone/YYYY-MM-DD/images/` and run **completely offline (`--network none`)**:
   ```bash
   docker run --rm --network none --security-opt=no-new-privileges \
     -v "$HOME/Pictures/Paraiso-Drone/YYYY-MM-DD:/datasets/project" \
     opendronemap/odm:latest \
     --project-path /datasets project \
     --orthophoto-resolution 1.5 \
     --dsm --dtm \
     --pc-quality high \
     --feature-quality high \
     --auto-boundary
   ```
3. Key outputs inside `~/Pictures/Paraiso-Drone/YYYY-MM-DD/`:
   - `odm_orthophoto/odm_orthophoto.tif` — True vertical orthophoto (zero perspective roof/tree lean).
   - `odm_dem/dsm.tif` & `odm_dem/dtm.tif` — Digital Surface Model & bare-earth Digital Terrain Model (`CHM = DSM - DTM` gives exact height above ground in meters!).

---

## 4. Homography Registration to Canonical `/lote/` Frame (`10 px = 1.0 m`)

Canonical SVG `viewBox="-30 -30 1280 680"` (`width=1280`, `height=680`, `10.0 px = 1.0 m`, rotated `+103.4132°` so *Limite Oeste* runs horizontally at `y = 60 px` / `6.0 m`):

| Invariant Ground Anchor | Canonical SVG `(px, py)` | Canonical Lot `(X m, Y m)` | Geometric Check |
| :--- | :--- | :--- | :--- |
| **Domo Geodésico (Ø 6.0 m)** | `(1001.5, 188.5)` | `(100.15, 18.85)` | Base circle `r = 29.8 px` (`Ø 6.0 m`) |
| **Domo de Telhas (Ø 5.0 m)** | `(599.0, 199.0)` | `(59.90, 19.90)` | Circular wall `r = 25.0 px` (`Ø 5.0 m`) |
| **Casa A-Frame Ridge North/South** | `(924.0, 157.8)` → `(913.0, 297.8)` | `(92.40, 15.78)` → `(91.30, 29.78)` | `14.0 m` ridge axis |
| **Lago de Pedra Basalto Corners** | `(952, 58)` – `(1010, 142)` | `(95.2, 5.8)` – `(101.0, 14.2)` | `5.4 m × 6.8 m` stepped basin |
| **Ateliê East Gate Corner** | `(692.0, 91.0)` | `(69.20, 9.10)` | `8.6 m × 8.2 m` hip roof |
| **Garagem / Divisa Jair SE Wall** | `(1119.0, 448.0)` | `(111.90, 44.80)` | Aligns *Divisa Jair* right boundary |

### Registration & Export Steps (in `scratch/`)
1. Fit similarity/projective homography `H` (`cv2.findHomography(..., cv2.RANSAC)`) from `odm_orthophoto.tif` anchor pixels to canonical SVG pixels, verifying RMS anchor residual `< 0.12 m` (`1.2 px`).
2. Warp `odm_orthophoto.tif` onto a `4096 × 2176` canvas (`3.2×` SVG viewBox = `32 px/m` = **`3.1 cm/px`**, mapping `x ∈ [-30, 1250]`, `y ∈ [-30, 650]`).
3. Save **clean EXIF-free WebP** (`quality=84`) to `images/lote/snapshots/<YYYY-MM>-ortho.webp` (and optional `2560 × 1360` JPEG update to `images/lote-aereo.jpg` when promoting as default base map).
4. Append the snapshot metadata entry to `_data/lote_snapshots.json`.

---

## 5. One-Pass Desktop Sync: Constructions + Orchard (`copa_d_m`, `altura_m`) + Snapshot Files

All drone processing and repository file updates happen **exclusively on the Mac desktop in a single unified sync pass** (never requiring manual multi-file browser juggling or mobile editing):

1. **Single Atomic Desktop Sync Pass (executed from `scratch/`):**
   Given a flight folder `~/Pictures/Paraiso-Drone/YYYY-MM-DD/` (or an optional desktop fine-tune `lote-sync.json` exported from the Desktop Calibrator), update all repository lote files together in one pass:
   - **Orthophoto Snapshot:** Write EXIF-stripped `images/lote/snapshots/<YYYY-MM>-ortho.webp` (`4096 × 2176 px`, `32 px/m`) and register it in `_data/lote_snapshots.json`.
   - **Constructions Diff & Sync:** Warp `CHM = dsm.tif - dtm.tif` into the `1280 × 680` frame, compare `LOTE_GEOMETRY.structures` polygons against `CHM > 1.8 m` roof/wall contours and orthophoto stone walkways, and atomically update `LOTE_GEOMETRY.structures` (`assets/js/lote-manager.js`), `#svg-structures-layer` (`lote.html`), and 3D structure anchors (`assets/js/lote-3d-diorama.js`).
   - **Orchard Tree Remapping (`mapa_x`, `mapa_y`, `copa_d_m`, `altura_m`):** Mask out structure polygons from `CHM` + Excess-Green (`2G - R - B`), segment individual crowns via local maxima + watershed, match against existing `parsePlantPins(plant)` pins in `_data/lote.csv`, inspect a diagnostic diff sheet in `scratch/` via `read_file`, and write updated `mapa_x`, `mapa_y`, `copa_d_m`, and `altura_m` directly into `_data/lote.csv`.
   - *(Optional Desktop Fine-Tuning)*: If fine-tuned visually on desktop via **Calibrar Drone → Sync Desktop (`lote-sync.json`)**, apply both `structures` and `unifiedLoteCsv` from that single JSON bundle straight into the repository files in one step.
2. **Validation:**
   - Run `node --test tests/js/lote-manager.test.js` and visually verify `/lote/` via Jekyll build + Playwright screenshot in `scratch/` (deleting all temporary verification files afterward).
