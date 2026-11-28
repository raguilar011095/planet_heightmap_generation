// Every tunable of the finish's geology (plans/V2_GEOLOGY_PLAN.md; research and sources: plans/V2_GEOLOGY_RESEARCH.md), in
// physical units — km, Myr, shares — so it reads the same at every detail. The history's own record has its tunables in
// tectonics/config.js `geology`. PRIORS: each value's range in the literature (or the range that still looks right),
// as the climate's PARAM_PRIORS.
//
// guideRules: where the science disagrees with Madeline James's guide, the stance taken (developer, 2026-10-19: "take a
// stance … go for interesting visual and worldbuilding wise so we can undo") — each one back to her rule in a line.

export const GEOLOGY = {
    guideRules: {
        arcRockByCrust: true,   // arcs grow more felsic as the crust under them thickens (island arcs basalt–andesite,
                                // continental arcs andesite–rhyolite); false: her "shallow subduction → andesite, steep → rhyolite"
        coalByWetBelts: true,   // coal where a basin lay in a wet belt; false: her rule, within 45° of the equator (the
                                // history lays it: tectonics config geology.coalByWetBelts takes it from here — a new world)
        iceStripsPlacers: true, // ice strips placers, the unglaciated hills richest; false: richest by the old ice
        graniteIntrusive: true, // granite only where erosion has bared it (it is intrusive); false: her granitic rock at every orogeny
    },

    // ── what lies at the surface: the cover if any is left, else the basement — or young sediment over either ──
    coverShowKm: 0.05,          // cover thinner than this (where the surface meets it) is not shown: the basement's
    glacialStripKm: 0.4,        // under the last ice age's sheets thin cover is scoured off (the Canadian Shield): this much
    highStripFromKm: 1.5,       // high ground sheds its cover: from this regional height (over ~50 km)…
    highStripPerKm: 1,          // …this many km of it per km higher (the crystalline cores of high ranges)
    despeckle: 2,               // passes of a majority filter: a cell alone among another kind takes theirs
    // ── the cover as beds, cut by the finished surface — so its outcrops follow the ground, as on a geologic map ──
    recordBlurCells: 0.6,       // the record's cover, its make-up and its wear read smoothly, over this many sim cells
    bedKm: 0.35,                // the beds (formations) about this thick (0.6–1.4 × it), counted up from the basement
    reliefKm: 40,               // a place's relief: its height over the land around it (~this far) — valleys cut down into
    reliefGain: 1.5,            // older beds, ridges keep younger ones: the relief × this (the beds lie flat; a little more
                                // shows the pattern at a map's scale)…
    foldKm: 70,                 // a fold belt's folds this far apart (the terrain's ridges: 55–95 km; and a set 2.6 × longer)…
    foldDepthKm: 2,             // …an anticline baring beds this much deeper than its syncline keeps: stripes along the belt
    // ── the structure the terrain drew, followed (terrain/synthesize.js surfaceRange `cue`) ──
    bandGain: 1.6,              // an old belt's rock banded as its ridges are (terrain-config oldGrainHardness: the ridges hard,
                                // the troughs soft — the Valley and Ridge): resistant rock's odds × e^(± this) on them —
                                // sandstone over shale and limestone in the cover, gneiss over slate and schist beneath
    farFoldDepthKm: 0.6,        // the far field's folds (the platform's broad anticlines and synclines, ~320 km apart, where
                                // the terrain raises them): a crest bares beds this much deeper, a trough keeps this much
                                // more (the Cincinnati arch, the Ozark dome)
    bedJitterKm: 0.12,          // the beds' contacts wander by this (noise, 150 and 75 km)
    contactWarpKm: [30, 160],   // the record read displaced by up to ~this (km), in waves from this long down to what the
                                // mesh draws: contacts that wander and fold, whole
    facieKm: 350,               // each bed's kind changes across country over about this (sand to mud to lime)
    floodplainQ: [250, 1000],   // a river's plain: along rivers of this discharge and more (m³/s) — its half-width…
    floodplainKm: [6, 25, 60],  // …this at the second discharge (× (q / it)^0.4), between the first and the last (km)…
    floodplainHandKm: [0.03, 0.1],  // …on ground no higher above the river than the first (fading out by the second)
    plainsShare: 0.06,          // deltas and basin floors: the land where the rivers laid the most, about this share of it
                                // (Earth's mapped alluvium; GLiM's loose sediment, 28 %, is that with dunes, loess and moraines)…
    alluviumKm: [0.005, 0.02],  // …never where they laid less than this over the region (a dry world has fewer); with no
                                // regional field, a cell's own deposit between these
    ergShow: [0.25, 0.6],       // sand seas, from the wind stage's sand (0…1)…
    loessShow: [0.4, 0.9],      // …and loess (as a share of the finish's loessKm)
    tillShow: [0.2, 0.7],       // the last ice age's moraines and outwash, by its margin (0…1)
    lavaShow: [0.15, 0.5],      // a flood basalt's cap still on the ground (the finish's basalt field, 0…1)
    blendCoverKm: 0.4,          // the column's blend (the building stone's): cover thinner than this over the basement lets
                                // the basement into it — a valley's or a quarry's reach

    // ── the basement, by the setting the crust was last in and how deep it is worn (its grade) ──
    gradeKm: { slate: [4, 8], gneiss: [16, 24] },   // worn this deep: from the folded sediments and volcanics into slate and
                                                    // schist, then gneiss and migmatite (Barrovian depths; research §3)
    volcanicLidKm: [1.5, 4],    // an arc's volcanic pile: bared to its plutons once its unroofing passes this
    arcActiveMyr: [10, 60],     // a subduction belt counts as a live arc for this long after it was last active (then fading)
    arcFront: [0.05, 0.55],     // the volcanic arc across an Andean belt: from its front (0) to this far across (1 = far edge)
    collisionGranite: 0.3,      // granite plutons' share of a collision belt worn past its sediments (S-type: tin's granites)
    arcGranite: 0.65,           // …of an arc's roots once its lid is gone (batholiths: the Sierra Nevada)
    beltGranite: 0.2,           // …of an old mobile belt's
    felsicThickKm: [15, 40],    // an arc on crust thickened this much turns andesite → rhyolite and tuff
    // ── shields ──
    greenstoneShare: [0.15, 0.35],  // each craton's greenstone belts (per craton; the rest granite-gneiss domes)
    domeKm: 90,                 // dome-and-keel: the domes' spacing (Pilbara: 30–70 km domes, ~120 km apart)
    beltStyleShare: 0.4,        // cratons in long parallel belts (the Superior's) rather than domes
    beltSpacingKm: 220,         // …their spacing
    // ── sutures ──
    ophioliteFlag: 0.55,        // a closed sea's floor, thrust up (GeoFlag.OPHIOLITE): ophiolite this much of it, mélange the rest
    sutureOphiolite: 0.35,      // along an old suture: thin slivers this strong
    // ── the sediment's kinds ──
    shaleMarine: 0.55,          // shale's share of sand-and-mud laid in the sea (the rest sandstone); on land…
    shaleLand: 0.25,            // …this
    saltShare: 0.5,             // a bed is salt by the cover's salt share × this (it dissolves at the surface: rarely seen)
    basalSand: 0.5,             // the lowest bed, laid as the sea first spread over the basement, sandier by this
    patchKm: 110,               // the patches each kind of rock comes in (noise, so edges are ragged, never the sim's cells)

    // ── what each rock does to the land (plans/V2_LITHOLOGY_RELIEF_PLAN.md): per kind of rock, in rocks.js Rock's order —
    // sea, young sediment, sandstone, shale, limestone, salt, basalt, andesite & rhyolite, granite, slate & schist, gneiss,
    // shield, greenstone, ophiolite ──
    lithology: {
        // against erosion, 0…1 (rock mass strength: quartz sandstone, granite and gneiss strong; shale, salt and loose
        // sediment weak — Selby 1980)
        hard: [0, 0.1, 0.7, 0.2, 0.75, 0.1, 0.8, 0.55, 0.85, 0.5, 0.8, 0.75, 0.7, 0.4],
        // limestone dissolves where it is wet: its hardness from `hard` (dry: the Grand Canyon's Redwall cliffs) to this
        // (wet: a dissolving lowland), by the year's rain (mm) — and where it is warm enough to (°C)
        solubleHard: 0.3, solubleRainMm: [500, 1400], solubleTempC: [-2, 8],
        // how densely valleys cut it, 0…1 (½: as the fine detail cut every rock before) — impermeable shale and tuff densely,
        // permeable sandstone and limestone, and granite, sparsely (drainage density differs ~10× by rock: Carlston 1963)
        dissect: [0.5, 0.5, 0.3, 0.9, 0.25, 0.5, 0.35, 0.7, 0.3, 0.75, 0.4, 0.35, 0.45, 0.6],
        // layered and flat enough to stand in steps (benches, mesas, stepped canyon walls, cuestas), 0…1
        bedded: [0, 0, 0.9, 0.4, 0.8, 0, 0.7, 0.3, 0, 0, 0, 0, 0, 0],
        // crystalline: scoured by ice (or worn in the cold) into knobs and hollows (the Canadian Shield's), 0…1
        knobby: [0, 0, 0, 0, 0, 0, 0, 0, 1, 0.3, 0.9, 1, 0.7, 0.4],
        // dissolves — karst (limestone; salt and gypsum some), 0…1
        soluble: [0, 0, 0, 0, 1, 0.6, 0, 0, 0, 0, 0, 0, 0, 0],
    },

    // ── deposits (deposits.js; research §2, §4–6) ──
    deposits: {
        gridDeg: 0.25,              // kept on a grid this fine (each cell the richest of its cells): soft districts
        // (D1, plans/V2_DEPOSITS_LOOK_PLAN.md: the sediment's deposits are beds, cropping out as the Rocks map's do)
        beds: {
            coalMeasuresKm: 1.2,    // coal measures: the top this much of the cover as its basin was deepest (0.5–3 km)
            oilShaleKm: 0.6,        // oil shale: the top this much (a source rock interval)
            ironHorizonShare: 0.2,  // of the column's contacts, this share are ironstone horizons (condensed beds)…
            ironHorizonKm: 0.05,    // …cropping out within this of the contact (km of the column)
            mvtBaseKm: [0.5, 3],    // lead-zinc in limestone: richest where the platform's cover is this thin, least by this
            trapFloor: 0.35,        // oil off the structure's highs (anticlines, arches): this much of it (stratigraphic traps)
        },
        // (D4: building stone — how much of each rock there is × how easily it is got at; its kind is its colour, never its
        // strength. Owner, 2026-11-28: "likely too exclusive … there should likely be more of the common materials and more
        // overlapping like in real life" — so: the rocks within a haul, the formations a hill country's valleys bare, a little
        // good stone enough, each stone its own quarries, clay almost everywhere, the ice's fieldstone)
        buildingStone: {
            hillsRough: [0.03, 0.25],   // hill country: the land's spread of heights over ~50 km (km) from the first, full by the second
            plainAccess: 0.6,       // on a flat plain, this much of its stone is got at (fewer crags; its silt and loess apart)
            weatheredLoss: 0.6,     // deep tropical weathering hides up to this much more of a plain's stone
            scouredGain: 1.25,      // ground the glaciers scoured: its bedrock bare
            // (the haul: stone is carted from quarries ~30 km at most — a cart doubled stone's price every 15–20 km — the
            // rocks within it the place's: deposits.js reads them off its half-degree grid, between its cells)
            columnReach: [0.25, 0.6],   // the column's blend (rocks.js: the cover's beds by its make-up, the basement's kinds
                                    // where the cover is thin) as much as a haul reaches it: on a flat plain the first — its
                                    // quarries cut into the beds just under them — in hill country the second, its valleys,
                                    // scarps and crags baring many; the rest the rock at the surface
            enough: 0.2,            // a little good stone is enough: a rock on this share of the ground within reach gives
                                    // ~63 % of its richness (one good quarry serves a town; 0.1–0.35)
            quarry: 0.4,            // a formation at its best — each stone its own quarry districts (Carrara, Portland, Aswan):
                                    // up to this much richer
            fieldstone: 0.35,       // the ice's boulders and cobbles — granite and gneiss carried from the hard rock up-ice —
                                    // on the ground it crossed (the Baltic's fieldstone churches, New England's walls): up to
                                    // this richness (poor: serviceable, never a quarry's)
            gain: 1,                // the richness × this
            // clay for brick, adobe, cob and rammed earth — the commonest building material: how good a brick earth each
            // ground gives (river and delta silt the best; loess the brickearth; the ice's boulder clay; weathered shale and
            // slate; the soils of basalt, andesite and tuff, which weather fast to clay; a little in most soils, a little more
            // in the deep red earth of the warm wet belts; dune sand none)
            clayOf: { river: 1, loess: 0.9, till: 0.65, dune: 0.03, shale: 0.8, slate: 0.25, basalt: 0.2, volcanic: 0.2, other: 0.12, deepRed: 0.1 },
            clayEnough: 0.6,        // …its richness rising with the brick earth around as stone's does with its share (slower:
                                    // a brick pit wants a good bed, not a trace)
            clayHills: 0.6,         // clay in hill country this much of a plain's (soils thin on the slopes)
            clayScoured: 0.3,       // on rock the ice scoured bare, its soils this much of what they were
        },
        // (D1b: the weathering and wetland deposits follow the ground — a place's height over the land within ~40 km, km)
        ground: {
            crustRelief: [-0.03, 0.04], // a weathered crust: none below the first (a valley floor), full above the second (an
            crustOnPlain: 0.1,          // interfluve, a plateau top); on a river's plain this much
            floorRelief: [0.02, -0.05], // peat and bog iron: on floors this low (or a river's plain)
            panRelief: [0, -0.08],      // salt flats: in pans this low
        },
        grades: [0.15, 0.4, 0.7],   // richness 0…1 banded poor · moderate · rich
        shelfKm: -0.25,             // the shelf (oil and gas offshore): sea over continental crust no deeper than this
        liveWearKmPerMyr: 0.1,      // a live arc's top wears this fast as it rises (its porphyries bared in ~10–40 Myr)
        ancientCratonShare: 0.6,    // cratons that are Archean (diamonds only on those)…
        diamondCratonShare: 0.55,   // …of which this share carry diamonds (some rich, some barren)
        bifCratonShare: 0.7,        // cratons with banded iron
        layeredCratonShare: 0.3,    // cratons with an old layered intrusion of their own (a Bushveld)
        kimberliteFieldKm: 260,     // kimberlite fields ~40 km across, about this far apart
        layeredKm: 900,             // layered intrusions: one in a craton's spot of this size (Bushveld: 350 × 250 km)
        reefKm: 500,                // the fossil gold reef: one basin about this size
        placerKm: { gold: 25, tin: 20, diamond: 250, gem: 60 },  // placers fade down a river over about this (km)
        placerBandKm: 7,            // …in gravels this far either side of it
        // ── the districts' shapes (district-shapes.js; plans/V2_DEPOSITS_LOOK_PLAN.md D0, developer, 2026-10-31: "more
        // fundamentally 'interesting' and varied shape noise underlying all of this") ──
        shapes: {
            // (developer's picks from the options, 2026-10-31: very lumpy, lenses, soft fault lines, between lobed and
            // contorted and between small and medium — "ideally not in the middle but varies between" — by association,
            // fragmented)
            warpKm: [900, 260],     // the position bent at these two scales (km)…
            warpAmpKm: [130, 40],   // …by up to about this much (lobed) — or, in other regions, this (contorted): outlines
            warpAmpMaxKm: [260, 90],    // that wander, lobe and fork
            districtScale: 1,       // every system's district spacing × this (deposits.district's spacings)…
            districtScaleRange: [0.6, 1],   // …× from the first (small) to the second (medium), region by region
            varyKm: 2400,           // the regions that pick lobed or contorted, small or medium, about this size…
            varyEdge: 0.15,         // …mostly one or the other (the pick's noise from −this to +this crosses between)
            provinceKm: 1100,       // the province octave every system shares (a province is often of several metals)
            characterKm: 2200,      // regions differ, over about this: how lumpy their districts are (the cascade's α ×
            character: 0.7,         // 1 ± this) — here a few rich ones, there many poor
            octaveRatio: 2.6,       // each system's finer octave this much finer than its spacing: the grade inside a
            innerGrade: 0.6,        // district (its rich cores × 1 ± this), and its outline a little (× 1 ± this × α)
            innerOutline: 0.8,
            crossKm: 650,           // crosscutting lineaments (transverse faults) about this far apart…
            crossWidth: 0.14,       // …their corridors this wide (of the noise's swing about its zero line)
            shearSpacing: 3.5,      // shear zones: long lines along the grain, × a system's spacing apart…
            shearStretch: 6,        // …drawn out this much along it…
            shearWidth: 0.22,       // …this wide
            grainBgKm: 1600,        // away from belts and shields the grain turns slowly, over about this…
            grainBgAmpKm: 800,      // …(its across-coordinate this many km for the noise's whole swing)
            calibrationPoints: 6000,    // each system's thresholds from its values at this many places on the sphere
            // the recipes by setting: stretch — districts drawn out along the grain this much; alpha — the cascade's
            // intermittency (clusters of clusters); prov — how much the shared province octave counts; cross — how much
            // districts gather on the crosscutting lineaments; shear — how much they keep to shear zones along the grain
            recipes: {
                belt: { stretch: 3.2, alpha: 0.95, prov: 0.6, cross: 0.8, shear: 0 },
                shear: { stretch: 4, alpha: 0.78, prov: 0.6, cross: 0.4, shear: 0.8 },
                craton: { stretch: 2.5, alpha: 0.91, prov: 0.4, cross: 0.5, shear: 0.35 },
                basin: { stretch: 1.3, alpha: 0.95, prov: 0.35, cross: 0.3, shear: 0 },
                surface: { stretch: 1.15, alpha: 0.78, prov: 0.15, cross: 0, shear: 0 },
                stone: { stretch: 1.2, alpha: 0.72, prov: 0, cross: 0, shear: 0 },
                // (D1: a bed's outcrop is the shape; its districts only where its seams are thick)
                bed: { stretch: 1.3, alpha: 0.6, prov: 0.3, cross: 0.2, shear: 0 },
            },
            recipeOf: { porphyry: 'belt', epithermal: 'belt', orogenicGold: 'shear', vms: 'belt', skarn: 'belt', mvt: 'basin', sedex: 'basin', tin: 'belt',
                iocg: 'craton', magmatic: 'craton', layered: 'craton', nativeCopper: 'basin', kimberlite: 'craton', greenstoneGold: 'shear', bif: 'craton', reef: 'craton',
                bauxite: 'surface', niLaterite: 'surface', ironLaterite: 'surface', peat: 'surface', bogIron: 'surface', opal: 'surface', salt: 'surface',
                coal: 'bed', ironstone: 'bed', bitumen: 'bed', flint: 'stone', stoneGranite: 'stone', obsidian: 'belt', ironVein: 'belt', ioa: 'belt', jade: 'shear', emerald: 'shear', pegmatite: 'belt', corundum: 'belt', lapis: 'belt', turquoise: 'belt', garnet: 'belt',
                default: 'basin' },
            // (developer, 2026-10-31: "all of the deposits are very correlated with one another … worth trying to decouple")
            coupling: 0.2,          // how much every association's province, lineaments and lumpiness are one field (the
                                    // correlation between two associations': 1 all one, 0 each its own)
            // the associations: systems that go together (one mineral system, one province), sharing those fields fully; any
            // other system its own
            associationOf: { porphyry: 'cuAu', epithermal: 'cuAu', skarn: 'cuAu', turquoise: 'cuAu', mvt: 'pbZn', sedex: 'pbZn', orogenicGold: 'gold',
                greenstoneGold: 'gold', tin: 'tin', pegmatite: 'tin', magmatic: 'mafic', layered: 'mafic', nativeCopper: 'mafic', agate: 'flood', amethyst: 'flood',
                oil: 'petroleum', gas: 'petroleum', bitumen: 'petroleum', bauxite: 'laterite', ironLaterite: 'laterite', niLaterite: 'laterite',
                peat: 'wetland', bogIron: 'wetland', corundum: 'marble', lapis: 'marble' },
        },
        // districts: [their spacing (km), the share of a system's permissive ground they take] — small: a deposit is a find;
        // iron's wide (developer, 2026-10-20: "iron is a bit under represented" — the commonest ore: the Iron Age's need was fuel)
        // (developer, 2026-10-20: "orogenic gold covering like 6% of the world just feels crazy for how valuable gold should be")
        district: { default: [220, 0.25], porphyry: [200, 0.18], epithermal: [150, 0.15], orogenicGold: [240, 0.07], vms: [200, 0.25], skarn: [140, 0.07],
            mvt: [240, 0.35], sedex: [220, 0.2], tin: [260, 0.12], nativeCopper: [200, 0.2], kimberlite: [300, 1], greenstoneGold: [200, 0.35], bif: [300, 0.45], reef: [400, 0.6],
            oil: [320, 0.35], gas: [320, 0.35], bitumen: [260, 0.5], bauxite: [260, 0.7], ironLaterite: [260, 0.7], salt: [200, 0.4], ironstone: [220, 0.6],
            coal: [280, 0.65], peat: [180, 0.75], bogIron: [160, 0.75],
            flint: [200, 0.8], obsidian: [160, 0.35], ironVein: [160, 0.4], ioa: [200, 0.2], jade: [200, 0.2], agate: [220, 0.25],
            // (G7: gems are finds — small districts, a small share of their ground; emerald and lapis the rarest)
            pegmatite: [220, 0.14], emerald: [180, 0.05], corundum: [180, 0.08], lapis: [160, 0.06], basaltGems: [200, 0.25], amethyst: [220, 0.1],
            opal: [240, 0.06], turquoise: [180, 0.14], garnet: [220, 0.1] },
        // each deposit fades with the time since it formed (its arc or its belt quiet, its basin's deepest burial) — even where
        // erosion is slow: ~60 % of Earth's Phanerozoic porphyries are gone, a half-life of ~160 Myr (research §2); shallow
        // ores go fastest, deep veins last (Myr)
        halfLifeMyr: { porphyry: 160, epithermal: 25, orogenicGold: 450, vms: 500, skarn: 200, tin: 300, mvt: 300, sedex: 600, iocg: 800,
            // (G7: pegmatites and marble formed deep, and last; a hotspot's basalt field is young — Cenozoic, mostly — a fold
            // belt's brines as its belt is)
            pegmatite: 400, marble: 700, basaltGems: 80, foldShale: 150,
            // (D4: a belt's iron veins as long as its roots; an arc's magnetite as its porphyries, a little longer)
            ironVein: 700, ioa: 400 },
        prehistoricGold: 0.1,       // the start world's own belts: little gold left in them (most of it long gone)
        // each system's richness × this (calibration: tin far rarer than copper — research §2)
        scale: { porphyry: 1, epithermal: 0.65, orogenicGold: 0.8, vms: 1, skarn: 1.6, mvt: 1.25, sedex: 1, tin: 1.6, iocg: 0.9, magmatic: 1, layered: 1,
            nativeCopper: 1, kimberlite: 1, greenstoneGold: 1, bif: 1, reef: 1, oil: 1.4, gas: 1.4, bitumen: 1.2, bauxite: 1.2, niLaterite: 1.2,
            ironLaterite: 1.1, supergene: 1, gossan: 0.4, placerGold: 1.4, placerTin: 2.2, placerDiamond: 1, salt: 1, ironstone: 0.75, bogIron: 1.2,
            coal: 1.3, peat: 1, wood: 1, ironVein: 1, ioa: 1,
            pegmatite: 1, emerald: 0.7, corundum: 1, lapis: 1, basaltGems: 1, amethyst: 1, opal: 1, turquoise: 1, garnet: 1, gemPlacer: 2 },
    },
};

export const PRIORS = {
    coverShowKm: [0.01, 0.2],
    bedKm: [0.1, 1],
    glacialStripKm: [0.1, 1],
    gradeKm: { slate: [[3, 6], [6, 12]], gneiss: [[12, 20], [20, 30]] },
    bandGain: [0.6, 2],
    farFoldDepthKm: [0.2, 1.5],
    volcanicLidKm: [[1, 3], [3, 6]],
    collisionGranite: [0.2, 0.4],
    arcGranite: [0.6, 0.8],
    greenstoneShare: [0.15, 0.35],
    domeKm: [60, 140],
    beltSpacingKm: [150, 300],
    lithology: { solubleHard: [0.2, 0.5], solubleRainMm: [[300, 800], [1000, 2000]] },
    deposits: { buildingStone: { columnReach: [[0.1, 0.4], [0.4, 0.8]], enough: [0.1, 0.35], fieldstone: [0.25, 0.5], clayEnough: [0.4, 0.8] } },
};
