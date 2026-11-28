# 🎬 Video Talk Track: Ep 1: How Life Compiles DNA & Survives a pH 11 Soda Lake
**Layer:** Episode 01 • Central Dogma & Surface Charge Heuristics  
**Date:** 2026-11-27  
**Benchmark Headline:** 0.44 Å 3D core match across 68% sequence divergence (pI 4.38 vs 6.40)  
**Blog:** [https://ideia.me](https://ideia.me) | **Repository:** [https://github.com/jonatas/pg_bio](https://github.com/jonatas/pg_bio)

---

## Act I (`0:00–0:45`) — The Molecular Hook (Why Biotech Cares)
* **Visual:** Open `studio_deck.html` (Slide 1 & 3Dmol.js Stage) or the Mol* Sidecar Viewer.
* **Talking Point (Biotech Context):**
  > "If you drop an ordinary human or E. coli enzyme into Lake Magadi—a pH 10.5 volcanic soda lake saturated with 3.5 Molar salt—the water is ripped off its surface and the protein clumps into dead sludge in seconds. Yet haloalkaliphilic archaea thrive there using the exact same 20 amino acid building blocks. How?"
* **What to point out on screen:**
  * Rotate the 3D structure so the viewer sees the physical binding pocket / catalytic motif.
  * Explain why a naive sequence match fails in the wet lab and why atomic-level or multi-constraint physics is mandatory.

---

## Act II (`0:45–1:30`) — Why Duct-Tape Python Pipelines Choke
* **Visual:** Play `manim_scene.py` (`FeatureScene` Part 1) or Act II of `ep01_central_dogma_and_genomics.mp4`.
* **Talking Point (Systems Bottleneck):**
  > "In a traditional bioinformatics stack, you pull hundreds of thousands of rows over a TCP socket into Python, deserialize strings into objects, and run $O(N^2)$ loops in user space. 99% of your wall-clock time is spent moving bytes across the wire instead of doing science."

---

## Act III (`1:30–2:45`) — The Systems-to-Biotech Bridge in Rust (`src/lib.rs`)
* **Visual:** Split screen between [`src/lib.rs`](../../src/lib.rs) and `studio_deck.html` (toggle the **Engineer $\leftrightarrow$ Biologist Rosetta Switch**).
* **Talking Point (The CS Insight):**
  > "By coating the outer protein shell with negatively charged Aspartate and Glutamate carboxylates (lowering the Isoelectric Point pI to ~4.3 via Henderson-Hasselbalch bisection) while keeping the catalytic core intact—and moving our compute directly to the database pages where millions of genomes live."
* **Key Translation for Engineers:**
  * **Systems View:** `By coating the outer protein shell with negatively charged Aspartate and Glutamate carboxylates (lowering the Isoelectric Point pI to ~4.3 via Henderson-Hasselbalch bisection) while keeping the catalytic core intact—and moving our compute directly to the database pages where millions of genomes live.`
  * **Biological View:** `If you drop an ordinary human or E. coli enzyme into Lake Magadi—a pH 10.5 volcanic soda lake saturated with 3.5 Molar salt—the water is ripped off its surface and the protein clumps into dead sludge in seconds. Yet haloalkaliphilic archaea thrive there using the exact same 20 amino acid building blocks. How?`

---

## Act IV (`2:45–4:00`) — Live SQL Progress & Benchmark (`live_demo.sql`)
* **Visual:** Terminal running `psql` connected to `pg_bio` (`\i videos/ep01_central_dogma_and_genomics/live_demo.sql`).
* **Talking Point (The SQL Proof):**
  1. Run **Stage 1 (The Atomic Primitive)** to show the clean SQL signature.
  2. Run **Stage 2 (The Multi-Constraint Discovery Pipeline)** using `CROSS JOIN LATERAL` so index filtering prunes the search space before heavy physics runs.
  3. Run **Stage 3 (`EXPLAIN (ANALYZE, BUFFERS)`)** and highlight the execution time: **0.44 Å 3D core match across 68% sequence divergence (pI 4.38 vs 6.40)**.

---

## Act V (`4:00–5:00`) — 3D Structural Proof & Call to Action
* **Visual:** Return to `studio_deck.html` (Interactive 3Dmol.js Teaching Stage + Footer).
* **Action:** Click the **"1. Highlight Catalytic Triad / Metal"** and **"2. Show 3D Morton Bounding Pocket"** buttons and read the dynamic chemistry callout.
* **Closing Hook:**
  > "Explore all interactive 3D discoveries at https://ideia.me and star or contribute to the engine at https://github.com/jonatas/pg_bio."
