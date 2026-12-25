---
layout: post
title: "pg_bio v0.31.0: Four Simple Ideas That Let PostgreSQL Read a Dark-Proteome Protein"
date: 2026-12-24 22:15:00 -0300
categories: [bioinformatics, postgresql, rust, structural-biology, alphafold, pgvector, cheminformatics]
tags: [pg_bio, postgresql-19, readstream, ecifp, foldseek-interface, prosupport, gist, duf123, endonuclease-iii, 3dmol, halophiles]
description: "A plain-English walkthrough of pg_bio v0.31.0 using one real protein pair — a DNA repair enzyme (M0N471) and its unnamed 0.46 Å twin (A0ABD5ZR87) — to explain read-ahead prefetching, interaction fingerprints, split-interface matching, and plan-time query rewrites in PostgreSQL 19."
mermaid: true
math: true
---

We just tagged **[`pg_bio v0.31.0`](https://github.com/jonatas/pg_bio/releases/tag/v0.31.0)** for PostgreSQL 19.

Instead of handing you a changelog full of internal function names, I want to tell this release as a short story about **one real pair of proteins** from the "dark proteome" — the huge shelf of sequenced proteins whose job nobody has confirmed in the lab yet.

Meet **`M0N471`**, a known DNA-repair enzyme from a salt-loving microbe, and **`A0ABD5ZR87`**, an unnamed neighbor (`DUF123`, short for *Domain of Unknown Function*) whose 3D shape matches it down to **`0.46 Å`** — less than the width of a single hydrogen atom.

Four simple ideas in this release let PostgreSQL inspect that pair from start to finish:

1. **Read ahead** instead of fetching protein vectors off disk one at a time.
2. **Compare how atoms touch**, not just what the molecule looks like by itself.
3. **Match split contact patches**, even when the two sides are handed to you in reverse order.
4. **Parse a constant chemical formula once**, before the query scans millions of rows.

<!--more-->

---

## Meet the Pair: A DNA Repair Worker and Its Unnamed Twin

Both proteins come from archaea that thrive in intensely salty water:

- **`M0N471`** (*Halococcus thailandensis*, 137 amino acids) is **Endonuclease III** — think of it as a tiny proofreader that spots damaged letters in DNA and helps clip them out before they become mutations.
- **`A0ABD5ZR87`** (*Halosegnis marinus*, 135 amino acids) has no real name yet — just the placeholder label **`DUF123`**. Yet when we compare their AI-predicted 3D shapes, they line up almost atom-for-atom (`0.46 Å` apart), and their embedding vectors sit just `0.092` apart.

Before reading the SQL, take a second to spin both 3D models below. The viewers stay synced automatically — drag or zoom one, and the other follows. Click any button to see the exact patches we'll ask PostgreSQL to compare.

<style>
.p31-toolbar { display: flex; flex-wrap: wrap; gap: 0.5rem; margin: 1rem 0 0.75rem 0; }
.p31-toolbar button {
  padding: 0.45rem 0.85rem; border-radius: 6px; border: 1px solid #475569;
  background: #0f172a; color: #e2e8f0; cursor: pointer; font-size: 0.88rem;
}
.p31-toolbar button[aria-pressed="true"] {
  background: #10b981; color: #020617; border-color: #34d399; font-weight: 600;
}
.p31-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); gap: 1rem; margin-bottom: 0.75rem; }
.p31-card { border: 1px solid #334155; border-radius: 8px; overflow: hidden; background: #020617; }
.p31-card h4 { margin: 0; padding: 0.5rem 0.75rem; font-size: 0.9rem; background: #0f172a; color: #f8fafc; border-bottom: 1px solid #334155; }
.p31-viewer { width: 100%; height: 340px; position: relative; }
.p31-teach { padding: 0.85rem 1rem; border-left: 4px solid #34d399; background: rgba(16, 185, 129, 0.08); border-radius: 0 6px 6px 0; font-size: 0.94rem; line-height: 1.5; }
</style>

<div class="p31-toolbar" role="toolbar" aria-label="Interactive 3D views of M0N471 and A0ABD5ZR87">
  <button type="button" id="p31-btn-overview" aria-pressed="true">1. Same 3D Shape (0.46 Å)</button>
  <button type="button" id="p31-btn-interface" aria-pressed="false">2. The Split Contact Patch</button>
  <button type="button" id="p31-btn-ecifp" aria-pressed="false">3. Touching Chemistry</button>
</div>

<div class="p31-grid">
  <div class="p31-card">
    <h4><code>M0N471</code> — Endonuclease III (137 aa)</h4>
    <div id="p31-viewer-left" class="p31-viewer"></div>
  </div>
  <div class="p31-card">
    <h4><code>A0ABD5ZR87</code> — Unnamed <code>DUF123</code> Twin (135 aa)</h4>
    <div id="p31-viewer-right" class="p31-viewer"></div>
  </div>
</div>

<div id="p31-teach" class="p31-teach">
  <strong>Almost identical twins:</strong> On the left is the known DNA-repair enzyme <code>M0N471</code> (teal). On the right is the unnamed protein <code>A0ABD5ZR87</code> (amber). Even though they live in different salt-loving species, they folded into nearly the exact same shape.
</div>

<script>
(function() {
  function initP31() {
    if (!window.$3Dmol) { setTimeout(initP31, 150); return; }
    var vl = $3Dmol.createViewer(document.getElementById('p31-viewer-left'), { backgroundColor: '#020617' });
    var vr = $3Dmol.createViewer(document.getElementById('p31-viewer-right'), { backgroundColor: '#020617' });
    var segA = [2, 3, 4, 5];
    var segB = [81, 82, 83, 84, 85, 86, 132];
    var teach = document.getElementById('p31-teach');
    var btns = {
      overview: document.getElementById('p31-btn-overview'),
      intf: document.getElementById('p31-btn-interface'),
      ecifp: document.getElementById('p31-btn-ecifp')
    };

    function setPressed(key) {
      Object.keys(btns).forEach(function(k) { btns[k].setAttribute('aria-pressed', k === key ? 'true' : 'false'); });
    }

    function applyOverview() {
      setPressed('overview');
      vl.removeAllLabels(); vr.removeAllLabels();
      vl.setStyle({}, { cartoon: { color: '#2dd4bf' } });
      vr.setStyle({}, { cartoon: { color: '#fbbf24' } });
      vl.render(); vr.render();
      teach.innerHTML = '<strong>Almost identical twins:</strong> On the left is the known DNA-repair enzyme <code>M0N471</code> (teal). On the right is the unnamed protein <code>A0ABD5ZR87</code> (amber). Even though they live in different salt-loving species, they folded into nearly the exact same shape.';
    }

    function applyInterface() {
      setPressed('intf');
      vl.removeAllLabels(); vr.removeAllLabels();
      vl.setStyle({}, { cartoon: { color: '#334155', opacity: 0.45 } });
      vr.setStyle({}, { cartoon: { color: '#334155', opacity: 0.45 } });
      vl.setStyle({ resi: segA }, { cartoon: { color: '#38bdf8' }, stick: { color: '#38bdf8', radius: 0.24 } });
      vr.setStyle({ resi: segA }, { cartoon: { color: '#38bdf8' }, stick: { color: '#38bdf8', radius: 0.24 } });
      vl.setStyle({ resi: segB }, { cartoon: { color: '#f472b6' }, stick: { color: '#f472b6', radius: 0.24 } });
      vr.setStyle({ resi: segB }, { cartoon: { color: '#f472b6' }, stick: { color: '#f472b6', radius: 0.24 } });
      vl.addLabel('Side A (2–5)', { fontSize: 12, fontColor: '#020617', backgroundColor: '#38bdf8' }, { resi: 3, atom: 'CA' });
      vl.addLabel('Side B (81–86, 132)', { fontSize: 12, fontColor: '#020617', backgroundColor: '#f472b6' }, { resi: 84, atom: 'CA' });
      vr.addLabel('Jumps 46 letters to 132', { fontSize: 12, fontColor: '#020617', backgroundColor: '#f472b6' }, { resi: 132, atom: 'CA' });
      vl.render(); vr.render();
      teach.innerHTML = '<strong>Why interfaces are tricky:</strong> When a protein folds, distant parts touch in 3D. Here, amino acids <code>2–5</code> (blue) press against <code>81–86</code> and <code>132</code> (pink) — a <strong>46-letter jump</strong> in the string. That is why comparing just the raw text misses the contact patch, and why we linearize each side first.';
    }

    function applyEcifp() {
      setPressed('ecifp');
      vl.removeAllLabels(); vr.removeAllLabels();
      vl.setStyle({}, { cartoon: { color: '#1e293b', opacity: 0.55 } });
      vr.setStyle({}, { cartoon: { color: '#1e293b', opacity: 0.55 } });
      vl.setStyle({ resn: ['PHE', 'TYR', 'TRP', 'HIS'] }, { cartoon: { color: '#a78bfa' }, stick: { color: '#c4b5fd', radius: 0.22 } });
      vr.setStyle({ resn: ['PHE', 'TYR', 'TRP', 'HIS'] }, { cartoon: { color: '#a78bfa' }, stick: { color: '#c4b5fd', radius: 0.22 } });
      vl.setStyle({ resn: ['ARG', 'LYS', 'ASP', 'GLU'] }, { stick: { color: '#34d399', radius: 0.14 } });
      vr.setStyle({ resn: ['ARG', 'LYS', 'ASP', 'GLU'] }, { stick: { color: '#34d399', radius: 0.14 } });
      vl.render(); vr.render();
      teach.innerHTML = '<strong>How the atoms shake hands:</strong> Looking closely at 60 touching atom pairs (within 5 Å), <code>M0N471</code> mixes <strong>3 hydrogen bonds and 3 greasy (hydrophobic) contacts</strong>. Its ocean twin keeps <strong>2 hydrogen bonds and adds more greasy packing (7 contacts)</strong> — similar enough to clearly recognize the same pocket (<strong>0.41</strong> Tanimoto vs. <strong>0.00</strong> for an unrelated pocket).';
    }

    Promise.all([
      fetch('/assets/models/AF-M0N471-F1-model_v4.pdb').then(function(r) { return r.text(); }),
      fetch('/assets/models/AF-A0ABD5ZR87-F1-model_v4_aligned.pdb').then(function(r) { return r.text(); })
    ]).then(function(pdbs) {
      vl.addModel(pdbs[0], 'pdb');
      vr.addModel(pdbs[1], 'pdb');
      vl.zoomTo(); vr.zoomTo();
      applyOverview();
      if (window.pgBioRegisterViewers) { window.pgBioRegisterViewers(vl, vr); }
    });

    btns.overview.addEventListener('click', applyOverview);
    btns.intf.addEventListener('click', applyInterface);
    btns.ecifp.addEventListener('click', applyEcifp);
  }
  initP31();
})();
</script>

---

## 1. Reading Ahead Instead of Walking One Shelf at a Time (`ReadStream`)

Suppose a library gives you 250 call numbers scattered across a building. If you walk to one shelf, fetch one book, walk back, and repeat 250 times, you spend most of your afternoon walking.

That is how database lookups normally behave when a protein table (`7.6 GB` across `2.34 million` rows in our test database) is bigger than PostgreSQL's `2 GB` memory buffer.

PostgreSQL 19 adds **batch read-ahead** to its `ReadStream` API. In `pg_bio v0.31.0`, our new helper `bio_readstream_rerank_halfvec_tids` sorts those 250 row locations by disk page, asks PostgreSQL to fetch upcoming pages in parallel, and computes exact cosine distances directly against the existing `halfvec(1280)` embeddings — **no table rewrite required**:

```sql
WITH cands AS (
    SELECT array_agg(ctid) AS tids
    FROM (
        SELECT ctid FROM proteins
        ORDER BY embedding <=> (SELECT embedding FROM proteins WHERE uniprot_id = 'M0N471')
        LIMIT 250
    ) p
),
q AS (SELECT embedding::real[] AS vec FROM proteins WHERE uniprot_id = 'M0N471')
SELECT r.rank, p.uniprot_id, round(r.cosine_distance::numeric, 5) AS dist
FROM cands, q,
     LATERAL bio_readstream_rerank_halfvec_tids('proteins'::regclass, cands.tids, 4::smallint, q.vec, 5) r
JOIN proteins p ON p.ctid = r.ctid
ORDER BY r.rank;
```

That ran in **`19.3 ms`** across 250 scattered pages and returned exact matches (`100%` Top-10 recall against plain `<=>`, max error `2.3e-7`): `M0N471` (`0.00000`), `L0KYL3` (`0.05619`), `A0A8T8DWV0` (`0.05717`), `A0A9E7TJQ6` (`0.05794`), and `A0AAE4MKG4` (`0.06231`).

**An honest trade-off we measured:** On a tiny `30 MB` table that already sits completely in RAM, plain synchronous reads (`7.6 ms`) actually beat background-worker read-ahead (`11.9 ms`) because coordinating worker threads costs a few milliseconds. Read-ahead earns its keep when data genuinely lives on slower storage — which is true for multi-gigabyte proteomes.

---

## 2. Comparing the Handshake, Not Just the Key (`ECIFP`)

If you want to know whether two keys open the same lock, staring only at the shape of each key can fool you — completely different molecules sometimes fit the exact same protein pocket and grab the exact same spots.

That is the intuition behind **[`ECIFP`](https://doi.org/10.64898/2026.04.17.719144)** (a 2026 preprint from EMBL-EBI / PDBe). Instead of fingerprinting the drug alone, you fingerprint **each atom-to-atom handshake** between protein and partner within `5 Å` — hydrogen bonds, ionic salt bridges, greasy hydrophobic packing, aromatic ring stacking, halogen bonds, and metal links.

In `pg_bio v0.31.0`, those **15 classic Arpeggio interaction rules** live in an inspectable SQL table (`bio_arpeggio_interaction_rules`), not buried in code. You classify contacts with SQL and roll them into a compact **`166–194 byte` fingerprint** (`BioEcifp`) using a standard `GROUP BY` aggregate:

```sql
WITH classified AS (
    SELECT complex_id, prot_env, lig_env,
           bio_classify_arpeggio_contact(dist_a, elem_p, elem_l, q_p, q_l, arom_p, arom_l, 150.0) AS mask
    FROM contact_pairs
    WHERE dist_a <= 5.0
),
fps AS (
    SELECT complex_id,
           bio_ecifp_agg(prot_env, lig_env, mask) AS fp_all,
           bio_ecifp_agg(prot_env, lig_env, mask)
               FILTER (WHERE (mask & ecifp.polar_mask()) <> 0) AS fp_polar
    FROM classified
    GROUP BY complex_id
)
SELECT shared_bits, union_bits, tanimoto, dice, is_equivalent_mode
FROM ecifp.compare(fp_m0n471, fp_duf123);
```

Notice how natural `FILTER (WHERE ...)` is: want to compare *only* polar hydrogen-bond/salt-bridge handshakes? Filter right inside the SQL query. On 60 real internal contacts from our pair:
- **`M0N471` vs. `DUF123`:** `21/51` shared bits — **Tanimoto `0.4118`**, **Dice `0.5833`** *(sitting just below the strict `0.45` default flag because the ocean twin packed more hydrophobic contacts: `7` vs `3`).*
- **`M0N471` vs. an unrelated pocket:** **`0.0000`**.
- **Speed:** **`2.14 million`** fingerprint comparisons per second on one core.

---

## 3. Matching Split Contact Patches (`Foldseek-Interface`)

When two proteins (or two halves of one enzyme) press against each other, the touching surface is rarely one neat stripe. Look back at button **2** in the 3D viewer above: on `M0N471`, amino acids `2–5` meet `81–86`, and then the contact patch **jumps 46 letters** to residue `132`.

That makes two classic headaches for search tools:
1. A sequence search loses track across the gap.
2. Depending on who saved the file, "Side A" and "Side B" might be flipped backwards.

**[Foldseek-Interface](https://doi.org/10.64898/2026.08.24.746585)** (Strom et al., August 2026) fixes the gap by lining up each side's local 3D letters (`3Di`) strictly from start to finish (`N → C`). `pg_bio` takes that idea and stores **two tiny side-by-side fingerprints** (`104–107 bytes` total) so it always checks both `(A vs A, B vs B)` and `(A vs B, B vs A)` in a handful of CPU bit-count instructions:

```sql
WITH ia AS (SELECT bio_interface_3di_linearize(ARRAY[2,3,4,5], m_seq_a, ARRAY[81,82,83,84,85,86,132], m_seq_b) AS x),
     ib AS (SELECT bio_interface_3di_linearize(d_idx_a, d_seq_a, d_idx_b, d_seq_b) AS x)
SELECT c.direct_sim, c.swapped_sim, c.best_sim,
       interface3di.distance(ia.x, interface3di.swap(ia.x)) AS self_swap_dist
FROM ia, ib, LATERAL interface3di.compare(ia.x, ib.x) c;
```

- On our pair, direct alignment scores **`0.5859`** (vs. `0.4922` swapped).
- Flipping `A0ABD5ZR87`'s two halves still returns **`0.5859`** — order never fools it, and comparing `M0N471` to its own swapped copy returns **`0.0`**.
- **Speed:** **`3.03 million`** pair checks per second on one core.

---

## 4. Teaching PostgreSQL to Do the Prep Work Once (`PROSUPPORT`)

Imagine scoring 2 million enzymes against the **same** chemical reaction — here, Endonuclease III clipping a uracil base off DNA. If the database parses that reaction's text formula (`SMILES`) inside every single row, it repeats identical work 2 million times.

PostgreSQL has a quiet superpower called a **planner support function** (`prosupport`). It lets an extension peek at a query *before* execution starts. In `pg_bio v0.31.0`, our very first support function spots a constant reaction string, parses and vectorizes it **once**, and swaps in a faster pre-parsed call automatically:

```sql
EXPLAIN (VERBOSE)
SELECT uniprot_id,
       bio_enzref_flux_rank_smiles(
           embedding::float4[],
           'O=P(O)(O)OC1C(O)C(O)OC1n1ccc(=O)[nH]c1=O.O>>O=P(O)(O)OC1C(O)C(O)O1.O=c1cc[nH]c(=O)[nH]1'
       )
FROM proteins
WHERE uniprot_id IN ('M0N471', 'A0ABD5ZR87');
```

Instead of calling `bio_enzref_flux_rank_smiles` per row, PostgreSQL prints:

```text
Output: uniprot_id, bio_enzref_flux_rank_prevec_checked(
    (embedding)::real[],
    'O=P(O)(O)OC1C(O)C(O)OC1n1ccc(=O)[nH]c1=O.O>>...'::text,
    1280,
    '{...}'::real[],
    '{...}'::real[]
)
```

Both enzymes score positively in the same direction (**`+0.01741`** for `M0N471`, **`+0.00919`** for `DUF123`), with **exact `0.0` difference** versus parsing per row.

And we paired that with a small **index trick** that needs no extra extensions: storing a bucket ID as a degenerate `int4range(id, id, '[]')` right next to a protein window's `int4range` lets PostgreSQL build a combined GiST index natively — filtering 20,000 windows down to 243 matches in **`0.795 ms`**.

*(Fun bug we hit while building this: when a column isn't constant and the planner shouldn't rewrite the call, PostgreSQL expects a raw C `NULL` pointer — not SQL `NULL`. Returning the wrong one threw `ERROR: function returned NULL` until our benchmark caught it.)*

---

## At a Glance

| What it does | Everyday analogy | Measured result | Size |
| :--- | :--- | :--- | :--- |
| **`ReadStream` reranker** | Read ahead across library shelves | `19.3 ms` on `7.6 GB` table (`100%` recall) | Works on existing `halfvec` |
| **`ECIFP` contact fingerprint** | Compare the handshake, not just the key | `2.14M` pairs/s · `0.41` twin vs `0.00` decoy | `166–194 B` |
| **`Foldseek-Interface`** | Match split patches, even flipped | `3.03M` pairs/s · `0.59` match, `0.0` swap error | `104–107 B` |
| **`PROSUPPORT` + GiST trick** | Do constant prep work once | Exact `0.0` diff · `0.795 ms` window lookup | Zero extra extensions |

---

## Where This Goes Next

A well-known DNA-repair enzyme like `M0N471` works nicely in typical lab conditions, while its unnamed `0.46 Å` twin `A0ABD5ZR87` evolved in salty ocean water with a more hydrophobic interior — a great reason to keep an eye on it for salt-tolerant DNA-repair tools and diagnostic reagents.

- **Stack all three compact fingerprints in `pg_bio`:** Together, the `pg_bio` extension enables zero-GPU structural search across three complementary views — overall neighborhood packing (`3Dn`, from `v0.30.0`), atom-level contact chemistry (`ECIFP`), and split binding interfaces (`Foldseek-Interface`) — each fitting in under 200 bytes inline.
- **Measure `ReadStream` on truly cold storage:** Our next benchmark will flush OS cache on a full multi-gigabyte heap and index so we see the real NVMe parallel-read speedup.
- **Test combined fingerprints on harder enzyme benchmarks:** Pair `ECIFP`, `3Dn`, and `SDOT` scoring against entry-disjoint enzyme datasets where sequence-only predictors drop sharply.

{% include pg_bio_promo.md %}
