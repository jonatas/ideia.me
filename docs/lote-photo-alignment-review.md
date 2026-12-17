# Lote photo alignment review — 2026-12-16

Reviewed the live Diorama and Walk views using the terrace, lake façade, pond/bamboo, pergola, workshop, tile dome, driveway ramp and dome-interior destinations. Existing calibrated building dimensions, positions and house floor levels are preserved.

| Reference in the repository | Finding and correction |
| --- | --- |
| `images/home-office/paraiso-east-solar-array-walkways.jpg` | The photographed white curbs and warm flagstones were rendered as dark undersides. Upward paving normals restore their daylight appearance. Flagstones now follow both the length and crossfall of the path instead of lying horizontally across its slope. |
| `images/home-office/paraiso-compound-solar-dome-bamboo.jpg` | The basement terrain excavation extended beyond the measured 6×7m module and into both side paths, creating an artificial trench. The excavation now stops at the module footprint; the east path keeps clearance around its corner. The SVG path and 3D path share the extra corner station. |
| `images/home-office/paraiso-golden-sunset-terrace.jpg` | The terrace destination placed the camera too close to the doorway to compare the façade. It now starts farther outside, while retaining the same building dimensions. |
| `images/home-office/paraiso-2025-feb-terraced-stone-pond.jpg` | Coarse lawn triangles bridged across the already-modelled circular refuge well, filling its opening. Local terrain refinement exposes the existing bore. The newer exterior-scan commit supplies the D-shaped basin outline; this review retains that calibration and the adjacent promenade. Existing well geometry and water heights are retained. |
| `images/lote/biodiversidade/construcao-casinha-espiral-ervas.jpg` | The Casinha/herb-spiral photo was incorrectly used as a fallback for the separate campfire area. Both the 2D fire area and 3D campfire now report an unassociated reference rather than opening an unrelated photo. No new campfire or storage-shed location/photo association is guessed. |

Building geometry is enabled by default in both 3D modes. Construction/workshop **photo markers** remain disabled by default; these are separate visibility choices.

Terrain refinement is confined to the paving and well regions; the rest of the lot retains its coarse grid. No scan mesh, texture, dependency or external API was added. The existing approximately three-metre house-to-dome level difference, 11 structure pick targets, house doorways, stairs and ramp tests remain intact.

Photographs show different dates and water/vegetation conditions. They support the corrections above but do not supply a new survey, absolute height measurements, or justification to move other constructions. The pre-existing pond water level and building footprints therefore remain reference approximations.


The two main-house roof ridges share the exact same direction and pitch (`~47.2°`), with the second larger North roof plane positioned strictly parallel and exactly `50 cm` (`+0.50 m`) upper to the first South roof plane (`south.ridgeY = 5.36 m`, `north.ridgeY = 5.86 m`, `north.wallTopY = 1.92 m = south.eaveY + 0.50 m`). Both second-floor side dormers ("small houses") feature symmetric two-slope pitched corrugated gable roofs welded along the upper roof valley, with their outer wooden walls aligned vertically to the South roof width (`±3.65 m`) and their overhanging gable eaves aligned to the North roof width (`±4.08 m`). All interior partitions, step-in return shoulders, ceiling beams, and loft guardrails are clipped strictly below the active roof planes so zero walls cross the roof. Solar panels, chimney/vent pipes, Starlink, and inner pine soffits use the same parallel roof planes.
