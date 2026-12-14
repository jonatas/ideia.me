---
name: paraiso-biodiversity-scavenger
description: Scavenges new Paraíso biodiversity photos (insects, flowers, fruits, vegetables, fungi, constructions, and Ateliê woodwork) using macOS Photos.app composed searches ("Paraíso <element>") across all groups and planted species, visually inspects and classifies them, strips EXIF/GPS metadata, generates 320x240 thumbnails and optimized 960px photos, correlates fruit/flower records with planted species, and updates the single unified _data/lote.csv.
---

# Paraíso Biodiversity Photo Scavenger (`/lote/`)

Use this skill whenever the user asks to scavenge, sync, classify, or add new Paraíso photos of **insects, flowers, fruits, vegetables/herbs, or fungi** to the `/lote/` biodiversity catalog.

## Repository Hygiene & Privacy Constraints (Mandatory)

1. **Zero Ad-Hoc Scripts in Repo:** Per `ideia_me_rules.md`, NEVER leave `.py` scripts, `.venv/`, or temporary contact sheets inside `/Users/jonatas/code/ideia.me`. Always run temporary Python/AppleScript scavenger scripts and render contact sheets inside the current conversation's `scratch/` directory (`<appDataDir>/brain/<conversation-id>/scratch/`).
2. **100% EXIF & GPS Stripping:** Never publish raw GPS coordinates (`ZLATITUDE`/`ZLONGITUDE`) or camera EXIF metadata in exported JPEG files or CSVs. Always create clean RGB Pillow images (or run `ffmpeg -map_metadata -1`) so exported assets contain zero EXIF/GPS metadata.
3. **Deduplication via `photo_ref`:** Read existing `photo_ref` (8-character uppercase `ZUUID` prefix) values from `_data/lote.csv` (`tipo_registro == "biodiversidade"`) first and skip any Apple Photos `ZUUID` already cataloged.

## Step-by-Step Scavenger Workflow

### 1. Run Composed Searches Directly via macOS `Photos.app` (`search for "Paraíso <element>"`)

`Photos.app`'s AppleScript `search` command (`IPXSsrch`) executes the exact same semantic/visual search engine as typing into the Search bar in macOS Photos — surfacing more than twice as many matches as raw `psi.sqlite` category tags alone.

1. Warm `Photos.app` and run composed `"Paraíso <element>"` queries via `osascript` across:
   - **Insects (`insetos`):** `"Paraíso insects"`, `"Paraíso insect"`, `"Paraíso bug"`, `"Paraíso butterfly"`, `"Paraíso moth"`, `"Paraíso bee"`, `"Paraíso beetle"`, `"Paraíso caterpillar"`, `"Paraíso spider"`, `"Paraíso dragonfly"`, `"Paraíso mantis"`, `"Paraíso ladybug"`.
   - **Flowers (`flores`):** `"Paraíso flower"`, `"Paraíso flowers"`, `"Paraíso blossom"`, `"Paraíso orchid"`, `"Paraíso bromeliad"`, `"Paraíso camellia"`, `"Paraíso jasmine"`, `"Paraíso sunflower"`, `"Paraíso hibiscus"`, `"Paraíso lily"`, `"Paraíso rose"` *(avoid `"Paraíso flores"` alone, which matches the place name `"Lago PCH Salto das Flores"`)*.
   - **Fruits & Planted Orchard Varieties (`frutos`):** `"Paraíso fruit"`, `"Paraíso fruits"`, `"Paraíso berry"`, `"Paraíso citrus"`, `"Paraíso orange"`, `"Paraíso mandarin"`, `"Paraíso tangerine"`, `"Paraíso lemon"`, `"Paraíso lime"`, `"Paraíso kumquat"`, `"Paraíso plum"`, `"Paraíso peach"`, `"Paraíso pear"`, `"Paraíso apple"`, `"Paraíso grape"`, `"Paraíso avocado"`, `"Paraíso mango"`, `"Paraíso starfruit"`, `"Paraíso carambola"`, `"Paraíso banana"`, `"Paraíso persimmon"`, `"Paraíso cherry"`, `"Paraíso fig"`, `"Paraíso raspberry"`, `"Paraíso mulberry"`, `"Paraíso blackberry"`, `"Paraíso guava"`, `"Paraíso passion fruit"`, `"Paraíso blueberry"`, `"Paraíso strawberry"`, `"Paraíso pineapple"`, `"Paraíso papaya"`, `"Paraíso coffee"`, plus any newly added species in `_data/lote_plantas.csv`.
   - **Vegetables & Herbs (`hortalicas`):** `"Paraíso vegetable"`, `"Paraíso vegetables"`, `"Paraíso herb"`, `"Paraíso cabbage"`, `"Paraíso broccoli"`, `"Paraíso cauliflower"`, `"Paraíso tomato"`, `"Paraíso lettuce"`, `"Paraíso spinach"`, `"Paraíso pumpkin"`, `"Paraíso squash"`, `"Paraíso carrot"`, `"Paraíso beet"`, `"Paraíso radish"`, `"Paraíso pepper"`, `"Paraíso cucumber"`.
   - **Fungi (`fungos`):** `"Paraíso fungi"`, `"Paraíso fungus"`, `"Paraíso mushroom"`, `"Paraíso mushrooms"`.

   Example AppleScript batch pattern:
   ```applescript
   tell application "Photos"
     set res to search for "Paraíso fungi"
     set idList to {}
     repeat with itm in res
       set end of idList to (id of itm)
     end repeat
     return idList
   end tell
   ```
2. Extract the uppercase `ZUUID` (`<ZUUID>/L0/001` → `<ZUUID>`), discard any `ZUUID[:8]` already listed in `_data/lote_biodiversidade.csv` (`photo_ref`), and cross-check read-only `Photos.sqlite` / `psi.sqlite` (`?mode=ro`) to filter out videos (`ZKIND != 0`), trashed/hidden items, `People`/`Selfie` portraits, `Document`/`Screenshot`, and indoor `Restaurant`/`Plate` meals.

### 2. Visual Contact-Sheet Verification & Classification

**Always render a labeled contact sheet in `scratch/`** (`sips -s format jpeg -Z 400` + Pillow grid showing `#idx [UUID8] date (dist_from_dome) Q:<matched_queries>`) and visually inspect it with `read_file` before adding entries:
- Confirm the organism is genuinely an insect/arthropod, flower, fruit, vegetable/herb, or fungus from Paraíso and free of people/private documents.
- Assign accurate Portuguese `nome_popular`, binomial `nome_cientifico`, `familia`, `estagio_qualificacao` (e.g., `Safra de Inverno Madura no Pé`, `Polpa Vermelha Antociânica`, `Polinizador Chave`, `Cultivo Protegido na Estufa 6m`, `Frutificação Comestível em Tora`), and `papel_ecologico`.

### 3. Correlate Fruits & Blossoms with `planta` Rows in `_data/lote.csv`

For every `frutos` (and orchard `flores` / `hortalicas` / host-specific `insetos`) photo, check `tipo_registro == "planta"` rows in `_data/lote.csv`:
- Set `planta_id` to the matching planted variety ID (e.g. `laranja-sanguinea`, `laranja-bahia`, `tangerina-morgote`, `laranja-valencia-pera`, `bergamota-mimosa`, `tangerina-ponkan`, `limao-galego`, `kinkan`, `pera-dagua-asiatica`, `ameixa-santa-rosa`, `pessego-branco`, `amora-grande`, `carambola-starfruit`, `banana-prata-catarina`, `abacate-2022`, `maracuja-azedo`, `uva-3-niagara-rosada`).
- If the correlated plant has `mapa_x` / `mapa_y` coordinates on the proportional lot map (`1m = 10px`), place the biodiversity pin near that tree (`±0.5m` offset so both pins remain distinct and linked on hover). If recorded inside the 6m Geodesic Dome, place near `(100.1, 18.8)`. Leave `mapa_x, mapa_y` empty for off-lot forest trail records (`Mata Atlântica • Entorno Paraíso`).

### 4. Export Clean Web Photos, 320×240 Thumbnails & Unified `_data/lote.csv`

For each approved item (`<id>`):
1. Resolve highest-resolution local image from `originals/` or `resources/renders/` / `resources/derivatives/`; if missing locally, export via `osascript` `tell application "Photos" to export {media item id "<ZUUID>/L0/001"}`.
2. Write **clean EXIF-free full photo** (`max 960px`, JPEG quality 78) to `images/lote/biodiversidade/<id>.jpg`.
3. Write **clean EXIF-free 4:3 thumbnail** (`320×240`, JPEG quality 76) to `images/lote/biodiversidade/thumbs/<id>.jpg`.
4. Append/update the row with `tipo_registro = "biodiversidade"` in the **single unified `_data/lote.csv`** (`assets/data/lote.csv` is auto-generated from `site.data.lote` by Jekyll at build time, so no duplicate file needs manual updating):

   Unified columns (`UNIFIED_LOTE_CSV_COLUMNS` in `assets/js/lote-manager.js`):
   ```text
   tipo_registro,id,grupo_id,categoria_id,nome_popular,nota_variedade,nome_cientifico,familia,origem,plantio,ano_base,secao_lote,quantidade,placa_linha_3,status_cultivar,photo_ref,data_registro,estagio_qualificacao,papel_ecologico,planta_id,local_lote,foto_url,thumb_url,mapa_x,mapa_y
   ```
5. Run `node --test tests/js/lote-manager.test.js` to verify CSV integrity, `planta_id` foreign-key references, and thumbnail file existence.
