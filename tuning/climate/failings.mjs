/**
 * The climate's known failings on Earth (plans/CLIMATE_REBUILD_REPORT.md "Still not right", issue #74, users' feedback),
 * each as one number against observations — to see whether a change helps any of them.
 *
 *   node tuning/climate/failings.mjs [--climate <snapshot root>] [--set KEY=value,…] [--json]
 *
 * Observations: Beck's temperature and Köppen, the references' land and ocean rain, OISST (lib/ref.mjs). --climate runs
 * another copy of the code (e.g. a `git archive` of an older commit), for before and after.
 */
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { loadEarthGrayscale } from './lib/earth-context.mjs';
import { buildEarthMesh } from './lib/earth-mesh.mjs';
import { loadReferences, truthAt01 } from './lib/ref.mjs';
import { elevToHeightKm } from '../../js/color-map.js';
import { KOPPEN_CLASSES } from '../../v2/js/climate/koppen.js';

const at = process.argv.indexOf('--climate'), base = at > 0 ? pathToFileURL(path.resolve(process.argv[at + 1]) + '/').href : new URL('../../', import.meta.url).href;
const { planetClimate } = await import(base + 'v2/js/climate/climate.js');
const st = process.argv.indexOf('--set');
if (st > 0) (await import(base + 'v2/js/climate/config.js')).setParams(Object.fromEntries(process.argv[st + 1].split(',').map(kv => { const [k, v] = kv.split('='); return [k, +v]; })));
const Y = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11], DJF = [11, 0, 1], JJA = [5, 6, 7], JJAS = [5, 6, 7, 8], WIN = [9, 10, 11, 0, 1, 2], SUM = [3, 4, 5, 6, 7, 8];
// [group, what, field (T land °C, S sea °C, P land rain mm/month), box lat0 lat1 lon0 lon1, months]
const LIST = [
    ['Europe', 'UK and Ireland winter', 'T', [50.5, 58, -10, 1.5], DJF], ['Europe', 'France winter', 'T', [43.5, 50, -1.5, 6], DJF], ['Europe', 'Germany winter', 'T', [48, 54, 7, 14], DJF],
    ['Europe', 'North Atlantic sea', 'S', [50, 62, -40, -5], Y],
    ['Mediterranean', 'Mediterranean winter rain', 'P', [35, 42, -8, 30], WIN], ['Mediterranean', 'California summer rain', 'P', [33, 40, -123, -117], SUM], ['Mediterranean', 'California winter rain', 'P', [33, 40, -123, -117], WIN], ['Mediterranean', 'central Chile winter rain', 'P', [-38, -31, -73, -70], SUM],
    ['US West', 'Great Basin summer', 'T', [38, 43, -119.5, -112.5], JJA], ['US West', 'Great Basin rain', 'P', [38, 43, -119.5, -112.5], Y], ['US West', 'Rockies rain', 'P', [39, 46, -112, -105.5], Y],
    ['US West', 'High Plains summer rain', 'P', [33, 45, -104, -99], JJA], ['US West', 'Texas summer rain', 'P', [28, 34, -102, -95], JJA], ['US West', 'north Mexico summer rain', 'P', [23, 30, -107, -101], JJA], ['US West', 'central Mexico summer rain', 'P', [17, 22, -104, -97], JJA],
    ['Deserts', 'Iran summer rain', 'P', [28, 36, 48, 60], JJA],
    ['Monsoons', 'India summer rain', 'P', [10, 28, 73, 88], JJAS], ['Monsoons', 'Ganges plain summer rain', 'P', [24, 28, 78, 88], JJAS], ['Monsoons', 'West Africa summer rain', 'P', [6, 14, -12, 12], JJAS], ['Monsoons', 'north Australia summer rain', 'P', [-18, -11, 123, 143], DJF],
    ['Deserts', 'Sahara rain', 'P', [19, 30, -10, 32], Y], ['Deserts', 'Arabia rain', 'P', [16, 30, 37, 56], Y], ['Deserts', 'Thar rain', 'P', [24, 29, 67, 73], Y], ['Deserts', 'Patagonia lee rain', 'P', [-50, -40, -70, -65], Y],
    ['Rainforests', 'Congo rain', 'P', [-5, 4, 14, 29], Y], ['Rainforests', 'Borneo and Sumatra rain', 'P', [-6, 6, 95, 119], Y], ['Rainforests', 'Amazon rain', 'P', [-10, 3, -72, -52], Y], ['Rainforests', 'Brazil rain', 'P', [-25, 0, -65, -38], Y],
    ['Interiors', 'Siberia summer', 'T', [55, 68, 85, 130], JJA], ['Interiors', 'Siberia winter', 'T', [55, 68, 85, 130], DJF], ['Interiors', 'US Midwest winter', 'T', [41, 49, -100, -86], DJF], ['Interiors', 'central Australia summer', 'T', [-29, -20, 122, 140], DJF],
    ['Cold coasts', 'sea off Peru', 'S', [-16, -6, -84, -77], Y], ['Cold coasts', 'sea off Namibia', 'S', [-28, -18, 8, 14], Y], ['Cold coasts', 'sea off California', 'S', [28, 38, -126, -118], Y], ['Cold coasts', 'east Pacific cold tongue', 'S', [-4, 2, -110, -85], Y],
    ['Poles', 'Arctic land summer', 'T', [70, 83, -130, 130], JJA],
];
const { grid, fields: obs, koppen01 } = loadReferences(), G = grid.size, { gray, width, height } = loadEarthGrayscale();
const e = buildEarthMesh(gray, width, height, { N: 160000 }), n = e.mesh.numRegions, elevKm = new Float32Array(n);
for (let r = 0; r < n; r++) elevKm[r] = elevToHeightKm(e.r_elevation[r]);
const res = planetClimate({ xyz: e.r_xyz, elevKm, axes: 'y-up' }), { lat, lon, koppen } = res.cell, lf = res.surface.landFrac;
const F = { T: [res.months.T, obs.t2m, 1], P: [res.months.P, obs.precip, 1], S: [res.stages.temperature.monthlySL, obs.sst, 0] };
const rows = LIST.map(([group, what, k, [a0, a1, o0, o1], ms]) => {
    const [M, O, land] = F[k]; let m = 0, o = 0, w = 0;
    for (let c = 0; c < G; c++) {
        const la = grid.lat[Math.floor(c / grid.w)], lo = grid.lon[c % grid.w];
        if (la < a0 || la > a1 || lo < o0 || lo > o1 || (land ? lf[c] < 0.5 : lf[c] > 0.2)) continue;
        for (const q of ms) { const x = O[q * G + c], y = M[q * G + c]; if (x === x && y === y) { const cw = Math.cos(la * Math.PI / 180); m += cw * y; o += cw * x; w += cw; } }
    }
    return { group, what, k, model: m / w, real: o / w };
});
// Main-group match on other ways of counting (to set beside other tools' numbers), and the polar rule (issue #74)
const code = (i) => KOPPEN_CLASSES[i]?.code ?? '', maj = { all: [0, 0], noAntarctica: [0, 0] }, per = {}; let polar = 0, polarBad = 0;
for (let r = 0; r < n; r++) {
    if (!(elevKm[r] > 0)) continue;
    const t = truthAt01(koppen01, lat[r], lon[r]), a = code(koppen[r])[0];
    if (lat[r] > 75) { polar++; if (!'EB'.includes(a)) polarBad++; }
    if (!t) continue;
    const ok = code(t)[0] === a ? 1 : 0;
    maj.all[0] += ok; maj.all[1]++; if (lat[r] > -60) { maj.noAntarctica[0] += ok; maj.noAntarctica[1]++; const p = per[code(t)[0]] ??= [0, 0]; p[0] += ok; p[1]++; }
}
const pc = ([a, b]) => +(100 * a / b).toFixed(1);
const out = { rows, major: pc(maj.all), majorNoAntarctica: pc(maj.noAntarctica), groups: Object.fromEntries(Object.entries(per).map(([k, v]) => [k, pc(v)])), polarBad: pc([polarBad, polar]) };
if (process.argv.includes('--json')) console.log('JSON' + JSON.stringify(out));
else { for (const r of rows) console.log(r.group.padEnd(14), r.what.padEnd(30), r.model.toFixed(1).padStart(7), 'real', r.real.toFixed(1).padStart(7), r.k === 'P' ? 'mm/month' : '°C'); console.log(out.major, out.majorNoAntarctica, out.groups, out.polarBad); }
