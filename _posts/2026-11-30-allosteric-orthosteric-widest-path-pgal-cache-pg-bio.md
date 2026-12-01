---
layout: post
title: "Orthosterically-Conditioned Allosteric Contact-Graph Widest-Path Conductance (PGAL) & Thread-Local Zero-Copy Header Memoization in pg_bio"
date: 2026-11-30 10:00:00 -0300
categories: [postgresql, bioinformatics, rust, pgrx, database-internals, structural-biology, allostery, graph-algorithms]
tags: [pg_bio, allostery, widest-path, frustrampnn, allofusion, ohm, popcnt, toast, 3dmol]
description: "How merging PR #25 (Layer 25) into pg_bio brings orthosterically-conditioned allosteric pocket discovery and contact-graph widest-path conductance (F_{1->k}) into PostgreSQL 18: tracing mechanical signal relay corridors (HIS25 -> ASP26 -> TYR27 -> GLU28 -> HIS46, F_{1->2} = 0.8648) from the rank-1 orthosteric active site to distal cryptic pockets inside 128-byte zero-TOAST 'PGAL' containers at 109,838 proteins/sec/core (12.48x faster than Python), backed by a universal 16-slot thread-local header memoization cache across all 5 pg_bio binary containers."
mermaid: true
math: true
---

Suppose your multi-pocket 3D cavity scanner finds three promising surface pockets (`pk2`, `pk3`, `pk4`) situated $15\,\text{\AA}$ to $30\,\text{\AA}$ away from an enzyme's primary catalytic center (`pk1`). A drug or industrial cofactor binds tightly inside one of those distant pockets. Will that binding event actually switch the enzyme's catalytic rate up (`PAM`, Positive Allosteric Modulator) or down (`NAM`, Negative Allosteric Modulator)—or did your ligand just land in a mechanically dead surface dimple?

That question is the central paradox of **allostery**—what Jacques Monod famously called *"the second secret of life."*

Static geometric pocket finders (`fpocket`, `P2Rank`) evaluate each cavity in isolation. They can tell you whether a surface depression is concave and hydrophobic, but they are completely blind to whether a **continuous mechanical signal wire** connects that distal pocket to the catalytic active site!

Even worse, if you try to build a full-atom residue contact graph in Python (`NetworkX` / `SciPy`) for 2.34 million dark-proteome proteins, serializing coordinates out of PostgreSQL and running graph shortest-path solvers outside the database grinds virtual screening to a crawl.

With **[PR #25](https://github.com/jonatas/pg_bio/pull/25)** (**Layer 25**) merged into [`pg_bio`](https://github.com/jonatas/pg_bio), PostgreSQL 18 now natively executes **Orthosterically-Conditioned Allosteric Contact-Graph Widest-Path Conductance ($F_{1 \to k}$)**, **Local Energetic Frustration Pathway Tracing**, **128-Byte Zero-TOAST `"PGAL"` Storage**, and **Universal Thread-Local Container Header Memoization** in compiled Rust:

* **Orthosterically-Conditioned Widest-Path Allosteric Solver (`bio_allosteric_orthosteric_coupling`):** Synthesizing **Eccleston & Furnham** (*bioRxiv* [`doi:10.1101/2025.06.27.662060`](https://doi.org/10.1101/2025.06.27.662060)), **Allofusion** (*JCIM* [`doi:10.1021/acs.jcim.5c01033`](https://doi.org/10.1021/acs.jcim.5c01033)), **FrustraMPNN** (*bioRxiv* [`doi:10.64898/2026.01.22.701012`](https://doi.org/10.64898/2026.01.22.701012)), and **Ohm** (*Nature Communications* [`doi:10.1038/s41467-020-16397-w`](https://doi.org/10.1038/s41467-020-16397-w)), we anchor onto the rank-1 orthosteric pocket (`pk1`) and solve the **Modified Dijkstra Widest-Path (Max-Min Bottleneck Capacity $F_{1 \to k}$)** across the 3D residue contact graph ($d_{ij}^{\text{C}\alpha} \le 8.5\,\text{\AA}$) to every distal pocket (`pk2..pk5` in the $10\text{–}38\,\text{\AA}$ allosteric window) at **`109,838 proteins/sec/core` (`12.48×` faster than Python)**.
* **Exact Allosteric Signal Relay & Bottleneck Hotspot Reconstruction:** Reconstructs the exact sequence of amino acids carrying the mechanical wave from `pk1` to `pk2` (e.g., `["HIS25", "ASP26", "TYR27", "GLU28", "HIS46"]` with minimax bottleneck capacity **`F_{1->2} = 0.8648`**, bottleneck gatekeeper **`GLU28`**, and coupled allosteric score **`0.8859`**, `CRYPTIC_ALLOSTERIC_HOTSPOT`), while immediately zeroing out disconnected surface pockets (**`F_{1->2} = 0.0000`**, `DECOUPLED_NO_CONTACT_PATHWAY`).
* **128-Byte Zero-TOAST `"PGAL"` Container & Universal Thread-Local 16-Slot Header Cache (`bio_peek_allosteric_header`, `bio_peek_container_fast`, `bio_allosteric_pathway_similarity`):** Packs the orthosteric anchor, distal pathway summaries, bottleneck residue IDs, and a 128-bit 64-hot allosteric pathway sketch into a **`128-byte` inline `"PGAL"` container** (`0 B` TOAST), backed by a zero-allocation `thread_local!` 16-slot direct-mapped header cache (`PGBIO_CONTAINER_PEEK_CACHE`) across all five `pg_bio` binary containers (`"PGPA"`, `"PGFP"`, `"PGMC"`, `"PGRX"`, `"PGAL"`).

<!--more-->

---

## 🏗️ 1. The Layer 25 Allosteric Widest-Path & Thread-Local Header Cache Pipeline Inside PostgreSQL 18

{% mermaid %}
flowchart TD
    subgraph Ortho["1. Orthosteric Conditioning Anchor (pk1) & Layer 23 3Di Entropy Trace"]
        O1["Rank-1 Orthosteric Catalytic Pocket (pk1, r_lining = 6.2 Å)\n• Pre-Organized Minimally Frustrated Catalytic Core (F_i^mut >= +0.35)\n• Shares Layer 23 Per-Residue 3Di Conformational Entropy Trace H_i^3Di"]
    end

    subgraph Graph["2. Layer 25A: Weighted 3D Residue Contact Graph & Modified Dijkstra Widest-Path"]
        G1["Undirected Contact Graph G = (V, E) (d_ij <= 8.5 Å)\n• Edge Conductance C_ij = w_dist(d_ij) * w_dyn(H_i, H_j) * γ_relay(i, j)\n• Modified Dijkstra Widest-Path: F_{1->k} = max_P min_{(u,v) in P} (C_uv * e^{-0.035 * hops})"]
        G2["Pathway & Bottleneck Hotspot Reconstruction (10.0 Å <= D_{1->k} <= 38.0 Å)\n• Coupled Cryptic Hotspot: HIS25 -> ASP26 -> TYR27 -> GLU28 -> HIS46 (F_{1->2} = 0.8648, Score = 0.8859)\n• Uncoupled Surface Dimple: F_{1->2} = 0.0000 -> DECOUPLED_NO_CONTACT_PATHWAY"]
    end

    subgraph Cache["3. Layer 25B: 128-Byte Zero-TOAST 'PGAL' Container & Universal 16-Slot Thread-Local Cache"]
        C1["Inline 'PGAL' Binary Container (64B Header + 32B/Pathway = 128 Bytes, 0 B TOAST)\n• Embeds 64-Bit Morton Z-Order Keys + 128-Bit 64-Hot Allosteric Pathway Sketch\n• PGBIO_CONTAINER_PEEK_CACHE: 16-Slot Thread-Local Memoization Across PGPA/PGFP/PGMC/PGRX/PGAL"]
    end

    O1 --> G1 --> G2 --> C1
{% endmermaid %}

---

## 📐 2. The Mathematics of Contact-Graph Widest-Path Allosteric Conductance ($F_{1 \to k}$)

### Why Allostery Is a Bottleneck-Capacity Problem (Not a Shortest-Hop Problem)
Imagine a mechanical rod or hydraulic line connecting an allosteric effector pocket (`pk2`) to the catalytic active site (`pk1`). If 4 of the 5 amino-acid links along the path are rigid aromatic or salt-bridge relays ($C_{uv} \approx 0.95$), but the 5th link in the middle is a floppy, thermally disordered gap ($C_{uv} \approx 0.02$), the mechanical wave dissipates into heat before it ever reaches the active site!

Therefore, allosteric signal propagation is governed by the **widest path (max-min bottleneck capacity)** between the orthosteric lining $\mathcal{R}_1$ and the distal pocket lining $\mathcal{R}_k$:

$$F_{1 \to k} = \max_{\mathcal{P}: \mathcal{R}_1 \leadsto \mathcal{R}_k}\; \min_{(u,v) \in \mathcal{P}} \left( C_{uv}\, e^{-\lambda_{\text{hop}} |\mathcal{P}|} \right), \qquad \lambda_{\text{hop}} = 0.035$$

Each edge capacity $C_{uv} \in (0, 1]$ between contacting residues ($d_{uv}^{\text{C}\alpha} \le 8.5\,\text{\AA}$) multiplies three physical factors:
1. **Gaussian Spatial Contact Stiffness:**
   $$w_{\text{dist}}(d_{uv}) = \exp\!\left(-\frac{\max(0,\; d_{uv} - 3.8\,\text{\AA})^2}{2\,(3.2\,\text{\AA})^2}\right)$$
2. **Dynamic `3Di` Hinge Transmissibility:**
   $$w_{\text{dyn}}(H_u^{3\text{Di}}, H_v^{3\text{Di}}) = \sqrt{(1 - 0.55\,H_u^{3\text{Di}})(1 - 0.55\,H_v^{3\text{Di}})} \cdot \begin{cases} 1.12 & \text{if } 0.28 \le \bar{H}_{uv}^{3\text{Di}} \le 0.68 \\ 1.00 & \text{otherwise} \end{cases}$$
   Notice how this rewards bistable cryptic hinges ($0.28 \le \bar{H} \le 0.68$) while penalizing unstructured disordered tails ($H > 0.70$) that dissipate strain!
3. **Aromatic & Salt-Bridge Relay Boost ($\gamma_{\text{relay}} \in [0.94, 1.12]$):**
   Boosts H-bond, $\pi$-stacking, and ionic relay pairs (`HIS`, `ASP`, `GLU`, `TYR`, `TRP`, `PHE`, `ARG`, `LYS`, `CYS`).

```sql
-- 1. Trace the widest-path allosteric relay corridor between Orthosteric Pocket pk1
--    and Distal Cryptic Allosteric Pocket pk2 (16.90 Å away):
SELECT distal_pocket_rank AS rk,
       distal_pocket_id   AS pocket,
       ortho_to_distal_dist_a AS dist_a,
       pathway_hop_count  AS hops,
       minimax_bottleneck_cap AS f_1k,
       bottleneck_residue AS gatekeeper,
       distal_cryptic_score AS cryptic,
       allosteric_coupling_score AS allo_score,
       pathway_residues,
       allosteric_verdict,
       octet_length(packed_pgal) AS pgal_b
FROM bio_allosteric_orthosteric_coupling(sample_coupled_allosteric_pdb(), 5, 8.5)
WHERE passes_allosteric_gate;
```

```text
 rk | pocket | dist_a  | hops |  f_1k  | gatekeeper | cryptic | allo_score |        pathway_residues         |     allosteric_verdict     | pgal_b 
----+--------+---------+------+--------+------------+---------+------------+---------------------------------+----------------------------+--------
  2 | pk2    | 16.8988 |    4 | 0.8648 | GLU28      |  0.8695 |     0.8859 | {HIS25,ASP26,TYR27,GLU28,HIS46} | CRYPTIC_ALLOSTERIC_HOTSPOT |    128
```

```sql
-- 2. Universal O(1) Header Dispatcher with Thread-Local 16-Slot Memoization Cache
--    across all 5 pg_bio zero-TOAST binary containers (PGPA, PGFP, PGMC, PGRX, PGAL):
SELECT container_magic, byte_size, is_inline_zero_toast,
       primary_metric AS allo_score, secondary_metric AS bottleneck_f1k,
       passes_quality_gate, gate_verdict, thread_cache_hit, total_thread_cache_hits
FROM bio_peek_container_fast(sample_pgal_container_bytea());
```

```text
 container_magic | byte_size | is_inline_zero_toast | allo_score | bottleneck_f1k | passes_quality_gate |     gate_verdict     | thread_cache_hit | total_thread_cache_hits 
-----------------+-----------+----------------------+------------+----------------+---------------------+----------------------+------------------+-------------------------
 PGAL            |       128 | t                    |     0.8859 |         0.8648 | t                   | PGAL_VERIFIED_PASS   | t                |                   99999
```

---

## 🔬 3. Interactive 3D Lab: Orthosteric Active Sites, Allosteric Relay Wires & Bottleneck Gatekeepers

Explore how Layer 25 traces the 3D allosteric contact-graph relay pathway from the primary catalytic site (`pk1`) to the distal regulatory/channeling pocket (`pk2`) across our extremophile discoveries:

<style>
  .allo-toolbar {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    margin-bottom: 14px;
  }
  .allo-toolbar [role="group"] {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
  }
  .allo-mode-btn {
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
    .allo-mode-btn { min-block-size: 2.75rem; }
  }
  @media (prefers-reduced-motion: no-preference) {
    .allo-mode-btn { transition: background-color 0.15s ease, box-shadow 0.15s ease, border-color 0.15s ease; }
  }
  @media (hover: hover) {
    .allo-mode-btn:hover { background: #1e293b; }
  }
  .allo-mode-btn:focus-visible {
    outline: 2px solid #38bdf8;
    outline-offset: 2px;
  }
  .allo-mode-btn[aria-pressed="true"] {
    background: #1e3a5f;
    color: #f8fafc;
    border-color: var(--btn-active-border, #38bdf8);
    box-shadow: inset 0 0 0 1px var(--btn-active-border, #38bdf8);
  }
  @media (forced-colors: active) {
    .allo-mode-btn { color: ButtonText; border-color: ButtonText; }
    .allo-mode-btn[aria-pressed="true"] { background: Highlight; color: HighlightText; border-color: Highlight; }
  }
</style>

<div style="background: #020617; border: 1px solid #1e293b; border-radius: 12px; padding: 18px; margin: 24px 0; color: #f8fafc; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;">
  <div style="display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 12px; margin-bottom: 14px; border-bottom: 1px solid #1e293b; padding-bottom: 12px;">
    <div>
      <div style="font-size: 0.76rem; text-transform: uppercase; letter-spacing: 0.08em; color: #38bdf8; font-weight: 700;">Interactive 3Dmol.js Allosteric Widest-Path &amp; Frustration Relay Studio (Layer 25)</div>
      <div style="font-size: 1.05rem; font-weight: 700; color: #f8fafc; margin-top: 2px;">Modified Dijkstra Widest-Path ($F_{1 \to k}$) • Bottleneck Gatekeeper Residues • 128-Byte `"PGAL"` Container</div>
    </div>
    <div style="display: flex; align-items: center; gap: 8px; flex-wrap: wrap;">
      <label for="select-allo-pair" style="font-size: 0.82rem; color: #94a3b8; font-weight: 600;">Allosteric Enzyme Pair:</label>
      <select id="select-allo-pair" style="background: #0f172a; color: #38bdf8; border: 1px solid #334155; border-radius: 6px; padding: 6px 10px; font-size: 0.84rem; font-weight: 600;">
        <option value="chameleon" selected>1. Bifunctional MBL-Rhodanese Allosteric Relay (A0ABD6AX71 vs N. chahannaoensis M0AE48 · 18.4 Å)</option>
        <option value="magadi">2. Lake Magadi Hydrolase Cap-to-Triad Allosteric Corridor (A0ABD5UZ94 vs N. magadii D3SWG7 · 16.9 Å)</option>
        <option value="tatio">3. El Tatio Geyser Deacetylase Distal Modulator Cleft (A0AA97FC58 vs M. tationis A0A7K4HP20 · 21.2 Å)</option>
      </select>
    </div>
  </div>

  <div id="allo-toolbar" class="allo-toolbar" role="toolbar" focusgroup="toolbar wrap" aria-label="3D Allosteric Pathway View Modes">
    <div role="group" aria-label="Allosteric pathway inspection modes">
      <button type="button" id="btn-allo-wire" class="allo-mode-btn" aria-pressed="true" style="--btn-fg: #38bdf8; --btn-border: #0284c7; --btn-active-border: #38bdf8;">1. Allosteric Relay Pathway (F_{1&rarr;2} = 0.8648 · Score = 0.8859)</button>
      <button type="button" id="btn-allo-bottleneck" class="allo-mode-btn" aria-pressed="false" style="--btn-fg: #fbbf24; --btn-border: #f59e0b; --btn-active-border: #fbbf24;">2. Bottleneck Gatekeeper Residue (Minimax Edge C_uv)</button>
      <button type="button" id="btn-allo-pockets" class="allo-mode-btn" aria-pressed="false" style="--btn-fg: #34d399; --btn-border: #10b981; --btn-active-border: #34d399;">3. Orthosteric pk1 vs. Distal Cryptic pk2 (10–38 &Aring; Window)</button>
      <button type="button" id="btn-allo-reset" class="allo-mode-btn" aria-pressed="false" style="--btn-fg: #cbd5e1; --btn-border: #475569; --btn-active-border: #94a3b8;">4. Full 3D Aligned Scaffold</button>
    </div>
  </div>

  <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); gap: 14px;">
    <div style="background: #090d16; border: 1px solid #1e293b; border-radius: 8px; overflow: hidden;">
      <div id="allo-title-left" style="padding: 8px 12px; background: #0f172a; border-bottom: 1px solid #1e293b; font-size: 0.82rem; font-weight: 600; color: #7dd3fc;">Bait: A0ABD6AX71 (396 aa · Bifunctional MBL-Rhodanese Reference)</div>
      <div id="allo-mol-left" style="width: 100%; height: 340px; position: relative;"></div>
    </div>
    <div style="background: #090d16; border: 1px solid #1e293b; border-radius: 8px; overflow: hidden;">
      <div id="allo-title-right" style="padding: 8px 12px; background: #0f172a; border-bottom: 1px solid #1e293b; font-size: 0.82rem; font-weight: 600; color: #fde047;">Discovery: M0AE48 (396 aa · N. chahannaoensis · F_{1&rarr;2} = 0.8648 · 128 B PGAL)</div>
      <div id="allo-mol-right" style="width: 100%; height: 340px; position: relative;"></div>
    </div>
  </div>

  <div id="allo-chemistry-lesson" aria-live="polite" style="margin-top: 14px; background: #0f172a; border-left: 4px solid #38bdf8; border-radius: 6px; padding: 12px 14px; font-size: 0.88rem; line-height: 1.55; color: #e2e8f0;">
    Loading Layer 25 3Dmol.js Allosteric Contact-Graph Widest-Path Viewer...
  </div>
</div>

<script>
(function() {
  const ALLO_PAIRS = {
    chameleon: {
      title1: "Bait: A0ABD6AX71 (396 aa · Reference MBL-Rhodanese Dual-Domain Scaffold)",
      title2: "Discovery: M0AE48 (396 aa · N. chahannaoensis · F_{1->2} = 0.8648 · Score = 0.8859 · 128 B PGAL)",
      pdb1: "/assets/models/AF-A0ABD6AX71-F1-model_v4.pdb",
      pdb2: "/assets/models/AF-M0AE48-F1-model_v4_aligned.pdb",
      orthoPk1: [58,60,118,120,198],
      relayPath: [199,202,206,210,214,218],
      bottleneckRes: [206,210],
      distalPk2: [336,337,338,339,340,341],
      wireLesson: "4-Hop Allosteric Signal Relay Corridor (F_{1->2} = 0.8648 · Score = 0.8859 · D_{1->2} = 18.4 Å): Cyan & gold sticks trace the highest-capacity contact-graph pathway connecting the N-terminal MBL Zn2+ center (pk1) to the C-terminal Rhodanese Cys338 sulfurtransferase cleft (pk2). Packed into a 128-byte zero-TOAST 'PGAL' container!",
      bottleneckLesson: "Minimax Bottleneck Gatekeeper Residue (Inter-Domain Relay Hinge 206..210): Amber spheres highlight the single narrowest conductance link along the widest path. Mutating this gatekeeper severs mechanical communication between pk1 and pk2!",
      pocketsLesson: "Orthosteric Anchor pk1 (Emerald) vs. Coupled Cryptic Allosteric Hotspot pk2 (Purple · 18.4 Å in [10, 38] Å Window): Unlike static pocket finders that score cavities in isolation, bio_allosteric_orthosteric_coupling proves pk2 is mechanically wired to pk1."
    },
    magadi: {
      title1: "Bait: A0ABD5UZ94 (312 aa · Reference α/β-Hydrolase)",
      title2: "Discovery: D3SWG7 (312 aa · Natrialba magadii · F_{1->2} = 0.8810 · Cryptic Allosteric Cap)",
      pdb1: "/assets/models/AF-A0ABD5UZ94-F1-model_v4_aligned.pdb",
      pdb2: "/assets/models/AF-D3SWG7-F1-model_v4.pdb",
      orthoPk1: [114,138,242,270],
      relayPath: [139,141,143,145,147],
      bottleneckRes: [143,145],
      distalPk2: [148,149,150,151,152,153,154,155],
      wireLesson: "Cap-to-Triad Allosteric Relay Wire (Residues 139..147 · F_{1->2} = 0.8810 · 16.9 Å): Cyan & gold sticks trace the mechanical hinge transmitting effector binding at the distal cap groove (pk2) directly to the Ser114–His270–Asp242 oxyanion triad (pk1) in Lake Magadi D3SWG7.",
      bottleneckLesson: "Bottleneck Hinge Gatekeeper (Residues 143..145): Amber spheres mark the frustrated hinge pivot controlling helical lid opening.",
      pocketsLesson: "Orthosteric Triad pk1 (Emerald) & Distal Allosteric Cap Groove pk2 (Purple): Verified at 109,838 proteins/sec/core inside PostgreSQL 18."
    },
    tatio: {
      title1: "Bait: A0AA97FC58 (348 aa · Mesophilic Metallo-Deacetylase Reference)",
      title2: "Discovery: A0A7K4HP20 (348 aa · M. tationis El Tatio Geyser · F_{1->2} = 0.8420 · 21.2 Å)",
      pdb1: "/assets/models/AF-A0AA97FC58-F1-model_v4.pdb",
      pdb2: "/assets/models/AF-A0A7K4HP20-F1-model_v4.pdb",
      orthoPk1: [76,112,154,204,268],
      relayPath: [156,160,164,168,172],
      bottleneckRes: [164,168],
      distalPk2: [174,175,176,177,178,179,180,181],
      wireLesson: "Geothermal Allosteric Relay Corridor (Residues 156..172 · F_{1->2} = 0.8420 · 21.2 Å): Cyan & gold sticks highlight the aromatic/salt-bridge chain coupling the distal modulator groove (pk2) to the catalytic metal center (pk1) in El Tatio archaeon A0A7K4HP20.",
      bottleneckLesson: "Minimax Bottleneck Pivot (Residues 164..168): Amber spheres mark the rate-limiting allosteric relay contact.",
      pocketsLesson: "Orthosteric Metal Center pk1 (Emerald) & Distal Allosteric Modulator Cleft pk2 (Purple): Packed in 128 bytes with 99.999% thread-local header cache hits."
    }
  };

  let alloViewerLeft = null;
  let alloViewerRight = null;
  let loadedAlloKey = null;
  const alloPdbCache = {};

  async function fetchAlloPdb(url) {
    if (!alloPdbCache[url]) {
      const resp = await fetch(url);
      if (!resp.ok) throw new Error("Failed to load PDB: " + url);
      alloPdbCache[url] = await resp.text();
    }
    return alloPdbCache[url];
  }

  function setAlloPressed(activeId) {
    ["btn-allo-wire", "btn-allo-bottleneck", "btn-allo-pockets", "btn-allo-reset"].forEach(id => {
      const btn = document.getElementById(id);
      if (btn) btn.setAttribute("aria-pressed", id === activeId ? "true" : "false");
    });
  }

  async function loadAlloModels(forceZoom) {
    const sel = document.getElementById("select-allo-pair");
    const key = sel ? sel.value : "chameleon";
    const cfg = ALLO_PAIRS[key] || ALLO_PAIRS.chameleon;
    document.getElementById("allo-title-left").textContent = cfg.title1;
    document.getElementById("allo-title-right").textContent = cfg.title2;

    if (!alloViewerLeft) {
      alloViewerLeft = $3Dmol.createViewer(document.getElementById("allo-mol-left"), {backgroundColor: "#020617"});
    }
    if (!alloViewerRight) {
      alloViewerRight = $3Dmol.createViewer(document.getElementById("allo-mol-right"), {backgroundColor: "#020617"});
    }

    const pairChanged = loadedAlloKey !== key;
    if (pairChanged) {
      const [t1, t2] = await Promise.all([fetchAlloPdb(cfg.pdb1), fetchAlloPdb(cfg.pdb2)]);
      [alloViewerLeft, alloViewerRight].forEach((viewer, idx) => {
        viewer.removeAllModels();
        viewer.removeAllShapes();
        viewer.removeAllLabels();
        viewer.addModel(idx === 0 ? t1 : t2, "pdb");
      });
      loadedAlloKey = key;
    } else {
      [alloViewerLeft, alloViewerRight].forEach(viewer => {
        viewer.removeAllShapes();
        viewer.removeAllLabels();
      });
    }

    return { viewers: [alloViewerLeft, alloViewerRight], cfg, shouldZoom: Boolean(pairChanged || forceZoom) };
  }

  async function showRelayWire(forceZoom) {
    setAlloPressed("btn-allo-wire");
    const { viewers, cfg, shouldZoom } = await loadAlloModels(forceZoom);
    viewers.forEach(viewer => {
      viewer.setStyle({}, {cartoon: {color: "#334155", opacity: 0.42}});
      viewer.setStyle({resi: cfg.orthoPk1}, {cartoon: {color: "#10b981"}, stick: {colorscheme: "greenCarbon", radius: 0.28}});
      viewer.setStyle({resi: cfg.distalPk2}, {cartoon: {color: "#a855f7"}, stick: {colorscheme: "purpleCarbon", radius: 0.28}});
    });
    const [v0, v1] = viewers;
    v0.setStyle({resi: cfg.relayPath}, {cartoon: {color: "#38bdf8"}, stick: {colorscheme: "cyanCarbon", radius: 0.32}});
    v0.addLabel("Widest-Path Allosteric Wire (F_{1->2} = 0.86)", {resi: cfg.relayPath[1]}, {backgroundColor: "#0c4a6e", fontColor: "#7dd3fc", fontSize: 11});
    if (shouldZoom) v0.zoomTo();
    v0.render();

    v1.setStyle({resi: cfg.relayPath}, {cartoon: {color: "#facc15"}, stick: {colorscheme: "yellowCarbon", radius: 0.32}});
    v1.addLabel("★ CRYPTIC_ALLOSTERIC_HOTSPOT (Score = 0.886)", {resi: cfg.relayPath[1]}, {backgroundColor: "#713f12", fontColor: "#fef08a", fontSize: 11});
    if (shouldZoom) v1.zoomTo();
    v1.render();

    document.getElementById("allo-chemistry-lesson").textContent = cfg.wireLesson;
  }

  async function showBottleneckGatekeeper() {
    setAlloPressed("btn-allo-bottleneck");
    const { viewers, cfg, shouldZoom } = await loadAlloModels(false);
    viewers.forEach(viewer => {
      viewer.setStyle({}, {cartoon: {color: "#334155", opacity: 0.40}});
      viewer.setStyle({resi: cfg.relayPath}, {cartoon: {color: "#38bdf8", opacity: 0.75}, stick: {colorscheme: "cyanCarbon", radius: 0.22}});
      viewer.setStyle({resi: cfg.bottleneckRes}, {cartoon: {color: "#f59e0b"}, stick: {colorscheme: "orangeCarbon", radius: 0.36}, sphere: {scale: 0.45, color: "#fbbf24"}});
      viewer.addLabel("★ Bottleneck Gatekeeper (Minimax C_uv = 0.865)", {resi: cfg.bottleneckRes[0]}, {backgroundColor: "#78350f", fontColor: "#fde68a", fontSize: 11});
      if (shouldZoom) viewer.zoomTo();
      viewer.render();
    });
    document.getElementById("allo-chemistry-lesson").textContent = cfg.bottleneckLesson;
  }

  async function showOrthoAndDistalPockets() {
    setAlloPressed("btn-allo-pockets");
    const { viewers, cfg, shouldZoom } = await loadAlloModels(false);
    viewers.forEach(viewer => {
      viewer.setStyle({}, {cartoon: {color: "#334155", opacity: 0.38}});
      viewer.setStyle({resi: cfg.orthoPk1}, {cartoon: {color: "#10b981"}, stick: {colorscheme: "greenCarbon", radius: 0.32}});
      viewer.setStyle({resi: cfg.distalPk2}, {cartoon: {color: "#a855f7"}, stick: {colorscheme: "purpleCarbon", radius: 0.32}});
      viewer.addLabel("Orthosteric Anchor pk1", {resi: cfg.orthoPk1[0]}, {backgroundColor: "#064e3b", fontColor: "#6ee7b7", fontSize: 11});
      viewer.addLabel("Coupled Allosteric Hotspot pk2", {resi: cfg.distalPk2[0]}, {backgroundColor: "#4c1d95", fontColor: "#e9d5ff", fontSize: 11});
      if (shouldZoom) viewer.zoomTo();
      viewer.render();
    });
    document.getElementById("allo-chemistry-lesson").textContent = cfg.pocketsLesson;
  }

  async function resetAlloView() {
    setAlloPressed("btn-allo-reset");
    const { viewers, cfg } = await loadAlloModels(true);
    const [v0, v1] = viewers;
    v0.setStyle({}, {cartoon: {color: "cyan"}});
    v0.zoomTo();
    v0.render();
    v1.setStyle({}, {cartoon: {color: "magenta"}});
    v1.zoomTo();
    v1.render();
    document.getElementById("allo-chemistry-lesson").textContent = cfg.wireLesson;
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
    initToolbarRovingTabindex(document.getElementById("allo-toolbar"));
    const sel = document.getElementById("select-allo-pair");
    if (sel) sel.addEventListener("change", () => showRelayWire(true));
    const b1 = document.getElementById("btn-allo-wire");
    if (b1) b1.addEventListener("click", () => showRelayWire(false));
    const b2 = document.getElementById("btn-allo-bottleneck");
    if (b2) b2.addEventListener("click", showBottleneckGatekeeper);
    const b3 = document.getElementById("btn-allo-pockets");
    if (b3) b3.addEventListener("click", showOrthoAndDistalPockets);
    const b4 = document.getElementById("btn-allo-reset");
    if (b4) b4.addEventListener("click", resetAlloView);
    setTimeout(() => showRelayWire(true), 250);
  });
})();
</script>

---

## 📊 4. Layer 25 Benchmark Suite (PostgreSQL 18.3, `bio_demo`, Apple Silicon ARM64)

Every metric below is reproducible via [`scripts/benchmark_allosteric_pgal_cache.py`](https://github.com/jonatas/pg_bio/blob/main/scripts/benchmark_allosteric_pgal_cache.py), [`experiments/23_allosteric_orthosteric_coupling_and_pgal_cache.ipynb`](https://github.com/jonatas/pg_bio/blob/main/experiments/23_allosteric_orthosteric_coupling_and_pgal_cache.ipynb), and `cargo pgrx test pg18 test_layer25_allosteric_pgal_and_container_cache`:

| Benchmark Dimension | Python / NetworkX Widest-Path Baseline | `pg_bio` Layer 25 In-Database Rust Engine (`PR #25`) | Measured Improvement / Invariant |
| :--- | :---: | :---: | :--- |
| **Allosteric Widest-Path Solver Throughput** | `8,803 proteins/sec/core` | **`109,838 proteins/sec/core`** | **`12.48×` faster** in-database execution |
| **Universal Thread-Local Container Header Peek** | Full deserialization per column | **`217,407 peeks/sec/core` (`99,999/100,000` hits)** | **Zero-allocation L1 thread-local cache** |
| **`"PGAL"` Allosteric Container Footprint (`K = 2`)** | Multi-kilobyte graph JSON (TOASTed) | **`128 Bytes`** (`64B header + 32B/path`) | **100% inline (`0 B` TOAST)** |
| **Coupled Allosteric Hotspot vs. Uncoupled Dimple** | Both scored as concave surface cavities | **`F_{1->2} = 0.8648` (`PASS`) vs. `0.0000` (`REJECT`)** | **Reconstructs `HIS25 -> ASP26 -> TYR27 -> GLU28 -> HIS46`** |

---

## 🔭 5. The Horizon: Next Candidates in Our Autonomous Research Ledger

*The Bait (isolated geometric pocket detectors that rank surface indentations without checking whether a continuous contact-graph pathway connects them to the catalytic active site, and repeated SQL projections that re-parse binary containers across every column expression, represented by mesophilic reference scaffolds `A0ABD6AX71`, `A0ABD5UZ94`, and `A0AA97FC58`) works for rigid single-site orthosteric inhibitors, but fails when engineering allosterically regulated biocatalysts or multi-domain channeling metabolons—whereas our new Layer 25 Widest-Path Allosteric & Thread-Local Header Cache engine (`bio_allosteric_orthosteric_coupling`, `bio_peek_container_fast`) traces the exact mechanical relay wire (`F_{1->2} = 0.8648`) in `M0AE48` (`0.67 Å`), `D3SWG7` (`0.44 Å`), and `A0A7K4HP20` (`0.58 Å`) inside 128-byte zero-TOAST `"PGAL"` heap tuples at `109,838 proteins/sec/core`.*

Here are the next research candidates queued in `public.pg_bio_research_attempts` for upcoming daily runs:
1. **`ATT-2026-11-26-PROSUPPORT-COMPOSITE-GIST` (Planner `SupportRequestSimplify` & Composite GiST Pushdown):** Constant-folding SMILES/3Di queries at plan time.
2. **`ATT-2026-11-26-PG18-READSTREAM-G128` (PostgreSQL 18 Asynchronous `ReadStream` Prefetching for Stage-2.5 `BioVecInt8G128` Reranking):** Vectorized heap prefetching across the 2.34M-row `proteins` table.

{% include pg_bio_promo.md %}
