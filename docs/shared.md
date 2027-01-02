# Shared by every tool

Generate, Import and Evolution share one layout, one climate and one export panel. Each tool's own controls
are in [generate.md](generate.md), [import.md](import.md) and [evolution.md](evolution.md). Back to the
[README](../README.md).

## Navigation

A top navigation bar connects the pages. It opens with the World Orogen mark and name, which lead home to the Studio; the current page's tab is underlined in gold, and a double rule runs under the bar:
- **Studio** (`/`, the home page) — a card per tool beside a map of worlds made with it (the open tool's two worlds, its views above the map), what each tool is for, and curated worldbuilding resources (blogs, YouTube channels, other tools); a Generate link from before Generate moved (`/#code`) goes on to `/generate#code`
- **Generate** (`/generate`) — procedural planet generation with tectonic plates, erosion, and climate
- **Import** (`/import`) — import your own equirectangular B&W heightmap, view it on a 3D globe, and run climate simulation. Black (0) = ocean, brighter = higher elevation. Supports PNG, JPEG, and WebP.
- **Evolution** (`/evolution`, best on a desktop for now; its Food tab is in beta) — watch a planet's tectonic history unfold, stop on a moment and add detail, then explore and export it: see [evolution.md](evolution.md)

After the tabs, past a short divider: GitHub, then **Follow** with Bluesky, X and Threads, then **Support** with Ko-fi (plain links that open in a new tab; nothing is loaded from those sites). Below 1000 px wide (a tablet, a narrow window) the bar drops these links, so the theme switch stays on it; on phones it keeps only the tabs (44 px tall, a finger's height) and the theme switch. The same links sit at the foot of each tool's side panel (a row a desktop shows too): GitHub, the three follow icons and **Support** with the Ko-fi cup. The Studio has them in the bar and in its footer (GitHub, Bluesky, X, Threads and Ko-fi).

At the bar's far end, on every page and on phones too, the **theme switch** (a small button holding a sun and a moon, the theme in use raised) swaps the light and dark themes. Until it is used, the page follows the device's own light or dark setting; once used, the browser remembers the choice on every page. The stage behind the globe follows the theme: the page's desk colour, paper by day and navy at night. (The style guide's Colour section: `docs/style-guide/README.md`.)

## The view: layers over the planet

Generate, Import and Evolution share one layout (plans/VIEW_UI_PLAN.md): the sidebar holds what builds the world, and what
you look at sits over the planet — the **view strip**, the **layer bar** under it, and the **legend** beside the planet.
The bar keeps to the room between the panel (open or folded) and the help button: on a tablet or a narrow window its
tabs wrap onto two or three rows rather than run under either.

- **Layer bar** (`v2/js/view/layer-bar.js`, made once for every page; the planet under it drawn by `v2/js/view/planet-view.js`; plans/SHARED_CORE_PLAN.md) — **Terrain** · **Satellite** · **Climate** · **Geology** · **Food** · **Heightmap** · **Plates** (Import has no Geology or Plates: an image has no history and no plates). On Generate and Import the finished views (Satellite, Climate, Geology, Food) come a few seconds after the planet — Evolution's finish runs in the background; on Evolution they come with Add detail:
  - **Terrain** — the land coloured by height and the sea by depth, in the **Colours** chosen in the view strip (Relief by default), hillshaded, the sun glinting softly off the sea; on a finished planet its rivers (by flow: Few, Normal or Many; coloured by their year with **By regime**) and lakes
  - **Satellite** — the planet as from space, from the finish's land cover (`v2/js/finish/finish-cover.js`, `v2/js/evolution/sat-style.js`): each climate's colours climbing with the land to rock and snow, rivers and fresh lakes greening dry country, dunes, snow and ice from its climate, its clouds over it (the **Clouds** switch), for the year, January or July
  - **Climate** — its own row of maps: **Köppen** (the Köppen-Geiger classes, swatches for all 30), **Temperature**, **Rain**, **Wind** and **Currents**, and under **More…** the rest; the tab opens on the climate map shown last. With the row, the **Season** — Year, January or July (the same in both hemispheres — January is the southern summer) — for the layers that change through the year (Satellite too):
    - **Atmosphere** — Pressure (sea-level pressure in hPa, blue = low, red = high, with the wind's arrows and the ITCZ as a green line), Wind (speed in m/s, with arrows)
    - **Ocean** — Ocean currents (the sea's temperature against its latitude's average — warm and cold currents — with current arrows; the currents are seasonal in the tropics), Upwelling (m/day: cold, nutrient-rich water rising where the wind pushes the surface away), Ice (sea ice, with a summer pack where winters are long; on land, the season's snow and the ice sheets)
    - **Land** — Temperature (°C: purple and blue below freezing, white at 0 °C, yellow through red above; the sea's surface temperature at sea), Precipitation (mm/month, or mm/year for the Year), Temperature range (warmest month − coldest: continentality), Rain shadow (blue windward slopes, red-brown rain shadows), Aridity (the UNEP aridity index), Growing season (months above 10 °C), Rain seasonality (Walsh & Lawler's index)
  - **Geology** — its own row: **Rocks**, **Deposits** (with its picker: everything, one metal or fuel, or a kind of deposit — made from the deposits' own list) and **Ages** (with the age and its resources' pickers); the hover tells the rock and its record, the deposits or the age's resources and the district's story
  - **Food** — its own row: **Farmland**, **Staple food**, **Lifestyle**, **People**, **Soil**, **Growing season**; the legend's chips switch the farming techniques and show a staple alone
  - **Heightmap** — black-to-white on a fixed absolute scale, so the same height always maps to the same shade
  - **Plates** (Generate, Evolution) — Generate's: each moving plate in its own hue (continents light, ocean dark, each piece a shade of its own), the boundaries as bands in the colour of their kind (ridge, rift, trench, collision, transform, inactive seam) and the motion as arrows; Ctrl-click (⌘-click on a Mac) a piece to reshape it works in every view (`js/generate-plates.js`)
- **View strip** (`js/view-strip.js`) — above the layer tabs, folded behind the **arrow** at their left; opened, the tabs move down to make room (the browser remembers which). It shows only what applies:
  - **Globe | Map**
  - **Projection** (map only) — the ten the export offers: equirectangular, Mercator, Robinson, Equal Earth, Mollweide, Hammer, Winkel Tripel, the globe as two hemispheres, azimuthal equidistant and Van der Grinten, each with its own options. The browser remembers it, the same on all three pages, and the export opens on it. The map is drawn by the globe's renderer through the projection's inverse (`v2/js/view/projection-glsl.js`); scroll to zoom and drag to pan in any projection; hover readouts and Ctrl-click plate editing work in every one.
  - **Centre** (map only) — shifts the map's central meridian to any longitude from 180°W to 180°E. Exports are centred the same way (the file name notes it, e.g. `-c120E`).
  - **Auto-rotate** (globe only) — spin the globe continuously
  - **Stars** (globe only) — set the globe in space, with stars, instead of on the page; off by default, and remembered
  - **Grid lines** and the **grid spacing** — a latitude/longitude grid, every 30°, 15°, 10°, 5° or 2.5°
  - **Colours** — how the Terrain view and its Colour map export colour heights: Evolution's sixteen palettes, by height in km — the maps Relief (the default), Topographic, Natural, Swiss, School atlas, ETOPO, DEM, Scientific, Blue Marble (by height), Grey and Antique, and the other worlds Arid, Frozen, Lush, Alien and Volcanic (`v2/js/evolution/looks.js`). Each page's browser remembers its own.
  - **Hillshade**, **Clouds** (over the Satellite view), **Rivers & lakes** with **By regime** and the rivers' density — on a finished planet
- **The globe's stage** — the globe sits on the page's desk colour (paper by day, navy at night; space with **Stars**), lit by a soft light carried with the camera from the upper left, the side the relief is shaded from, so no part of it falls into night. A thin rim of air marks its edge, and at its home zoom a gold degree ring circles it, fading as you zoom in: a tick wherever a grid line meets the globe's edge, and the line's degrees beside it every 30°, one family at a time so it stays calm: seen from near the equator, the parallels (°N, °S), which stay put as the globe spins; seen from over a pole, the meridians (°E, °W), round the ring like a dial that turns with the globe. Tilting toward a pole fades from one to the other. The grid is drawn in the guide's map-grid colour (`docs/style-guide/maps.md`).
- **The map's frame** — in the map view, in every projection, a gold frame runs along the map's own outline (a rectangle, an ellipse, a circle, two discs), with a tick wherever a grid line leaves it and its degrees every 30° outside. Zoomed in past the view, the frame runs along the view's edge instead and the map beyond is matted out in the stage's colour, the numerals still where the lines cross it as you pan. Where the meridians all meet at a pole on the outline (Mollweide, Hammer, Van der Grinten) or never reach it (the azimuthal map), their degrees sit on the map itself: the meridians' below the equator, the parallels' beside the central meridian. The map is fitted below all that sits over the planet (the view strip while it is open, the layer tabs, a layer's own row such as Climate's maps) and above the hint (Evolution: the timeline), with room round it for the numerals; when those change (the strip opened or folded, another tab), it glides to its new place (`js/map-band.js`). In Map view the page behind it is always the desk, whatever the globe's stage. Grid lines off, the ticks and degrees stay, every 30° (`js/graticule-frame.js`).
- **Legend** — a card beside the planet (bottom right) for the layer shown.
- **Beside the sidebar** — the globe or the map, and what floats over it (this bar, the hint, the readout, Rebuild, Evolution's timeline, the loading screen), are placed by the room beside the open sidebar (`js/open-area.js`): with room to spare they are centred on the window as always; when room is short they are centred on the space right of the sidebar, so nothing sits behind it; in between they ease from one to the other (a smooth curve over the gap a centred planet would leave beside the sidebar, from none to the sidebar's own width). The planet's width counted is the globe at its home zoom with its ring (so it doesn't slide as you zoom) or the whole map; folding or opening the sidebar, resizing the window or swapping globe and map glides it there. Where the bar would still run under the sidebar (a narrow window, a tablet), it moves right just enough to clear it, as far as the room before the help button allows.
- **On phones** — the bar becomes one layer list at the top, the season beneath it and the legend under that; the view strip sits at the top of the bottom sheet, never folded, every control a 44 px touch target. The tutorial, What's New and the export panel scroll when they are taller than the screen (a phone on its side), so their buttons are always within reach.

## Setting the climate

Every tool has the same **Climate** section in its side panel (`v2/js/view/climate-panel.js`); **Change climate…**, beside
the Climate tab's layers, opens it. Pick a climate under **Start from**, then move the sliders from there. While the
section is folded, its title line says what is set.

| Control | Range | Default | What it does |
|---------|-------|---------|--------------|
| Start from | Earth-like · Ice age · Hothouse · Desert world · Rainy world · No seasons · Strong seasons · Tipped on its side · Long winter, short summer · Frozen planet | Earth-like | Sets every control below. Earth-like puts everything back |
| Temperature | freezes over … about +19 °C | As Earth | Warms or cools the whole planet: a radiative forcing of −30 … +30 W/m² in the energy balance, shown as about the °C it comes to. Snow and ice amplify a cooling, and past about −26 W/m² the ice runs away to the equator |
| Rain | ±50 % | As Earth | The pace of the water cycle: the evaporation from the seas and land scaled. Where the rain falls still follows the winds and mountains |
| Seasons | 0 – 90° | 23° | The axial tilt. 0° has no seasons; past 54° the poles get more sun over the year than the equator |
| *Sun and orbit:* Sunlight | 80 – 120 % | As Earth | The sun's strength. Small steps matter: 95 % is about 9 °C colder, 105 % about 8 °C warmer, and at 85 % the planet freezes over |
| Orbit | round … ×5.4 | Round | How stretched the orbit is (an eccentricity of 0 – 0.4), shown as how much stronger the sun is at its nearest than at its farthest |
| Nearest its sun in | January – December | January | The month of the closest pass; only with a stretched orbit |
| Start as an ice world | off / on | off | Starts frozen over: white ice throws the sunlight back, so it stays frozen under a sun that would keep it warm |

Under the controls, a sentence says what unusual settings make, and a small table gives this planet's average temperature
(at sea level), yearly rain on land, and snow and ice cover, now and before the last change.

## The climate

Every tool runs the same climate (`v2/js/climate/`, in Evolution's finish on every page): a seasonal energy balance (sunlight for the planet's tilt, its sun's strength and its orbit's shape, all set in the Climate section, heat spread poleward by the weather, half of it as water vapour, so a warm world's poles are mild and a cold world's bitter, and more freely inside the Hadley cells, heat to space that flattens over hot, humid ground, snow and sea-ice albedo, ice sheets, air masses carried inland, clouds; sea ice that thickens through the winter — slower as it thickens — and melts back through the summer, so a pack lasts the summer where winters are long — never past the winter's edge — and pulls back from warm currents well offshore), pressure belts and winds from it (the rain belt (ITCZ) at each longitude between the hottest ground and the air richest in heat and water together, the Hadley and Ferrel cells, monsoon thermal lows and highs — the heat low over the hottest ground with the rain belt on its equatorward side, as over Pakistan and India, so the monsoon reaches the Himalayan foothills, but held to the rain belt the more the further it strays, so ground only a little warmer, as in Texas or Iran, does not draw it in, and a monsoon trough deeper the warmer its heat low (deep where a plateau heats the air aloft, shallow over a flat desert) — friction), a wind-driven ocean (gyres with western boundary currents like the Gulf Stream, circumpolar currents, coastal upwelling — the cold water a year's winds bring up on balance: where they reverse with the seasons, as in a monsoon sea, the sea stays warm —, the overturning's heat — its currents seasonal in the tropics, so the monsoon seas' currents reverse), and a rain budget of the water each air column carries (evaporation, transport, rain-out, storms — the mid-latitudes' and the tropics' monsoon depressions and easterly waves, where the low-level winds turn cyclonically and the air is moist: a desert's heat low draws in only shallow air, which flows back out above it, and grows no storms, and the hot, dry air above it drifts out as a lid that keeps the humid coasts beside it dry, as in southern Arabia; a baseline of frontal rain along each hemisphere's polar front, moving with the seasons and kept out of the highs and the rain shadows — windward slopes and rain shadows; storms mix the water far less inside the Hadley cells than outside, so rainforests keep theirs; tropical islands and coasts wetter than the sea beside them, as far inland as sea breezes reach) — coupled, and solved for all twelve months on a fixed 1° grid, and, where a world is far from Earth, gone round again until clouds, winds, currents and temperature agree, so it takes a few seconds at any detail and looks the same at every resolution. Each region's twelve months, at its own height, give its Köppen class. Against real Earth it matches the observed Köppen map on about half the land (the old climate: about 38 %); see `plans/CLIMATE_REBUILD_REPORT.md`.

## Export

Click **Export map** at the foot of the sidebar (on Evolution, **Export** on a detailed moment) to open the export panel (`v2/js/view/export-panel.js`) — the same maps on every page, drawn from the finished planet (`v2/js/evolution/export.js`; on Generate and Import once the finish is done):

- **Width** — from 1024 px, doubling, to 16,384 px (4096 on phones): the finished picture's own width, averaged down, or enlarged with the detail finer than the mesh drawn in. The height follows the projection (width / 2 for equirectangular).
- **Projection** — equirectangular, Mercator, Robinson, Equal Earth, Mollweide, Hammer, Winkel Tripel, orthographic hemispheres, azimuthal equidistant (polar) and Van der Grinten; each with its own options where it has them. Equirectangular is the plain 2 : 1 map that re-imports; the others are drawn from it pixel by pixel through the projection's inverse (`v2/js/view/projections.js`), colours and classes by the nearest pixel, numbers bilinearly, the outside transparent.
- **Centre longitude** — the map view's Centre when the panel opens; any longitude. The file name notes it (`-c90E`).
- **Season** — Year, January, July, or all three as separate files, for the maps marked ☼.
- **The maps**, in groups, each with a **Colour** box (as shown, in its legend's exact colours) and / or a **Data** box (a greyscale on a fixed scale; the scale is in the README.txt and in the row's tooltip):
  - *Maps* — Colour map (the Terrain view, its rivers and lakes with Rivers & lakes), Satellite (☼), Satellite with clouds (☼), Clouds (☼, on a transparent ground), Climate zones (Köppen; data: the class index, 8-bit), Rivers & lakes (on a transparent ground)
  - *Elevation* — Heightmap with sea floor (16-bit, −11 to +9 km), Land heightmap (16-bit, 0 to +9 km, the sea black — re-imports on the Import page), Land mask, Hillshade (8-bit)
  - *Climate* — Temperature, Precipitation, Pressure, Wind (data: speed, east and north parts), Ocean currents (data: the sea's warmth against its latitude, east and north parts), Upwelling, Ice (data: sea ice, snow, ice sheet), Temperature range, Rain shadow, Aridity, Growing season, Rain seasonality
  - *Geology* (Generate, Evolution) — Plates (Generate: colour; data: the plate number), Rocks (data: the rock type's index, 8-bit, listed in the README.txt), Deposits (data: a richness mask per metal, mineral and fuel), each technological age's map (data: a mask per resource), the districts as GeoJSON and CSV, and a resource atlas
  - *Food* — Farmland (data: with the techniques chosen and by rain alone, 0…1), Staple food (data: the staple food's index), Lifestyle (data: the lifestyle's index), People (data: a km²), Soil (data: fertility), Growing season (data: months, by rain and watered)
- **All / None** select every map or clear the list; the choice, width, season and projection are remembered.
- **Export** — one map saves as a PNG; several save as one ZIP, with a **README.txt** (optional) naming every file, its kind, units and scale, the projection and the centre. A progress bar in the panel follows the drawing, projecting and encoding.

## Sidebar & loading (Generate and Import)

The control panel can be collapsed and expanded with the **«** toggle button in the sidebar header. On small screens (≤ 768px) the sidebar becomes a bottom sheet with a drag handle — starts collapsed, showing only the handle and header. **Change climate…** opens it as a short sheet with the Climate section alone, the planet moved up and made smaller to stay in view above it; closing the sheet or folding the section brings the rest back. Drag up or tap the handle to expand. An overlay with a spinner (the logo, its ring turning), title, and progress bar covers the planet during every generation and import — fully opaque on initial load, semi-transparent on subsequent builds so the previous planet is dimmed behind it. It sits behind the page's controls: the sidebar, the top bars and the buttons stay in view, held (they take no clicks) until the build is done or has failed. Stage labels (shaping, plates, oceans, mountains, painting) update as the pipeline progresses.

## Keyboard and screen readers

Every tool page (`js/a11y.js`):
- **The ? tips** are buttons the keyboard reaches. Hovering, focusing or tapping one shows its words beside it (above it on a
  phone), always on the screen; Escape hides them first, before it closes a dialog under them. A screen reader hears each
  as "About <the control>" with its words as the description.
- **The dialogs** (the tutorial, What's New, the survey, the export panel) are dialogs by role and name. Opened, focus moves
  onto the dialog and Tab stays within it; Escape or × closes it and focus goes back to what opened it. Closed, they are
  out of the Tab order and the accessibility tree.
- **Names and states** — each slider and menu is named by its label, a slider's value read as the panel shows it
  (Detail's "204,000"); the layer tabs and Generate's edit button say whether they are on (`aria-pressed`), the
  masthead marks the current page, the play button says Play or Pause, the export panel's boxes name their map and column.
- Import's **Choose image** is reached by Tab, its focus ring on the button.

## Previous versions

`orogen.studio` always runs the newest release; from 2.1 on, each minor release also stays online at `orogen.studio/v/<major>.<minor>/` (its last patch, e.g. `orogen.studio/v/2.1/generate#…`), so a planet can be opened in the version it was made with even after later releases change how worlds are built. The deploy (`.github/workflows/deploy.yml`) unpacks each from its release tag; search engines are asked to leave them out.
