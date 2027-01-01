// The Evolution page's climate worker (step D): the new climate (v2/js/climate/) for one moment of the history, off the
// page's thread — on request only (developer: "we dont need climate on every moment. It takes way too long"). It is
// computed on a fixed 1° grid, so it takes about the same time at every terrain detail (~1 s on a desktop).
//
// Messages in:  {type: 'mesh', key, xyz}                 a terrain mesh's unit-sphere positions (z north), once per mesh
//               {type: 'climate', id, key, heightKm, options}  a frame's terrain heights (km, the sea at 0) on that mesh;
//                                                         options: the Climate panel's (greenhouseWm2, precipScale, tiltDeg, …)
//                                                         land: a detailed moment's land pixels (climate-raster.js landOf) — then data.raster too
// Message out:  {type: 'climate', id, data} | {type: 'error', id, message} — only what the page draws, handed over
//   (climate-fields.js; data.cell.stats: the land cells' tRange, aridity, growing, rainSeason — cell-stats.js bytes).

import { planetClimate } from '../climate/climate.js';
import { pageClimate, climateTransfers } from './climate-fields.js';
import { gridOf, landClimate, landSlices, climatePicture } from './climate-raster.js';
import { cellStatsCollector } from '../climate/cell-stats.js';

const meshes = new Map();

// ── a detailed moment's land, shared with helpers (this same worker, started again): 3 million pixels take ~4 s alone ──
const HELPER_PIXELS = 400000, HELPERS = Math.max(1, Math.min(6, (self.navigator?.hardwareConcurrency ?? 4) - 2)), helpers = [];
async function onLand(res, land, options) {
    const G = gridOf(res), count = Math.min(HELPERS, Math.ceil(land.at.length / HELPER_PIXELS));
    if (count <= 1) return climatePicture(land, [landClimate(G, land, options)]);
    while (helpers.length < count) helpers.push(new Worker(new URL('./climate-worker.js', import.meta.url), { type: 'module' }));
    const parts = await Promise.all(landSlices(land, count).map((slice, s) => new Promise((resolve, reject) => {
        helpers[s].onmessage = ({ data }) => (data.type === 'land' ? resolve(data.part) : reject(new Error(data.message)));
        helpers[s].onerror = e => { e.preventDefault?.(); for (const w of helpers.splice(0)) w.terminate(); reject(new Error(e.message || 'a climate helper stopped')); };
        helpers[s].postMessage({ type: 'land', G, slice, options }, [slice.at.buffer, slice.heightM.buffer]);
    })));
    return climatePicture(land, parts);
}

self.onmessage = async ({ data }) => {
    if (data.type === 'mesh') { meshes.set(data.key, data.xyz); return; }
    if (data.type === 'land') {
        try { const part = landClimate(data.G, data.slice, data.options); self.postMessage({ type: 'land', part }, Object.values(part).map(a => a.buffer)); }
        catch (err) { self.postMessage({ type: 'error', message: err?.stack ?? String(err) }); }
        return;
    }
    if (data.type !== 'climate') return;
    const { id, key, heightKm, options = {}, land = null } = data;
    try {
        const t0 = performance.now();
        // (and each land cell's measures beyond Köppen, from its twelve months — cell-stats.js — one byte each)
        const xyz = meshes.get(key), stats = cellStatsCollector(heightKm.length, c => Math.asin(Math.max(-1, Math.min(1, xyz[3 * c + 2]))), { bytes: true, climateOptions: options });
        const res = planetClimate({ xyz, elevKm: heightKm, axes: 'z-up' }, { ...options, onCell: stats.add });
        const out = pageClimate(res);
        out.cell.stats = stats.stats;
        if (land) out.raster = await onLand(res, land, options);        // (on a detailed moment's own land, at its sharpness)
        out.ms = performance.now() - t0;
        self.postMessage({ type: 'climate', id, data: out }, climateTransfers(out));
    } catch (err) {
        self.postMessage({ type: 'error', id, message: err?.stack ?? String(err) });
    }
};
