---
name: paraiso-3d-scan-diorama
description: Extracts centimeter-accurate 10cm-grid orthographic elevations from LiDAR/photogrammetry 3D scans (.zip/.obj + .jpg/.mtl) of Paraíso rooms, walls, buildings, and workshop spaces, and translates them into lightweight, zero-dependency procedural low-poly geometry, true see-through window cutouts, furniture, and props in assets/js/lote-3d-diorama.js without bloating web polygon counts.
---

# Paraíso 3D LiDAR / OBJ Scan → Low-Poly Diorama Enhancer (`/lote/`)

Use this skill whenever the user shares a 3D LiDAR or photogrammetry scan (`.zip` or folder containing `textured_output.obj`, `textured_output.jpg`, `textured_output.mtl`, or similar `.obj` meshes) to improve any interior, facade, wall, workshop, dome, or prop inside `/lote/` (`assets/js/lote-3d-diorama.js`).

## 1. Core Philosophy & Repository Hygiene (Mandatory)

1. **Reference-Only Scan Policy (Zero Raw Scan Meshes in Browser):**
   - Mobile LiDAR / photogrammetry exports typically contain **90,000–800,000 jagged triangles** and **8192×8192 to 10240×10240 JPEG atlases** (10–60 MB) with noisy edges and occlusion holes.
   - **NEVER** load or commit raw `.obj` meshes or multi-megabyte scan textures into `ideia.me`.
   - Instead, rasterize true-perpendicular orthographic views with a **10 cm metric ruler** in `scratch/`, extract exact real-world dimensions, positions, proportions, and RGB colors, and model **simplified built-in procedural low-poly versions** (`~12–36` triangles per prop/opening) directly in `assets/js/lote-3d-diorama.js`.
2. **Strict Static-Repo Cleanliness (`ideia_me_rules.md` & `git_hygiene.md`):**
   - Unpack `.zip` scans, run Python orthographic rasterizers, and execute Playwright headless WebGL checks **exclusively** inside `<appDataDir>/brain/<conversation-id>/scratch/`.
   - **NEVER** place `.py` scripts, `.obj`/`.mtl` files, temporary `.png`/`.jpg` renders, or `.venv/` inside `/Users/jonatas/code/ideia.me`. Delete all `scratch/` artifacts once visual verification passes.

---

## 2. Step 1 — Unpack & Render True-Perpendicular 10 cm Orthographic Elevations

Phone LiDAR scans are gravity-leveled (`+Y` = Up, units = `1.0 m`), but their horizontal `(X, Z)` yaw is arbitrary (often rotated `30°–60°` relative to room walls). Rendering raw `X` or `Z` projections foreshortens wall widths unless you align to the wall plane first.

### Standard Rasterization Procedure (in `scratch/`)

1. Unpack the scan archive into `scratch/scan_in/` (`unzip -q "<path>.zip" -d .../scratch/scan_in`).
2. Run a Python orthographic renderer via `uv`:
   ```bash
   /Users/jonatas/.local/bin/uv run --with numpy --with pillow python3 <scratch_dir>/render_scan.py
   ```
3. Inside `render_scan.py`:
   - Set `Image.MAX_IMAGE_PIXELS = None` before opening `textured_output.jpg` (`8K–10K` textures otherwise trigger Pillow's decompression warning).
   - Parse `v`, `vt`, and `f` (`v_idx/vt_idx/...`, converting 1-based OBJ indices to 0-based arrays).
   - Estimate the floor plane height `floor_y = np.percentile(V[:, 1], 1.0)` so vertical grid ticks read true height above floor `H = Y - floor_y` (`0.00 m` at floor, `~2.42 m` at ceiling).
   - **First render a Top-Down XZ Plan** (`scale=400 px/m`) to inspect room orientation and wall slab lines.
   - **Fit 2D PCA (`np.linalg.eigh(np.cov(wall_xz.T))`) on the target wall's XZ vertices** to obtain the exact unit wall tangent `t_xz` and inward room normal `n_room = (-t_xz[1], t_xz[0])`.
   - **Slice foreground occluders** by filtering face centroids to `-0.35 m < dist_along_normal < +0.95 m` from the wall plane so foreground desks, chairs, dining tables, or pillars do not block wall windows, shelves, or hanging items.
   - **Sample 28–45 barycentric points per triangle** (`grid_n = 6..8`), sort samples back-to-front along `n_room` (painter's algorithm), splat `2×2 px` at `500–920 px/m`, and overlay a **10 cm minor / 50 cm major ruler grid** (`d = 0.0 m` from a known room corner).
4. Visually inspect the rendered elevations with `read_file` and catalog:
   - Window & doorway openings: `[u0, u1]` horizontal span, `[y_sill, y_lintel]` height above floor, mullion splits, frame color, and pelmets/trim.
   - Wall-mounted props & furniture: center coordinates, `width × height × depth` in meters, silhouette type (waisted, pear, round, cylindrical, rectangular), and normalized `[R, G, B, 1.0]` colors.

---

## 3. Step 2 — Map Scan Coordinates to `/lote/` Building Frames

In `assets/js/lote-3d-diorama.js`, world coordinates are in meters (`1.0 m = 10.0 px` on the canonical `1280 × 680` SVG map), `+Y` is elevation in meters, and major buildings use local helper frames:

| Structure | Origin & Yaw in `lote-3d-diorama.js` | Local Axes & Floor Elevations |
| :--- | :--- | :--- |
| **Casa A-Frame (3 Pisos)** | `hPt(lx, ly, lz)` around `(91.85, 22.75)`, `houseYaw = 0.085 rad` | `-lx` = West (`-3.66 m` North module / `-3.22 m` South module), `+lx` = East, `-lz` = North (`zNW = -6.86 m` lake facade), `+lz` = South (`zN1 = +0.38 m` step-in, `zS1 = +6.45 m` South gable). Floors: **Subsolo** `2.44 m` (`ly = -2.98..-0.18`), **1º Andar** `5.42 m` (`ly = 0.00..+2.42`), **2º Andar Mezanino** `7.94 m` (`ly = +2.52..+6.38`). |
| **Domo Geodésico (Ø 6,0 m)** | Center `(100.15, 18.85)`, `r = 2.98 m` | Floor `2.44 m`; West portal faces `X ≈ 97.2 m, Z ≈ 18.8 m`. |
| **Ateliê (Marcenaria 5,0 m)** | Center `(63.75, 10.90)`, `yaw = 0.475 rad` | `8.6 m × 7.8 m` footprint (`aLx ∈ [-3.72, +4.88]`, `aLz ∈ [-3.88, +3.88]`), flat concrete floor `2.44 m`. |
| **Domo de Telhas (Ø 5,0 m • WIP)** | Center `(59.90, 19.90)`, `r = 2.50 m` | Raised terrace `3.35 m` (`+0.95 m` dry-stone retaining wall above Ateliê yard). |
| **Casinha & Depósito** | Casinha `(78.5, 10.6)` • Depósito `(56.6, 10.9)` | Lower West service/guest structures along *Limite Oeste*. |
| **Pergolado & Bambu / Redes** | `X = 102.2..107.8`, `Z = 5.3..20.5` | Plank deck `2.68 m` + NW steps down to Stepped Basalt Lake (`2.42 m`). |

> **Handedness check when facing an interior wall:** Standing inside Casa A-Frame looking West (`-lx`), camera **Left** is South (`+lz`) and camera **Right** is North (`-lz`), so a horizontal ruler `d` measured left-to-right from the `lz = +0.38 m` step-in corner maps directly to `lz = 0.38 - d`.

---

## 4. Step 3 — Build Clean Low-Poly Procedural Geometry

1. **True See-Through Window & Doorway Cutouts:**
   - Never place opaque colored quads on top of a solid wall. Subdivide the wall into double-sided quads (`woodDark` / `woodWarm` exterior normal, `pineInterior` interior normal) *around* each opening `[u0, u1] × [y0, y1]`.
   - Outline interior and exterior window frames with `mb.addLine(..., whiteFrame)` (or `silverTrim`) and push the glass quad to `deferredWindowQuads.push([p0, p1, p2, p3, seeThroughGlassCol, glassFlag])` so transparent glass renders in the deferred alpha pass and lets the camera see real trees/structures through every window.
2. **Low-Poly Curved & Waisted Props (`~16–24` Triangles per Item):**
   - Avoid blocky single boxes when an object's silhouette defines its identity (e.g., waisted ukuleles, pear-shaped lutes, ocarinas, carved masks, arched frames, workshop tools, ceramic planters).
   - Use a 5-to-7-point symmetric profile fan (`addLowPolyContourBody`) or low-segment `mb.addCylinder(..., segs=5..8)`, `mb.addBranch(..., segs=4)`, and `mb.addLowPolySphere(..., lat=3, lon=5)`.
   - **Verify Triangle Winding Order:** Ensure front faces wind counter-clockwise around the **inward-pointing room normal** (e.g., `+X` on the West wall, `-X` on the East wall, `+Z` on the North wall, `-Z` on the South wall) so WebGL directional lighting shades interior surfaces brightly rather than inverted/dark.
3. **Walkability & Presets:**
   - Register newly calibrated windows or interior collections in `SCANNED_HOUSE_INTERIOR` (or a matching metadata export on `Diorama3D`) so unit tests can assert dimensional invariants.
   - If the scan adds a rich new room/wall (e.g., `music-wall`, workshop bench, Porão cellar), add or refine a 1st-person preset in `WALK_PRESETS` and confirm `resolveWalkerSurface` + `stepWalkerState` keep doorways and stairs walkable.
   - Bump the cache-busting query string `/assets/js/lote-3d-diorama.js?v=<N+1>` in `lote.html`.

---

## 5. Step 4 — Automated Invariants, WebGL Screenshot Check & Cleanup

1. **Preserve Critical Test Invariants (`tests/js/lote-manager.test.js`):**
   - `world.pickTargets.filter(t => t.type === 'structure').length` MUST remain `11` (do not register interior props as `type: 'structure'` pickTargets).
   - `<text class="map-element-label">` count in `lote.html` MUST remain `27` (unless deliberately updating lot-level structure labels and their test).
   - Keep Casa A-Frame's South Sliding Door open half (`lx = 0.56 .. 1.30` at `lz = +6.45`) unobstructed so the automated walker entry test along `lx = 0.95` walks cleanly onto the `5.42 m` floor.
2. **Syntax & Unit Tests:**
   ```bash
   node -c assets/js/lote-3d-diorama.js && node --test tests/js/lote-manager.test.js
   ```
3. **Headless WebGL First-Person Visual Verification (in `scratch/`):**
   - Build `_site` via `bundle exec jekyll build --incremental`.
   - Start a short-lived Python HTTP server in `_site` (`python3 -m http.server 8000`) with an `EXIT` trap, launch headless Chrome via Playwright (`--use-gl=angle --use-angle=swiftshader`), teleport to the target `WALK_PRESETS` button, capture a screenshot to `scratch/verify_view.png`, and compare it against the orthographic scan elevation via `read_file` (confirming zero `pageerror`s, crisp silhouettes, and zero window/prop overlaps).
4. **Mandatory Cleanup:**
   - Run `rm -rf <scratch_dir>/*` and check `git status --short` to confirm zero temporary scripts, `.obj` scans, or screenshots remain before staging specific files.

---

## 6. Interactive Apps & Game Mode Architecture (Mandatory)

- **Fullscreen 3D-First (Never Modal-Trapped or Explorer Tabs):** Experiences, instruments, and mini-games (e.g., Yoga Stickman & Breathing projected onto `telao-yoga-bambu`, Ateliê Slit Drum played via in-world tongue dock, giant **Ateliê Wall Mandala Portal** opening the spinning **3D Mandala Turntable Arena**) MUST exist directly inside the **3D world as interactive diegetic objects & portals** — NEVER inside HTML modals or Explorer menu tabs.
- **Intuitive Child-Friendly 3D Space:** Prioritize spatial intuition over text menus: objects should sprout, spin, glow, react, and emit musical/emotional feedback when players approach, spin, jump, or step through portals. Support both 3rd/1st-person and overhead Diorama readability.
- **Quick Modals & Translucent Menu:** Modals are strictly for fast cards/details/reveals. The Explorer menu/hub MUST stay **translucent** so the live 3D scene shows through.
- **Reuse Existing Site Engines:** Import `/js/yoga-poses.js` (all 69 poses & flows), `/js/breathe-configs.js` (all breathing configs), and real `images/mandalas/` assets instead of duplicating stripped-down arrays.
- **Isolated Game Mode (`?view=game` / `?game=1`):** Hide all outer `/lote/` bottom widgets, CSV info, missing-plant lists, and dashboard diagnostics when Game Mode is active.
