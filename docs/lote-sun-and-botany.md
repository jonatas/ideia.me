# Paraíso: seasonal sunlight and botanical silhouettes

The simulation uses the lot's existing GPS pin (−26.6648331°, −53.6546946°), civil time UTC−3, and the same 103.4132° image rotation as `lote-manager.js`. A date controls the sun independently of the tree-growth year. The four season choices are representative dates, not a calculation of the exact instant an astronomical season begins.

## Sun model

[NOAA's solar equations](https://gml.noaa.gov/grad/solcalc/solareqns.PDF) supply declination and the equation of time. Local clock time is corrected for longitude before altitude and azimuth are calculated. Sunrise and sunset use NOAA's −0.833° horizon convention. Daylight and twilight colors follow altitude instead of fixed clock hours. The sky disc and directional lighting share the same vector. Its disc is enlarged for phone visibility.

At solar noon on the reference dates in 2026, the model gives about 86.8° altitude in December and 39.9° in June. Daylight is about 13 h 49 min versus 10 h 28 min. These are approximate astronomical values: local hills, vegetation, clouds and atmospheric conditions can change observed sunrise and sunset. Ground shadows remain inexpensive canopy footprints, stretched with solar altitude; they are not building-accurate ray-traced shadows.

## Plant details

Existing inventory identities, positions, growth profiles and drone measurements are preserved. New geometry adds recognizable leaf silhouettes rather than textures or high-resolution meshes:

- Bismarck palm: connected, pleated silver-blue fans, based on the fan/feather distinctions in [UF/IFAS's palm reference](https://ask.ifas.ufl.edu/publication/ep009).
- Feather palms: paired leaflets along arching fronds, keeping their silhouette distinct from fan palms.
- Fig: five-lobed shallow leaf polygons, based on [UF/IFAS's description of three- to five-lobed deciduous fig foliage](https://blogs.ifas.ufl.edu/charlotteco/2026/07/31/figuring-out-figs/).
- Mango: predominantly green broad crowns with restrained bronze flush and narrow, hanging lanceolate leaf accents, based on [UF/IFAS's mango description](https://ask.ifas.ufl.edu/publication/ST404).
- Deciduous figs, Prunus, pome fruits and grapevines: illustrative autumn thinning, winter branches and spring foliage. Citrus and palms retain foliage. Sakura foliage is green outside its illustrated blossom period.

Seasonal plant timing is deliberately schematic. [Epagri's work on peach flowering in Santa Catarina](https://publicacoes.epagri.sc.gov.br/rac/article/view/1538) describes its temperature dependence; cultivar, pruning and local weather prevent a fixed calendar from being a field prediction. The visual leaf/bloom cycle is not a harvest forecast. Existing age-based fruit accents are suppressed on dormant deciduous trees, but other species' fruit accents remain identifiers rather than real-time fruiting claims.

All calculations, geometry and controls run locally after assets load. No runtime API, new package, image texture or external script is needed. Automated checks cover seasonal altitude/daylight, bearings, the survey rotation, leap days, midnight, deciduous/evergreen distinctions, finite meshes and a budget of fewer than 1,000 added triangles for each tested individual plant.
