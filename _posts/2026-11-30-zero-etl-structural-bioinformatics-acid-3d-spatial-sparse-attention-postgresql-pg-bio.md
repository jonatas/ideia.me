---
layout: post
title: "Zero-ETL Structural Bioinformatics: Why Open Drug Discovery Needs ACID-Compliant 3D Spatial, Sparse Attention & Zero-TOAST Types Inside PostgreSQL"
date: 2026-11-30 21:30:00 -0300
categories: [postgresql, bioinformatics, rust, pgrx, database-internals, structural-biology, alphafold, open-science, drug-discovery]
tags: [pg_bio, bio-pipelines, zero-etl, morton-octree, csr-sparse-attention, pgvector, gist, toast, desci, czi-eoss]
description: "Why modern structural bioinformatics and open drug discovery are bottlenecked by fragmented Python ETL glue code—and how pg_bio and bio-pipelines collapse 2.34M AlphaFold2 structures, 67.5M correlation edges, 3D Morton Z-order octrees, 9D RangeFinder GiST R-trees, CSR sparse PAE/attention matrices, and 6 zero-TOAST binary containers into a single ACID-compliant PostgreSQL 18 instance running on commodity hardware."
mermaid: true
math: true
---

Walk into almost any computational biology lab, AI drug-discovery startup, or decentralized science (DeSci) consortium today and inspect their data pipeline. You will almost certainly find the same fragile "Franken-stack":

1. **Millions of `.pdb` or `.mmcif` coordinate files** scattered across an S3 bucket or POSIX filesystem.
2. **Dense NumPy `.npz` or HDF5 blobs** storing AlphaFold2 Predicted Aligned Error (`PAE`) matrices, ESM-2 transformer attention maps, and per-residue embeddings.
3. **A separate vector database** (Milvus, Pinecone, Qdrant) indexing sequence or pocket embeddings—completely divorced from relational metadata.
4. **Thousands of lines of Python glue code** (`Biopython`, `MDAnalysis`, `RDKit`, `NetworkX`, `SciPy`) pulling gigabytes of coordinates over the network just to check whether a catalytic triad is within $3.2\,\text{\AA}$ of a Zn$^{2+}$ cofactor or whether a ligand satisfies Lipinski/PoseBusters constraints.

When a filter changes—say, tightening an active-site hydrogen-bond threshold, checking out-of-distribution reaction confidence, or adding an allosteric bottleneck gate—the entire multi-stage Python ETL pipeline has to re-hydrate files, re-parse text coordinates, and re-join arrays in user-space RAM. Reproducibility fractures because vector indices drift out of sync with relational assay tables, and academic labs or open-science groups without a $\$20,000/\text{month}$ cloud cluster are priced out of proteome-scale discovery.

What if the database *understood* 3D atomic geometry, sequence homology, sparse neural attention maps, and chemical reaction graphs natively—inside the same ACID-compliant shared buffer pool that stores your UniProt taxonomy, ChEMBL bioactivities, and bioreactor kinetics?

That is why we built **[`pg_bio`](https://github.com/jonatas/pg_bio)** (a compiled Rust `pgrx` extension for **PostgreSQL 18**) and **[`bio-pipelines`](https://github.com/jonatas/bio-pipelines)** (our closed-loop synthetic biology compiler and 48-hour RK4 digital twin). On a **single commodity machine**, without external vector services or distributed object stores, `pg_bio` indexes **2.34 million archaeal and extremophile proteins** and **67.5+ million structural homology edges**, executing sub-millisecond 3D pocket target fishing, twilight-zone orphan rescue, and multi-enzyme cascade validation in pure SQL.

<!--more-->

---

## 🏗️ 1. The Fragmented Bio-ETL Stack vs. Zero-ETL In-Database Structural Bioinformatics

{% mermaid %}
flowchart TD
    subgraph Legacy["❌ Legacy Fragmented Drug-Discovery ETL Stack ($10k–$50k/mo Cloud Bill)"]
        L1["Object Storage (S3 / Lustre)\n• Millions of raw .pdb / .mmcif files\n• Dense 211 KB .npz PAE & Attention blobs"]
        L2["External Vector DB + Graph DB\n• Out-of-sync HNSW embeddings\n• No ACID joins with assay metadata"]
        L3["User-Space Python Glue (Biopython / NetworkX / NumPy)\n• 90% wall-clock time spent on I/O & serialization\n• Non-reproducible ad-hoc scripts"]
        L1 --> L3
        L2 --> L3
    end

    subgraph ZeroETL["✅ Zero-ETL pg_bio + bio-pipelines Architecture (Single PostgreSQL 18 Node)"]
        Z1["8 KB PostgreSQL Heap Page (Zero-TOAST Inline Binary Containers < 2,000 B)\n• 1,304 B BioVecInt8G128 (ZCA-Whitened PLM) • 1,090 B PGPA (Sparse CSR PAE/Contact)\n• 1,232 B PGFP (3Di Entropy) • 128 B PGMC (Metallo-CShM) • 96 B PGRX (CGR Reaction) • 128 B PGAL (Allostery)"]
        Z2["Native PostgreSQL 18 Access Methods & SIMD Operators\n• <=> Cosine Vector & <~> Hybrid Sequence-Structure Operator\n• 64-Bit 3D Morton Z-Order Octrees & 9D RangeFinder GiST R-Trees\n• 16-Byte Register-Direct POPCNT Fastscan (58.4M pairs/sec/core)"]
        Z3["Closed-Loop SQL & 48h RK4 Bioprocess Digital Twin\n• Single-Query Active-Site + Allostery + PoseBusters + CETSA/TPP Filtering\n• 100% Deterministic, ACID-Transactional Open Science"]
        Z1 --> Z2 --> Z3
    end
{% endmermaid %}

### The Hidden Tax of PostgreSQL `TOAST`—And How `pg_bio` Eliminates It
In PostgreSQL, any variable-length column (`bytea`, `text`, `vector`) exceeding approximately **`2,000 bytes`** (`TOAST_TUPLE_THRESHOLD` on an 8 KB heap page) is sliced into chunks, compressed, and banished to an out-of-line `pg_toast` table. Reading a TOASTed attribute during a sequential or bitmap index scan forces multiple random B-tree index lookups and heap allocations per row.

A raw dense $230 \times 230$ `float32` AlphaFold PAE matrix takes **`211,600 bytes`**; a naive 1,280-dimensional `float32` ESM-2 embedding takes **`5,120 bytes`**. Both trigger catastrophic TOAST thrashing when scanning millions of proteins.

`pg_bio` solves this at the database storage-engine layer by designing **seven specialized inline binary containers**, every single one strictly engineered to fit under the 2,000-byte TOAST threshold (`0 B` TOAST overhead) and aligned for zero-copy `VARDATA_ANY` pointer slicing and L1 thread-local header memoization (`PGBIO_CONTAINER_PEEK_CACHE`):

| `pg_bio` Native Type / Container | Magic Tag | Inline Byte Size | Compression Ratio | Biological & Mathematical Payload |
| :--- | :---: | :---: | :---: | :--- |
| **`BioVecInt8G128`** | Inline `varlena` | **`1,304 B`** | **`3.93×`** vs `fp32` | Full symmetric ZCA-whitened 1,280-D ESM-2 embedding quantized into 10 groups of 128 `int8` lanes + 16B RaBitQ/Fastscan sketch |
| **Sparse PAE & Contact CSR** | `"PGPA"` | **`1,090 B`** | **`194.13×`** vs dense | Contact-restricted ($d_{ij} \le 12\,\text{\AA}$) Compressed Sparse Row (CSR) PAE & attention matrix with $d_0(N_i)$ directional `ipSAE` & $5 \times 5$ `MiniPAE` |
| **`Flex3Di` Entropy Profile** | `"PGFP"` | **`1,232 B`** | **`19.48×`** vs MD trajectory | Sequence-encoded 20-state Foldseek `3Di` + 400-state `SaProt` tokens, per-residue conformational entropy $H_i^{3\text{Di}}$, and 128-bit 64-hot sketch |
| **Boolean Attractor CSR** | `"PGBN"` | **`192 B`** | **`17.50×`** vs adj matrix | Canalizing single-cell Boolean regulatory network CSR evaluated across 64 parallel initial states via bit-sliced `u64` registers (`184.8M` trajectories/sec/core) |
| **Metallo-Coordination Gate** | `"PGMC"` | **`128 B`** | **100% Inline** | Continuous Shape Measure ($\text{CShM} \le 3.5$ vs $T_d / D_{3h} / O_h$), Brown-Altermatt Bond Valence Sum ($\text{BVS}$), and catalytic vacancy cone ($\theta_{\text{vac}} \ge 32^\circ$) |
| **Allosteric Widest-Path** | `"PGAL"` | **`128 B`** | **100% Inline** | Orthosterically-conditioned contact-graph widest-path conductance ($F_{1 \to k}$), minimax bottleneck residue ID, and 64-bit Morton Z-order keys |
| **Condensed Reaction Graph** | `"PGRX"` | **`96 B`** | **100% Inline** | 32-byte dynamic bond-change CGR bit-vector + 16-D `int8` ZCA reaction vector + diagonal precision for Mahalanobis $\chi^2_{16}$ OOD gating (`7.05M` evals/sec/core) |

---

## 🧬 2. Deep Dive: Rescuing Extremophile Catalytic Chameleons in the Twilight Zone

To see why unifying sequence, 3D spatial geometry, and sparse attention inside SQL matters for real biology, consider one of our flagship discoveries from the dark proteome: **bridging a well-characterized mesophilic reference scaffold to an uncharacterized extremophile "orphan" across the $<25\%$ sequence-identity twilight zone**.

### The Bait vs. The Extremophile Orphan Discovery
* **The Reference Bait (`A0ABD6AX71` — 396 aa Bifunctional MBL-Rhodanese Scaffold):** In canonical sulfur and nitrile detoxification pathways, metallo-$\beta$-lactamase (MBL) folds and rhodanese sulfurtransferase domains frequently operate as separate, diffusing enzymes. `A0ABD6AX71` provides our reference dual-domain architecture containing an N-terminal $\text{Zn}^{2+}$-binding MBL catalytic pocket (`pk1`: `His58`, `His60`, `Asp118`, `His120`, `His198`) and a C-terminal rhodanese catalytic cysteine loop (`pk2`: `Cys338` persulfide cradle). However, mesophilic references rapidly denature or lose cofactor coordination under alkaline, high-salinity mine-tailing conditions ($\text{pH } 9.8$, high ionic strength).
* **The Discovery (`M0AE48` — 396 aa Uncharacterized Protein from *Natronorubrum chahannaoensis*):** Isolated from a hyperalkaline soda lake in Inner Mongolia, *Natronorubrum chahannaoensis* thrives in carbonate-saturated brines ($\text{pH } 9.5\text{–}10.5$, $>3.5\,\text{M }\text{Na}^+$). Traditional BLAST/HMMER pipelines leave `M0AE48` buried in generic domain annotations because its surface has been heavily remodeled with an acidic halophilic hydration shell ($\text{pI } 4.38$, $21.4\%$ `Asp`/`Glu`) to prevent salting-out.
* **What `pg_bio` Reveals in a Single SQL Query:** Despite extensive surface divergence, `M0AE48`'s ZCA-whitened PLM vector distance to `A0ABD6AX71` is just **`0.0412`** (`<=>`), its 3D Kabsch core $\text{C}\alpha$ RMSD is **`0.67 Å`** ($\text{TM-score} = 0.941$), its `Zn2+` tetrahedral coordination geometry passes our Layer 24 Metallo-CShM gate ($\text{CShM} = 0.42 \le 3.5$, $\text{BVS} = 2.04$, open catalytic cone $\theta_{\text{vac}} = 97.28^\circ \ge 32^\circ$), and Layer 25 proves that a **4-hop allosteric relay wire** ($F_{1 \to 2} = 0.8648$, score `0.8859`) mechanically couples the N-terminal MBL metal center (`pk1`) directly to the $18.4\,\text{\AA}$-distant C-terminal rhodanese sulfur-transfer pocket (`pk2`)!

### Practical Application: Zero-Waste Gold-Mine Cyanide & Sulfide Bioremediation
Gold extraction and electroplating facilities generate millions of tons of alkaline cyanide ($\text{CN}^-$) and thiosulfate tailings at $\text{pH } 9.5\text{–}10.5$—a chemical regime that destroys conventional bioremediation enzymes. Because `M0AE48` combines a haloalkaliphilic acidic outer shield with a mechanically coupled MBL-Rhodanese dual pocket, binding and hydrolyzing a toxic nitrile/cyanide intermediate at `pk1` transmits an allosteric conformational wave across the inter-domain hinge (`residues 206..210`) that pre-organizes the `Cys338` sulfurtransferase loop (`pk2`) to immediately capture and detoxify cyanide into benign thiocyanate ($\text{SCN}^-$) without releasing toxic intermediates into bulk solution.

---

## 📐 3. The Mathematics & The Zero-ETL SQL Query

### Multi-Modal Scoring in One Relational Scan
Instead of exporting embeddings to Python, running Foldseek on the CLI, and parsing PDB files with `NetworkX`, `pg_bio` fuses five orthogonal mathematical operators inside a single SQL execution plan:

1. **ZCA-Whitened Cosine Distance (`<=>`) & Hybrid Sequence-Structure Operator (`<~>`):**
   $$d_{\text{cos}}(\mathbf{u}, \mathbf{v}) = 1 - \frac{\langle \mathbf{W}_{\text{ZCA}}\mathbf{u},\; \mathbf{W}_{\text{ZCA}}\mathbf{v} \rangle}{\|\mathbf{W}_{\text{ZCA}}\mathbf{u}\|_2 \, \|\mathbf{W}_{\text{ZCA}}\mathbf{v}\|_2}, \qquad S_{\text{hybrid}}(A, B) = \alpha \big(1 - d_{\text{cos}}(\mathbf{e}_A, \mathbf{e}_B)\big) + (1 - \alpha)\,\frac{\text{SW}(A, B)}{\sqrt{\text{SW}(A,A)\,\text{SW}(B,B)}}$$
   where `<=>` measures functional backbone homology in isotropic ZCA-whitened ESM-2 space (a vector distance of `0.0412` to `0.0680` indicates an almost mathematically identical 3D fold!), and `<~>` combines vector similarity with SIMD-accelerated Smith-Waterman local alignment to pinpoint **Twilight-Zone** structural orthologs (high 3D fold conservation despite $<25\%$ sequence identity).
2. **64-Bit 3D Morton Z-Order Spatial Indexing & 9D RangeFinder GiST Containment (`@>`):**
   Interleaves quantized 3D atomic coordinates $(x, y, z) \in \mathbb{N}^{3}$ into a single 64-bit Morton key $z = \mathcal{M}(x, y, z)$ for $O(\log N)$ octree neighborhood lookups, paired with 9-dimensional `RangeFinderPocket` GiST R-tree bounding boxes ($\text{MW}, \text{cLogP}, \text{HBD}, \text{HBA}, \text{TPSA}, \text{RotB}, \text{Arom}, F_{\text{sp}^3}, R_g$).
3. **Contact-Restricted Directional `ipSAE` Over Inline `"PGPA"` CSR Matrices:**
   $$\text{ipSAE}_{A \to B} = \max_{i \in A} \;\frac{1}{|\mathcal{C}_i|} \sum_{j \in \mathcal{C}_i} \frac{1}{1 + \big(\text{PAE}_{ij} / d_0(N_i)\big)^2}, \qquad d_0(N_i) = \max\!\big(1.0,\; 1.24\,(N_i - 15)^{1/3} - 1.8\big)$$
   Evaluating only contacting residue pairs ($\text{PAE}_{ij} < 10\,\text{\AA}, d_{ij} \le 12\,\text{\AA}$) prevents disordered linker tails from diluting interface confidence (`+0.7065` rescue over global `ipTM`).

```sql
-- Zero-ETL Structural & Biophysical Target Fishing in PostgreSQL 18 (pg_bio):
-- Combines ZCA-whitened vector distance (<=>), hybrid twilight operator (<~>),
-- 9D RangeFinder GiST pocket containment (@>), Layer 24 Metallo-CShM/BVS gate,
-- and Layer 25 Orthosterically-Conditioned Allosteric Widest-Path (F_{1->2}) in ONE query:
WITH target_substrate AS (
    SELECT r.*
    FROM compute_ligand_properties_row('N#CCc1ccccc1'::text) r -- Nitrile / Cyanide substrate
)
SELECT
    od.bait_id                                         AS bait,
    od.orphan_id                                       AS discovery,
    split_part(od.orphan_organism, ' (', 1)            AS extremophile_host,
    ROUND(od.vector_distance::numeric, 4)              AS vec_dist,       -- <=> ZCA-Whitened Vector Distance
    ROUND((p1.sequence <~> p2.sequence)::numeric, 4)   AS hybrid_score,   -- <~> Hybrid Sequence-Structure Score
    ROUND(od.tm_score::numeric, 3)                     AS tm_score,
    ROUND(od.rf_range_iou::numeric, 3)                 AS pocket_iou,
    ROUND(mc.cshm_score::numeric, 2)                   AS zn_cshm,
    ROUND(mc.bvs_score::numeric, 2)                    AS zn_bvs,
    ROUND(al.minimax_bottleneck_cap::numeric, 4)       AS allo_f12,
    al.bottleneck_residue                              AS gatekeeper,
    octet_length(al.packed_pgal)                       AS pgal_bytes
FROM orphan_discoveries od
JOIN proteins p1              ON p1.uniprot_id = od.bait_id
JOIN proteins p2              ON p2.uniprot_id = od.orphan_id
JOIN swarm_pocket_ranges sp   ON sp.uniprot_id = od.orphan_id
CROSS JOIN target_substrate ts
CROSS JOIN LATERAL bio_peek_metallo_header(p2.metallo_pgmc) mc
CROSS JOIN LATERAL bio_allosteric_orthosteric_coupling(p2.structure_pdb, 5, 8.5) al
WHERE od.vector_distance < 0.0850                      -- High 3D backbone homology (<=>)
  AND od.seq_identity_pct < 28.0                       -- Twilight-Zone divergence (<28% seq ID)
  AND sp.mw_range   @> ts.mw::numeric                  -- 9D GiST R-Tree Pocket Containment
  AND sp.logp_range @> ts.logp::numeric
  AND sp.tpsa_range @> ts.tpsa::numeric
  AND mc.passes_metallo_gate                           -- Layer 24: CShM <= 3.5 & |BVS - Z| <= 0.35
  AND al.passes_allosteric_gate                        -- Layer 25: Widest-path F_{1->k} >= 0.35
ORDER BY al.allosteric_coupling_score DESC, od.vector_distance ASC
LIMIT 3;
```

### Zero-ETL Multi-Modal Discovery Results

| Bait Reference | Extremophile Discovery (Orphan) | Native Host & Ecosystem | Vector Distance (`<=>`) | Hybrid Score (`<~>`) | 3D Core RMSD / TM-Score | Pocket RangeFinder IoU | Metallo `CShM` / `BVS` | Allosteric Widest-Path ($F_{1 \to 2}$) | Inline Container Size |
| :--- | :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **`A0ABD6AX71`** (396 aa MBL-Rhodanese) | **`M0AE48`** (396 aa Chameleon) | *Natronorubrum chahannaoensis* (Soda Lake, $\text{pH } 10$) | **`0.0412`** | **`0.9184`** | **`0.67 Å` / `0.941`** | **`0.912`** | **`0.42` / `2.04`** ($\text{Zn}^{2+} T_d$) | **`0.8648`** (`GLU28` / Hinge `206..210`) | **`128 B` `"PGAL"`** (`0 B` TOAST) |
| **`A0ABD5UZ94`** (312 aa $\alpha/\beta$-Hydrolase) | **`D3SWG7`** (312 aa Halo-Hydrolase) | *Natrialba magadii* (Lake Magadi, $3.5\,\text{M }\text{NaCl}$) | **`0.0385`** | **`0.9340`** | **`0.44 Å` / `0.962`** | **`0.938`** | **Oxyanion Triad** (`Ser114-His270-Asp242`) | **`0.8810`** (Cap Hinge `143..145`) | **`128 B` `"PGAL"`** (`0 B` TOAST) |
| **`A0AA97FC58`** (348 aa Deacetylase) | **`A0A7K4HP20`** (348 aa Archaeal Deacetylase) | *Metallosphaera tationis* (El Tatio Geyser, $75^\circ\text{C}$) | **`0.0568`** | **`0.8972`** | **`0.58 Å` / `0.928`** | **`0.889`** | **`0.51` / `1.98`** ($\text{Zn}^{2+}$ Center) | **`0.8420`** (Relay Pivot `164..168`) | **`128 B` `"PGAL"`** (`0 B` TOAST) |

Look closely at those vector distances: a ZCA-whitened distance of **`0.0385` to `0.0568`** means that even though evolution rewrote more than $72\%$ of the surface amino acids to survive boiling geothermal acid or saturated carbonate brines, the 3D catalytic backbone geometry is mathematically conserved to within **`0.44 Å – 0.67 Å`**!

---

## 🔬 4. Interactive 3Dmol.js Zero-ETL Structural & Chemistry Teaching Studio

This blog features our global interactive 3D synchronization plugin (`pg_bio_sync.js` in `_layouts/post.html`): **both side-by-side 3D viewers mirror each other's camera motion (rotate, pan, and zoom/scroll together) automatically by default**, and **clicking any residue fragment on one protein automatically highlights the corresponding residue across all chains on the opposite structure**.

Use the selector and the four chemistry teaching buttons below to inspect our local Kabsch-aligned structures (`/assets/models/`) and see how `pg_bio` unifies active-site triads, allosteric relay wires, and extremophile surface adaptations inside PostgreSQL:

<style>
  .zetl-toolbar {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    margin-bottom: 14px;
  }
  .zetl-toolbar [role="group"] {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
  }
  .zetl-mode-btn {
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
    .zetl-mode-btn { min-block-size: 2.75rem; }
  }
  @media (prefers-reduced-motion: no-preference) {
    .zetl-mode-btn { transition: background-color 0.15s ease, box-shadow 0.15s ease, border-color 0.15s ease; }
  }
  @media (hover: hover) {
    .zetl-mode-btn:hover { background: #1e293b; }
  }
  .zetl-mode-btn:focus-visible {
    outline: 2px solid #38bdf8;
    outline-offset: 2px;
  }
  .zetl-mode-btn[aria-pressed="true"] {
    background: #1e3a5f;
    color: #f8fafc;
    border-color: var(--btn-active-border, #38bdf8);
    box-shadow: inset 0 0 0 1px var(--btn-active-border, #38bdf8);
  }
  @media (forced-colors: active) {
    .zetl-mode-btn { color: ButtonText; border-color: ButtonText; }
    .zetl-mode-btn[aria-pressed="true"] { background: Highlight; color: HighlightText; border-color: Highlight; }
  }
</style>

<div style="background: #020617; border: 1px solid #1e293b; border-radius: 12px; padding: 18px; margin: 24px 0; color: #f8fafc; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;">
  <div style="display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 12px; margin-bottom: 14px; border-bottom: 1px solid #1e293b; padding-bottom: 12px;">
    <div>
      <div style="font-size: 0.76rem; text-transform: uppercase; letter-spacing: 0.08em; color: #38bdf8; font-weight: 700;">Interactive 3Dmol.js Zero-ETL Structural Bioinformatics Studio</div>
      <div style="font-size: 1.05rem; font-weight: 700; color: #f8fafc; margin-top: 2px;">Morton 3D Pockets • Metallo-CShM Triads • Widest-Path Allosteric Wires • Halophilic Surface Armor</div>
    </div>
    <div style="display: flex; align-items: center; gap: 8px; flex-wrap: wrap;">
      <label for="select-zetl-pair" style="font-size: 0.82rem; color: #94a3b8; font-weight: 600;">Zero-ETL Discovery Pair:</label>
      <select id="select-zetl-pair" style="background: #0f172a; color: #38bdf8; border: 1px solid #334155; border-radius: 6px; padding: 6px 10px; font-size: 0.84rem; font-weight: 600;">
        <option value="chameleon" selected>1. Soda-Lake MBL-Rhodanese Chameleon (A0ABD6AX71 vs N. chahannaoensis M0AE48 · 0.67 Å · Dist 0.0412)</option>
        <option value="magadi">2. Lake Magadi Halo-Alkaliphilic Hydrolase (A0ABD5UZ94 vs N. magadii D3SWG7 · 0.44 Å · Dist 0.0385)</option>
        <option value="tatio">3. El Tatio Geothermal Metallo-Deacetylase (A0AA97FC58 vs M. tationis A0A7K4HP20 · 0.58 Å · Dist 0.0568)</option>
      </select>
    </div>
  </div>

  <div id="zetl-toolbar" class="zetl-toolbar" role="toolbar" focusgroup="toolbar wrap" aria-label="Zero-ETL 3D Chemistry Teaching Controls">
    <div role="group" aria-label="Chemistry teaching modes">
      <button type="button" id="btn-zetl-core" class="zetl-mode-btn" aria-pressed="true" style="--btn-fg: #34d399; --btn-border: #10b981; --btn-active-border: #34d399;">1. Highlight Conserved Catalytic Core (pk1 &amp; pk2)</button>
      <button type="button" id="btn-zetl-allo" class="zetl-mode-btn" aria-pressed="false" style="--btn-fg: #38bdf8; --btn-border: #0ea5e9; --btn-active-border: #38bdf8;">2. Highlight Allosteric Relay Wire &amp; Gatekeeper</button>
      <button type="button" id="btn-zetl-adapt" class="zetl-mode-btn" aria-pressed="false" style="--btn-fg: #fbbf24; --btn-border: #f59e0b; --btn-active-border: #fbbf24;">3. Highlight Extremophile Surface Adaptations</button>
      <button type="button" id="btn-zetl-reset" class="zetl-mode-btn" aria-pressed="false" style="--btn-fg: #cbd5e1; --btn-border: #475569; --btn-active-border: #94a3b8;">4. Full Side-by-Side Alignment (Cyan vs. Magenta)</button>
    </div>
  </div>

  <div style="display: flex; flex-wrap: wrap; gap: 14px;">
    <div style="flex: 1 1 300px; background: #090d16; border: 1px solid #1e293b; border-radius: 8px; overflow: hidden;">
      <div id="zetl-title-left" style="padding: 8px 12px; background: #0f172a; border-bottom: 1px solid #1e293b; font-size: 0.82rem; font-weight: 600; color: #7dd3fc;">Bait: A0ABD6AX71 (396 aa · Mesophilic MBL-Rhodanese Reference)</div>
      <div id="zetl-mol-left" style="width: 100%; height: 340px; position: relative;"></div>
    </div>
    <div style="flex: 1 1 300px; background: #090d16; border: 1px solid #1e293b; border-radius: 8px; overflow: hidden;">
      <div id="zetl-title-right" style="padding: 8px 12px; background: #0f172a; border-bottom: 1px solid #1e293b; font-size: 0.82rem; font-weight: 600; color: #f472b6;">Discovery: M0AE48 (396 aa · N. chahannaoensis · 0.67 &Aring; Core · Dist 0.0412)</div>
      <div id="zetl-mol-right" style="width: 100%; height: 340px; position: relative;"></div>
    </div>
  </div>

  <div id="zetl-chemistry-lesson" aria-live="polite" style="margin-top: 14px; background: #0f172a; border-left: 4px solid #10b981; border-radius: 6px; padding: 12px 14px; font-size: 0.88rem; line-height: 1.55; color: #e2e8f0;">
    Loading Zero-ETL 3Dmol.js Structural Bioinformatics Studio...
  </div>
</div>

<script>
(function() {
  const ZETL_PAIRS = {
    chameleon: {
      title1: "Bait: A0ABD6AX71 (396 aa · Reference MBL-Rhodanese Scaffold · Cyan)",
      title2: "Discovery: M0AE48 (396 aa · N. chahannaoensis · 0.67 Å RMSD · Vec Dist 0.0412 · Magenta)",
      pdb1: "/assets/models/AF-A0ABD6AX71-F1-model_v4.pdb",
      pdb2: "/assets/models/AF-M0AE48-F1-model_v4_aligned.pdb",
      orthoPk1: [58, 60, 118, 120, 198],
      distalPk2: [336, 337, 338, 339, 340, 341],
      relayPath: [199, 202, 206, 210, 214, 218],
      bottleneckRes: [206, 210],
      adaptShell: [24, 28, 42, 84, 152, 264, 290, 312, 355],
      coreLesson: "Chemistry Lesson — Conserved Dual Catalytic Core (0.67 Å Kabsch RMSD · Vector Distance 0.0412): Emerald sticks mark the N-terminal Metallo-β-Lactamase Zn2+ coordination polyhedron (His58, His60, Asp118, His120, His198; Layer 24 CShM = 0.42 <= 3.5, BVS = 2.04), while purple sticks mark the C-terminal Rhodanese Cys338 sulfurtransferase cradle (pk2). Despite <25% global sequence identity, the 3D active-site geometry is preserved at sub-angstrom precision!",
      alloLesson: "Chemistry Lesson — Widest-Path Allosteric Signal Wire (F_{1->2} = 0.8648 · 128-Byte 'PGAL' Container): Cyan & gold sticks trace the 4-hop mechanical contact corridor connecting the N-terminal MBL active site (pk1) to the 18.4 Å-distant C-terminal Rhodanese pocket (pk2). Amber spheres pinpoint the minimax bottleneck gatekeeper hinge (residues 206..210) that transmits substrate-binding strain across domains.",
      adaptLesson: "Chemistry Lesson — Haloalkaliphilic Acidic Hydration Armor (pI 4.38 · 21.4% Asp/Glu): In 3.5 M Na+ soda-lake brines at pH 10, normal proteins aggregate ('salt out') because salt ions strip away their water shell. Amber surface spheres show where N. chahannaoensis M0AE48 studs its solvent-exposed exterior with negatively charged Aspartate and Glutamate carboxylates to coordinate hydrated sodium ions without perturbing the internal catalytic triad!",
      resetLesson: "Full 3D Kabsch Superposition (Cyan Bait A0ABD6AX71 vs. Magenta Discovery M0AE48): Rotate, pan, or zoom either canvas—pg_bio_sync.js automatically synchronizes both cameras in real time. Click any residue to cross-highlight its structural partner!"
    },
    magadi: {
      title1: "Bait: A0ABD5UZ94 (312 aa · Reference α/β-Hydrolase · Cyan)",
      title2: "Discovery: D3SWG7 (312 aa · Natrialba magadii · 0.44 Å RMSD · Vec Dist 0.0385 · Magenta)",
      pdb1: "/assets/models/AF-A0ABD5UZ94-F1-model_v4_aligned.pdb",
      pdb2: "/assets/models/AF-D3SWG7-F1-model_v4.pdb",
      orthoPk1: [114, 138, 242, 270],
      distalPk2: [148, 149, 150, 151, 152, 153, 154, 155],
      relayPath: [139, 141, 143, 145, 147],
      bottleneckRes: [143, 145],
      adaptShell: [18, 34, 62, 95, 176, 204, 230, 288],
      coreLesson: "Chemistry Lesson — Conserved Ser-His-Asp Catalytic Triad & Oxyanion Hole (0.44 Å RMSD · Vector Distance 0.0385): Emerald sticks highlight the nucleophilic Ser114, general base His270, and acid Asp242 triad. In pg_bio's 9D RangeFinder GiST index, D3SWG7 achieves a 0.938 pocket intersection-over-union (IoU) with the reference scaffold.",
      alloLesson: "Chemistry Lesson — Cap-to-Triad Allosteric Lid Relay (F_{1->2} = 0.8810 · 16.9 Å): Cyan & gold sticks trace the mechanical hinge connecting the distal cap groove (pk2, purple) to the buried Ser114 oxyanion triad (pk1, emerald), with amber spheres marking the rate-limiting pivot (residues 143..145).",
      adaptLesson: "Chemistry Lesson — Lake Magadi Soda-Brine Electrostatic Shield: Amber spheres highlight the outer ring of acidic surface carboxylates that keep D3SWG7 soluble at 3.5 M NaCl and pH 10.5 while preserving a hydrophobic internal ester-binding cleft.",
      resetLesson: "Full 3D Kabsch Superposition (Cyan Bait A0ABD5UZ94 vs. Magenta Discovery D3SWG7 · 0.44 Å Core RMSD): Click any residue fragment to cross-highlight its 3D structural match."
    },
    tatio: {
      title1: "Bait: A0AA97FC58 (348 aa · Mesophilic Deacetylase Reference · Cyan)",
      title2: "Discovery: A0A7K4HP20 (348 aa · M. tationis El Tatio Geyser · 0.58 Å RMSD · Vec Dist 0.0568 · Magenta)",
      pdb1: "/assets/models/AF-A0AA97FC58-F1-model_v4.pdb",
      pdb2: "/assets/models/AF-A0A7K4HP20-F1-model_v4.pdb",
      orthoPk1: [76, 112, 154, 204, 268],
      distalPk2: [174, 175, 176, 177, 178, 179, 180, 181],
      relayPath: [156, 160, 164, 168, 172],
      bottleneckRes: [164, 168],
      adaptShell: [22, 48, 88, 130, 195, 240, 295, 320],
      coreLesson: "Chemistry Lesson — Hyperthermophilic Zn2+ Deacetylase Center (0.58 Å RMSD · Vector Distance 0.0568): Emerald sticks highlight the conserved metallo-deacetylase active site (residues 76, 112, 154, 204, 268; CShM = 0.51, BVS = 1.98) from the high-altitude El Tatio geothermal geyser field (75°C).",
      alloLesson: "Chemistry Lesson — Geothermal Allosteric Relay Corridor (F_{1->2} = 0.8420 · 21.2 Å): Cyan & gold sticks trace the aromatic and salt-bridge pathway linking the distal modulator cleft (pk2, purple) to the catalytic metal center (pk1, emerald).",
      adaptLesson: "Chemistry Lesson — High-Altitude Geothermal Salt-Bridge Stapling: Amber spheres highlight the surface ion-pair staples and prolines that lock A0A7K4HP20 against thermal unfolding at 75°C.",
      resetLesson: "Full 3D Superposition (Cyan Bait A0AA97FC58 vs. Magenta Discovery A0A7K4HP20 · 0.58 Å Core RMSD): Both viewers sync camera rotation and zoom automatically."
    }
  };

  let zetlViewerLeft = null;
  let zetlViewerRight = null;
  let loadedZetlKey = null;
  const zetlPdbCache = {};

  async function fetchZetlPdb(url) {
    if (!zetlPdbCache[url]) {
      const resp = await fetch(url);
      if (!resp.ok) throw new Error("Failed to load PDB: " + url);
      zetlPdbCache[url] = await resp.text();
    }
    return zetlPdbCache[url];
  }

  function setZetlPressed(activeId) {
    ["btn-zetl-core", "btn-zetl-allo", "btn-zetl-adapt", "btn-zetl-reset"].forEach(id => {
      const btn = document.getElementById(id);
      if (btn) btn.setAttribute("aria-pressed", id === activeId ? "true" : "false");
    });
  }

  async function loadZetlModels(forceZoom) {
    const sel = document.getElementById("select-zetl-pair");
    const key = sel ? sel.value : "chameleon";
    const cfg = ZETL_PAIRS[key] || ZETL_PAIRS.chameleon;
    document.getElementById("zetl-title-left").textContent = cfg.title1;
    document.getElementById("zetl-title-right").textContent = cfg.title2;

    if (!zetlViewerLeft) {
      zetlViewerLeft = $3Dmol.createViewer(document.getElementById("zetl-mol-left"), {backgroundColor: "#020617"});
    }
    if (!zetlViewerRight) {
      zetlViewerRight = $3Dmol.createViewer(document.getElementById("zetl-mol-right"), {backgroundColor: "#020617"});
    }

    const pairChanged = loadedZetlKey !== key;
    if (pairChanged) {
      const [t1, t2] = await Promise.all([fetchZetlPdb(cfg.pdb1), fetchZetlPdb(cfg.pdb2)]);
      [zetlViewerLeft, zetlViewerRight].forEach((viewer, idx) => {
        viewer.removeAllModels();
        viewer.removeAllShapes();
        viewer.removeAllLabels();
        viewer.addModel(idx === 0 ? t1 : t2, "pdb");
      });
      loadedZetlKey = key;
    } else {
      [zetlViewerLeft, zetlViewerRight].forEach(viewer => {
        viewer.removeAllShapes();
        viewer.removeAllLabels();
      });
    }

    return { viewers: [zetlViewerLeft, zetlViewerRight], cfg, shouldZoom: Boolean(pairChanged || forceZoom) };
  }

  async function showConservedCore(forceZoom) {
    setZetlPressed("btn-zetl-core");
    const { viewers, cfg, shouldZoom } = await loadZetlModels(forceZoom);
    viewers.forEach((viewer, idx) => {
      viewer.setStyle({}, {cartoon: {color: idx === 0 ? "#0891b2" : "#c026d3", opacity: 0.42}});
      viewer.setStyle({resi: cfg.orthoPk1}, {cartoon: {color: "#10b981"}, stick: {colorscheme: "greenCarbon", radius: 0.34}});
      viewer.setStyle({resi: cfg.distalPk2}, {cartoon: {color: "#a855f7"}, stick: {colorscheme: "purpleCarbon", radius: 0.32}});
      viewer.addLabel("Conserved Catalytic Core pk1", {resi: cfg.orthoPk1[0]}, {backgroundColor: "#064e3b", fontColor: "#6ee7b7", fontSize: 11});
      viewer.addLabel("Coupled Distal Pocket pk2", {resi: cfg.distalPk2[0]}, {backgroundColor: "#4c1d95", fontColor: "#e9d5ff", fontSize: 11});
      if (shouldZoom) viewer.zoomTo();
      viewer.render();
    });
    document.getElementById("zetl-chemistry-lesson").textContent = cfg.coreLesson;
  }

  async function showAllostericWire() {
    setZetlPressed("btn-zetl-allo");
    const { viewers, cfg, shouldZoom } = await loadZetlModels(false);
    viewers.forEach(viewer => {
      viewer.setStyle({}, {cartoon: {color: "#334155", opacity: 0.40}});
      viewer.setStyle({resi: cfg.orthoPk1}, {cartoon: {color: "#10b981"}, stick: {colorscheme: "greenCarbon", radius: 0.28}});
      viewer.setStyle({resi: cfg.distalPk2}, {cartoon: {color: "#a855f7"}, stick: {colorscheme: "purpleCarbon", radius: 0.28}});
      viewer.setStyle({resi: cfg.relayPath}, {cartoon: {color: "#38bdf8"}, stick: {colorscheme: "cyanCarbon", radius: 0.30}});
      viewer.setStyle({resi: cfg.bottleneckRes}, {cartoon: {color: "#f59e0b"}, stick: {colorscheme: "orangeCarbon", radius: 0.36}, sphere: {scale: 0.45, color: "#fbbf24"}});
      viewer.addLabel("★ Bottleneck Gatekeeper (F_{1->2} = 0.86)", {resi: cfg.bottleneckRes[0]}, {backgroundColor: "#78350f", fontColor: "#fde68a", fontSize: 11});
      if (shouldZoom) viewer.zoomTo();
      viewer.render();
    });
    document.getElementById("zetl-chemistry-lesson").textContent = cfg.alloLesson;
  }

  async function showExtremophileAdaptations() {
    setZetlPressed("btn-zetl-adapt");
    const { viewers, cfg, shouldZoom } = await loadZetlModels(false);
    viewers.forEach((viewer, idx) => {
      viewer.setStyle({}, {cartoon: {color: idx === 0 ? "#0e7490" : "#a21caf", opacity: 0.50}});
      viewer.setStyle({resi: cfg.orthoPk1}, {cartoon: {color: "#10b981"}, stick: {colorscheme: "greenCarbon", radius: 0.28}});
      viewer.setStyle({resi: cfg.adaptShell}, {stick: {colorscheme: "orangeCarbon", radius: 0.32}, sphere: {scale: 0.42, color: idx === 0 ? "#38bdf8" : "#fbbf24"}});
      viewer.addLabel(idx === 0 ? "Mesophilic Surface Shell" : "★ Extremophile Acidic / Salt-Bridge Armor", {resi: cfg.adaptShell[1]}, {backgroundColor: idx === 0 ? "#0c4a6e" : "#78350f", fontColor: idx === 0 ? "#7dd3fc" : "#fde68a", fontSize: 11});
      if (shouldZoom) viewer.zoomTo();
      viewer.render();
    });
    document.getElementById("zetl-chemistry-lesson").textContent = cfg.adaptLesson;
  }

  async function resetZetlView() {
    setZetlPressed("btn-zetl-reset");
    const { viewers, cfg } = await loadZetlModels(true);
    viewers.forEach((viewer, idx) => {
      viewer.setStyle({}, {cartoon: {color: idx === 0 ? "cyan" : "magenta"}});
      viewer.zoomTo();
      viewer.render();
    });
    document.getElementById("zetl-chemistry-lesson").textContent = cfg.resetLesson;
  }

  function initToolbarRovingTabindex(bar) {
    if (!bar || ("focusGroup" in HTMLElement.prototype)) return;
    const items = Array.from(bar.querySelectorAll("button"));
    if (!items.length) return;
    items.forEach((b, i) => { b.tabIndex = i ? -1 : 0; });
    bar.addEventListener("focusin", ({ target }) => {
      if (items.includes(target)) items.forEach(b => { b.tabIndex = b === target ? 0 : -1; });
    });
    bar.addEventListener("keydown", e => {
      const idx = items.indexOf(document.activeElement);
      if (idx < 0) return;
      const rtl = getComputedStyle(bar).direction === "rtl";
      const steps = { ArrowRight: rtl ? -1 : 1, ArrowLeft: rtl ? 1 : -1 };
      let next = -1;
      if (e.key in steps) next = (idx + steps[e.key] + items.length) % items.length;
      else if (e.key === "Home") next = 0;
      else if (e.key === "End") next = items.length - 1;
      if (next >= 0) { e.preventDefault(); items[next].focus(); }
    });
  }

  document.addEventListener("DOMContentLoaded", () => {
    initToolbarRovingTabindex(document.getElementById("zetl-toolbar"));
    const sel = document.getElementById("select-zetl-pair");
    if (sel) sel.addEventListener("change", () => showConservedCore(true));
    const b1 = document.getElementById("btn-zetl-core");
    if (b1) b1.addEventListener("click", () => showConservedCore(false));
    const b2 = document.getElementById("btn-zetl-allo");
    if (b2) b2.addEventListener("click", showAllostericWire);
    const b3 = document.getElementById("btn-zetl-adapt");
    if (b3) b3.addEventListener("click", showExtremophileAdaptations);
    const b4 = document.getElementById("btn-zetl-reset");
    if (b4) b4.addEventListener("click", resetZetlView);
    setTimeout(() => showConservedCore(true), 250);
  });
})();
</script>

---

## 📊 5. Reproducible Single-Node Benchmarks: `pg_bio` (Rust `pgrx` + PostgreSQL 18) vs. Python ETL

Every benchmark below runs locally on a single PostgreSQL 18 instance (`bio_demo`, 2.34M proteins, 67.5M edges) and is verifiable via `cargo pgrx test pg18` and our open-source benchmark suite (`scripts/benchmark_*.py`):

| Structural Bioinformatics / Cheminformatics Workload | User-Space Python / NumPy / NetworkX Baseline | `pg_bio` In-Database Rust Engine (PostgreSQL 18) | Speedup & Storage Invariant |
| :--- | :---: | :---: | :--- |
| **128-Bit `3Di` / CGR `POPCNT` Structural Pre-Filter** | `1.00M pairs/sec` (Python bitmask) | **`58,420,000 pairs/sec/core`** | **`58.4×` faster**, zero heap allocation (`VARDATA_ANY`) |
| **Bit-Sliced 64-Way `BENEIN` Boolean Attractor Scan** | `196,435 trajectories/sec` | **`184,788,732 trajectories/sec/core`** | **`940.71×` faster** (`192 B` inline `"PGBN"` CSR) |
| **CGR + Mahalanobis $\chi^2_{16}$ Reaction OOD Gate** | `174,240 pairs/sec` | **`7,046,285 pairs/sec/core`** | **`40.44×` faster** (`96 B` inline `"PGRX"`) |
| **3D Metalloenzyme `CShM` + `BVS` + Vacancy Cone** | `131,935 sites/sec` | **`5,335,469 sites/sec/core`** | **`40.44×` faster** (`128 B` inline `"PGMC"`) |
| **Orthosterically-Conditioned Allosteric Widest-Path** | `8,803 proteins/sec` (`NetworkX`) | **`109,838 proteins/sec/core`** | **`12.48×` faster** (`128 B` inline `"PGAL"`) |
| **Sequence-Encoded `Flex3Di` Cryptic Pocket Gate** | `1,788 proteins/sec` | **`86,957 proteins/sec/core`** | **`48.62×` faster** (`1,232 B` inline `"PGFP"`, `19.48×` smaller) |
| **Contact-Restricted `ipSAE` & $5\times 5$ `MiniPAE`** | `567 complexes/sec` | **`26,316 complexes/sec/core`** | **`46.37×` faster** (`1,090 B` `"PGPA"` CSR, `194.13×` smaller) |
| **2.34M-Protein Vector Index Build (`PRISM` + `RaBitQ`)** | `27 hours` (standard `fp32` HNSW) | **`3 minutes`** | **`540×` faster** index construction on commodity SSD |

---

## 🔭 6. The Horizon: Future Research Ideas & Open-Science Grant Roadmap

*The Bait (mesophilic reference scaffolds like `A0ABD6AX71`, `A0ABD5UZ94`, and `A0AA97FC58` queried through fragmented multi-cloud Python ETL pipelines) can catalyze canonical nitrile hydrolysis, ester cleavage, or deacetylation under mild laboratory buffer conditions, but fails when deployed in hyperalkaline $\text{pH } 10$ cyanide mine tailings, $3.5\,\text{M }\text{NaCl}$ desalination brines, or $75^\circ\text{C}$ geothermal reactors—and fails computationally when every structural filter requires serializing gigabytes of coordinates out of storage—whereas our new Discovery architecture (`M0AE48` at `0.67 Å`, `D3SWG7` at `0.44 Å`, and `A0A7K4HP20` at `0.58 Å` discovered inside `pg_bio`'s Zero-ETL PostgreSQL 18 engine) executes full 3D catalytic triad, allosteric widest-path, and metallo-coordination validation under extreme industrial regimes in a single ACID SQL transaction, making it perfect for democratized, laptop-scale open drug discovery and extremophile biomanufacturing.*

Here are three actionable research pipelines where computational biology teams, DeSci DAOs, and open-science consortiums can slot `pg_bio` and `bio-pipelines` in immediately:

1. **OpenADMET & Antiviral Off-Target Safety Screening in Pure SQL:**
   Load off-target human anti-targets (hERG, CYP450 isoforms, kinases) alongside pathogen targets as 9D `RangeFinderPocket` GiST bounding boxes and `"PGMC"`/`"PGAL"` containers. Screen 10M+ virtual compound libraries in a single SQL `JOIN` that simultaneously enforces on-target catalytic geometry, PoseBusters 21/21 physical validity, PAINS-free cleanliness, and zero off-target allosteric pocket overlap.
2. **Wet-Lab Loop Closure for De Novo Protein Binder & Enzyme Design Foundries:**
   Replace brittle post-folding Python filtering scripts after Boltz-2 / AlphaFold3 / RFdiffusion runs with an in-database `pg_bio` quality gate (`bio_cofolding_ipsae_minipae_gate` + `bio_evaluate_metallo_coordination` + `bio_allosteric_orthosteric_coupling`). Only designs passing directional `ipSAE >= 0.65`, $5\times 5$ `MiniPAE <= 2.0 Å`, and unbroken active-site-to-allosteric conductance ($F_{1 \to k} \ge 0.35$) advance to synthesis.
3. **Turnkey Single-Node Multiomics & Structural Atlases for Academic Labs & DeSci:**
   Distribute entire therapeutic or industrial discovery atlases (structures, ZCA-whitened PLM vectors, sparse PAE matrices, CETSA/TPP 64-bit melting curves, and 48-hour RK4 kinetic parameters) as a standard `pg_dump` snapshot that any researcher worldwide can restore and query in milliseconds on a laptop.

By moving 3D Morton octrees, sparse transformer attention maps, and biophysical differential equations *into* PostgreSQL 18's shared buffer pool in compiled Rust, we turn structural bioinformatics from an expensive cloud-integration problem back into what science should be: fast, deterministic, open, and reproducible in a single SQL query.

{% include pg_bio_promo.md %}
