---
layout: post
title: "pg_bio v0.30.0 on PostgreSQL 19: ARMv8.2 SDOT EnzRef (129.7× Faster) & the 3Dn Structural Alphabet Rescuing a 0.67 Å Enzyme Chameleon"
date: 2026-12-23 01:15:00 -0300
categories: [bioinformatics, postgresql, rust, structural-biology, alphafold, pgvector, machine-learning]
tags: [pg_bio, postgresql-19, arm-neon, sdot, enzref, 3dn, 3di, foldseek, structural-alphabet, pgrx, 3dmol, halophiles]
description: "Shipping pg_bio v0.30.0 for PostgreSQL 19 only: algebraic i8→i32 ARMv8.2 SDOT EnzRef (1.54M rows/s, 129.7× faster than SQL decode) and the pure-geometry, SE(3)-invariant 3Dn 15 Å structural alphabet that lifts a 0.67 Å MBL–Rhodanese pair from 0.5938 (3Di alone) to 0.9688."
mermaid: true
math: true
---

We just tagged **[`pg_bio v0.30.0`](https://github.com/jonatas/pg_bio/releases/tag/v0.30.0)**, officially moving the project to **PostgreSQL 19 only**. This release comes with two stories I didn't expect to land in the same week — one from digging into our own slow loop, and one from a protein pair that refused to look related until we changed how we described its 3D neighborhood.

First, while checking why our enzyme-scoring code wasn't as fast as we claimed, I found a classic bug: the comment promised fast integer math, but the code was quietly converting every number back to floating-point before doing any real work. Fixing that — and letting Apple Silicon run it natively — jumped us to **1.54 million enzymes scored per second** on a single core (about **130× faster** than decoding inside SQL).

Second, we added a neat geometric idea from a 2025 *Bioinformatics* paper called **`3Dn`** (Zerefa et al., [`btaf458`](https://doi.org/10.1093/bioinformatics/btaf458)). Instead of describing a protein residue by its single closest neighbor, `3Dn` steps back and summarizes the whole 15 Å crowd around it. When we tested it on two salt-loving enzymes that share almost the exact same 3D shape (`0.67 Å` apart) despite very different names and only `44.7%` sequence match, our previous fingerprint barely noticed them (**`0.59`**) — while `3Dn` lit up at **`0.97`**.

<!--more-->

---

## Why `3Di` Alone Misses Some `0.67 Å` Twin Folds

Foldseek's learned **`3Di`** alphabet revolutionized structural search by compressing each residue's *nearest tertiary contact* into one of 20 discrete VQ-VAE letters. It is brilliantly fast, yet it has a known blind spot: when two remote homologs diverge in sequence identity (our pair shares just `44.7%` Smith-Waterman identity across `396/397 aa`), subtle loop tilts or side-chain packing shifts can flip a residue's single nearest contact neighbor — even while the broader **15 Å structural neighborhood** around that residue remains practically identical.

That is the exact insight behind **`3Dn`**. Instead of asking *"which single residue is my closest contact?"*, `3Dn` asks *"what does the entire 15 Å sphere of non-local secondary structure look like from my backbone frame?"*

- **Bait — `A0ABD6AX71` (*Halomarina rubra*, `396 aa`):** Annotated as an **MBL-fold metallo-hydrolase**, adapted to hypersaline marine environments (`OX=2071873`).
- **Discovery — `M0AE48` (*Natrialba chahannaoensis JCM 10990*, `397 aa`):** Annotated as a **rhodanese domain-containing protein** from an alkaline soda-lake haloarchaeon (`OX=1227492`).

Two completely different annotations across two distinct haloarchaeal genera — one linked to hydrolytic cleavage (including cyanide-detoxifying MBL scaffolds), the other to sulfur/persulfide transfer — yet their AlphaFold backbones superimpose to **`0.67 Å` RMSD** (`TM = 0.972`).

---

## Interactive 3Dmol.js Validation: Seeing `3Dn`'s 15 Å Packing Core

Both viewers below load local `.pdb` structures served directly from `/assets/models/` and synchronize camera rotation, pan, and zoom automatically via `pg_bio_sync.js`. Click any residue on one enzyme to highlight its structural twin on the opposite viewer, or toggle the `3Dn` packing modes below to inspect the exact residues PostgreSQL 19 labeled **`'G'` (*Deep Buried beta-Sandwich Core*, 88–90 non-local neighbors within `15 Å`)**.

<style>
.p30-toolbar { display: flex; flex-wrap: wrap; gap: 0.5rem; margin: 1rem 0 0.75rem 0; }
.p30-toolbar button {
  padding: 0.45rem 0.85rem; border-radius: 6px; border: 1px solid #475569;
  background: #0f172a; color: #e2e8f0; cursor: pointer; font-size: 0.88rem;
}
.p30-toolbar button[aria-pressed="true"] {
  background: #0ea5e9; color: #020617; border-color: #38bdf8; font-weight: 600;
}
.p30-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); gap: 1rem; margin-bottom: 0.75rem; }
.p30-card { border: 1px solid #334155; border-radius: 8px; overflow: hidden; background: #020617; }
.p30-card h4 { margin: 0; padding: 0.5rem 0.75rem; font-size: 0.9rem; background: #0f172a; color: #f8fafc; border-bottom: 1px solid #334155; }
.p30-viewer { width: 100%; height: 340px; position: relative; }
.p30-teach { padding: 0.85rem 1rem; border-left: 4px solid #38bdf8; background: rgba(14, 165, 233, 0.08); border-radius: 0 6px 6px 0; font-size: 0.94rem; line-height: 1.5; }
</style>

<div class="p30-toolbar" role="toolbar" aria-label="3Dn structural packing overlays">
  <button type="button" id="p30-btn-overview" aria-pressed="true">Global Fold Twin</button>
  <button type="button" id="p30-btn-core-g" aria-pressed="false">Highlight 3Dn 'G' Core (Res 145, 155–157, 259)</button>
  <button type="button" id="p30-btn-acidic" aria-pressed="false">Highlight Halophile D/E Salt Armor</button>
</div>

<div class="p30-grid">
  <div class="p30-card">
    <h4><code>A0ABD6AX71</code> — MBL Metallo-Hydrolase (<em>Halomarina rubra</em>, 396 aa)</h4>
    <div id="p30-viewer-left" class="p30-viewer"></div>
  </div>
  <div class="p30-card">
    <h4><code>M0AE48</code> — Rhodanese Chameleon (<em>Natrialba chahannaoensis</em>, 397 aa)</h4>
    <div id="p30-viewer-right" class="p30-viewer"></div>
  </div>
</div>

<div id="p30-teach" class="p30-teach">
  <strong>Global Fold Twin (0.67 Å Core RMSD, TM 0.972):</strong> Even with only 44.7% sequence identity between a marine MBL hydrolase (cyan) and a soda-lake rhodanese protein (magenta), their global backbone folds match almost atom-for-atom. On our 128-bit sketch pre-filters, <code>3Di</code> alone scores <strong>0.5938</strong>, while <code>3Dn</code> captures the conserved 15 Å packing shell at <strong>0.9688</strong> (62/64 shared bits).
</div>

<script>
(function() {
  function initP30() {
    if (!window.$3Dmol) { setTimeout(initP30, 150); return; }
    var vl = $3Dmol.createViewer(document.getElementById('p30-viewer-left'), { backgroundColor: '#020617' });
    var vr = $3Dmol.createViewer(document.getElementById('p30-viewer-right'), { backgroundColor: '#020617' });
    var coreRes = [145, 155, 156, 157, 259];
    var teach = document.getElementById('p30-teach');
    var btns = {
      overview: document.getElementById('p30-btn-overview'),
      core: document.getElementById('p30-btn-core-g'),
      acidic: document.getElementById('p30-btn-acidic')
    };

    function setPressed(key) {
      Object.keys(btns).forEach(function(k) { btns[k].setAttribute('aria-pressed', k === key ? 'true' : 'false'); });
    }

    function applyOverview() {
      setPressed('overview');
      vl.removeAllLabels(); vr.removeAllLabels();
      vl.setStyle({}, { cartoon: { color: '#22d3ee' } });
      vr.setStyle({}, { cartoon: { color: '#e879f9' } });
      vl.render(); vr.render();
      teach.innerHTML = '<strong>Global Fold Twin (0.67 Å Core RMSD, TM 0.972):</strong> Even with only 44.7% sequence identity between a marine MBL hydrolase (cyan) and a soda-lake rhodanese protein (magenta), their global backbone folds match almost atom-for-atom. On our 128-bit sketch pre-filters, <code>3Di</code> alone scores <strong>0.5938</strong>, while <code>3Dn</code> captures the conserved 15 Å packing shell at <strong>0.9688</strong> (62/64 shared bits).';
    }

    function applyCoreG() {
      setPressed('core');
      vl.removeAllLabels(); vr.removeAllLabels();
      vl.setStyle({}, { cartoon: { color: '#334155', opacity: 0.55 } });
      vr.setStyle({}, { cartoon: { color: '#334155', opacity: 0.55 } });
      vl.setStyle({ resi: coreRes }, { cartoon: { color: '#facc15' }, stick: { color: '#facc15', radius: 0.25 } });
      vr.setStyle({ resi: coreRes }, { cartoon: { color: '#facc15' }, stick: { color: '#facc15', radius: 0.25 } });
      vl.addLabel('3Dn=G (90 nbrs)', { fontSize: 12, fontColor: '#020617', backgroundColor: '#facc15' }, { resi: 156, atom: 'CA' });
      vr.addLabel('3Dn=G Core', { fontSize: 12, fontColor: '#020617', backgroundColor: '#facc15' }, { resi: 156, atom: 'CA' });
      vl.render(); vr.render();
      teach.innerHTML = '<strong>3Dn Landmark \'G\' — Deep Buried β-Sandwich Core:</strong> Residues 145, 155–157, and 259 (yellow) sit at the densest hydrophobic heart of both enzymes, surrounded by <strong>88–90 non-local residues</strong> within a 15 Å sphere (mean shell radius 11.59–11.80 Å). Because hydrophobic core burial constrains the 3D packing geometry across evolution far tighter than any single side-chain contact, <code>3Dn</code> recovers the true homology immediately.';
    }

    function applyAcidic() {
      setPressed('acidic');
      vl.removeAllLabels(); vr.removeAllLabels();
      vl.setStyle({}, { cartoon: { color: '#1e293b', opacity: 0.6 } });
      vr.setStyle({}, { cartoon: { color: '#1e293b', opacity: 0.6 } });
      vl.setStyle({ resn: ['ASP', 'GLU'] }, { cartoon: { color: '#f97316' }, stick: { color: '#fb923c', radius: 0.16 } });
      vr.setStyle({ resn: ['ASP', 'GLU'] }, { cartoon: { color: '#f97316' }, stick: { color: '#fb923c', radius: 0.16 } });
      vl.render(); vr.render();
      teach.innerHTML = '<strong>Halophilic Acidic Surface Armor (Asp/Glu, orange):</strong> Both organisms thrive in multi-molar salt. Their outer solvent-exposed shells (labeled <code>\'S\'</code> — 143 residues in <code>A0ABD6AX71</code>) are studded with negatively charged carboxylates that coordinate hydrated Na⁺/K⁺ ions, preventing salting-out precipitation without disturbing the conserved 15 Å β-sandwich core.';
    }

    Promise.all([
      fetch('/assets/models/AF-A0ABD6AX71-F1-model_v4.pdb').then(function(r) { return r.text(); }),
      fetch('/assets/models/AF-M0AE48-F1-model_v4_aligned.pdb').then(function(r) { return r.text(); })
    ]).then(function(pdbs) {
      vl.addModel(pdbs[0], 'pdb');
      vr.addModel(pdbs[1], 'pdb');
      vl.zoomTo(); vr.zoomTo();
      applyOverview();
      if (window.pgBioRegisterViewers) { window.pgBioRegisterViewers(vl, vr); }
    });

    btns.overview.addEventListener('click', applyOverview);
    btns.core.addEventListener('click', applyCoreG);
    btns.acidic.addEventListener('click', applyAcidic);
  }
  initP30();
})();
</script>

---

## The Math: SE(3)-Invariant `3Dn` & Weighted Jaccard in 1,000 Bins

For every residue $i$, `pg_bio` constructs a right-handed orthonormal Cα frame $(u_1, u_2, u_3)$ from its nearest non-degenerate backbone triple $(i-1, i, i+1)$. (Writing the SE(3)-invariance unit test immediately caught a subtle bug: termini previously fell back to world axes `[1,0,0]` / `[0,1,0]`! Shifting termini to `(0,1,2)` and `(n-3,n-2,n-1)` made every residue strictly SE(3)-equivariant.)

All non-local neighbors $j$ with $|j - i| > 5$ and $0 < \|x_j - x_i\| \le 15.0\,\text{\AA}$ are projected into **1,000 spherical bins**:

$$5\text{ radial shells} \times 5\text{ equal-solid-angle polar bands} \times 10\text{ cyclic azimuth sectors} \times 4\text{ SS states} = 1{,}000\text{ bins}$$

A row-normalized Markov spatial transition blur (`0.44` self, `0.08` radial $\pm 1$, `0.08` polar $\pm 1$, `0.12` cyclic azimuth $\pm 1 \bmod 10$) absorbs minor coordinate jitter, producing $\tilde{v}_i$. Finally, `pg_bio` assigns the discrete character $c_i \in \{\text{A}\dots\text{T}\}$ maximizing exact **weighted (generalized) Jaccard similarity** against 20 human-readable landmark prototypes stored in `bio_3dn_landmarks`:

$$J_w(\tilde{v}_i, L_k) = \frac{\sum_{b=0}^{999} \min(\tilde{v}_{i,b}, L_{k,b})}{\sum_{b=0}^{999} \max(\tilde{v}_{i,b}, L_{k,b})}$$

Each protein's `3Dn` sequence is folded into an inline zero-TOAST **`Bio3DnSketch`** (`135–139 B`, 128-bit 64-hot `POPCNT` k-mer sketch), compared via the planner-visible `<#>` operator at **`34.5M` comparisons/sec/core**.

---

## SQL-First Queries & Dual-Alphabet Results on Live `bio_demo`

Following `pg_bio`'s SQL-first design, no analytical function takes raw 80-column PDB text blobs. `bio_3dn_encode_coords` and `bio_3dn_residue_detail` take typed residue coordinate arrays, catalog tables ship via `extension_sql!` (`bio_3dn_params`, `bio_3dn_landmarks`, `bio_3dn_substitution_matrix`), and scientists get the `alpha3dn.*` DSL schema:

```sql
-- 1. Check compiled pg_bio SemVer, PostgreSQL major, and active SIMD backend
SELECT pg_bio_version(), pg_bio_pg_major(), bio_simd_i8_backend();
-- -> 0.30.0 | 19 | aarch64_neon_sdot

-- 2. Compare Layer 23 3Di vs orthogonal Layer 30 3Dn inside PostgreSQL 19
WITH ea AS (SELECT * FROM bio_3dn_encode_coords(res_a, xs_a, ys_a, zs_a, ss_a, 15.0, 5)),
     eb AS (SELECT * FROM bio_3dn_encode_coords(res_b, xs_b, ys_b, zs_b, ss_b, 15.0, 5))
SELECT d.sim_3di, d.sim_3dn, d.fused_score, d.alpha_agreement, d.is_twilight_homolog,
       bio_3dn_align_score(ea.seq_3dn, eb.seq_3dn, -3.0) AS sw_3dn,
       pg_column_size(ea.sketch_3dn) AS sketch_bytes
FROM ea, eb,
     LATERAL alpha3dn.dual_score(pgfp_a, ea.sketch_3dn, pgfp_b, eb.sketch_3dn) d;

-- 3. Human-readable explanation of any 3Dn symbol via the official catalog
SELECT symbol, packing_label, dominant_ss, mean_neighbors
FROM alpha3dn.explain('G');
```

| Metric | `A0ABD6AX71` (*H. rubra*) | `M0AE48` (*N. chahannaoensis*) | Pair Comparison |
| :--- | ---: | ---: | :--- |
| **Residues** | `396 aa` | `397 aa` | `44.7%` sequence ID · **`0.67 Å` RMSD** (`TM = 0.972`) |
| **Layer 23 `3Di` Sketch** | `"PGFP"` inline | `"PGFP"` inline | **`0.5938`** *(below `0.68` gate!)* |
| **Layer 30 `3Dn` Sketch** | **`139 B`** inline (`H = 0.496`) | **`139 B`** inline (`H = 0.478`) | **`0.9688`** (`62/64` shared bits!) |
| **Fused `alpha3dn.dual_score`** | — | — | **`0.7625`** (`is_twilight_homolog = true`) |
| **`3Dn` Smith-Waterman** | self: `2,376.0` | — | **`2,015.83`** (`84.8%` of self-score) |

---

## Silicon Internals: Zero-Dequant Algebraic `i8 → i32` `EnzRef` with ARMv8.2 `SDOT`

While profiling `bio_enzref_flux_rank_g128`, we spotted a classic systems bug: `pgbio_simd_enzref_contrast_g128` had a SIMD doc comment, yet lines 11302–11317 dequantized each 128-channel group into three `[f32; 128]` stack arrays before running `f32` SIMD.

With $d_{\text{react}} = s_r r - s_e e$, $d_{\text{prod}} = s_p p - s_e e$, and $c_{\text{fwd}} = s_p p - s_r r$, every inner product expands **algebraically** from just **6 integer Gram moments** $(e\cdot e,\; r\cdot r,\; p\cdot p,\; e\cdot r,\; e\cdot p,\; r\cdot p)$ computed in a single load pass inside `i32` SIMD lanes (`128 × 127 × 127 = 2,064,512 ≪ i32::MAX`, provably overflow-free):

$$\begin{aligned}
\|d_{\text{react}}\|_g^2 &= s_r^2(r\cdot r) - 2 s_e s_r (e\cdot r) + s_e^2(e\cdot e) \\
\|d_{\text{prod}}\|_g^2  &= s_p^2(p\cdot p) - 2 s_e s_p (e\cdot p) + s_e^2(e\cdot e) \\
\|c_{\text{fwd}}\|_g^2   &= s_p^2(p\cdot p) - 2 s_r s_p (r\cdot p) + s_r^2(r\cdot r) \\
\langle d_{\text{react}}, c_{\text{fwd}}\rangle_g &= s_r s_p(r\cdot p) - s_r^2(r\cdot r) - s_e s_p(e\cdot p) + s_e s_r(e\cdot r)
\end{aligned}$$

On Apple Silicon (`aarch64`), runtime `is_aarch64_feature_detected!("dotprod")` dispatches directly to ARMv8.2 **`SDOT` (`vdotq_s32`)** — 16 `i8×i8→i32` MACs per instruction — reducing across the 10 groups in `f64` for exact antisymmetry. We also eliminated the per-call 5,120-byte `Vec<f32>` heap allocation in `bio_chunk_sketch_g128` using a stack-resident `[f32; 1280]` buffer.

### PostgreSQL 19.0 Release Benchmarks (Apple Silicon `aarch64_neon_sdot`)

| Benchmark | `pg_bio v0.30.0` | Baseline | Speedup / Notes |
| :--- | ---: | ---: | :--- |
| **`bio_enzref_flux_rank_g128`** (50,000 × 1280-D) | **`32.46 ms`** (`1.54M` rows/s) | `4,211.15 ms` SQL decode / `279.23 ms` NumPy | **`129.74×`** vs decode · **`8.60×`** vs NumPy · antisymmetry err **`1.19e-7`** |
| **`bio_chunk_sketch_g128`** (20,000 encodings) | **`139.28 ms`** | `724.27 ms` (`Vec<f32>` decode) | **`5.20×`** · 0 heap allocations |
| **`bio_3dn_encode_coords`** (25 × 120-aa = 3,000 res) | **`74.89 ms`** (`40,058` res/s) | `1,826.66 ms` NumPy blur-only | **`24.39×`** · inline **`135.4 B`** `Bio3DnSketch` |
| **`Bio3DnSketch <#> Bio3DnSketch`** (200,000 pairs) | **`5.79 ms`** (`34.5M` comps/s) | — | 2-instruction 128-bit `POPCNT` |

And because `pg_bio` now ships as **PostgreSQL 19 only** with clean SemVer (`0.30.0` across `Cargo.toml`, `pgbio-py/pyproject.toml`, and `CITATION.cff`, plus `scripts/bump_version.py` and `sql/README.md`), we also removed `pg15–pg18` Cargo features and dropped unused `purr` and redundant direct `noodles-bgzf` dependencies — compiling with **zero warnings**.

---

## The Horizon: Future Research Ideas

A marine MBL hydrolase (`A0ABD6AX71`) can coordinate divalent metals in neutral brine but struggles with alkaline persulfide tailings, whereas the soda-lake rhodanese chameleon (`M0AE48`) shares its exact `0.67 Å` backbone fold and `0.9688` `3Dn` packing core under alkaline hypersaline stress — making the pair an ideal template for dual-function cyanide/sulfane bioremediation catalysts at pH 9.8.

- **Backfill `Bio3DnSketch` across the entire `bio_demo` structure atlas:** Store `139 B` inline `3Dn` sketches next to Layer 23 `3Di` `"PGFP"` headers so every orphan discovery scan fuses both orthogonal structural alphabets in 4 `POPCNT` instructions with zero GPU cost.
- **Pair `3Dn` with `EnzymeForge / MechSplit` (Dec 2026) entry-disjoint EC benchmarks:** Test whether combining `3Di + 3Dn + EnzRef SDOT` closes the generalization drop sequence-only EC predictors suffer on remote enzyme families.
- **PostgreSQL 19 `ReadStream` Elastic AIO (`io_min_workers`/`io_max_workers`):** Next up in the daily research loop — prefetching cold heap pages from our `7.6 GB` `proteins` table and Layer 28's `1.05 GB` PRISM index asynchronously ahead of `SDOT` scoring.

{% include pg_bio_promo.md %}
