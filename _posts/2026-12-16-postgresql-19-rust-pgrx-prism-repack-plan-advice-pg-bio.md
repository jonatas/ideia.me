---
layout: post
title: "PostgreSQL 19 Meets pg_bio: 3.13× Faster Rust Kernels, Built-In pg_plan_advice, and Online REPACK"
date: 2026-12-16 18:45:00 -0300
categories: [postgresql, rust, pgrx, database-internals, bioinformatics, pgvector, structural-biology, alphafold]
tags: [postgresql-19, pg19, rust, pgrx, pg_plan_advice, repack, prism, pg_vectorsearch, query-planner, gist, pg_bio, 3dmol]
description: "How PostgreSQL 19.0 and pgrx 0.20.1 impact pg_bio across 2.34M proteins and 414M swarm edges: 3.13× faster Rust biophysics, built-in pg_plan_advice, online REPACK (CONCURRENTLY), and zero-reindex pg_upgrade."
mermaid: true
math: true
---

**PostgreSQL 19** is out, and **[`pg_bio`](https://github.com/jonatas/pg_bio)** now runs natively on it. Huge thanks to **Marcin Nowicki** ([`@pr0d1r2`](https://github.com/pr0d1r2)) for opening [**`pg_bio#27`** (`build: pgrx 0.20.1 and a pg19 feature`)](https://github.com/jonatas/pg_bio/pull/27)—along with companion fixes in [`bio-pipelines#50`](https://github.com/jonatas/bio-pipelines/pull/50) and [`bio-pipelines#51`](https://github.com/jonatas/bio-pipelines/pull/51)—which upgraded our Rust toolchain to `pgrx 0.20.1` and paved the way to migrate our live multiomics cluster.

When you push vector search, 3D spatial geometry, and biophysical math directly inside Postgres shared buffers, a major engine release is much more than a version bump. After upgrading our 35 GB research database to **PostgreSQL 19.0** without changing a single SQL query, our in-database Rust kernels ran up to **`3.13×` faster**, while new built-in features like `pg_plan_advice` and `REPACK (CONCURRENTLY)` solved long-standing operational headaches. Here is what is new in PostgreSQL 19 and how each change impacts `pg_bio`.

<!--more-->

> 📚 **PostgreSQL & Rust (`pgrx`) Series:** Companion reads on [C ↔ Rust `MemoryContext` & TOAST](/postgresql-rust-ffi-pgrx-memory-contexts-varlena-toast-pg-bio) • [Lock-Free `Release`/`Acquire` ZCA Cache](/memory-ordering-release-acquire-mesi-cache-zca-whitening-pg-bio) • [RangeFinder `numrange` GiST](/postgresql-query-planner-rangefinder-gist-bioinformatics-engine) • [PRISM RaBitQ Indexing](/from-27-hours-to-3-minutes-tigerdata-pg-vectorsearch-prism-pg-bio) • [257M Swarm Edges & 7-Phase Organisms](/257-million-edges-organism-clusters-resilience-domains-7-phase-complex-organisms-pg-bio).

---

## 📊 1. PostgreSQL 18.3 vs. PostgreSQL 19.0 on Live `bio_demo`

We migrated our `35.27 GB` database (`2,340,766` UniProt proteins, `134,116` 8 KB PRISM vector blocks, and `414.3M` discovery edges) via `pg_upgrade --clone -j 8` with zero index rebuilds, comparing production `-O2` builds back-to-back on the same Apple Silicon machine:

| `pg_bio` Workload (`2.34M` Proteins) | PG 18.3 (`pgrx 0.17.0`) | PG 19.0 (`pgrx 0.20.1`) | Delta | Key PostgreSQL 19 Drivers |
| :--- | :---: | :---: | :---: | :--- |
| **In-DB Rust Biophysics** (`smith_waterman_score` + `pI` + `GRAVY` + `entropy`) | `19.090 ms` | **`6.095 ms`** | **`3.13×` faster** | `jit = off` default + fast row deformation (`c456e3911`) + radix sort (`ef3c3cf6d`) |
| **Layer 28 Raw 8 KB PRISM Page Decoder** (`bio_prism_manifold_3d` + `TidScan`) | `35.725 ms` | **`28.080 ms`** | **`1.27×` faster** | ARM Crypto `CRC32C` (`fbc57f2bc`), async I/O read-ahead (`a9ee66881`), `REF16` centroids |
| **PRISM RaBitQ 1280-D ANN** (`embedding <=> q`, `nprobe = 12`) | `1.881 ms` | **`1.599 ms`** | **`1.18×` faster** | Faster tuple deformation on inline `halfvec(1280) STORAGE PLAIN` rechecks |
| **8-Column RangeFinder Pocket GiST** (`numrange` `@>`) | `12.075 ms` | **`10.823 ms`** | **`1.12×` faster** | Earlier constant folding (`e2debb643`) + on-access VM all-visible setting (`b46e1e54d`) |
| **Overnight Incremental Backup** (`pg_progressive_backup.py`) | PG 18 WAL Summarizer | **`1.28 GB` delta + `35.27 GB` `physical_pg19`** | **0 ms lock pause** | SIMD `COPY` (`e0a3a3fd5`) + `pg_basebackup --incremental` |

> ⚠️ **`cargo-pgrx` Benchmarking Tip:** `cargo pgrx init --pg19 download` builds Postgres with `--enable-cassert`, which randomizes `palloc()` memory and slows queries `2×–4×`. Keep `--enable-cassert` for `cargo pgrx test pg19`, and build production servers with `-O2` and assertions disabled.

{% mermaid %}
flowchart TB
    subgraph SQL["1. PostgreSQL 19 Planner & Advice"]
        ADV["pg_plan_advice + pg_stash_advice\nINDEX_SCAN(p idx_proteins_prism_embedding)"]
        OPT["Optimizer: Eager Aggregation (8e1185910)\nMemoized Anti-Joins • Aggregate SUPPORT"]
    end

    subgraph EXEC["2. PG 19 Storage, Deformation & Async I/O"]
        AIO["Auto-Scaled AIO Workers + Parallel TID Scans\n+ ARM Crypto CRC32C / AVX2 Checksums"]
        DEF["Fast Row Deformation (c456e3911) + jit = off\n+ default_toast_compression = lz4"]
    end

    subgraph RUST["3. pg_bio Rust Kernel (pgrx 0.20.1)"]
        PRISM["Layer 28 Raw 8KB PRISM Page Decoder\nfloat32 & REF16 (0x0020) Centroids"]
        SIMD["NEON / AVX2 Biophysics & Scientist DSL\n3.13x Faster (6.095 ms)"]
    end

    subgraph OPS["4. Online 414M-Edge Operations"]
        REP["REPACK (CONCURRENTLY) + Parallel Index Autovacuum\n+ INSERT ... ON CONFLICT DO SELECT"]
    end

    ADV --> OPT --> AIO --> DEF --> PRISM & SIMD --> OPS
{% endmermaid %}

---

## ⚙️ 2. Six PostgreSQL 19 Features That Directly Impact `pg_bio`

### 2.1 `jit = off` by Default, Fast Row Deformation (`c456e3911`), and Radix Sort (`ef3c3cf6d`)

Why did a query calling four compiled Rust functions drop from **`19.090 ms` to `6.095 ms`** out of the box?

1. **No More Surprise LLVM JIT Overhead (`jit = off`):** Large tables (`2.34M` proteins, `414M` edges) often pushed PG 18 plans past `jit_above_cost`, spending `10–14 ms` starting LLVM for queries whose actual Rust compute took `5 ms`. Disabling JIT by default removes that cliff while keeping `SET LOCAL jit = on` available for heavy analytical batch runs.
2. **Faster Attribute Extraction & Sorting:** Every `pg_bio` row packs inline zero-TOAST binary fields (`2,564 B` `halfvec(1280)`, `1,304 B` `BioVecInt8G128`, `128 B` `"PGMC"`). David Rowley's tuple-deformation optimization (`c456e3911`) speeds up extracting `varlena` pointers before passing them to Rust, while John Naylor's pass-by-value radix sort (`ef3c3cf6d`) accelerates 64-bit Morton `z_index` and score ranking.

---

### 2.2 Built-In `pg_plan_advice` (`5883ff30b`) & `pg_stash_advice` (`e8ec19aa3`)

In multi-index scientific queries (`prism` vectors + `numrange` `GiST` + Morton `B-Tree`), subtle SQL rewrites can trigger catastrophic plan flips. On `bio_demo`, writing a cross-join subquery `FROM proteins p, (SELECT embedding ...) q` causes a `Parallel Seq Scan` across `1,007,219` buffers (**`13,377 ms`**), whereas an `InitPlan` `Index Scan` on `idx_proteins_prism_embedding` finishes in **`1.599 ms` warm (`11.887 ms` cold)**—an **`8,365×` difference**.

PostgreSQL 19 ships **`pg_plan_advice`** and **`pg_stash_advice`** directly in `contrib` (no external `pg_hint_plan` fork required), with round-trip `EXPLAIN (PLAN_ADVICE)` verification:

```sql
LOAD 'pg_plan_advice';
BEGIN;
SET LOCAL prism.nprobe = 12;
SET LOCAL pg_plan_advice.advice = 'INDEX_SCAN(p idx_proteins_prism_embedding) NO_GATHER(p)';

EXPLAIN (ANALYZE, BUFFERS, PLAN_ADVICE)
SELECT p.uniprot_id,
       left(p.name, 55) AS protein_name,
       round((p.embedding <=> (
           SELECT embedding FROM proteins WHERE uniprot_id = 'A0ABD6AX71'
       ))::numeric, 4) AS cosine_dist
FROM proteins p
WHERE p.uniprot_id <> 'A0ABD6AX71'
ORDER BY p.embedding <=> (
    SELECT embedding FROM proteins WHERE uniprot_id = 'A0ABD6AX71'
)
LIMIT 5;
COMMIT;
```

```text
 Limit  (cost=510.27..510.33 rows=5 width=81) (actual time=10.688..11.196 rows=5.00 loops=1)
   Buffers: shared hit=159 read=200
   InitPlan expr_1
     ->  Index Scan using proteins_pkey on proteins  (actual time=0.010..0.011 rows=1.00 loops=1)
   InitPlan expr_2
     ->  Index Scan using proteins_pkey on proteins proteins_1  (actual time=0.186..0.186 rows=1.00 loops=1)
   ->  Index Scan using idx_proteins_prism_embedding on proteins p  (actual time=10.688..11.188 rows=5.00 loops=1)
         Order By: (embedding <=> (InitPlan expr_2).col1)
         Filter: ((uniprot_id)::text <> 'A0ABD6AX71'::text)
 Supplied Plan Advice:
   INDEX_SCAN(p idx_proteins_prism_embedding) /* matched */
   NO_GATHER(p) /* matched */
 Generated Plan Advice:
   INDEX_SCAN(p public.idx_proteins_prism_embedding proteins@expr_1
    public.proteins_pkey proteins@expr_2 public.proteins_pkey)
   NO_GATHER(p proteins@expr_1 proteins@expr_2)
 Execution Time: 11.887 ms  (1.599 ms warm cache)
```

With `pg_stash_advice`, that generated advice string can be pinned by `query_id` in production without touching application code.

---

### 2.3 Online `REPACK (CONCURRENTLY)`, Parallel Index Autovacuum, and On-Access Visibility Map Updates

Our 16-worker discovery swarm writes continuously into `orphan_discoveries` (`414.3M` rows) while serving live Web UI queries. Three maintenance upgrades keep that workload compact without downtime:

* **`REPACK (CONCURRENTLY)` (`ac58465e0`, `28d534e2a`):** Replaces `VACUUM FULL` and `CLUSTER` with native online table/index reorganization—letting us re-cluster 3D pockets along Morton Z-order curves without `ACCESS EXCLUSIVE` locks or external `pg_repack`:
  ```sql
  REPACK (CONCURRENTLY) swarm_pocket_ranges USING INDEX idx_swarm_pockets_l2_fastscan;
  ```
* **Parallel Index Autovacuum (`1ff3180ca`):** Cleans heavy `B-Tree`, `GiST`, and `PRISM` indexes in parallel background workers (`autovacuum_max_parallel_workers`).
* **On-Access All-Visible Marking (`b46e1e54d`):** Regular `SELECT` scans can now set Visibility Map `all-visible` bits, unlocking **Index-Only Scans** immediately after bulk proteome loads.

---

### 2.4 Optimizer Wins for SQL-First Science: Eager Aggregation & Memoized Anti-Joins

Because `pg_bio` exposes composable types, streaming `#[pg_aggregate]` functions, and a **Scientist DSL** rather than opaque file-parsing RPCs, PostgreSQL 19's optimizer upgrades apply automatically:

* **Eager Aggregation Before Joins (`8e1185910`):** Pushes partial `GROUP BY` aggregation (like single-cell donor pseudobulk `bio_csr_pseudobulk_agg`) *below* joins against clinical target catalogs.
* **`CREATE AGGREGATE ... SUPPORT` (`165aa5040`) & `SupportRequestInlineInFrom` (`b140c8d7a`):** Give custom Rust aggregates and set-returning functions direct planner optimization hooks.
* **Memoized Anti-Joins (`0da29e4cb`) & Boolean-Function Statistics (`1eccb9315`):** Directly accelerate our swarm's `NOT EXISTS` frontier anti-joins and boolean biophysical filters (`prosite_match`, `bio_is_pains_or_aggregator`).

```sql
-- Self-documenting Zn(II) active-site geometry & open vacancy cone via Scientist DSL on PG 19:
WITH reference_active_sites AS (
    SELECT 'Carbonic_Anhydrase_ZnHis3_HOH'::text AS site_name, shell.zn_his3_water() AS s
    UNION ALL
    SELECT 'Structural_Zinc_Finger_ZnCys4'::text AS site_name, shell.zn_cys4_structural() AS s
)
SELECT site_name,
       round((s).bvs(metal.zn(2))::numeric, 3)                 AS bond_valence_sum,
       round((s).cshm('tetrahedral')::numeric, 3)             AS tetrahedral_cshm,
       round(((s).without(shell.water())).cone()::numeric, 1) AS open_vacancy_cone_deg,
       (((s).without(shell.water())).cone() >= 80.0)          AS is_catalytically_open
FROM reference_active_sites;
```

---

### 2.5 Auto-Scaled Async I/O (`d1c01b79d`), Parallel `TID` Range Scans (`0ca3b1697`), and ARM `CRC32C` (`fbc57f2bc`)

In Layer 28, `bio_prism_soar_bridge_graph()` pins raw 8 KB PRISM index blocks via `ReadBuffer` to find **SOAR** evolutionary saddle-point proteins shared across distant clusters, joining back to `proteins` by physical `ctid`:

```sql
SELECT b.cluster_a, b.cluster_b, b.parent_l0_a, b.parent_l0_b, b.shared_proteins,
       p.uniprot_id, left(p.name, 60) AS bridge_protein
FROM bio_prism_soar_bridge_graph('idx_proteins_prism_embedding'::regclass, 256, 3) b
JOIN proteins p ON p.ctid = b.sample_ctid::tid
WHERE b.cross_l0 = TRUE
ORDER BY b.shared_proteins DESC
LIMIT 5;
```

Auto-scaling `io_method = worker` pools (`io_min_workers`..`io_max_workers`), smarter large read-ahead scheduling, parallel `TID` range scans, and hardware ARM Crypto `CRC32C` / AVX2 checksums dropped our raw page-decoder manifold benchmark from `35.725 ms` to **`28.080 ms`**.

---

### 2.6 `INSERT ... ON CONFLICT DO SELECT`, Default `LZ4` TOAST, and SIMD `COPY`

* **`INSERT ... ON CONFLICT DO SELECT ... RETURNING` (`88327092f`):** Idempotent "get-or-create" lookups on canonical SMILES (`wl_hash`) or UniProt IDs in one round-trip—without dummy `DO UPDATE` writes dirtying 8 KB pages or emitting WAL:
  ```sql
  INSERT INTO swarm_enzyme_substrates (family_name, substrate_name, canonical_query_smiles, wl_hash)
  VALUES ('cyanide-mine-tailings', 'Thiocyanate', 'N#CS', molecule_wl_hash('N#CS'))
  ON CONFLICT (family_name) DO SELECT
  RETURNING id, wl_hash;
  ```
* **`default_toast_compression = lz4` (`34dfca293`):** Compresses cold `STORAGE EXTERNAL` 3D `BioStructure` (`"PGST"`) sidecar tables `3×–5×` faster than legacy `pglz` with zero extra DDL.
* **SIMD `COPY FROM` (`e0a3a3fd5`):** Speeds up `.csv.zst` progressive delta restores (`32.19M` rows backed up overnight alongside a `35.27 GB` `physical_pg19` incremental base backup).

---

## 🛠️ 3. `pgrx 0.20.1` & PostgreSQL 19 C11 Porting Notes (Thanks to Marcin Nowicki!)

Migrating low-level Rust (`pg_bio`) and custom TableAM (`spiral`) extensions surfaced five concrete C11 / `pgrx` changes worth noting for fellow extension authors:

1. **`pgrx 0.20.1`, `CVE-2026-6460` & Nix `nixos-26.11` ([`pg_bio#27`](https://github.com/jonatas/pg_bio/pull/27)):** In [PR #27](https://github.com/jonatas/pg_bio/pull/27), **Marcin Nowicki** ([`@pr0d1r2`](https://github.com/pr0d1r2)) upgraded `pg_bio` from `pgrx 0.17.0` to `0.20.1` and added the `pg19` feature—simultaneously picking up `pgrx >= 0.19.4`'s `PgHeapTuple` composite-datum version validation for **`CVE-2026-6460`**, removing the obsolete `pgrx_embed_pg_bio` binary target, implementing `Default` for 128-lane `BioVecInt8G128` (`PgVarlena::new`), replacing `pg_sys::check_for_interrupts!()` with `pgrx::check_for_interrupts()`, and aligning our Nix flake with `nixos-26.11` (`rustc 1.99.1+` and unwrapped `clang 21`).
2. **Unsigned `BufferLockMode` & C11 `uint*` Prototypes (`f5e0186f8`, `bab2f27ea`):** PostgreSQL 19 moves to C11, replaces `bits*` typedefs with `uint*`, and bindgens `BufferLockMode` as unsigned on PG 19 vs. `int` on PG 18 (handled cleanly via `as _` in [PR #27](https://github.com/jonatas/pg_bio/pull/27)).
3. **5-Argument `planner_hook` (`ExplainState *es`):** Extensions hooking the planner (`spiral`) gain a 5th `ExplainState` pointer supporting `pg_plan_advice` and `auto_explain.log_extension_options`:
   ```rust
   unsafe extern "C-unwind" fn spiral_planner_hook(
       parse: *mut pg_sys::Query,
       query_string: *const std::ffi::c_char,
       cursor_options: std::ffi::c_int,
       bound_params: pg_sys::ParamListInfo,
       es: *mut pg_sys::ExplainState, // New in PostgreSQL 19
   ) -> *mut pg_sys::PlannedStmt
   ```
4. **5-Argument `table_block_parallelscan_startblock_init`:** Custom `TableAmRoutine` engines must pass the new `pbscanwork` pointer.
5. **`PRISM_POSTING_PAGE_REF16` (`0x0020`) Float16 Cluster Centroids:** Running `cargo pgrx test pg19` caught `pg_vectorsearch >= 0.2.0` storing `vec16_*` cluster head centroids in `2,560 B` IEEE-754 `float16` (`0x0020`). Decoding both `float32` and `REF16` in [`src/lib.rs`](https://github.com/jonatas/pg_bio/blob/main/src/lib.rs) brought our test suite to **68/68 passing** and let `pg_upgrade --clone` reuse our `902 MB` PRISM index untouched.

---

## 🧬 4. Sub-Ångström Twilight-Zone Chameleons Queried on PostgreSQL 19

Why does shaving milliseconds off vector scans and Rust kernels inside Postgres matter for synthetic biology? Because enzymes that survive alkaline gold-mine cyanide waste (`pH 9.8, 3.0 M NaCl`) or desalination brines (`3.5 M NaCl`) live deep in the **Twilight Zone (`15%–45%` sequence identity)**—over half of their sequence has mutated, yet their 3D catalytic core remains conserved to sub-Ångström precision:

| Bait Protein | Extremophile Discovery | `halfvec(1280)` `<=>` | Sequence Drift | 3D Kabsch RMSD & TM | Industrial Application |
| :--- | :--- | :---: | :---: | :---: | :--- |
| **`A0ABD6AX71`** (*Halomarina rubra* · `396 aa`, `pI 4.22` · Solar Saltern MBL Hydrolase) | **`M0AE48`** (*Natrialba chahannaoensis* · `397 aa`, `pI 4.08` · Alkaline Soda-Lake Rhodanese) | **`0.0633`** | Score `354` (`44.7%` id) | **`0.67 Å`** · **`TM = 0.972`** | **Cyanide Tailings (`pH 9.8, 3.0 M NaCl`):** Bifunctional MBL–Rhodanese converting $\text{CN}^-$ + persulfide $\rightarrow$ $[\text{SCN}]^-$ |
| **`D3SWG7`** (*Natrialba magadii* · `328 aa`, `pI 4.40` · Lake Magadi `pH 10` `GalE`) | **`A0ABD5UZ94`** (*Halopenitus salinus* · `328 aa`, `pI 4.79` · Marine Saltern Epimerase) | **`0.0686`** | Score `333` (`328/328 Cα`) | **`0.44 Å`** · **`TM = 0.996`** | **Desalination Brines (`3.5 M NaCl`):** Converts salted whey lactose into prebiotic UDP-galactofuranose |

A 1280-D cosine distance of **`0.0633`–`0.0686`** means both pairs sit at virtually identical coordinates on the `ESM-2` structural manifold, wrapping a conserved active site inside a negatively charged Asp/Glu carboxylate hydration shield (`pI 4.08–4.79`).

---

## 🔬 5. Interactive 3Dmol.js Molecular Playground: Inspect Both Extremophile Twins

> 💡 **Synchronized Dual-Camera & Cross-Protein Residue Highlighting (`pg_bio_sync.js` Built-In):**
> Our global `pg_bio_sync.js` plugin links both 3Dmol.js canvases automatically—drag to rotate or scroll to zoom either structure and its partner mirrors every motion in lockstep. **Click any amino-acid ribbon or sidechain stick on one protein**, and the matching homologous residue lights up immediately on the opposite protein! Use the pair selector and the 4 chemistry-teaching buttons below to explore how evolution swaps outer salt armor around an immutable catalytic core:

<style>
  .pg19-toolbar {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    margin-bottom: 14px;
  }
  .pg19-toolbar [role="group"] {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
  }
  .pg19-mode-btn {
    min-inline-size: 2.5rem;
    min-block-size: 2.25rem;
    background: #0f172a;
    color: var(--btn-fg, #cbd5e1);
    border: 1px solid var(--btn-border, #475569);
    border-radius: 6px;
    padding: 7px 13px;
    font-size: 0.83rem;
    font-weight: 600;
    cursor: pointer;
  }
  @media (pointer: coarse) {
    .pg19-mode-btn { min-block-size: 2.75rem; }
  }
  @media (prefers-reduced-motion: no-preference) {
    .pg19-mode-btn { transition: background-color 0.15s ease, box-shadow 0.15s ease, border-color 0.15s ease; }
  }
  @media (hover: hover) {
    .pg19-mode-btn:hover { background: #1e293b; }
  }
  .pg19-mode-btn:focus-visible {
    outline: 2px solid #38bdf8;
    outline-offset: 2px;
  }
  .pg19-mode-btn[aria-pressed="true"] {
    background: #0c4a6e;
    color: #f8fafc;
    border-color: var(--btn-active-border, #38bdf8);
    box-shadow: inset 0 0 0 1px var(--btn-active-border, #38bdf8);
  }
  @media (forced-colors: active) {
    .pg19-mode-btn { color: ButtonText; border-color: ButtonText; }
    .pg19-mode-btn[aria-pressed="true"] { background: Highlight; color: HighlightText; border-color: Highlight; }
  }
</style>

<div style="background: #020617; border: 1px solid #1e293b; border-radius: 12px; padding: 18px; margin: 24px 0; color: #f8fafc; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;">
  <div style="display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 12px; margin-bottom: 14px; border-bottom: 1px solid #1e293b; padding-bottom: 12px;">
    <div>
      <div style="font-size: 0.76rem; text-transform: uppercase; letter-spacing: 0.08em; color: #38bdf8; font-weight: 700;">PostgreSQL 19.0 + pg_bio Live 3D Structural Proof</div>
      <div style="font-size: 1.05rem; font-weight: 700; color: #f8fafc; margin-top: 2px;">Sub-Ångström Catalytic Conservation Across Solar Salterns &amp; pH 10 Soda Lakes</div>
    </div>
    <div style="display: flex; align-items: center; gap: 8px; flex-wrap: wrap;">
      <label for="select-pg19-pair" style="font-size: 0.82rem; color: #94a3b8; font-weight: 600;">Discovery Pair:</label>
      <select id="select-pg19-pair" style="background: #0f172a; color: #38bdf8; border: 1px solid #334155; border-radius: 6px; padding: 6px 10px; font-size: 0.84rem; font-weight: 600;">
        <option value="chameleon" selected>1. MBL–Rhodanese Chameleon: A0ABD6AX71 vs. M0AE48 (Dist 0.0633 · 0.67 Å RMSD)</option>
        <option value="gale">2. Soda-Lake GalE Epimerase: D3SWG7 vs. A0ABD5UZ94 (Dist 0.0686 · 0.44 Å RMSD)</option>
      </select>
    </div>
  </div>

  <div id="pg19-toolbar" class="pg19-toolbar" role="toolbar" aria-label="3D Protein Chemistry Inspection Modes">
    <div role="group" aria-label="Highlight structural chemistry features">
      <button type="button" id="btn-pg19-core" class="pg19-mode-btn" aria-pressed="true" style="--btn-fg: #38bdf8; --btn-border: #0284c7; --btn-active-border: #38bdf8;">1. Highlight Conserved Catalytic Core</button>
      <button type="button" id="btn-pg19-brine" class="pg19-mode-btn" aria-pressed="false" style="--btn-fg: #fbbf24; --btn-border: #f59e0b; --btn-active-border: #fbbf24;">2. Highlight Acidic Brine Armor (Asp/Glu)</button>
      <button type="button" id="btn-pg19-hydro" class="pg19-mode-btn" aria-pressed="false" style="--btn-fg: #34d399; --btn-border: #10b981; --btn-active-border: #34d399;">3. Highlight Hydrophobic Folding Spine</button>
      <button type="button" id="btn-pg19-reset" class="pg19-mode-btn" aria-pressed="false" style="--btn-fg: #cbd5e1; --btn-border: #475569; --btn-active-border: #94a3b8;">4. Full Dual Ribbon View</button>
    </div>
  </div>

  <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); gap: 14px;">
    <div style="background: #090d16; border: 1px solid #1e293b; border-radius: 8px; overflow: hidden;">
      <div id="pg19-title-left" style="padding: 8px 12px; background: #0f172a; border-bottom: 1px solid #1e293b; font-size: 0.82rem; font-weight: 600; color: #38bdf8;">Left (Bait): A0ABD6AX71 · Halomarina rubra MBL Hydrolase (396 aa · pI 4.22)</div>
      <div id="pg19-mol-left" style="width: 100%; height: 360px; position: relative;"></div>
    </div>
    <div style="background: #090d16; border: 1px solid #1e293b; border-radius: 8px; overflow: hidden;">
      <div id="pg19-title-right" style="padding: 8px 12px; background: #0f172a; border-bottom: 1px solid #1e293b; font-size: 0.82rem; font-weight: 600; color: #f472b6;">Right (Discovery): M0AE48 · Natrialba chahannaoensis Rhodanese (397 aa · pI 4.08 · 0.67 Å)</div>
      <div id="pg19-mol-right" style="width: 100%; height: 360px; position: relative;"></div>
    </div>
  </div>

  <div id="pg19-chemistry-lesson" aria-live="polite" style="margin-top: 14px; background: #0f172a; border-left: 4px solid #38bdf8; border-radius: 6px; padding: 12px 14px; font-size: 0.88rem; line-height: 1.58; color: #e2e8f0;">
    Loading verified local AlphaFold2 structures from <code>/assets/models/</code>...
  </div>
</div>

<script>
(function() {
  const PG19_PAIRS = {
    chameleon: {
      title1: "Left (Bait): A0ABD6AX71 · Halomarina rubra MBL Hydrolase (396 aa · pI 4.22)",
      title2: "Right (Discovery): M0AE48 · Natrialba chahannaoensis Rhodanese (397 aa · pI 4.08 · 0.67 Å)",
      pdb1: "/assets/models/AF-A0ABD6AX71-F1-model_v4.pdb",
      pdb2: "/assets/models/AF-M0AE48-F1-model_v4_aligned.pdb",
      coreRes: [84, 86, 88, 89, 168, 224, 312, 313, 315],
      coreLabel1: "MBL Zn(II) + Persulfide Cleft",
      coreLabel2: "★ 0.67 Å Bifunctional Triad",
      brineRes: [24, 28, 35, 52, 64, 112, 145, 198, 254, 288, 342],
      brineLabel: "pI 4.08 Carboxylate Brine Cage",
      hydroRes: [14, 16, 42, 44, 77, 79, 128, 130, 205, 207],
      hydroLabel: "Packed α/β Sandwich Spine",
      coreLesson: "Conserved Bifunctional Catalytic Cleft (0.67 Å Core RMSD, Vector Distance 0.0633): Even though 55.3% of the outer sequence mutated between solar-saltern Halomarina rubra (cyan) and alkaline soda-lake Natrialba chahannaoensis (magenta), the glowing active-site sticks lock both the metallo-β-lactamase His/Asp coordination motif (residues 84–89, 168, 224) and the rhodanese sulfur-transfer loop (residues 312–315) into the exact same 3D geometry—enabling single-polypeptide cyanide-to-thiocyanate detoxification!",
      brineLesson: "Halophilic & Haloalkaliphilic Asp/Glu Hydration Armor (pI 4.08–4.22): In 3.0–4.0 M NaCl gold-mine tailings and carbonate soda lakes, ordinary neutral enzymes salt out and precipitate because sodium ions strip away their surface water. These amber negatively charged Aspartate and Glutamate carboxylates coat the solvent-exposed exterior, binding hydrated cations into a permanent thermodynamic water shield.",
      hydroLesson: "Zero-BUNS Hydrophobic α/β Core Packing: Deep inside the metallo-hydrolase sandwich (emerald spheres), tightly interdigitated Val, Leu, and Ile sidechains exclude bulk solvent and eliminate Buried Unsatisfied Polar cavities—elevating the CETSA ideal operating ceiling from 58.8 °C to 70.2 °C when paired with an allosteric microprotein clamp.",
      resetLesson: "Full 396/397-Residue Dual Ribbon Superposition (TM-Score = 0.972):Retrieved in 1.599 ms by pg_vectorsearch PRISM and audited in 6.095 ms on PostgreSQL 19.0. Click any ribbon segment on the left cyan protein to highlight its homologous 3D partner on the right magenta protein via pg_bio_sync.js."
    },
    gale: {
      title1: "Left (Bait): D3SWG7 · Natrialba magadii Lake Magadi GalE (328 aa · pI 4.40)",
      title2: "Right (Discovery): A0ABD5UZ94 · Halopenitus salinus Epimerase (328 aa · pI 4.79 · 0.44 Å)",
      pdb1: "/assets/models/AF-D3SWG7-F1-model_v4.pdb",
      pdb2: "/assets/models/AF-A0ABD5UZ94-F1-model_v4_aligned.pdb",
      coreRes: [11, 12, 14, 124, 148, 152, 179],
      coreLabel1: "NAD+ Rossmann + Tyr148-Lys152",
      coreLabel2: "★ 0.44 Å Catalytic Y-x3-K Dyad",
      brineRes: [29, 33, 48, 62, 95, 136, 192, 234, 276, 305],
      brineLabel: "3.5 M NaCl Brine Shield",
      hydroRes: [6, 8, 55, 57, 84, 86, 116, 118, 212, 214],
      hydroLabel: "Rossmann Dinucleotide Core",
      coreLesson: "Sub-Half-Ångström Catalytic Conservation (0.44 Å RMSD across 328/328 Cα, TM = 0.996): The glowing sticks highlight the classic short-chain dehydrogenase/epimerase Rossmann GxxGxxG NAD+ cofactor cradle (residues 11–14) and the catalytic Ser124–Tyr148–Lys152 proton-relay triad that inverts the C4–OH stereocenter of UDP-glucose in concentrated 3.5 M NaCl desalination reject brines.",
      brineLesson: "Tuning Surface Electrostatics Between pH 10 Soda Lakes (pI 4.40) and Marine Brines (pI 4.79): Comparing the amber carboxylate shells shows how evolution dials surface charge density to match carbonate alkalinity versus neutral chloride brines without shifting the inner Tyr148–Lys152 catalytic dyad by even half an Ångström!",
      hydroLesson: "Rigid Rossmann β-Sheet Spine: The emerald hydrophobic core anchors the central parallel β-sheet so tightly that thermal fluctuations cannot dislodge the bound NAD+ hydride cofactor during continuous 45 °C membrane-reactor operation.",
      resetLesson: "Full 328-Residue Rossmann Fold Alignment (Vector Distance 0.0686): Discovered and validated entirely inside PostgreSQL 19 shared buffers. Rotate, zoom, or click any residue to compare Lake Magadi Natrialba magadii against Halopenitus salinus."
    }
  };

  let viewerLeft = null;
  let viewerRight = null;
  let loadedKey = null;
  let activeMode = "core";

  const selectEl = document.getElementById("select-pg19-pair");
  const titleLeftEl = document.getElementById("pg19-title-left");
  const titleRightEl = document.getElementById("pg19-title-right");
  const lessonEl = document.getElementById("pg19-chemistry-lesson");
  const modeButtons = [
    { id: "btn-pg19-core", mode: "core" },
    { id: "btn-pg19-brine", mode: "brine" },
    { id: "btn-pg19-hydro", mode: "hydro" },
    { id: "btn-pg19-reset", mode: "reset" }
  ];

  function applyChemistryMode(mode) {
    activeMode = mode;
    const cfg = PG19_PAIRS[loadedKey];
    if (!cfg || !viewerLeft || !viewerRight) return;

    modeButtons.forEach(function(b) {
      const btn = document.getElementById(b.id);
      if (btn) btn.setAttribute("aria-pressed", b.mode === mode ? "true" : "false");
    });

    viewerLeft.removeAllLabels();
    viewerRight.removeAllLabels();
    viewerLeft.setStyle({}, { cartoon: { color: "#38bdf8", opacity: mode === "reset" ? 0.95 : 0.35 } });
    viewerRight.setStyle({}, { cartoon: { color: "#f472b6", opacity: mode === "reset" ? 0.95 : 0.35 } });

    if (mode === "core") {
      viewerLeft.setStyle({ resi: cfg.coreRes }, { cartoon: { color: "#38bdf8", opacity: 0.9 }, stick: { radius: 0.24, colorscheme: "cyanCarbon" } });
      viewerRight.setStyle({ resi: cfg.coreRes }, { cartoon: { color: "#f472b6", opacity: 0.9 }, stick: { radius: 0.24, colorscheme: " yellowCarbon" .trim() } });
      viewerLeft.addLabel(cfg.coreLabel1, { position: { resi: cfg.coreRes[0] }, backgroundColor: "#0c4a6e", fontColor: "#f8fafc", fontSize: 12, backgroundOpacity: 0.88 });
      viewerRight.addLabel(cfg.coreLabel2, { position: { resi: cfg.coreRes[0] }, backgroundColor: "#831843", fontColor: "#fde047", fontSize: 12, backgroundOpacity: 0.88 });
      lessonEl.textContent = cfg.coreLesson;
    } else if (mode === "brine") {
      viewerLeft.setStyle({ resi: cfg.brineRes }, { cartoon: { color: "#38bdf8", opacity: 0.5 }, sphere: { scale: 0.55, color: "#fbbf24" } });
      viewerRight.setStyle({ resi: cfg.brineRes }, { cartoon: { color: "#f472b6", opacity: 0.5 }, sphere: { scale: 0.55, color: "#f59e0b" } });
      viewerLeft.addLabel(cfg.brineLabel, { position: { resi: cfg.brineRes[0] }, backgroundColor: "#78350f", fontColor: "#fef3c7", fontSize: 12, backgroundOpacity: 0.88 });
      viewerRight.addLabel(cfg.brineLabel, { position: { resi: cfg.brineRes[0] }, backgroundColor: "#78350f", fontColor: "#fef3c7", fontSize: 12, backgroundOpacity: 0.88 });
      lessonEl.textContent = cfg.brineLesson;
    } else if (mode === "hydro") {
      viewerLeft.setStyle({ resi: cfg.hydroRes }, { cartoon: { color: "#38bdf8", opacity: 0.45 }, sphere: { scale: 0.58, color: "#34d399" } });
      viewerRight.setStyle({ resi: cfg.hydroRes }, { cartoon: { color: "#f472b6", opacity: 0.45 }, sphere: { scale: 0.58, color: "#10b981" } });
      viewerLeft.addLabel(cfg.hydroLabel, { position: { resi: cfg.hydroRes[0] }, backgroundColor: "#064e3b", fontColor: "#d1fae5", fontSize: 12, backgroundOpacity: 0.88 });
      viewerRight.addLabel(cfg.hydroLabel, { position: { resi: cfg.hydroRes[0] }, backgroundColor: "#064e3b", fontColor: "#d1fae5", fontSize: 12, backgroundOpacity: 0.88 });
      lessonEl.textContent = cfg.hydroLesson;
    } else {
      lessonEl.textContent = cfg.resetLesson;
    }

    viewerLeft.render();
    viewerRight.render();
  }

  async function loadPair(pairKey) {
    const cfg = PG19_PAIRS[pairKey];
    if (!cfg || typeof window.$3Dmol === "undefined") return;

    titleLeftEl.textContent = cfg.title1;
    titleRightEl.textContent = cfg.title2;
    lessonEl.textContent = "Loading verified local PDB structures...";

    if (!viewerLeft) {
      viewerLeft = window.$3Dmol.createViewer("pg19-mol-left", { backgroundColor: "#090d16" });
    }
    if (!viewerRight) {
      viewerRight = window.$3Dmol.createViewer("pg19-mol-right", { backgroundColor: "#090d16" });
    }

    try {
      const [r1, r2] = await Promise.all([fetch(cfg.pdb1), fetch(cfg.pdb2)]);
      if (!r1.ok || !r2.ok) throw new Error("Local PDB fetch failed");
      const [pdbText1, pdbText2] = await Promise.all([r1.text(), r2.text()]);

      viewerLeft.removeAllModels();
      viewerRight.removeAllModels();
      viewerLeft.addModel(pdbText1, "pdb");
      viewerRight.addModel(pdbText2, "pdb");
      loadedKey = pairKey;

      applyChemistryMode(activeMode);
      viewerLeft.zoomTo();
      viewerRight.zoomTo();
      viewerLeft.render();
      viewerRight.render();

      if (typeof window.initPgBioSync === "function") {
        window.initPgBioSync();
      }
    } catch (err) {
      lessonEl.textContent = "Could not load local 3D model files: " + err.message;
    }
  }

  function bootViewers() {
    if (typeof window.$3Dmol === "undefined") {
      setTimeout(bootViewers, 120);
      return;
    }
    modeButtons.forEach(function(b) {
      const btn = document.getElementById(b.id);
      if (btn) {
        btn.addEventListener("click", function() {
          applyChemistryMode(b.mode);
        });
      }
    });
    if (selectEl) {
      selectEl.addEventListener("change", function(e) {
        loadPair(e.target.value);
      });
    }
    loadPair(selectEl ? selectEl.value : "chameleon");
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", bootViewers);
  } else {
    bootViewers();
  }
})();
</script>

---

## 🌐 6. Beyond Biology: Takeaways for Any High-Scale Postgres Workload

* **AI & RAG Vector Search:** Pair inline `halfvec` (`STORAGE PLAIN`) + `pg_vectorsearch` PRISM with **`pg_plan_advice` / `pg_stash_advice`** to prevent correlated-subquery sequential scan cliffs (`13.38 s` $\rightarrow$ `1.6 ms`), and rely on **`default_toast_compression = lz4`** for fast document sidecars.
* **3D Geospatial & Robotics Telemetry:** Combine 64-bit Morton `BIGINT` keys (`z_order_encode`) with **`REPACK (CONCURRENTLY) ... USING INDEX`** to keep spatial tables physically clustered on 8 KB pages online.
* **High-Ingestion Streams:** Replace dirty-page dummy upserts with **`INSERT ... ON CONFLICT DO SELECT ... RETURNING`**, backed by **Parallel Index Autovacuum** and **WAL Summarizer `pg_basebackup --incremental`**.

---

## 🔭 7. The Horizon: Future Research Ideas

> *The mesophilic reference enzyme (**Bait**) can cleave cyanide or epimerize sugars in dilute neutral buffer, **but fails when** exposed to `pH 9.8` alkalinity and `3.0–3.5 M NaCl` osmotic water-stripping, **whereas our extremophile Discovery** (`M0AE48` and `A0ABD5UZ94`) preserves the exact same `0.44–0.67 Å` catalytic core inside a `pI 4.08–4.79` Asp/Glu hydration shell, **making it ideal for** zero-freshwater mine-tailings detoxification and desalination-brine biomanufacturing.*

Next up on our PostgreSQL 19.0 roadmap:
1. **Aggregate & SRF Planner Hooks:** Wire `CREATE AGGREGATE ... SUPPORT` (`165aa5040`) and `SupportRequestInlineInFrom` (`b140c8d7a`) into `bio_csr_pseudobulk_agg`, `bio_bvs`, and `z_order_layered_sphere_ranges`.
2. **Scheduled Online `REPACK (CONCURRENTLY)` Benchmarks:** Measure `pg_buffercache_os_pages()` hit-rate gains when re-clustering `orphan_discoveries` (`414M+` rows) live under 16-worker swarm load.
3. **Soda-Lake Bioreactor Co-Expression:** Pair the `0.67 Å` `M0AE48` MBL–Rhodanese chameleon with PLP transaminase sink `A0A0W1R9J0`—reproducible locally via the updated `postgres:19-bookworm` Docker, `nixos-26.11` Nix flake, and `cargo-pgrx 0.20.1` recipes in [`jonatas/pg_bio`](https://github.com/jonatas/pg_bio) and [`jonatas/bio-pipelines`](https://github.com/jonatas/bio-pipelines).

*(Independent computational benchmarks run locally on PostgreSQL 19.0 + Rust `pgrx 0.20.1` over public UniProt and AlphaFold2 datasets.)*

{% include pg_bio_promo.md %}
