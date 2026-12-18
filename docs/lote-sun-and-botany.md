# Paraíso: seasonal sunlight and botanical silhouettes

The simulation uses the lot's existing GPS pin (−26.6648331°, −53.6546946°), civil time UTC−3, and the same 103.4132° image rotation as `lote-manager.js`. A date controls the sun independently of the tree-growth year. The four season choices are representative dates, not a calculation of the exact instant an astronomical season begins.

## Sun model

[NOAA's solar equations](https://gml.noaa.gov/grad/solcalc/solareqns.PDF) supply declination and the equation of time. Local clock time is corrected for longitude before altitude and azimuth are calculated. Sunrise and sunset use NOAA's −0.833° horizon convention. Daylight and twilight colors follow altitude instead of fixed clock hours. The sky disc and directional lighting share the same vector. Its disc is enlarged for phone visibility.

At solar noon on the reference dates in 2026, the model gives about 86.8° altitude in December and 39.9° in June. Daylight is about 13 h 49 min versus 10 h 28 min. These are approximate astronomical values: local hills, vegetation, clouds and atmospheric conditions can change observed sunrise and sunset. Ground shadows remain inexpensive canopy footprints, stretched with solar altitude; they are not building-accurate ray-traced shadows.

## Plant details

The renderer uses procedural foliage, preserving inventory identities, coordinates and recorded dimensions.

- Bismarck palm: connected, pleated silver-blue fans, based on the fan/feather distinctions in [UF/IFAS's palm reference](https://ask.ifas.ufl.edu/publication/ep009).
- Feather palms: paired leaflets along arching fronds, keeping their silhouette distinct from fan palms.
- Fig: five-lobed shallow leaf polygons, based on [UF/IFAS's description of three- to five-lobed deciduous fig foliage](https://blogs.ifas.ufl.edu/charlotteco/2026/07/31/figuring-out-figs/).
- Mango: predominantly green broad crowns with restrained bronze flush and narrow, hanging lanceolate leaf accents, based on [UF/IFAS's mango description](https://ask.ifas.ufl.edu/publication/ST404).
- Deciduous figs, Prunus, pome fruits and grapevines: illustrative autumn thinning, winter branches and spring foliage. Citrus and palms retain foliage. Sakura foliage is green outside its illustrated blossom period.

Seasonal plant timing is deliberately schematic. [Epagri's work on peach flowering in Santa Catarina](https://publicacoes.epagri.sc.gov.br/rac/article/view/1538) describes its temperature dependence; cultivar, pruning and local weather prevent a fixed calendar from being a field prediction. The visual leaf/bloom cycle is not a harvest forecast. The month windows combine the seasons in `_data/lote_categorias.csv` with flowering and fruit records in `_data/lote.csv`. For example, the white peach was photographed in flower on June 3, 2024 and the ingá pod on February 17, 2024. Some photos predate the current planting. They inform the variety’s calendar only. Species without a calendar may still have illustrative fruit accents.

## Leaf scale, color and light

Open a [2034 pitanga walk](/lote/index.html?plants=pitanga-preta&view=walk&q=pitang&year=2034) and use **Ver detalhes** or **E** for the botanical reference. The shared year controls tree size. The season control determines whether fruit, flowers or bare branches appear.

- [Embrapa’s pitangueira description](https://www.alice.cnptia.embrapa.br/alice/bitstream/doc/1140887/1/Especies-Arboreas-Brasileiras-vol-2-Pitangueira.pdf#page=5) gives blade lengths of 2.5–7 cm. [Unipampa](https://cursos.unipampa.edu.br/cursos/turismo/pitangueira/) describes opposite leaves and shedding bark. Both pitanga varieties use a 4.5 cm design length, dense pairs, copper tips and irregular bark patches. Their leaf color is an estimate pending a close-up at the lot.
- The citrus texture uses alternate leaves and an 8 cm design length. [UF/IFAS describes citrus leaf arrangement](https://ask.ifas.ufl.edu/publication/ST169) and [gives a 6.25–11.25 cm range for lemon](https://ask.ifas.ufl.edu/publication/HS402). This is a shared visual approximation across the citrus group. Actual blades differ by species and cultivar.
- Guava gets larger opposite blades with pronounced lateral veins following the [University of South Florida description](https://plantatlas.usf.edu/flip/plant.aspx?id=44).

The citrus palette comes from the lot’s [Limão Galego thumbnail](../images/lote/biodiversidade/thumbs/fruto-limao-galego.jpg). Select pixels with G > 1.06 R, G > 1.18 B, G > 35 and all channels below 235. Sort by G, split into four equal groups and round the mean RGB of each group. This gave `#33401c`, `#526234`, `#71844a` and `#9bb067`. Lighting, fruit and background vegetation can influence these samples. A color chart in future field pictures would improve comparison across dates.

The browser draws ten foliage patterns, flower clusters and fifteen butterfly and moth patterns into one texture, 1024 × 1024 on phones and 2048 × 2048 on larger screens. Each shoot is an angled surface with cutouts between leaves. Blade lengths determine relative size and spacing within a shoot. Shoot span varies with tree size and competition, so a blade on screen cannot be used as a ruler. The shader combines sky fill with sunlight on both sides. Mipmaps reduce distant shimmer. Bark grain and mottling use world coordinates. The shader animates wing hinges, water, fire and selection pulses without rebuilding trees. Reduced motion holds the scene still.

## Wildlife

The [butterfly](/lote/index.html?bio=borboleta-prateada-maracuja&view=walk&q=prateada) and [caterpillar](/lote/index.html?bio=lagarta-do-limoeiro&view=walk&q=lagarta-do-limoeiro) are enlarged inspection models. The map keeps the observation coordinates. Inspection aims at the animal’s current position, briefly holding it in view. Wing colors, markings, larval bands, hair and horns are simplified from the local photo collection. Other arthropods, fungi, birds and the toad share models by body form. Routes illustrate possible behaviour. They provide no evidence of current presence, plant compatibility or successful fertilisation.

Each animal gets a route around its observation, with a variable start time, speed and pauses. Birds return to actual branch joints. Insects can visit rendered blossoms and visible flower observations. They carry a pollen tint after a visit, and “polinizando” marks arrival at a different flower. Filtering away all blossoms leaves local flights available. Larvae move on their own leaves, web spiders stay on silk, and ground animals follow sampled terrain. Fungi remain stationary. Enlarged animals can overlap vegetation or pass through structures.

In **Opções & Navegação**, **Pausar animações** freezes the simulation while leaving camera controls available. The initial setting follows the device’s reduced-motion preference.

## Mobile rendering

The mesh worker builds the latest requested inventory and transfers typed buffers. The viewer merges neighbouring visible groups and skips groups outside the camera. Moving animals use individual transforms on the existing geometry. The mobile renderer aims for 30 frames per second during navigation and 15 when stationary. Only the 3D resolution adapts to slower frames. Labels and touch coordinates retain their own scale. A browser without worker support can still build the scene on the main thread.

To check navigation, compare the same camera position and date before and after a change. Count triangle vertices and large buffer uploads separately. One scene upload includes both a triangle and a line buffer. Turning, switching 3D cameras, pausing and resuming should require no new scene upload. Check startup and a mature orchard separately, since their costs differ from a close-up walk.

## Growth and observations

The year slider shows approximate size at year end. The solar date independently controls light, foliage and seasonal accents. Before planting, the 2D inventory pin remains available for editing. Its crown, 3D tree, plaque and inspection target appear from its planting year onward.

The 2026 heights for eight canelas, the araucária and the jequitibá came from the previous model’s documented site references. They now live in `altura_m` in pin order. The label “registro” identifies an inventory value in its reference year. “≈” identifies a calculated dimension, including any projection beyond that year. Empty fields stay empty in exports. A missing coordinate never creates a synthetic planting.

The model uses a saturating height curve `(1 − exp(−k × t))^p`. Establishment slows early growth for most woody plants. A stable seed from the inventory ID and pin index varies the rate by up to 6%. Measured dimensions divide the trajectory into two parts. Earlier sizes interpolate up to the observation, and subsequent growth uses the remaining fraction of the species curve. A large transplanted seedling therefore need not reach its full adult size the next year. The crown has its own measurement and exponent. Palms spread fronds early, while tall forest leaders invest more in height. Stage labels describe relative size. Reproductive age is evaluated separately.

For competition, a sweep across the map finds intersecting crown footprints and compares their vertical spans above local terrain. The most obstructed direction can lose up to 52% of its branch reach. This uses the complete planted inventory even while searching. The 2D circle gives nominal spread, while the 3D outline can be asymmetric. Shadows project from the crown base and top with limited low-sun stretch. Leaf loss reduces opacity.

The numerical rates, orchard-scale targets, retention fractions and competition limits are visual heuristics. They assume survival and do not simulate frost, pruning, soil, irrigation or annual yield. A banana represents the size of a continuing mat across generations of shoots.

## Botanical references and identification

- [Embrapa’s pitangueira profile](https://www.embrapa.br/en/web/agencia-de-informacao-tecnologica/territorios/territorio-mata-sul-pernambucana/atividades-economicas/cultivos/fruticultura/pitanga/aspectos-botanicos-clima-e-solo) describes the dense, rounded crown. [Ciência Hoje das Crianças on pitangatuba](https://cienciahoje.periodicos.capes.gov.br/storage/acervo/chc/chc_243.pdf#page=18) describes a smaller, more open shrub.
- [Embrapa on native Myrtaceae in southern Brazil](https://www.infoteca.cnptia.embrapa.br/infoteca/bitstream/doc/744946/1/documento129.pdf) informs the spring flowering and fruit windows. Jabuticaba flowers and fruit grow on wood.
- [Embrapa’s seedling guide](https://ainfo.cnptia.embrapa.br/digital/bitstream/doc/1157385/1/Guia-de-mudas-Livro-Cpact.pdf) and [guajuvira profile](https://www.infoteca.cnptia.embrapa.br/bitstream/doc/287313/1/circtec97.pdf) inform the species distinctions, including simple guajuvira leaves and partial winter thinning.
- [Ingá in agroforestry](https://www.alice.cnptia.embrapa.br/alice/bitstream/doc/908261/1/george2.pdf) informs early canopy expansion. [Embrapa’s jatobá description](https://www.infoteca.cnptia.embrapa.br/infoteca/bitstream/doc/408645/1/Jatoba-Hymenaea.pdf) informs the paired leaflets.
- [Árvores da Serra dos Tapes](https://www.infoteca.cnptia.embrapa.br/infoteca/bitstream/doc/1017892/1/ArvoresdaSerradosTapes1.pdf#page=76) describes the transition from conical to umbrella-shaped araucária. [Embrapa’s pupunha guide](https://www.embrapa.br/en/busca-de-publicacoes/-/publicacao/1125588/propagacao-clonal-por-perfilhos-em-pupunheira) describes basal shoots.
- The inventory pairs “Jequitibá-Branco” with *Cariniana legalis*. [Embrapa uses jequitibá-rosa for this species](https://ainfo.cnptia.embrapa.br/digital/bitstream/item/16902/1/JequitibaRosa_2004.pdf). The model follows the scientific name and preserves the local label pending field identification.

## Offline verification

The service worker is scoped to `/lote/`. It caches the embedded inventory, simulation, local styles and map, then attempts to cache the existing layout styles and photo collection. A failed photo download does not block the model. Keep the versioned script URLs in the mesh worker, service worker and page in sync when updating the engine. No runtime botanical service is required. Run `node --test tests/js/lote*.test.js` for the inventory, solar, mesh and interaction checks.
