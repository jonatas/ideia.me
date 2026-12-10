-- ============================================================================
-- pg_bio Episode 09: Greatest Organism Clusters, Cross-Nature Resilience
-- Domains & 7-Phase Complex Synthetic Organism Compilation
-- Run against PostgreSQL 18 (bio_demo): psql -h ~/.pgrx -p 28818 -d bio_demo -f live_demo.sql
-- ============================================================================
\pset linestyle unicode
\timing on

\echo '━━━ 1. Global Swarm Scale & Cross-Nature Resilience Atlas (191,289 Domains) ━━━'
SELECT
    (SELECT MAX(id) FROM orphan_discoveries) AS total_swarm_edges,
    (SELECT COUNT(*) FROM bio_domain_atlas)  AS curated_resilience_domains,
    (SELECT COUNT(*) FROM swarm_pocket_ranges) AS indexed_9d_pockets,
    (SELECT COUNT(*) FROM bio_annotation_evolution) AS rescued_dark_orphans;

\echo '━━━ 2. Top Organism Genera Across Broad Natural Habitats (Thermoacidophiles -> Salterns -> Soda Lakes -> Gut) ━━━'
SELECT
    split_part(organism_name, ' ', 1) AS genus,
    COUNT(DISTINCT organism_name)     AS species_count,
    COUNT(*)                          AS resilience_domains,
    COUNT(DISTINCT pipeline_family)   AS bioprocess_pipelines_spanned,
    ROUND(AVG(isoelectric_pi)::numeric, 2)   AS mean_pi,
    ROUND(AVG(gravy_hydropathy)::numeric, 2) AS mean_gravy
FROM bio_domain_atlas
WHERE organism_name <> '' AND organism_name NOT ILIKE 'Unknown%'
GROUP BY 1
ORDER BY resilience_domains DESC
LIMIT 12;

\echo '━━━ 3. Raw PostgreSQL 8KB PRISM Vector Manifold: Top Cross-Clade SOAR Super-Clusters ━━━'
SELECT
    b.parent_l0_a,
    b.cluster_a,
    b.parent_l0_b,
    b.cluster_b,
    b.shared_proteins AS soar_bridge_tids,
    p.uniprot_id      AS bridge_anchor,
    split_part(split_part(p.name, 'OS=', 2), ' OX=', 1) AS natural_organism,
    regexp_replace(split_part(p.name, ' OS=', 1), '^\S+\s+', '') AS catalytic_role
FROM bio_prism_soar_bridge_graph('idx_proteins_prism_embedding'::regclass, 576, 2) b
JOIN proteins p ON p.ctid = b.sample_ctid::tid
WHERE b.cross_l0
ORDER BY b.shared_proteins DESC
LIMIT 10;

\echo '━━━ 4. Walsh-Hadamard 9D RangeFinder Active-Site Knife-Edge Explanation (L0 #9 Haloacid Dehalogenase) ━━━'
SELECT axis_idx, sign_dir, is_soar_boundary_axis, dipole_code, biophysical_meaning
FROM bio_explain_walsh_centroid(50, 54)
ORDER BY axis_idx;

\echo '━━━ 5. 7-Phase Complex Synthetic Organisms (M1..M4 Cascade + M5 Exporter + M6 Cofactor Bus + M7 Armor) ━━━'
SELECT
    composite_id,
    m5_exporter_uid || ' (' || m5_exporter_org || ')' AS phase5_exporter,
    m6_cofactor_uid || ' (' || m6_cofactor_org || ')' AS phase6_cofactor_bus,
    m7_chassis_uid  || ' (' || m7_chassis_org  || ')' AS phase7_chassis_armor,
    stage1_48h_yield_pct,
    coupled_96h_yield_pct,
    status
FROM bio_composite_super_pipelines
ORDER BY coupled_96h_yield_pct DESC;
