// A climate at a detailed moment's own sharpness, without detailing it again: the climate just worked out (on its 1° grid),
// given to each land pixel of the moment's picture by its own height — as the finish gives it to each of its cells
// (finish/finish.js, "final climate"; climate/core.js cellClimate). The land stays as it was sculpted: its rivers, ice,
// colours from space and food are the climate's it was detailed with. DOM-free; the climate worker's.

import { cellClimate } from '../climate/core.js';
import { cellStatsCollector, STAT_KEYS } from '../climate/cell-stats.js';

const DEG = Math.PI / 180;
/** No land in a picture's temperatures (finish.js finishRaster). */
const SEA = -32768;

/** What the worker needs of a detailed moment: its land pixels on its climate's picture, and their heights (m). */
export function landOf(fin) {
    const R = fin?.climate?.raster, H = fin?.raster;
    if (!R?.tAnnual || !H?.heightM) return null;
    const { w, h } = R, f = H.w / w, t = R.tAnnual;
    let n = 0;
    for (let i = 0; i < t.length; i++) if (t[i] !== SEA) n++;
    const at = new Int32Array(n), heightM = new Int16Array(n);
    for (let i = 0, k = 0; i < t.length; i++) if (t[i] !== SEA) { at[k] = i; heightM[k++] = H.heightM[((i / w) | 0) * f * H.w + (i % w) * f]; }
    return { w, h, f, at, heightM };
}

/** What the land needs of `res` (planetClimate's): its 1° grid's months and heights — little enough to hand to helpers. */
export const gridOf = ({ grid: { size, w, h, step }, surface: { meanLandKm }, months: { T, P } }) => ({ grid: { size, w, h, step }, surface: { meanLandKm }, months: { T, P } });

/** Some of the land's pixels (`land`, or a slice of it: landSlices): each one's own climate, one value a pixel. */
export function landClimate(G, { w, h, f = 1, at, heightM }, climateOptions = {}) {
    const n = at.length, lat = new Float32Array(n), lon = new Float32Array(n), xyz = new Float32Array(3 * n), km = new Float32Array(n);
    for (let k = 0; k < n; k++) {
        const la = (0.5 - (((at[k] / w) | 0) * f + 0.5) / (h * f)) * 180, lo = ((at[k] % w * f + 0.5) / (w * f) - 0.5) * 360, c = Math.cos(la * DEG);
        lat[k] = la; lon[k] = lo; km[k] = heightM[k] / 1000;
        xyz[3 * k] = c * Math.cos(lo * DEG); xyz[3 * k + 1] = c * Math.sin(lo * DEG); xyz[3 * k + 2] = Math.sin(la * DEG);
    }
    const S = cellStatsCollector(n, k => lat[k] * DEG, { bytes: true, climateOptions });
    const C = cellClimate({ ...G, cell: { lat, lon } }, xyz, km, new Uint8Array(n).fill(1), {}, S.add);
    return { koppen: C.koppen, tAnnual: Int16Array.from(C.tAnnual, t => Math.round(100 * t)), pAnnual: Uint16Array.from(C.pAnnual, p => Math.min(65535, Math.round(p))), ...S.stats };
}

/** The land in `count` even slices (each pixel's climate is its own: any number of slices comes to the same). */
export function landSlices(land, count) {
    const n = land.at.length;
    return Array.from({ length: count }, (_, s) => { const a = Math.floor(n * s / count), b = Math.floor(n * (s + 1) / count); return { ...land, at: land.at.slice(a, b), heightM: land.heightM.slice(a, b) }; });
}

/** The picture's climate (finish.js finishRaster's: koppen, tAnnual °C × 100, pAnnual mm, stats) from its slices'. */
export function climatePicture({ w, h, at }, parts) {
    const out = { koppen: new Uint8Array(w * h), tAnnual: new Int16Array(w * h).fill(SEA), pAnnual: new Uint16Array(w * h) };
    const stats = Object.fromEntries(STAT_KEYS.map(k => [k, new Uint8Array(w * h)]));
    for (const [key, A] of [...Object.entries(out), ...Object.entries(stats)]) {
        let k = 0;
        for (const p of parts) { const v = p[key]; for (let j = 0; j < v.length; j++) A[at[k++]] = v[j]; }
    }
    return { w, h, ...out, stats };
}
