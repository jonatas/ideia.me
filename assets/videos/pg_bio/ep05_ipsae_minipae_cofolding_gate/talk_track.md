# 🎬 Video Talk Track: Ep 7: Rescuing Disordered Tethers (ipSAE & 5x5 MiniPAE)
**Layer:** Episode 07 • Directional ipSAE & 5x5 MiniPAE Co-Folding Gate  
**Date:** 2026-11-27  
**Benchmark Headline:** +0.7065 IDR rescue (ipTM 0.1250 -> ipSAE 0.8315) + 194x smaller inline CSR  
**Blog:** [https://ideia.me](https://ideia.me) | **Repository:** [https://github.com/jonatas/pg_bio](https://github.com/jonatas/pg_bio)

---

## Act I (`0:00–0:45`) — The Molecular Hook (Why Biotech Cares)
* **Visual:** Open `studio_deck.html` (Slide 1 & 3Dmol.js Stage) or the Mol* Sidecar Viewer.
* **Talking Point (Biotech Context):**
  > "When an 80-residue microprotein anchors onto an enzyme via a 10-residue SLiM while its remaining 70 residues form a flexible disordered linker, AlphaFold's whole-chain ipTM averages error across all 80 residues—crushing the score to 0.125!"
* **What to point out on screen:**
  * Rotate the 3D structure so the viewer sees the physical binding pocket / catalytic motif.
  * Explain why a naive sequence match fails in the wet lab and why atomic-level or multi-constraint physics is mandatory.

---

## Act II (`0:45–1:30`) — Why Duct-Tape Python Pipelines Choke
* **Visual:** Play `manim_scene.py` (`FeatureScene` Part 1) or Act II of `ep05_ipsae_minipae_cofolding_gate.mp4`.
* **Talking Point (Systems Bottleneck):**
  > "In a traditional bioinformatics stack, you pull hundreds of thousands of rows over a TCP socket into Python, deserialize strings into objects, and run $O(N^2)$ loops in user space. 99% of your wall-clock time is spent moving bytes across the wire instead of doing science."

---

## Act III (`1:30–2:45`) — The Systems-to-Biotech Bridge in Rust (`src/lib.rs`)
* **Visual:** Split screen between [`src/lib.rs`](../../src/lib.rs) and `studio_deck.html` (toggle the **Engineer $\leftrightarrow$ Biologist Rosetta Switch**).
* **Talking Point (The CS Insight):**
  > "Restrict Dunbrack's TM length scale d0(N_i) exclusively to cross-chain contacts with PAE < 10 Å (rescuing ipSAE to 0.8315) and require a contiguous 5x5 diagonal MiniPAE window (0.475 Å)."
* **Key Translation for Engineers:**
  * **Systems View:** `Restrict Dunbrack's TM length scale d0(N_i) exclusively to cross-chain contacts with PAE < 10 Å (rescuing ipSAE to 0.8315) and require a contiguous 5x5 diagonal MiniPAE window (0.475 Å).`
  * **Biological View:** `When an 80-residue microprotein anchors onto an enzyme via a 10-residue SLiM while its remaining 70 residues form a flexible disordered linker, AlphaFold's whole-chain ipTM averages error across all 80 residues—crushing the score to 0.125!`

---

## Act IV (`2:45–4:00`) — Live SQL Progress & Benchmark (`live_demo.sql`)
* **Visual:** Terminal running `psql` connected to `pg_bio` (`\i videos/ep05_ipsae_minipae_cofolding_gate/live_demo.sql`).
* **Talking Point (The SQL Proof):**
  1. Run **Stage 1 (The Atomic Primitive)** to show the clean SQL signature.
  2. Run **Stage 2 (The Multi-Constraint Discovery Pipeline)** using `CROSS JOIN LATERAL` so index filtering prunes the search space before heavy physics runs.
  3. Run **Stage 3 (`EXPLAIN (ANALYZE, BUFFERS)`)** and highlight the execution time: **+0.7065 IDR rescue (ipTM 0.1250 -> ipSAE 0.8315) + 194x smaller inline CSR**.

---

## Act V (`4:00–5:00`) — 3D Structural Proof & Call to Action
* **Visual:** Return to `studio_deck.html` (Interactive 3Dmol.js Teaching Stage + Footer).
* **Action:** Click the **"1. Highlight Catalytic Triad / Metal"** and **"2. Show 3D Morton Bounding Pocket"** buttons and read the dynamic chemistry callout.
* **Closing Hook:**
  > "Explore all interactive 3D discoveries at https://ideia.me and star or contribute to the engine at https://github.com/jonatas/pg_bio."
