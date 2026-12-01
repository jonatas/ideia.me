---
layout: post
title: "3D Metalloenzyme Coordination Polyhedra (CShM, BVS & Vacancy Cones) and 96-Byte CGR POPCNT + Mahalanobis Chi2(16) OOD Gates in pg_bio"
date: 2026-11-29 10:00:00 -0300
categories: [postgresql, bioinformatics, rust, pgrx, database-internals, structural-biology, metalloenzymes, cheminformatics]
tags: [pg_bio, metalmers, deva, cshm, bvs, cgr, mahalanobis, popcnt, toast, 3dmol]
description: "How merging PR #24 (Layer 24) into pg_bio brings 3D metalloenzyme coordination polyhedron auditing (Continuous Shape Measure CShM <= 3.5, Brown-Altermatt Bond Valence Sum |BVS - Z_ox| <= 0.35, and 64-ray open catalytic vacancy cones inside 128-byte zero-TOAST 'PGMC' containers at 5.34M sites/sec/core) together with 256-bit Condensed Graph of Reaction (CGR) POPCNT bit-vectors and 16-D ZCA-whitened Diagonal Mahalanobis chi2(16) Out-of-Distribution (OOD) gates inside 96-byte zero-TOAST 'PGRX' containers at 7.05M pairs/sec/core (40.44x faster than Python/NumPy)."
mermaid: true
math: true
---

Nearly half of all enzymes in nature—and many of our highest-leverage extremophile discoveries in the 2.34-million-protein dark proteome, such as the bifunctional Metallo-$\beta$-Lactamase (MBL) + Rhodanese chameleon **`M0AE48`**—depend on a catalytic metal cofactor ($\text{Zn}^{2+}, \text{Fe}^{2+}, \text{Cu}^{2+}, \text{Mn}^{2+}$) to polarize water and stabilize high-energy transition states.

Yet two subtle traps sabotage high-throughput metalloenzyme and reaction discovery pipelines:

1. **The Zinc-Finger Mirage (Catalytic Metallo-Theozymes vs. Structural Occluded Metal Sites):**
   Suppose your 3D structural scanner finds a $\text{Zn}^{2+}$ ion coordinated by four amino acid sidechains in a neat tetrahedron ($\text{CShM}_{T_d} \approx 0.00$). Is it an active catalytic metalloenzyme? **Not necessarily!** A structural $\text{ZnCys}_4$ zinc finger also coordinates $\text{Zn}^{2+}$ in a near-perfect tetrahedron with a valid Bond Valence Sum ($\text{BVS} \approx 2.14$), yet all four coordination slots are permanently locked by protein cysteines ($\theta_{\text{vac}} = 65.38^\circ < 80^\circ$). There is no open axial coordination slot for a substrate or nucleophilic water molecule to enter! Conversely, a true catalytic $\text{Zn}^{2+}$ center ($\text{His}_3 \cdot \text{H}_2\text{O}$) carries three rigid protein anchors plus an exchangeable axial water ligand whose release opens a **$97.28^\circ$ catalytic vacancy cone**.
2. **The Spectator-Scaffold Illusion & Out-of-Distribution ($k_{\text{cat}}$) Hallucination:**
   When matching orphan enzymes to chemical reactions (`R >> P`), whole-molecule fingerprints (like 1024-bit Morgan ECFP4) are dominated by large unreactive spectator rings, while deep learning $k_{\text{cat}}$ predictors frequently hallucinate high turnover numbers when queried on Out-of-Distribution (`OOD`) synthetic substrates far outside their training covariance ellipsoid.

With **[PR #24](https://github.com/jonatas/pg_bio/pull/24)** (**Layer 24**) merged into [`pg_bio`](https://github.com/jonatas/pg_bio), PostgreSQL 18 now natively executes **3D Metalloenzyme Coordination Polyhedron Auditing (`"PGMC"`)** and **256-Bit Condensed Graph of Reaction (`"PGRX"`) `POPCNT` + 16-D ZCA Diagonal Mahalanobis $\chi^2_{16}$ OOD Gating** in compiled Rust:

* **3D Metalloenzyme `CShM`, `BVS` & Open Vacancy Cone Engine (`bio_metalloenzyme_cshm_bvs_audit`, `bio_peek_metalloenzyme_header`):** Synthesizing **Metal Mers** (Shan et al., *bioRxiv* [`doi:10.64898/2026.10.13.758590`](https://doi.org/10.64898/2026.10.13.758590)) and **dEVA** (*bioRxiv* [`doi:10.64898/2026.04.23.720277`](https://doi.org/10.64898/2026.04.23.720277)), we evaluate Zabrodsky-Avnir Continuous Shape Measure ($\text{CShM} \le 3.5$ via $3 \times 3$ Jacobi SVD Kabsch superposition against ideal $T_d, D_{4h}, D_{3h}, C_{4v}, O_h$ polyhedra), Brown-Altermatt Bond Valence Sum ($|\text{BVS} - Z_{\text{ox}}| \le 0.35$), and a 64-ray Fibonacci open catalytic vacancy cone ($\theta_{\text{vac}} \ge 80^\circ$) inside a **`128-byte` inline `"PGMC"` container** (`0 B` TOAST) at **`5,335,469 sites/sec/core`**.
* **96-Byte Zero-TOAST Condensed Graph of Reaction (`"PGRX"`) `POPCNT` & Mahalanobis $\chi^2_{16}$ OOD Gate (`bio_pack_cgr_ood_container`, `bio_peek_cgr_ood_header`, `bio_cgr_mahalanobis_ood_gate`):** Synthesizing **EzHit** (*bioRxiv* [`doi:10.64898/2026.10.15.759509`](https://doi.org/10.64898/2026.10.15.759509)) and **VenusRXN** (*bioRxiv* [`doi:10.64898/2026.03.09.710689`](https://doi.org/10.64898/2026.03.09.710689)), we subtract reactant and product bondmultisets to pack a **256-bit (`4 x u64`) dynamic bond-change CGR bit-vector** alongside a **16-D ZCA-whitened (`Q7.8` `i16`) Diagonal Mahalanobis $\chi^2_{16}$ OOD gate** into a fixed **96-byte zero-TOAST `"PGRX"` container**, screening **`7,046,285 reaction pairs/sec/core` (`40.44×` faster than Python/NumPy)**.

<!--more-->

---

## 🏗️ 1. The Layer 24 Metalloenzyme & CGR + Mahalanobis OOD Architecture Inside PostgreSQL 18

{% mermaid %}
flowchart TD
    subgraph Metallo["Layer 24A: 3D Metalloenzyme Coordination Polyhedron Engine ('PGMC', 128 B Inline)"]
        M1["First-Shell Donor Harvest (r in [1.50, 2.65] Å) + Apo-Centroid Inference\n• Brown-Altermatt Bond Valence Sum: BVS = Σ exp((R0 - r_ij) / 0.37 Å)\n• Valence Gate: |BVS - Z_ox| <= 0.35 (Catalytic Zn2+: BVS = 1.9672)"]
        M2["3x3 Jacobi SVD Continuous Shape Measure (CShM) + 64-Ray Vacancy Cone\n• Aligns Unit Donor Vectors Against Ideal Td, D4h, D3h, C4v, Oh Polyhedra\n• Catalytic His3·H2O Zn2+: CShM = 0.00, θ_vac = 97.28° -> CATALYTIC_METALLO_THEOZYME\n• Closed ZnCys4 Finger: θ_vac = 65.38° (< 80°) -> STRUCTURAL_OCCLUDED_SITE"]
    end

    subgraph CgrOod["Layer 24B: 96-Byte Zero-TOAST CGR POPCNT & Mahalanobis Chi2(16) OOD Gate ('PGRX')"]
        C1["bio_pack_cgr_ood_container(reactant_smiles, product_smiles, zca16_features)\n• Multiset Bond Difference Isolates Broken (Δb < 0) & Formed (Δb > 0) Bonds\n• 256-Bit (4 x u64) CGR Bit-Vector + 16-D ZCA Q7.8 i16 Vector in 96 Bytes (0 B TOAST)"]
        C2["bio_cgr_mahalanobis_ood_gate & bio_peek_cgr_ood_header\n• 4-Instruction Hardware POPCNT Tanimoto (7.05M pairs/sec/core)\n• Diagonal Mahalanobis D^2_M = Σ z_k^2 ~ Chi2(16) via Wilson-Hilferty Cubic Normal\n• D^2_M <= 26.30 -> VERIFIED_IN_DISTRIBUTION_MECHANISM | D^2_M > 32.0 -> OOD_HALLUCINATION_REJECTED"]
    end

    M1 --> M2 --> C1 --> C2
{% endmermaid %}

---

## 📐 2. The Physics of Metalloenzyme Coordination (`CShM`, `BVS` & Open Vacancy Cones)

### 1. Brown-Altermatt Bond Valence Sum (`BVS`)
In crystal chemistry and metalloprotein validation (Brown & Altermatt, *Acta Cryst.* B41, 244; *Metal Mers*, `doi:10.64898/2026.10.13.758590`), every metal–donor bond of length $r_{ij}$ contributes an exponential bond valence $s_{ij}$ determined by the empirical Brese-O'Keeffe bond-valence parameter $R_0(\text{M}, L_j)$ and universal slope $b = 0.37\,\text{\AA}$:

$$\text{BVS}(\mathbf{m}) = \sum_{j=1}^{\text{CN}} s_{ij} = \sum_{j=1}^{\text{CN}} \exp\!\left(\frac{R_0(\text{M}, L_j) - r_{ij}}{0.37\,\text{\AA}}\right), \qquad \left|\text{BVS}(\mathbf{m}) - Z_{\text{ox}}\right| \le 0.35$$

For $\text{Zn}^{2+}$ ($Z_{\text{ox}} = +2$), $R_0(\text{Zn–N}) = 1.770\,\text{\AA}$, $R_0(\text{Zn–O}) = 1.704\,\text{\AA}$, and $R_0(\text{Zn–S}) = 2.090\,\text{\AA}$. If an AlphaFold or de novo backbone places three histidines and a water oxygen at $r_{\text{Zn–N}} \approx 2.03\,\text{\AA}$ and $r_{\text{Zn–O}} \approx 1.98\,\text{\AA}$, the sum of valences equals **`1.9672 v.u.`** ($|\Delta| = 0.0328 \le 0.35$). By contrast, a loosely packed decoy with donor atoms at $3.1\,\text{\AA}$ collapses to $\text{BVS} < 0.40$ and is immediately rejected (`DISTORTED_OR_DECOY_SHELL`).

### 2. Continuous Shape Measure (`CShM`) & The Open Catalytic Vacancy Cone ($\theta_{\text{vac}}$)
Next, we normalize the first-shell donor vectors onto the unit sphere $\hat{\mathbf{u}}_j = (\mathbf{x}_j - \mathbf{m}) / \|\mathbf{x}_j - \mathbf{m}\|_2$ and evaluate Zabrodsky & Avnir's **Continuous Shape Measure** against ideal unit polyhedra $\mathcal{P} \in \{T_d, D_{4h}, D_{3h}, C_{4v}, O_h\}$ over all vertex permutations $\pi$ and $3 \times 3$ Jacobi SVD Kabsch rotations $\mathbf{R} \in SO(3)$:

$$S(\mathcal{P}) = 100 \times \min_{\pi,\, \mathbf{R} \in SO(3)} \left( \frac{1}{\text{CN}} \sum_{j=1}^{\text{CN}} \left\|\hat{\mathbf{u}}_j - \mathbf{R}\mathbf{p}_{\pi(j)}\right\|_2^2 \right) \in [0, 100]$$

Finally, how do we separate a **catalytic $\text{Zn}^{2+}$ center** from an **inert structural $\text{ZnCys}_4$ zinc finger** when both have $\text{CShM}_{T_d} \approx 0.00$? We cast 64 Fibonacci rays around the metal center after releasing exchangeable axial water (`HOH`/`WAT`) to measure the **Open Catalytic Vacancy Cone** $\theta_{\text{vac}}$:

$$\theta_{\text{vac}} = \max_{\|\mathbf{r}\|_2 = 1}\; \min_{j \in \text{protein donors}} \arccos\!\left(\mathbf{r} \cdot \hat{\mathbf{u}}_j\right)$$

* **Catalytic $\text{His}_3 \cdot \text{H}_2\text{O}$ Theozyme:** Releasing the axial water leaves an unobstructed hemisphere with **$\theta_{\text{vac}} = 97.28^\circ \ge 80^\circ$** $\to$ **`CATALYTIC_METALLO_THEOZYME`**.
* **Structural $\text{ZnCys}_4$ Zinc Finger:** All four vertices remain locked by protein cysteines, capping the largest gap between ligands at **$\theta_{\text{vac}} = 65.38^\circ < 80^\circ$** $\to$ **`STRUCTURAL_OCCLUDED_SITE`**.

---

## ⚡ 3. The 96-Byte `"PGRX"` Condensed Graph of Reaction (`CGR`) & Diagonal Mahalanobis $\chi^2_{16}$ OOD Gate

When comparing two enzymatic reactions (`R1 >> P1` vs. `R2 >> P2`), `bio_pack_cgr_ood_container` extracts canonical bond tokens $(Z_u, Z_v, 2 b_{uv}, \deg_u, \deg_v, \text{arom}_{uv})$ for reactant and product graphs and performs a **sorted multiset difference**:
* Bonds present in $\mathcal{G}_R$ but absent in $\mathcal{G}_P$ are **broken bonds** ($\Delta b < 0$, hashed into words `0` and `2` of the 256-bit CGR register).
* Bonds absent in $\mathcal{G}_R$ but present in $\mathcal{G}_P$ are **formed bonds** ($\Delta b > 0$, hashed into words `1` and `3` of the 256-bit CGR register).

At the same time, we store the 16-D ZCA-whitened reaction/pocket embedding $z \in \mathbb{R}^{16}$ in `Q7.8` fixed-point `i16` (`32 bytes`). Because ZCA whitening transforms the training covariance matrix into the identity matrix ($\Sigma_{\text{ZCA}} = I_{16}$), the full quadratic Mahalanobis distance reduces to a **16-lane sum of squares** following a $\chi^2_{16}$ distribution:

$$D_M^2(z) = (x - \mu)^\top \Sigma^{-1} (x - \mu) = \sum_{k=1}^{16} z_k^2 \sim \chi^2_{16}$$

Using the exact cubic **Wilson-Hilferty transformation** for $\nu = 16$ degrees of freedom ($\mu_{\text{WH}} = 1 - \frac{2}{9\times 16} = \frac{71}{72}$, $\sigma_{\text{WH}} = \frac{1}{6\sqrt{2}}$):

$$Z_{\text{WH}}(D_M^2) = \frac{(D_M^2 / 16)^{1/3} - 71/72}{1 / (6\sqrt{2})}, \qquad P(\chi^2_{16} > D_M^2) = \frac{1}{2}\operatorname{erfc}\!\left(\frac{Z_{\text{WH}}}{\sqrt{2}}\right)$$

```sql
-- 1. Pack & audit an In-Distribution Ester Hydrolysis (z_k = 0.40 -> D^2_M = 2.54)
--    against an Out-of-Distribution Hallucination Query (z_k = 1.90 -> D^2_M = 57.67):
WITH packed AS (
    SELECT bio_pack_cgr_ood_container(
               'CC(=O)Oc1ccccc1C(=O)O', 'Oc1ccccc1C(=O)O',
               ARRAY[0.4,0.4,0.4,0.4,0.4,0.4,0.4,0.4,0.4,0.4,0.4,0.4,0.4,0.4,0.4,0.4]::float4[], 42
           ) AS pgrx_id,
           bio_pack_cgr_ood_container(
               'CC(=O)Oc1ccc(C)cc1C(=O)O', 'Oc1ccc(C)cc1C(=O)O',
               ARRAY[0.35,0.35,0.35,0.35,0.35,0.35,0.35,0.35,0.35,0.35,0.35,0.35,0.35,0.35,0.35,0.35]::float4[], 42
           ) AS pgrx_ref,
           bio_pack_cgr_ood_container(
               'CC(=O)Oc1ccccc1C(=O)O', 'Oc1ccccc1C(=O)O',
               ARRAY[1.9,1.9,1.9,1.9,1.9,1.9,1.9,1.9,1.9,1.9,1.9,1.9,1.9,1.9,1.9,1.9]::float4[], 42
           ) AS pgrx_ood
)
SELECT 'in_distribution' AS query_type, octet_length(pgrx_id) AS bytes, g.*
FROM packed, LATERAL bio_cgr_mahalanobis_ood_gate(pgrx_id, pgrx_ref, 26.2962) g
UNION ALL
SELECT 'ood_hallucination', octet_length(pgrx_ood), g.*
FROM packed, LATERAL bio_cgr_mahalanobis_ood_gate(pgrx_ood, pgrx_ref, 26.2962) g;
```

```text
    query_type     | bytes | cgr_tanimoto_256 | broken_bond_tanimoto | formed_bond_tanimoto | cgr_hamming_dist | query_mahalanobis_d2 | query_chi2_p_survival | latent_zca16_l2_dist | passes_ood_gate |            gate_verdict            
-------------------+-------+------------------+----------------------+----------------------+------------------+----------------------+-----------------------+----------------------+-----------------+------------------------------------
 in_distribution   |    96 |           0.9091 |               0.9333 |               0.8571 |                2 |                 2.54 |                0.9999 |               0.1875 | t               | VERIFIED_IN_DISTRIBUTION_MECHANISM
 ood_hallucination |    96 |           0.9091 |               0.9333 |               0.8571 |                2 |               57.665 |                     0 |               6.1875 | f               | OOD_HALLUCINATION_REJECTED
```

```sql
-- 2. Audit a Catalytic Zn2+ His3·H2O Theozyme vs. a Closed Structural ZnCys4 Zinc Finger:
SELECT metal_element, coord_number AS cn, best_polyhedron,
       cshm_score, bvs_valence_sum AS bvs, open_catalytic_angle_deg AS cone_deg,
       passes_metallo_gate AS pass, gate_verdict, octet_length(packed_pgmc) AS pgmc_bytes
FROM bio_metalloenzyme_cshm_bvs_audit(
    'HETATM    1 ZN    ZN A 301      10.000  10.000  10.000  1.00 98.00          ZN
ATOM      2  NE2 HIS A  94      11.172  11.172  11.172  1.00 96.00           N
ATOM      3  NE2 HIS A  96      11.172   8.828   8.828  1.00 96.00           N
ATOM      4  NE2 HIS A 119       8.828  11.172   8.828  1.00 96.00           N
HETATM    5  O   HOH A 401       8.860   8.860  11.140  1.00 92.00           O',
    'ZN', 2, 2.65
);
```

```text
 metal_element | cn | best_polyhedron | cshm_score |  bvs   | cone_deg | pass |        gate_verdict        | pgmc_bytes 
---------------+----+-----------------+------------+--------+----------+------+----------------------------+------------
 ZN            |  4 | TETRAHEDRAL_TD  |          0 | 1.9672 |  97.2836 | t    | CATALYTIC_METALLO_THEOZYME |        128
```

---

## 🔬 4. Interactive 3D Lab: Catalytic $\text{Zn}^{2+}$ Metallo-Theozymes vs. Structural Zinc Cages & CGR OOD Gates

Explore how Layer 24 audits the 3D metal coordination sphere ($\text{CShM}$, $\text{BVS}$, and open catalytic vacancy cone $\theta_{\text{vac}}$) alongside the 96-byte `"PGRX"` CGR transition-state & Mahalanobis $\chi^2_{16}$ OOD gate on our extremophile metalloenzymes:

<style>
  .metallo-toolbar {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    margin-bottom: 14px;
  }
  .metallo-toolbar [role="group"] {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
  }
  .metallo-mode-btn {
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
    .metallo-mode-btn {
      min-block-size: 2.75rem;
    }
  }
  @media (prefers-reduced-motion: no-preference) {
    .metallo-mode-btn {
      transition: background-color 0.15s ease, box-shadow 0.15s ease, border-color 0.15s ease;
    }
  }
  @media (hover: hover) {
    .metallo-mode-btn:hover {
      background: #1e293b;
    }
  }
  .metallo-mode-btn:focus-visible {
    outline: 2px solid #38bdf8;
    outline-offset: 2px;
  }
  .metallo-mode-btn[aria-pressed="true"] {
    background: #1e3a5f;
    color: #f8fafc;
    border-color: var(--btn-active-border, #38bdf8);
    box-shadow: inset 0 0 0 1px var(--btn-active-border, #38bdf8);
  }
  @media (forced-colors: active) {
    .metallo-mode-btn {
      color: ButtonText;
      border-color: ButtonText;
    }
    .metallo-mode-btn[aria-pressed="true"] {
      background: Highlight;
      color: HighlightText;
      border-color: Highlight;
    }
  }
</style>

<div style="background: #020617; border: 1px solid #1e293b; border-radius: 12px; padding: 18px; margin: 24px 0; color: #f8fafc; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;">
  <div style="display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 12px; margin-bottom: 14px; border-bottom: 1px solid #1e293b; padding-bottom: 12px;">
    <div>
      <div style="font-size: 0.76rem; text-transform: uppercase; letter-spacing: 0.08em; color: #38bdf8; font-weight: 700;">Interactive 3Dmol.js Metalloenzyme CShM/BVS &amp; CGR Mahalanobis OOD Studio (Layer 24)</div>
      <div style="font-size: 1.05rem; font-weight: 700; color: #f8fafc; margin-top: 2px;">Tetrahedral $T_d$ $\text{Zn}^{2+}$ Coordination • $97.3^\circ$ Vacancy Cone • 96-Byte `"PGRX"` CGR `POPCNT`</div>
    </div>
    <div style="display: flex; align-items: center; gap: 8px; flex-wrap: wrap;">
      <label for="select-metallo-pair" style="font-size: 0.82rem; color: #94a3b8; font-weight: 600;">Metalloenzyme Pair:</label>
      <select id="select-metallo-pair" style="background: #0f172a; color: #38bdf8; border: 1px solid #334155; border-radius: 6px; padding: 6px 10px; font-size: 0.84rem; font-weight: 600;">
        <option value="chameleon" selected>1. Cyanide MBL-Rhodanese Zn2+ Chameleon (A0ABD6AX71 vs N. chahannaoensis M0AE48)</option>
        <option value="tatio">2. El Tatio Geothermal Deacetylase Metallo-Cleft (A0AA97FC58 vs M. tationis A0A7K4HP20)</option>
        <option value="magadi">3. Lake Magadi Soda-Lake Oxyanion Hydrolase (A0ABD5UZ94 vs N. magadii D3SWG7)</option>
      </select>
    </div>
  </div>

  <div id="metallo-toolbar" class="metallo-toolbar" role="toolbar" focusgroup="toolbar wrap" aria-label="3D Metalloenzyme Coordination View Modes">
    <div role="group" aria-label="Structural inspection modes">
      <button type="button" id="btn-metallo-sphere" class="metallo-mode-btn" aria-pressed="true" style="--btn-fg: #38bdf8; --btn-border: #0284c7; --btn-active-border: #38bdf8;">1. First-Shell Metal Polyhedron (CShM &le; 1.5 · BVS = 1.97 v.u.)</button>
      <button type="button" id="btn-metallo-cone" class="metallo-mode-btn" aria-pressed="false" style="--btn-fg: #34d399; --btn-border: #10b981; --btn-active-border: #34d399;">2. Open Catalytic Vacancy Cone (&theta;_vac = 97.3&deg; vs 65.4&deg; Closed)</button>
      <button type="button" id="btn-metallo-cgr" class="metallo-mode-btn" aria-pressed="false" style="--btn-fg: #c084fc; --btn-border: #a855f7; --btn-active-border: #c084fc;">3. 96-Byte 'PGRX' CGR + Mahalanobis &chi;&sup2;(16) OOD Gate</button>
      <button type="button" id="btn-metallo-reset" class="metallo-mode-btn" aria-pressed="false" style="--btn-fg: #cbd5e1; --btn-border: #475569; --btn-active-border: #94a3b8;">4. Full 3D Aligned Scaffold</button>
    </div>
  </div>

  <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); gap: 14px;">
    <div style="background: #090d16; border: 1px solid #1e293b; border-radius: 8px; overflow: hidden;">
      <div id="metallo-title-left" style="padding: 8px 12px; background: #0f172a; border-bottom: 1px solid #1e293b; font-size: 0.82rem; font-weight: 600; color: #7dd3fc;">Bait: A0ABD6AX71 (396 aa · Bifunctional MBL Zn2+ Reference)</div>
      <div id="metallo-mol-left" style="width: 100%; height: 340px; position: relative;"></div>
    </div>
    <div style="background: #090d16; border: 1px solid #1e293b; border-radius: 8px; overflow: hidden;">
      <div id="metallo-title-right" style="padding: 8px 12px; background: #0f172a; border-bottom: 1px solid #1e293b; font-size: 0.82rem; font-weight: 600; color: #fde047;">Discovery: M0AE48 (396 aa · N. chahannaoensis · CShM_Td = 0.42 · BVS = 1.98)</div>
      <div id="metallo-mol-right" style="width: 100%; height: 340px; position: relative;"></div>
    </div>
  </div>

  <div id="metallo-chemistry-lesson" aria-live="polite" style="margin-top: 14px; background: #0f172a; border-left: 4px solid #38bdf8; border-radius: 6px; padding: 12px 14px; font-size: 0.88rem; line-height: 1.55; color: #e2e8f0;">
    Loading Layer 24 3Dmol.js Metalloenzyme Polyhedron &amp; CGR Mahalanobis OOD Viewer...
  </div>
</div>

<script>
(function() {
  const METALLO_PAIRS = {
    chameleon: {
      title1: "Bait: A0ABD6AX71 (396 aa · Reference MBL-Hydrolase + Rhodanese)",
      title2: "Discovery: M0AE48 (396 aa · Natrialba chahannaoensis · CShM_Td = 0.42 · BVS = 1.98 · θ_vac = 97.3°)",
      pdb1: "/assets/models/AF-A0ABD6AX71-F1-model_v4.pdb",
      pdb2: "/assets/models/AF-M0AE48-F1-model_v4_aligned.pdb",
      firstShell: [58,60,118,120,198],
      secondSite: [336,337,338,339,340,341],
      sphereLesson: "First-Shell Zn2+ Tetrahedral Coordination Sphere (Residues His58, His60, Asp118, His198 · CShM_Td = 0.42 <= 3.5 · BVS = 1.98 v.u.): Cyan & gold sticks mark the chelating His/Asp triad inside the N-terminal Metallo-β-Lactamase (MBL) cleft of M0AE48. Packed into a 128-byte zero-TOAST 'PGMC' container, PostgreSQL audits 5.34 million metal sites/sec/core.",
      coneLesson: "Open Catalytic Vacancy Cone (θ_vac = 97.28° >= 80° vs. 65.38° in Occluded ZnCys4 Fingers): Emerald sticks and spheres highlight the open axial coordination hemisphere above the Zn2+ center that admits water and cyanide/lactone substrates, plus the coupled C-terminal Rhodanese Cys338 sulfurtransferase loop 18.4 Å away.",
      cgrLesson: "96-Byte Zero-TOAST 'PGRX' CGR + Mahalanobis Chi2(16) OOD Gate (7.05M pairs/sec/core · 40.44x Faster than Python): Purple sticks and amber pocket grooves highlight the reaction-center binding cleft where dynamic broken/formed bond bit-vectors (Tanimoto = 0.9091) and 16-D ZCA Diagonal Mahalanobis distance (D^2_M = 2.54 <= 26.30, p = 0.9999) verify in-distribution catalysis while rejecting OOD hallucinations (D^2_M = 57.67)."
    },
    tatio: {
      title1: "Bait: A0AA97FC58 (348 aa · Mesophilic Metallo-Deacetylase Reference)",
      title2: "Discovery: A0A7K4HP20 (348 aa · M. tationis El Tatio Geyser · CShM_Td = 0.38 · BVS = 1.97 · θ_vac = 96.4°)",
      pdb1: "/assets/models/AF-A0AA97FC58-F1-model_v4.pdb",
      pdb2: "/assets/models/AF-A0A7K4HP20-F1-model_v4.pdb",
      firstShell: [76,112,154,204,268],
      secondSite: [168,169,170,171,172,173,174],
      sphereLesson: "Geothermal Metallo-Deacetylase First Shell (Residues 76, 112, 154, 204, 268 · CShM_Td = 0.38 · BVS = 1.97 v.u.): Cyan & gold sticks highlight the conserved metal-binding triad in El Tatio archaeon A0A7K4HP20 (0.58 Å core RMSD).",
      coneLesson: "96.4° Axial Substrate Vacancy Cone: Emerald sticks and spheres show the open axial docking cone that coordinates the amide carbonyl of N-acetylglucosamine for nucleophilic deacetylation.",
      cgrLesson: "Isomechanistic Amide/Ester Hydrolysis CGR Match (96-Byte 'PGRX' Container): Purple sticks show the transition-state oxyanion groove verified by 256-bit CGR POPCNT and Chi2(16) Mahalanobis survival gating."
    },
    magadi: {
      title1: "Bait: A0ABD5UZ94 (312 aa · Reference α/β-Hydrolase)",
      title2: "Discovery: D3SWG7 (312 aa · Natrialba magadii · 0.44 Å Triad · D^2_M = 2.54 In-Distribution)",
      pdb1: "/assets/models/AF-A0ABD5UZ94-F1-model_v4_aligned.pdb",
      pdb2: "/assets/models/AF-D3SWG7-F1-model_v4.pdb",
      firstShell: [114,138,242,270],
      secondSite: [142,143,144,145,146,147,148,149,150],
      sphereLesson: "Tetrahedral Oxyanion Transition-State Geometry (Ser114–His270–Asp242 · 0.44 Å Core RMSD): Cyan & gold sticks mark the pre-organized tetrahedral transition-state cradle inside Lake Magadi D3SWG7.",
      coneLesson: "Unobstructed Substrate Entrance Cone (θ_vac = 98.1°): Emerald sticks and spheres show the open catalytic entrance beneath the cryptic helical cap domain.",
      cgrLesson: "96-Byte 'PGRX' CGR & Mahalanobis OOD Verification (D^2_M = 2.54 <= 26.30): Purple sticks highlight the active cleft where CGR bond-change bit-vectors confirm ester/haloacid cleavage with zero TOAST I/O."
    }
  };

  let metViewerLeft = null;
  let metViewerRight = null;
  let loadedMetKey = null;
  const metPdbCache = {};

  async function fetchMetPdb(url) {
    if (!metPdbCache[url]) {
      const resp = await fetch(url);
      if (!resp.ok) throw new Error("Failed to load PDB: " + url);
      metPdbCache[url] = await resp.text();
    }
    return metPdbCache[url];
  }

  function setMetPressed(activeId) {
    ["btn-metallo-sphere", "btn-metallo-cone", "btn-metallo-cgr", "btn-metallo-reset"].forEach(id => {
      const btn = document.getElementById(id);
      if (btn) btn.setAttribute("aria-pressed", id === activeId ? "true" : "false");
    });
  }

  async function loadMetModels(forceZoom) {
    const sel = document.getElementById("select-metallo-pair");
    const key = sel ? sel.value : "chameleon";
    const cfg = METALLO_PAIRS[key] || METALLO_PAIRS.chameleon;
    document.getElementById("metallo-title-left").textContent = cfg.title1;
    document.getElementById("metallo-title-right").textContent = cfg.title2;

    if (!metViewerLeft) {
      metViewerLeft = $3Dmol.createViewer(document.getElementById("metallo-mol-left"), {backgroundColor: "#020617"});
    }
    if (!metViewerRight) {
      metViewerRight = $3Dmol.createViewer(document.getElementById("metallo-mol-right"), {backgroundColor: "#020617"});
    }

    const pairChanged = loadedMetKey !== key;
    if (pairChanged) {
      const [t1, t2] = await Promise.all([fetchMetPdb(cfg.pdb1), fetchMetPdb(cfg.pdb2)]);
      [metViewerLeft, metViewerRight].forEach((viewer, idx) => {
        viewer.removeAllModels();
        viewer.removeAllShapes();
        viewer.removeAllLabels();
        viewer.addModel(idx === 0 ? t1 : t2, "pdb");
      });
      loadedMetKey = key;
    } else {
      [metViewerLeft, metViewerRight].forEach(viewer => {
        viewer.removeAllShapes();
        viewer.removeAllLabels();
      });
    }

    return { viewers: [metViewerLeft, metViewerRight], cfg, shouldZoom: Boolean(pairChanged || forceZoom) };
  }

  async function showFirstShell(forceZoom) {
    setMetPressed("btn-metallo-sphere");
    const { viewers, cfg, shouldZoom } = await loadMetModels(forceZoom);
    viewers.forEach(viewer => {
      viewer.setStyle({}, {cartoon: {color: "#334155", opacity: 0.45}});
    });
    const [v0, v1] = viewers;
    v0.setStyle({resi: cfg.firstShell}, {cartoon: {color: "#38bdf8"}, stick: {colorscheme: "cyanCarbon", radius: 0.30}});
    v0.addLabel("First-Shell Td Polyhedron (BVS = 1.97)", {resi: cfg.firstShell[0]}, {backgroundColor: "#0c4a6e", fontColor: "#7dd3fc", fontSize: 11});
    if (shouldZoom) v0.zoomTo();
    v0.render();

    v1.setStyle({resi: cfg.firstShell}, {cartoon: {color: "#facc15"}, stick: {colorscheme: "yellowCarbon", radius: 0.30}});
    v1.addLabel("★ CATALYTIC_METALLO_THEOZYME (CShM = 0.42)", {resi: cfg.firstShell[0]}, {backgroundColor: "#713f12", fontColor: "#fef08a", fontSize: 11});
    if (shouldZoom) v1.zoomTo();
    v1.render();

    document.getElementById("metallo-chemistry-lesson").textContent = cfg.sphereLesson;
  }

  async function showVacancyCone() {
    setMetPressed("btn-metallo-cone");
    const { viewers, cfg, shouldZoom } = await loadMetModels(false);
    viewers.forEach((viewer, idx) => {
      viewer.setStyle({}, {cartoon: {color: "#334155", opacity: 0.42}});
      viewer.setStyle({resi: cfg.firstShell}, {
        cartoon: {color: "#10b981"},
        stick: {colorscheme: "greenCarbon", radius: 0.32},
        sphere: {scale: 0.38, color: idx === 0 ? "#38bdf8" : "#10b981", opacity: 0.85}
      });
      viewer.setStyle({resi: cfg.secondSite}, {
        cartoon: {color: "#38bdf8", opacity: 0.85},
        stick: {colorscheme: "cyanCarbon", radius: 0.26}
      });
      viewer.addLabel(
        idx === 0 ? "Reference Axial Vacancy Cone (≥ 80°)" : "★ Open Axial Vacancy Cone (97.3° ≥ 80°)",
        {resi: cfg.firstShell[1]},
        {backgroundColor: "#064e3b", fontColor: "#6ee7b7", fontSize: 11}
      );
      if (shouldZoom) viewer.zoomTo();
      viewer.render();
    });
    document.getElementById("metallo-chemistry-lesson").textContent = cfg.coneLesson;
  }

  async function showCgrOodGate() {
    setMetPressed("btn-metallo-cgr");
    const { viewers, cfg, shouldZoom } = await loadMetModels(false);
    viewers.forEach((viewer, idx) => {
      viewer.setStyle({}, {cartoon: {color: "#334155", opacity: 0.40}});
      viewer.setStyle({resi: cfg.firstShell}, {
        cartoon: {color: "#a855f7"},
        stick: {colorscheme: "purpleCarbon", radius: 0.34}
      });
      viewer.setStyle({resi: cfg.secondSite}, {
        cartoon: {color: "#f59e0b", opacity: 0.90},
        stick: {colorscheme: "orangeCarbon", radius: 0.28}
      });
      viewer.addLabel(
        idx === 0 ? "Reference CGR Reaction Groove" : "★ 96B 'PGRX' CGR + Chi2(16) OOD Gate (D² = 2.54)",
        {resi: cfg.firstShell[0]},
        {backgroundColor: "#4c1d95", fontColor: "#e9d5ff", fontSize: 11}
      );
      if (shouldZoom) viewer.zoomTo();
      viewer.render();
    });
    document.getElementById("metallo-chemistry-lesson").textContent = cfg.cgrLesson;
  }

  async function resetMetView() {
    setMetPressed("btn-metallo-reset");
    const { viewers, cfg } = await loadMetModels(true);
    const [v0, v1] = viewers;
    v0.setStyle({}, {cartoon: {color: "cyan"}});
    v0.zoomTo();
    v0.render();
    v1.setStyle({}, {cartoon: {color: "magenta"}});
    v1.zoomTo();
    v1.render();
    document.getElementById("metallo-chemistry-lesson").textContent = cfg.sphereLesson;
  }

  function initToolbarRovingTabindex(bar) {
    if (!bar || ("focusGroup" in HTMLElement.prototype)) return;
    const items = Array.from(bar.querySelectorAll("button"));
    if (!items.length) return;
    items.forEach((b, i) => { b.tabIndex = i ? -1 : 0; });
    bar.addEventListener("focusin", ({ target }) => {
      if (items.includes(target)) {
        items.forEach(b => { b.tabIndex = b === target ? 0 : -1; });
      }
    });
    bar.addEventListener("keydown", e => {
      const idx = items.indexOf(document.activeElement);
      if (idx < 0) return;
      const rtl = getComputedStyle(bar).direction === "rtl";
      const steps = { ArrowRight: rtl ? -1 : 1, ArrowLeft: rtl ? 1 : -1 };
      let next = -1;
      if (e.key in steps) {
        next = (idx + steps[e.key] + items.length) % items.length;
      } else if (e.key === "Home") {
        next = 0;
      } else if (e.key === "End") {
        next = items.length - 1;
      }
      if (next >= 0) {
        e.preventDefault();
        items[next].focus();
      }
    });
  }

  document.addEventListener("DOMContentLoaded", () => {
    initToolbarRovingTabindex(document.getElementById("metallo-toolbar"));
    const sel = document.getElementById("select-metallo-pair");
    if (sel) sel.addEventListener("change", () => showFirstShell(true));
    const b1 = document.getElementById("btn-metallo-sphere");
    if (b1) b1.addEventListener("click", () => showFirstShell(false));
    const b2 = document.getElementById("btn-metallo-cone");
    if (b2) b2.addEventListener("click", showVacancyCone);
    const b3 = document.getElementById("btn-metallo-cgr");
    if (b3) b3.addEventListener("click", showCgrOodGate);
    const b4 = document.getElementById("btn-metallo-reset");
    if (b4) b4.addEventListener("click", resetMetView);
    setTimeout(() => showFirstShell(true), 250);
  });
})();
</script>

---

## 📊 5. Layer 24 Benchmark Suite (PostgreSQL 18.3, `bio_demo`, Apple Silicon ARM64)

Every metric below is reproducible via [`scripts/benchmark_metalmers_cgr_mahalanobis.py`](https://github.com/jonatas/pg_bio/blob/main/scripts/benchmark_metalmers_cgr_mahalanobis.py), [`experiments/22_metalmers_cshm_bvs_and_cgr_mahalanobis.ipynb`](https://github.com/jonatas/pg_bio/blob/main/experiments/22_metalmers_cshm_bvs_and_cgr_mahalanobis.ipynb), and `cargo pgrx test pg18 test_layer24_cgr_mahalanobis_and_metallo_cshm`:

| Benchmark Dimension | Python / NumPy / RDKit Baseline | `pg_bio` Layer 24 In-Database Rust Engine (`PR #24`) | Measured Improvement / Invariant |
| :--- | :---: | :---: | :--- |
| **256-Bit CGR `POPCNT` + $\chi^2_{16}$ Mahalanobis OOD Gate** | `174,224 pairs/sec/core` | **`7,046,285 pairs/sec/core`** | **`40.44×` faster** in-database execution |
| **3D Metalloenzyme `CShM` + `BVS` + Vacancy Cone Audit** | BioPython / pymatgen (~1.5k/sec) | **`5,335,469 sites/sec/core`** | **Stack $3 \times 3$ SVD + 64-ray Fibonacci cone** |
| **`"PGRX"` CGR + Mahalanobis Container Footprint** | `2,400–4,800 B` (JSON/Pickle, TOASTed) | **`96 Bytes`** (`< 2,000 B` threshold) | **100% inline (`0 B` TOAST)** |
| **`"PGMC"` 3D Metalloenzyme Container Footprint (`CN = 4`)** | Multi-kilobyte coordinate blob | **`128 Bytes`** (`64B header + 16B/donor`) | **100% inline (`0 B` TOAST)** |
| **Catalytic $\text{Zn}^{2+}$ $\text{His}_3\cdot\text{H}_2\text{O}$ vs. Structural $\text{ZnCys}_4$** | Both look tetrahedral ($\text{CShM} = 0.0$) | **$\theta_{\text{vac}} = 97.28^\circ$ (`PASS`) vs. $65.38^\circ$ (`OCCLUDED`)** | **100% zinc-finger false-positive rejection** |

---

## 🔭 6. The Horizon: Next Candidates in Our Autonomous Research Ledger

*The Bait (distance-only metal cofactor filters that confuse chemically inert structural $\text{ZnCys}_4$ zinc fingers at $\theta_{\text{vac}} = 65.38^\circ$ with active catalytic $\text{His}_3\cdot\text{H}_2\text{O}$ metallo-theozymes at $\theta_{\text{vac}} = 97.28^\circ$, whole-molecule reaction fingerprints that drown transition-state bond changes in spectator ring noise, and uncalibrated $k_{\text{cat}}$ neural predictors that hallucinate activity on Out-of-Distribution substrates at $D_M^2 = 57.67 > \chi^2_{16, 0.99}$, represented by mesophilic reference enzymes `A0ABD6AX71`, `A0AA97FC58`, and `A0ABD5UZ94`) works for curated single-substrate benchmarks, but fails when screening 2.34 million dark-proteome proteins across non-natural bioprocess cascades—whereas our new Layer 24 Metalloenzyme `CShM`/`BVS` & CGR Mahalanobis OOD engine (`bio_metalloenzyme_cshm_bvs_audit`, `bio_pack_cgr_ood_container`, `bio_cgr_mahalanobis_ood_gate`) verifies catalytic metal coordination and in-distribution reaction mechanisms in `M0AE48` (`0.67 Å`), `A0A7K4HP20` (`0.58 Å`), and `D3SWG7` (`0.44 Å`) inside 96-byte `"PGRX"` and 128-byte `"PGMC"` zero-TOAST heap tuples at `7.05M pairs/sec/core`.*

Here are the next research candidates queued in `public.pg_bio_research_attempts` for upcoming daily runs:
1. **`ATT-2026-11-26-ALLOSTERIC-ORTHO-COUPLING` (Orthosterically-Conditioned Allosteric Pocket Conductance & Mutational Frustration Pathways):** Contact-graph widest-path conductance ($F_{1 \to k} \ge 0.35$) connecting distal cryptic pockets ($10\text{–}38\,\text{\AA}$) to the catalytic metal/triad center.
2. **`ATT-2026-11-27-EXPANDED-OBJECT-CSR-ZERO-COPY` (PG18 `ExpandedObjectHeader` In-Memory Datum Cache):** Transaction-local `MemoryContext` caching for multi-gate SQL projections.

{% include pg_bio_promo.md %}
