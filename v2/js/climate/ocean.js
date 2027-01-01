// Ocean stage: wind-driven currents, and the heat they move — for the temperature stage. DOM-free.
//
//  • Gyres. The wind's stress on the sea, curled, drives a steady circulation: in the open ocean the Sverdrup
//    balance, closed by a narrow, fast current along each basin's western edge (Stommel's model:
//    r∇²Ψ + β ∂Ψ/∂x = curl τ / ρ₀ for the transport streamfunction Ψ, Ψ fixed along every coast). This gives the
//    Gulf Stream and the Kuroshio, and cold equatorward currents on the eastern side, on any map.
//  • Circumpolar channels. Where a whole latitude band is open sea (the Southern Ocean on Earth), the westerlies
//    drive an eastward current round the planet, balanced by friction; the landmasses on either side then sit at
//    different Ψ, which lets that current through.
//  • The sea's surface layer. Its temperature is worked out month by month as what it departs by from the temperature the
//    energy balance gives the sea (surfaceLayer): the Ekman drift and the top of the gyres carry warm and cold water
//    along; where the winds draw the surface water away (along coasts, at the equator) colder water wells up, as cold as
//    the thermocline there is shallow — and the same winds lift or press the thermocline; stronger winds evaporate more;
//    low cloud shades cool seas under sinking air; the sea keeps its slow seasons beside a continent; and the air draws it
//    all back to its latitude's temperature (OCEAN_AIR_SEA). The temperature stage takes the heat this moves into its
//    energy balance and the sea's own warmth or cold on top of it, and the winds carry that inland (a mild Europe, cool
//    California and Namib coasts).
//  • Seasons (plans/V1_NEW_CLIMATE_PLAN.md, "Seasonal currents"). The model is linear in the wind stress, so it is solved
//    for the year's mean stress and for its annual cycle (the first harmonic, two more solves), and each month's
//    gyres are the mean plus that month's part of the cycle. Real gyres adjust to the wind over months near the
//    equator but years at midlatitudes (the planetary waves that set them up are slow there), so the seasonal part is
//    whole in the tropics and fades out poleward (OCEAN_SEASON_FULL_DEG → OCEAN_SEASON_ZERO_DEG): the monsoon seas'
//    currents reverse (the Somali Current), the equatorial currents swell and ebb, the great gyres hold steady. The
//    Ekman transport answers each month's wind at once at every latitude, so the upwelling follows the month (the
//    summer monsoon's cold Arabian Sea, California's spring and summer). The heat they carry is monthly too.
//  • The overturning. Warm surface water also flows poleward to the seas that open onto the polar ocean, sinks there
//    and gives up its heat (the North Atlantic Drift: a mild north-west Europe, an ice-free Norwegian Sea). It forms in
//    a hemisphere's seas that reach the polar ocean through open water from the midlatitudes (the Atlantic through the
//    Nordic seas; little to the Pacific, behind the narrow Bering Strait) and not beyond a circumpolar channel (its current
//    blocks the way, as the Antarctic Circumpolar Current does). The water gives its heat up all along its way to the
//    polar sea (the subpolar and Nordic seas, the Barents Sea), and little in the polar sea itself: there it sinks
//    below a cold, fresh surface layer (the Arctic's halocline) that keeps its heat from the ice.

import { LatLonGrid, coarsenField, refineField, refineForDrawing } from './grid.js';
import { HelmholtzSolver } from './solver.js';
import { PARAMS } from './config.js';

const OMEGA_ROT = 7.292e-5;
const R_PLANET = 6.371e6;
const RHO_AIR = 1.2, RHO_SEA = 1025, CP_SEA = 3990;
const DRAG_COEFF = 1.3e-3;           // air–sea drag coefficient
const DEG = Math.PI / 180;
const SEA_MAX_C = 42;                // °C: no month's sea is hotter — evaporation, growing ≈ 7 % a degree, holds it there (the
                                     //   energy balance alone took the polar seas of a tipped-over planet past 100)
const MOC_FROM_DEG = 40;             // the overturning's heat is released poleward of this latitude …
const MOC_FULL_DEG = 55;             // … fully from here …
const MOC_POLAR_DEG = 75;            // … in seas connected to the polar sea (poleward of this) …
const MOC_REACH_KM = 2500;           // … all along the way there from MOC_FROM_DEG, less in seas off the way (e-folding
                                     //   per km of detour by sea) …
const MOC_POLAR_FADE_KM = 600;       // … and fading past MOC_POLAR_DEG into the polar sea (e-folding), where the water
                                     //   sinks below a cold, fresh surface layer (Atlantic water under the Arctic halocline)
const MOC_GATEWAY_KM = 300;          // … through gateways about this wide or wider (the Fram Strait ≈ 450 km, the Barents
                                     //   opening ≈ 750); narrower straits (Bering, 85 km) pass on less of it

/**
 * stage(ctx, circulation, temperature) → fields on the core grid (G): psi (Sv), u, v (surface current, m/s), qflux (W/m²: the
 * heat the sea's currents, upwelling and overturning bring its surface layer), upwelling (m/day), thermocline (m) — the
 * year's means — and monthly (12 × G, mid-month): { u, v, qflux, upwelling, anom (°C: the sea over the energy balance's
 * temperature), depth (the thermocline, m), base (that temperature), ease (W/m²/K, yearly: how the upwelling's cooling
 * eases as the sea cools — the energy balance takes it with the heat) }, channels, ms.
 */
/**
 * Heat of the overturning (W/m², G): per hemisphere without a circumpolar channel, the sea poleward of MOC_FROM_DEG
 * connected to the polar sea (≥ MOC_POLAR_DEG) gets the heat, weighted by a ramp from MOC_FROM_DEG to MOC_FULL_DEG,
 * by e^{−(distance by sea from where the water comes in at MOC_FROM_DEG + distance by sea from the polar sea)/
 * MOC_REACH_KM} — the same all along the way to the polar sea, less in the seas off it — and by e^{−(km past
 * MOC_POLAR_DEG)/MOC_POLAR_FADE_KM}: given up on the way (the subpolar and Nordic seas, the Barents Sea), little in the
 * polar sea itself. (Weighted by the distance from the polar sea alone, more than half of it went into the polar sea
 * north of 75°: ≈ 60 W/m² over the Arctic Ocean against an observed 2–4 under the ice (Maykut & Untersteiner 1971;
 * Krishfield & Perovich 2005) — an Arctic open from August to November, its coasts continental where they are tundra.)
 * (The same heat is taken from all the sea evenly, with the rest of the ocean's net, below: taking it from the
 * hemisphere's tropics alone cooled them enough to move the rain belts.)
 */
function overturningHeat(g, isSea, channels, pw) {
    const G = g.size, w = g.w, h = g.h, dRad = g.step * DEG;
    const q = new Float64Array(G);
    if (!(pw > 0)) return q;
    const area = (j) => R_PLANET * R_PLANET * dRad * dRad * Math.cos(g.lat[j] * DEG);
    const stepKm = g.step * 111.2;
    // distance by sea (breadth-first, ≈ km) from the cells in `queue`, over the sea cells `ok` allows; each step out of a
    // cell × cost(cell), if given
    const seaDistance = (queue, ok, cost = null) => {
        const dist = new Float64Array(G).fill(Infinity);
        for (const c of queue) dist[c] = 0;
        for (let k = 0; k < queue.length; k++) {
            const c = queue[k], j = Math.floor(c / w), i = c % w, f = cost ? cost(c) : 1;
            const nb = [j * w + (i + 1) % w, j * w + (i - 1 + w) % w, j > 0 ? c - w : -1, j < h - 1 ? c + w : -1];
            for (const n of nb) {
                if (n < 0 || !isSea[n] || !ok(n)) continue;
                const d = dist[c] + f * (n === c - w || n === c + w ? stepKm : stepKm * Math.cos(g.lat[j] * DEG));
                if (d < dist[n]) { dist[n] = d; queue.push(n); }
            }
        }
        return dist;
    };
    // Going on through narrow sea counts as farther: × (MOC_GATEWAY_KM / the sea's width there)², width ≈ twice the
    // distance from land — a strait narrower than a gateway passes the water on only in part (Bering, 85 km: the
    // Pacific's share falls from about a fifth to a tenth), smoothly, and where every way is narrow the heat still goes
    // the same ways as before.
    // (A step out of a cell costs that cell's narrowness, so the sea along a coast is reached at the open sea's cost.)
    const land = [];
    for (let c = 0; c < G; c++) if (!isSea[c]) land.push(c);
    const fromLand = seaDistance(land, () => true);
    const narrow = (c) => { const x = MOC_GATEWAY_KM / (2 * Math.max(1, fromLand[c])); return x > 1 ? x * x : 1; };
    for (const s of [1, -1]) {
        // a channel between the midlatitudes and the polar sea blocks it (an open polar cap is not one)
        if (channels.some(ch => [ch.jStart, ch.jEnd].some(jj => s * g.lat[jj] > 0 && s * g.lat[jj] < MOC_POLAR_DEG))) continue;
        // the seas poleward of MOC_FROM_DEG connected to the polar sea …
        const polar = [];
        for (let j = 0; j < h; j++) if (s * g.lat[j] >= MOC_POLAR_DEG) for (let i = 0; i < w; i++) { const c = j * w + i; if (isSea[c]) polar.push(c); }
        const fromPolar = seaDistance(polar, (n) => s * g.lat[Math.floor(n / w)] >= MOC_FROM_DEG, narrow);
        // … and in them, the distance from where the warm water comes in: their first row poleward of MOC_FROM_DEG. On the
        // way from there to the polar sea the two distances add up to the way's length; off it (a bay the current does
        // not run through) to more.
        const entry = [];
        for (let j = 0; j < h; j++) {
            const la = s * g.lat[j];
            if (la >= MOC_FROM_DEG && la < MOC_FROM_DEG + g.step) for (let i = 0; i < w; i++) { const c = j * w + i; if (fromPolar[c] < Infinity) entry.push(c); }
        }
        const along = seaDistance(entry, (n) => fromPolar[n] < Infinity, narrow);
        let wsum = 0;
        const wt = new Float64Array(G);
        for (let j = 0; j < h; j++) {
            const la = s * g.lat[j];
            const ramp = Math.max(0, Math.min(1, (la - MOC_FROM_DEG) / (MOC_FULL_DEG - MOC_FROM_DEG)));
            const into = Math.exp(-Math.max(0, la - MOC_POLAR_DEG) * 111.2 / MOC_POLAR_FADE_KM);
            for (let i = 0; i < w; i++) {
                const c = j * w + i; if (!isSea[c]) continue;
                if (la >= MOC_FROM_DEG && along[c] < Infinity) { wt[c] = ramp * ramp * (3 - 2 * ramp) * Math.exp(-(along[c] + fromPolar[c]) / MOC_REACH_KM) * into; wsum += wt[c] * area(j); }
            }
        }
        if (!(wsum > 0)) continue;
        const P = pw * 1e15;
        for (let j = 0; j < h; j++) { const la = s * g.lat[j]; for (let i = 0; i < w; i++) {
            const c = j * w + i; if (!isSea[c]) continue;
            if (wt[c] > 0) q[c] += P * wt[c] / wsum;
        } }
    }
    return q;
}

export function windDrivenOcean() {
    let layerState = null;                  // the surface layer's state from the round before (a start close to the answer)
    return (ctx, circ, temperature) => {
        const t0 = performance.now();
        const P = { ...PARAMS };
        const core = ctx.grid;
        const ratio = Math.round(P.OCEAN_GRID_DEG / core.step);
        const g = ratio > 1 ? new LatLonGrid(core.step * ratio) : core;
        const G = g.size, w = g.w, h = g.h;
        const co = (f) => coarsenField(core, g, ratio, f);
        const land = co(ctx.surface.landFrac);
        const isSea = new Uint8Array(G);
        for (let c = 0; c < G; c++) isSea[c] = land[c] < 0.5 ? 1 : 0;
        const dRad = g.step * DEG;
        const cosLat = Float64Array.from(g.lat, l => Math.cos(l * DEG));

        // ── Each month's wind stress (from the monthly winds: τ = ρ_a C_d |U| U) and sea temperature, and their means ──
        const tx = new Float64Array(G), ty = new Float64Array(G), sst = new Float64Array(G);
        const txM = new Float64Array(12 * G), tyM = new Float64Array(12 * G), sstM = new Float64Array(12 * G);
        const uM = new Float64Array(G), vM = new Float64Array(G), tM = new Float64Array(G);
        for (let m = 0; m < 12; m++) {
            uM.set(co(circ.u.subarray(m * core.size, (m + 1) * core.size)));
            vM.set(co(circ.v.subarray(m * core.size, (m + 1) * core.size)));
            tM.set(co(temperature.seaBase.subarray(m * core.size, (m + 1) * core.size)));
            for (let c = 0; c < G; c++) {
                // bulk stress with the storms the monthly mean leaves out: the typical speed, not the mean vector's
                const s = Math.sqrt(uM[c] * uM[c] + vM[c] * vM[c] + P.OCEAN_GUST_MS * P.OCEAN_GUST_MS), k = m * G + c;
                txM[k] = RHO_AIR * DRAG_COEFF * s * uM[c]; tyM[k] = RHO_AIR * DRAG_COEFF * s * vM[c]; sstM[k] = Math.max(-1.8, Math.min(SEA_MAX_C, tM[c]));
                tx[c] += txM[k] / 12; ty[c] += tyM[k] / 12; sst[c] += sstM[k] / 12;
            }
        }
        // the stress's annual cycle: its first harmonic, x(t) ≈ x̄ + 2(x₁ᵣ cos θ − x₁ᵢ sin θ), θ = 2πt/12, month m at t = m + ½
        const seasonal = P.OCEAN_SEASON_SCALE > 0;
        const phase = m => 2 * Math.PI * (m + 0.5) / 12;
        const tx1r = new Float64Array(G), tx1i = new Float64Array(G), ty1r = new Float64Array(G), ty1i = new Float64Array(G);
        if (seasonal) for (let m = 0; m < 12; m++) {
            const cm = Math.cos(phase(m)) / 12, sm = Math.sin(phase(m)) / 12;
            for (let c = 0; c < G; c++) { const k = m * G + c; tx1r[c] += txM[k] * cm; tx1i[c] -= txM[k] * sm; ty1r[c] += tyM[k] * cm; ty1i[c] -= tyM[k] * sm; }
        }

        // ── Wind-stress curl (N/m³) ──
        const curlOf = (sx, sy) => {
            const out = new Float64Array(G);
            for (let j = 0; j < h; j++) {
                const cj = Math.max(0.05, cosLat[j]);
                for (let i = 0; i < w; i++) {
                    const c = j * w + i;
                    const dtydl = (sy[j * w + (i + 1) % w] - sy[j * w + (i - 1 + w) % w]) / (2 * dRad);
                    const txN = j > 0 ? sx[c - w] * cosLat[j - 1] : sx[c] * cosLat[j], txS = j < h - 1 ? sx[c + w] * cosLat[j + 1] : sx[c] * cosLat[j];
                    const dtxdp = (txN - txS) / ((j > 0 && j < h - 1 ? 2 : 1) * dRad);
                    out[c] = (dtydl - dtxdp) / (R_PLANET * cj);
                }
            }
            return out;
        };
        const curl = curlOf(tx, ty);

        // ── Circumpolar channels: latitude rows that are open sea all round; eastward current, friction-balanced ──
        const openRow = new Uint8Array(h);
        for (let j = 0; j < h; j++) { let all = true; for (let i = 0; i < w && all; i++) all = isSea[j * w + i] === 1; openRow[j] = all ? 1 : 0; }
        // transport per row (m³/s) of the channel's zonal-mean wind stress over friction; psiRef[j]: the Ψ a landmass
        // takes if it lies just north of row j (from the south pole)
        const channelsOf = (sx) => {
            let psiAcc = 0;
            const psiRef = new Float64Array(h), channels = [];
            for (let j = h - 1; j >= 0; j--) {
                if (openRow[j]) {
                    let txm = 0; for (let i = 0; i < w; i++) txm += sx[j * w + i]; txm /= w;
                    const U = txm / (RHO_SEA * P.OCEAN_CHANNEL_DRAG);     // depth-integrated eastward transport per width (m²/s)
                    psiAcc -= U * R_PLANET * dRad;                         // Ψ decreases northward for eastward flow (U = −∂Ψ/∂y)
                    if (!channels.length || channels[channels.length - 1].jEnd !== j + 1) channels.push({ jStart: j, jEnd: j, transport: 0 });
                    const ch = channels[channels.length - 1]; ch.jEnd = j; ch.transport += U * R_PLANET * dRad;
                }
                psiRef[j] = psiAcc;
            }
            return { psiRef, channels };
        };
        const { channels } = channelsOf(tx);

        // ── Stommel: −r∇²Ψ − 2Ω ∂Ψ/∂λ = −a² curl τ / ρ₀ over the sea; Ψ held at its coast value on land ──
        // (the solver's form σΨ − D∇²Ψ + (γu·∇)Ψ = f on the unit sphere; the β term as an eastward "advection"
        // coefficient −2Ω·a·cos φ; land by a large σ pinning Ψ to the landmass's value)
        const r = P.OCEAN_FRICTION;
        const sigma = new Float64Array(G), zeroI = new Float64Array(G), gu = new Float64Array(G), gv = new Float64Array(G);
        const pin = 1e3 * r / (dRad * dRad);
        for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
            const c = j * w + i;
            gu[c] = -2 * OMEGA_ROT * R_PLANET * cosLat[j];
            // land and the open channel rows are held at their Ψ (in a channel, the friction-balanced current)
            if (!(isSea[c] && !openRow[j])) sigma[c] = pin;
        }
        // friction: east–west sets the western boundary current's width; north–south kept small so the open ocean
        // keeps its Sverdrup balance (isotropic friction wide enough for the grid smears the gyres — Stommel box test)
        const solver = new HelmholtzSolver(g, P.OCEAN_FRICTION_NS, r);
        solver.setOperator(sigma, zeroI, gu, gv, 1);
        /** The gyres of a wind stress (linear in it): Ψ, and the depth-integrated transport U = −∂Ψ/∂y, V = ∂Ψ/∂x. */
        const gyres = (sx, sy, sCurl) => {
            const { psiRef } = channelsOf(sx);
            // Solve for the departure Ψ' from the held values (Ψ = Ψ_ref + Ψ'), so the convergence test measures the open
            // sea and not the large pinning terms: Ψ' = 0 where held, A·Ψ' = f − A·Ψ_ref over the sea.
            const f = new Float64Array(G), fi = new Float64Array(G);
            const psiRow = new Float64Array(G), psiRowI = new Float64Array(G), Aref = new Float64Array(G), ArefI = new Float64Array(G);
            for (let c = 0; c < G; c++) psiRow[c] = psiRef[Math.floor(c / w)];
            solver.apply(psiRow, psiRowI, Aref, ArefI);
            for (let c = 0; c < G; c++) f[c] = sigma[c] > 0 ? 0 : -R_PLANET * R_PLANET * sCurl[c] / RHO_SEA - Aref[c];
            const psi = new Float64Array(G), psiI = new Float64Array(G);
            // (to a millionth: the 1e-10 it had differed by a few millionths of a °C and no Köppen class on Earth or three
            // test planets, for ≈ 3 more V-cycles a solve)
            const stats = solver.solve(f, fi, psi, psiI, { maxCycles: 80, tol: 1e-6 });
            for (let c = 0; c < G; c++) psi[c] += psiRow[c];
            const U = new Float64Array(G), V = new Float64Array(G);
            for (let j = 0; j < h; j++) {
                const cj = Math.max(0.05, cosLat[j]);
                for (let i = 0; i < w; i++) {
                    const c = j * w + i;
                    if (!isSea[c]) continue;
                    const pn = j > 0 ? psi[c - w] : psi[c], ps = j < h - 1 ? psi[c + w] : psi[c];
                    U[c] = -(pn - ps) / ((j > 0 && j < h - 1 ? 2 : 1) * dRad * R_PLANET);
                    V[c] = (psi[j * w + (i + 1) % w] - psi[j * w + (i - 1 + w) % w]) / (2 * dRad * R_PLANET * cj);
                }
            }
            return { psi, U, V, stats };
        };
        const mean = gyres(tx, ty, curl), psi = mean.psi, U = mean.U, V = mean.V, solveStats = mean.stats;

        // ── Each month's currents: the mean, plus the month's part of the annual cycle where the gyres can follow it —
        // whole to OCEAN_SEASON_FULL_DEG, fading (smoothly) to nothing at OCEAN_SEASON_ZERO_DEG ──
        const UM = new Float64Array(12 * G), VM = new Float64Array(12 * G);
        for (let m = 0; m < 12; m++) { UM.set(U, m * G); VM.set(V, m * G); }
        if (seasonal) {
            const re = gyres(tx1r, ty1r, curlOf(tx1r, ty1r)), im = gyres(tx1i, ty1i, curlOf(tx1i, ty1i));
            const fade = new Float64Array(h);
            for (let j = 0; j < h; j++) {
                const x = Math.max(0, Math.min(1, (Math.abs(g.lat[j]) - P.OCEAN_SEASON_FULL_DEG) / Math.max(1e-6, P.OCEAN_SEASON_ZERO_DEG - P.OCEAN_SEASON_FULL_DEG)));
                fade[j] = P.OCEAN_SEASON_SCALE * (1 - x * x * (3 - 2 * x));
            }
            for (let m = 0; m < 12; m++) {
                const cm = 2 * Math.cos(phase(m)), sm = 2 * Math.sin(phase(m));
                for (let c = 0; c < G; c++) {
                    if (!isSea[c]) continue;
                    const k = m * G + c, fj = fade[Math.floor(c / w)];
                    UM[k] += fj * (re.U[c] * cm - im.U[c] * sm);
                    VM[k] += fj * (re.V[c] * cm - im.V[c] * sm);
                }
            }
        }

        /** The sea's mean temperature by latitude, smoothed over ≈ ±6° (rows without sea: the nearest row's poleward). */
        const rowsOf = (sstF) => {
            const seaRow = new Float64Array(h);
            for (let j = 0; j < h; j++) { let s = 0, n = 0; for (let i = 0; i < w; i++) { const c = j * w + i; if (isSea[c]) { s += sstF[c]; n++; } } seaRow[j] = n ? s / n : NaN; }
            for (let j = 0; j < h; j++) if (!(seaRow[j] === seaRow[j])) { let jj = j; while (jj > 0 && !(seaRow[jj] === seaRow[jj])) jj--; seaRow[j] = seaRow[jj] === seaRow[jj] ? seaRow[jj] : 0; }
            const rowSm = new Float64Array(h), rSm = Math.max(1, Math.round(6 / g.step));
            for (let j = 0; j < h; j++) { let s = 0, n = 0; for (let d = -rSm; d <= rSm; d++) { const jj = j + d; if (jj >= 0 && jj < h) { s += seaRow[jj]; n++; } } rowSm[j] = s / n; }
            return rowSm;
        };
        const fMin = 2 * OMEGA_ROT * Math.sin(5 * DEG);
        /** The Ekman transport of a stress (m²/s; zero on land) and its divergence (m/s: upwelling where positive). */
        const ekmanOf = (sx, sy) => {
            const Mx = new Float64Array(G), My = new Float64Array(G), div = new Float64Array(G);
            for (let j = 0; j < h; j++) {
                let fc = 2 * OMEGA_ROT * Math.sin(g.lat[j] * DEG);
                if (Math.abs(fc) < fMin) fc = fc < 0 ? -fMin : fMin;
                // (near the equator a north–south stress drives a downwind drift, not a sideways one: its Ekman part fades
                // within OCEAN_EKMAN_TAUY_DEG — taken at face value with the clamped f, the monsoons' cross-equatorial
                // winds welled the east Indian Ocean up cold and set its winds and thermocline the Pacific's way round)
                const fadeY = 1 - Math.exp(-((g.lat[j] / P.OCEAN_EKMAN_TAUY_DEG) ** 2));
                for (let i = 0; i < w; i++) {
                    const c = j * w + i;
                    if (!isSea[c]) continue;
                    Mx[c] = fadeY * sy[c] / (RHO_SEA * fc); My[c] = -sx[c] / (RHO_SEA * fc);
                }
            }
            for (let j = 0; j < h; j++) {
                const cj = Math.max(0.05, cosLat[j]), dx = dRad * R_PLANET * cj, dy = dRad * R_PLANET;
                for (let i = 0; i < w; i++) {
                    const c = j * w + i;
                    if (!isSea[c]) continue;
                    const ce = j * w + (i + 1) % w, cw = j * w + (i - 1 + w) % w, cn = j > 0 ? c - w : -1, cs = j < h - 1 ? c + w : -1;
                    // (land neighbours carry no Ekman transport)
                    div[c] = (Mx[ce] - Mx[cw]) / (2 * dx) + ((cn >= 0 ? My[cn] * cosLat[j - 1] : 0) - (cs >= 0 ? My[cs] * cosLat[j + 1] : 0)) / (2 * dy * cj);
                }
            }
            return { Mx, My, div };
        };

        // ── The coastal cells: where the Ekman drift straight offshore draws water up from below ──
        const isCoast = new Uint8Array(G);
        for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
            const c = j * w + i;
            if (isSea[c] && (!isSea[j * w + (i + 1) % w] || !isSea[j * w + (i - 1 + w) % w] || (j > 0 && !isSea[c - w]) || (j < h - 1 && !isSea[c + w]))) isCoast[c] = 1;
        }

        // A coast drives upwelling only if there is enough of it: round a small island the water pushed offshore on one
        // side is made up from the other, so a coastal cell's upwelling is weighted by the land within the zone around it
        // (full from OCEAN_COAST_LAND_SHARE of it: a continent's coast; little round a small island in open sea).
        const coastFull = new Float64Array(G);
        {
            const landF = Float64Array.from(isSea, v => 1 - v), tmp = new Float64Array(G);
            const ry = Math.max(1, Math.round(P.OCEAN_COAST_KM * 1000 / (dRad * R_PLANET)));
            for (let j = 0; j < h; j++) {
                const rx = Math.min(w >> 1, Math.max(1, Math.round(P.OCEAN_COAST_KM * 1000 / (dRad * R_PLANET * Math.max(0.05, cosLat[j])))));
                let sum = 0;
                for (let d = -rx; d <= rx; d++) sum += landF[j * w + ((d % w) + w) % w];
                for (let i = 0; i < w; i++) {
                    tmp[j * w + i] = sum / (2 * rx + 1);
                    sum += landF[j * w + (i + rx + 1) % w] - landF[j * w + ((i - rx) % w + w) % w];
                }
            }
            for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
                const c = j * w + i;
                if (!isCoast[c]) continue;
                let s = 0, n = 0;
                for (let d = -ry; d <= ry; d++) { const jj = j + d; if (jj >= 0 && jj < h) { s += tmp[jj * w + i]; n++; } }
                const x = Math.min(1, (s / n) / P.OCEAN_COAST_LAND_SHARE);
                coastFull[c] = x * x * (3 - 2 * x);
            }
        }

        // ── The thermocline's depth, from the year's winds ──
        // Upwelled water is as cold as the water under the warm surface layer — very cold where that layer is thin, hardly
        // colder than the surface where it is deep. Its depth h, row by row across each basin (shore to shore: land wider
        // than OCEAN_SHORE_KM along the row — a smaller island the ocean's slow adjustment passes round):
        //  • along the equator (within OCEAN_EQ_DEG, blended), tilted by the winds about the basin's mean depth
        //    OCEAN_THERMO_EQ_M — g′ ∂(h²/2)/∂x = τₓ/ρ: easterlies pile the warm water up in the west (the warm pool, the
        //    east Pacific's cold tongue — Bjerknes), westerlies in the east (the Indian Ocean). The equatorial ocean answers
        //    the winds over its whole waveguide, so τₓ there is their mean within OCEAN_EQ_DEG of the equator (the trades
        //    blow on either side of a calm rain belt as much as on it);
        //  • away from it, set by the gyres' Ekman pumping from the basin's eastern shore, where it is shallowest
        //    (OCEAN_THERMO_EAST_M): deep under the subtropical highs, shallow under the subpolar lows (Sverdrup:
        //    h² = h_E² + (2f²/βg′)∫(−w_E)dx).
        const thermoD = new Float64Array(G).fill(P.OCEAN_THERMO_EAST_M);
        {
            const ek = ekmanOf(tx, ty), hE2 = P.OCEAN_THERMO_EAST_M ** 2, h02 = P.OCEAN_THERMO_EQ_M ** 2, H_MIN = 20, H_MAX = 400;
            // (the waveguide's mean east–west stress, per longitude: weighted e^{−(lat/OCEAN_EQ_DEG)²}, over the sea)
            const txEq = new Float64Array(w);
            {
                const sw = new Float64Array(w);
                for (let j = 0; j < h; j++) {
                    const wt = Math.exp(-((g.lat[j] / P.OCEAN_EQ_DEG) ** 2));
                    if (wt < 0.05) continue;
                    for (let i = 0; i < w; i++) { const c = j * w + i; if (isSea[c]) { txEq[i] += wt * tx[c]; sw[i] += wt; } }
                }
                for (let i = 0; i < w; i++) txEq[i] = sw[i] > 0 ? txEq[i] / sw[i] : 0;
            }
            const seg = [], aEqs = [], aSvs = [];
            for (let j = 0; j < h; j++) {
                const la = g.lat[j], f = 2 * OMEGA_ROT * Math.sin(la * DEG), beta = Math.max(1e-13, 2 * OMEGA_ROT * Math.cos(la * DEG) / R_PLANET);
                const wEq = Math.exp(-((la / P.OCEAN_EQ_DEG) ** 2)), kEq = 2 / (RHO_SEA * P.OCEAN_GPRIME), kSv = 2 * f * f / (beta * P.OCEAN_GPRIME);
                const dx = dRad * R_PLANET * Math.max(0.05, cosLat[j]), minRun = Math.max(1, Math.round(P.OCEAN_SHORE_KM * 1000 / dx));
                // the row's shores: runs of land at least minRun cells long
                const shore = new Uint8Array(w);
                for (let i = 0; i < w; i++) {
                    if (isSea[j * w + i] || shore[i]) continue;
                    let len = 0; while (len < w && !isSea[j * w + (i + len) % w]) len++;
                    if (len >= minRun) for (let k = 0; k < len; k++) shore[(i + k) % w] = 1;
                }
                let i0 = shore.indexOf(1);
                const shoreless = i0 < 0;
                if (shoreless) i0 = 0;
                // each basin, westward from its eastern shore: the integrals, then the depth
                const flush = () => {
                    if (!seg.length) return;
                    let mEq = 0; for (const v of aEqs) mEq += v; mEq /= aEqs.length;
                    for (let q = 0; q < seg.length; q++) {
                        const hEq2 = h02 + kEq * (aEqs[q] - mEq), hSv2 = shoreless ? hE2 : hE2 + kSv * aSvs[q];
                        thermoD[seg[q]] = Math.sqrt(Math.max(H_MIN * H_MIN, Math.min(H_MAX * H_MAX, wEq * hEq2 + (1 - wEq) * hSv2)));
                    }
                    seg.length = 0; aEqs.length = 0; aSvs.length = 0;
                };
                let aEq = 0, aSv = 0;
                for (let k = 1; k <= w; k++) {
                    const i = ((i0 - k) % w + w) % w, c = j * w + i;
                    if (shore[i]) { flush(); aEq = 0; aSv = 0; continue; }
                    if (!isSea[c]) continue;                                   // (an island: passed round)
                    aEq += -txEq[i] * dx; aSv += -ek.div[c] * dx;
                    seg.push(c); aEqs.push(aEq); aSvs.push(aSv);
                }
                flush();
            }
        }

        // the overturning: OCEAN_OVERTURN_PW per hemisphere, released over the seas the polar ocean opens onto
        const qMoc = overturningHeat(g, isSea, channels, P.OCEAN_OVERTURN_PW);
        const layer = surfaceLayer(), q = new Float64Array(G), wUp = new Float64Array(G), qUp = new Float64Array(G);
        for (let m = 0; m < 12; m++) for (let c = 0; c < G; c++) { q[c] += layer.q[m * G + c] / 12; wUp[c] += layer.w[m * G + c] / 12; qUp[c] += layer.qUp[m * G + c] / 12; }

        /**
         * The sea's surface layer (OCEAN_LAYER_M deep), month by month to a repeating year: `a`, its temperature over the energy
         * balance's, from what the currents and the eddies carry, the water welling up, the wind's evaporation, the sea's own
         * heat store, low cloud and the overturning, against the air's pull; `d`, the thermocline's depth below it. Each month
         * is one implicit step (any strength of current stays stable), solved by sweeps over the sea cells. What is made
         * evenly over the whole sea is taken off (`net`): the ocean moves heat, it does not make it.
         */
        function surfaceLayer() {
            const C = RHO_SEA * CP_SEA, H = P.OCEAN_LAYER_M, dt = 365.25 / 12 * 86400, lam = P.OCEAN_AIR_SEA, tau = P.OCEAN_THERMO_DAYS * 86400, hE = P.OCEAN_THERMO_EAST_M;
            const cells = []; for (let c = 0; c < G; c++) if (isSea[c]) cells.push(c);
            const dy = dRad * R_PLANET, dxOf = Float64Array.from(cosLat, x => dRad * R_PLANET * Math.max(0.05, x));
            // the year's forcing, month by month
            const uE = new Float64Array(12 * G), vN = new Float64Array(12 * G), wOpen = new Float64Array(12 * G), wCoast = new Float64Array(12 * G), qWind = new Float64Array(12 * G), wMean = new Float64Array(G);
            const zone = Math.max(1, P.OCEAN_ZONE_KM * 1000);
            for (let m = 0; m < 12; m++) {
                const k0 = m * G, { Mx, My, div } = ekmanOf(txM.subarray(k0, k0 + G), tyM.subarray(k0, k0 + G));
                const sp = new Float64Array(G);
                for (let j = 0; j < h; j++) {
                    let s = 0, n = 0;
                    for (let i = 0; i < w; i++) { const c = j * w + i; if (!isSea[c]) continue; sp[c] = Math.sqrt(Math.hypot(txM[k0 + c], tyM[k0 + c]) / (RHO_AIR * DRAG_COEFF)); s += sp[c]; n++; }
                    const mean = n ? s / n : 0;
                    for (let i = 0; i < w; i++) {
                        const c = j * w + i; if (!isSea[c]) continue;
                        const T = sstM[k0 + c];
                        // evaporation by the wind beyond the latitude's: ρ L C_E (1 − rh) q_s(T) (|U| − mean)
                        qWind[k0 + c] = -P.OCEAN_WIND_EVAP * 17.5 * Math.exp(0.065 * (T - 27)) * Math.max(-6, Math.min(6, sp[c] - mean));
                        uE[k0 + c] = Mx[c] / H + P.OCEAN_SURF_SHARE * UM[k0 + c] / H;
                        vN[k0 + c] = My[c] / H + P.OCEAN_SURF_SHARE * VM[k0 + c] / H;
                        const ce = j * w + (i + 1) % w, cw = j * w + (i - 1 + w) % w, cn = j > 0 ? c - w : -1, cs = j < h - 1 ? c + w : -1;
                        if (isCoast[c]) {
                            // (the coastal cell takes the zone's upwelling, by the share of the cell the zone fills)
                            let M = 0;
                            if (!isSea[ce]) M -= Mx[c] / Math.max(zone, dxOf[j]);
                            if (!isSea[cw]) M += Mx[c] / Math.max(zone, dxOf[j]);
                            if (cn >= 0 && !isSea[cn]) M -= My[c] / Math.max(zone, dy);
                            if (cs >= 0 && !isSea[cs]) M += My[c] / Math.max(zone, dy);
                            wCoast[k0 + c] = P.OCEAN_COAST_JET * M * coastFull[c];
                        } else wOpen[k0 + c] = div[c];
                        wMean[c] += wOpen[k0 + c] / 12;
                    }
                }
            }
            // the sea's own heat store: the energy balance warms and cools a sea beside a continent with the land's air; its water
            // follows only as fast as the air can heat it. The open sea's own pace, by latitude: the cells far from land.
            const store = new Float64Array(12 * G), rowPace = new Float64Array(12 * h);
            {
                const far = new Float64Array(G); let front = [];
                for (let c = 0; c < G; c++) if (!isSea[c]) front.push(c); else far[c] = 15;
                for (let r = 1; r < 15 && front.length; r++) { const next = []; for (const c of front) { const j = (c / w) | 0, i = c % w; for (const n of [j * w + (i + 1) % w, j * w + (i - 1 + w) % w, j > 0 ? c - w : -1, j < h - 1 ? c + w : -1]) if (n >= 0 && far[n] > r) { far[n] = r; next.push(n); } } front = next; }
                const rs = Math.max(1, Math.round(4 / g.step)), pace = (m, c) => (sstM[((m + 1) % 12) * G + c] - sstM[((m + 11) % 12) * G + c]) / 2;
                for (let m = 0; m < 12; m++) {
                    const sm = new Float64Array(h), n = new Float64Array(h);
                    for (const c of cells) { const j = (c / w) | 0, f = (far[c] / 15) ** 2 * cosLat[j]; sm[j] += f * pace(m, c); n[j] += f; }
                    for (let j = 0; j < h; j++) { let s = 0, a = 0; for (let d = -rs; d <= rs; d++) { const jj = j + d; if (jj >= 0 && jj < h) { s += sm[jj]; a += n[jj]; } } rowPace[m * h + j] = a > 0 ? s / a : 0; }
                    for (const c of cells) store[m * G + c] = -P.OCEAN_STORE * C * H / dt * (pace(m, c) - rowPace[m * h + ((c / w) | 0)]);
                }
            }
            const sink = new Float64Array(12 * G);      // sinking air: pressure above the latitude's mean (0 … 1 at OCEAN_CLOUD_HPA)
            if (circ.slp) for (let m = 0; m < 12; m++) {     // (observed winds alone, in the checks: no pressure)
                const pm = co(circ.slp.subarray(m * core.size, (m + 1) * core.size));
                for (let j = 0; j < h; j++) { let s = 0; for (let i = 0; i < w; i++) s += pm[j * w + i] / w; for (let i = 0; i < w; i++) { const x = Math.max(0, Math.min(1, (pm[j * w + i] - s) / P.OCEAN_CLOUD_HPA)); sink[m * G + j * w + i] = x * x * (3 - 2 * x); } }
            }
            const cloudRow = new Float64Array(h), rowNow = new Float64Array(h), low = new Float64Array(G);
            for (let j = 0; j < h; j++) { const x = Math.max(0, Math.min(1, (50 - Math.abs(g.lat[j])) / 15)); cloudRow[j] = P.OCEAN_LOW_CLOUD * x * x * (3 - 2 * x); }
            const Tref = new Float64Array(h); { Tref.set(rowsOf(sst)); }
            const fresh = !layerState || layerState.G !== G;
            if (fresh) layerState = { G, a: new Float64Array(G), d: Float64Array.from(thermoD), net: new Float64Array(12) };
            const { a, d, net } = layerState, years = fresh ? 3 : 2;
            const out = { q: new Float64Array(12 * G), w: new Float64Array(12 * G), qUp: new Float64Array(12 * G), anom: new Float64Array(12 * G), depth: new Float64Array(12 * G) };
            const rhs = new Float64Array(G), diag = new Float64Array(G), aE = new Float64Array(G), aW = new Float64Array(G), aN = new Float64Array(G), aS = new Float64Array(G), wUpC = new Float64Array(G), sub = new Float64Array(G);
            const Kd = P.OCEAN_LAYER_MIX;
            for (let y = 0; y < years; y++) for (let m = 0; m < 12; m++) {
                const k0 = m * G;
                // low cloud over sea colder than its latitude's (Klein & Hartmann 1993)
                for (let j = 0; j < h; j++) { let s = 0, n = 0; for (let i = 0; i < w; i++) { const c = j * w + i; if (isSea[c]) { s += sstM[k0 + c] + a[c]; n++; } } rowNow[j] = n ? s / n : 0; }
                let lowSum = 0, lowArea = 0;
                for (const c of cells) { const j = (c / w) | 0; low[c] = -cloudRow[j] * sink[k0 + c] * Math.max(0, Math.min(10, rowNow[j] + P.OCEAN_CLOUD_K - sstM[k0 + c] - a[c])); lowSum += low[c] * cosLat[j]; lowArea += cosLat[j]; }
                for (const c of cells) low[c] -= lowSum / lowArea;
                for (const c of cells) {
                    const j = (c / w) | 0, i = c - j * w, Tb = sstM[k0 + c];
                    // the thermocline: lifted where the layer above it is drawn away, pushed down where water piles up, and
                    // drawn back to the year's depth by the ocean round it
                    const wc = wCoast[k0 + c], wo = wOpen[k0 + c];
                    d[c] = Math.max(15, Math.min(400, (d[c] + dt * (thermoD[c] / tau - wc - (wo - wMean[c]))) / (1 + dt / tau)));
                    const ww = wUpC[c] = Math.max(0, wc + wo * (1 - P.OCEAN_EQ_RETURN * Math.exp(-((g.lat[j] / 8) ** 2))));
                    const cold = P.OCEAN_COLD_DT * Math.max(0, Math.min(1, (Tref[j] - 2) / 20)) * Math.exp(-Math.max(0, d[c] - hE) / P.OCEAN_COLD_M);
                    sub[c] = Tref[j] - cold;
                    const ce = j * w + (i + 1) % w, cw = j * w + (i - 1 + w) % w, cn = j > 0 ? c - w : c, cs = j < h - 1 ? c + w : c, dx = dxOf[j];
                    const u = uE[k0 + c], v = vN[k0 + c];
                    const E = C * H * (Math.max(0, -u) / dx + Kd / (dx * dx)), W = C * H * (Math.max(0, u) / dx + Kd / (dx * dx));
                    const N = C * H * (Math.max(0, -v) / dy + Kd / (dy * dy)), So = C * H * (Math.max(0, v) / dy + Kd / (dy * dy));
                    aE[c] = isSea[ce] ? E : 0; aW[c] = isSea[cw] ? W : 0; aN[c] = isSea[cn] && cn !== c ? N : 0; aS[c] = isSea[cs] && cs !== c ? So : 0;
                    diag[c] = C * H / dt + lam + C * ww + aE[c] + aW[c] + aN[c] + aS[c];
                    // (the currents act on the whole temperature: the base's gradients drive, the anomaly is solved)
                    rhs[c] = C * H / dt * a[c] + C * ww * (sub[c] - Tb) + qWind[k0 + c] + store[k0 + c] + low[c] + qMoc[c] - net[m]
                        + aE[c] * (sstM[k0 + ce] - Tb) + aW[c] * (sstM[k0 + cw] - Tb) + aN[c] * (sstM[k0 + cn] - Tb) + aS[c] * (sstM[k0 + cs] - Tb);
                }
                for (let it = 0; it < 12; it++) {
                    const f = it & 1;
                    for (let n = 0; n < cells.length; n++) {
                        const c = cells[f ? cells.length - 1 - n : n], i = c % w, e = i === w - 1 ? c - i : c + 1, ww = i === 0 ? c + w - 1 : c - 1;
                        a[c] = (rhs[c] + aE[c] * a[e] + aW[c] * a[ww] + (aN[c] ? aN[c] * a[c - w] : 0) + (aS[c] ? aS[c] * a[c + w] : 0)) / diag[c];
                    }
                }
                let sum = 0, area = 0;
                for (const c of cells) {
                    const j = (c / w) | 0, i = c - j * w, e = i === w - 1 ? c - i : c + 1, ww = i === 0 ? c + w - 1 : c - 1, T = sstM[k0 + c] + a[c], t = (n) => sstM[k0 + n] + a[n] - T;
                    if (T < -1.8) a[c] = -1.8 - sstM[k0 + c];
                    const up = -C * wUpC[c] * Math.max(0, T - sub[c]);
                    const q0 = up + qMoc[c] + aE[c] * t(e) + aW[c] * t(ww) + (aN[c] ? aN[c] * t(c - w) : 0) + (aS[c] ? aS[c] * t(c + w) : 0);
                    out.q[k0 + c] = q0; out.qUp[k0 + c] = up; out.w[k0 + c] = wUpC[c]; out.anom[k0 + c] = a[c]; out.depth[k0 + c] = d[c];
                    sum += q0 * cosLat[j]; area += cosLat[j];
                }
                net[m] = sum / area;
                for (const c of cells) out.q[k0 + c] += low[c] - net[m];
            }
            // (upwelling eases as the surface cools toward the water below: the energy balance takes that answer with the heat)
            out.ease = new Float64Array(G); out.base = sstM;
            for (let m = 0; m < 12; m++) for (const c of cells) { const x = C * out.w[m * G + c]; out.ease[c] += x * lam / (lam + x) / 12; }
            return out;
        }

        // ── To the core grid ──
        const out = (src) => { const o = new Float32Array(core.size); refineField(g, core, ratio, src, o, 0); return o; };
        const outM = (src) => { const o = new Float32Array(12 * core.size); for (let m = 0; m < 12; m++) refineField(g, core, ratio, src.subarray(m * G, (m + 1) * G), o.subarray(m * core.size, (m + 1) * core.size), 0); return o; };
        const surf = (x, c) => (isSea[c % G] ? x / P.OCEAN_CURRENT_DEPTH_M : 0);
        const mapped = (src, fn) => { const o = new Float64Array(src.length); for (let c = 0; c < src.length; c++) o[c] = fn(src[c], c); return o; };   // (TypedArray map / from with a callback is slow)
        // (what only the pages draw — the currents and the upwelling: carried from the sea across its coasts and refined
        // smoothly, so no coarse cell's straight edge shows — grid.js refineForDrawing)
        const draw = (src) => { const o = new Float32Array(core.size); refineForDrawing(g, core, ratio, src, o, 0, isSea); return o; };
        const drawM = (src) => { const o = new Float32Array(12 * core.size); for (let m = 0; m < 12; m++) refineForDrawing(g, core, ratio, src.subarray(m * G, (m + 1) * G), o, m * core.size, isSea); return o; };
        // (the drawn fields are worked out when first asked for — only the pages ask, and only for the last round's)
        const lazy = (o, fields) => { for (const [k, make] of Object.entries(fields)) { let v; Object.defineProperty(o, k, { get: () => (v ??= make()), enumerable: true }); } return o; };
        return lazy({
            psi: out(mapped(psi, x => x / 1e6)), qflux: out(q), qUpwelling: out(qUp), qOverturning: out(qMoc),
            seaMask: out(Float64Array.from(isSea)), curl: out(curl),
            monthly: lazy({ qflux: outM(layer.q), anom: outM(layer.anom), depth: outM(layer.depth), ease: out(layer.ease), base: outM(layer.base) }, { u: () => drawM(mapped(UM, surf)), v: () => drawM(mapped(VM, surf)), upwelling: () => drawM(mapped(layer.w, x => x * 86400)) }),
            stress: { x: out(tx), y: out(ty) },
            channels: channels.map(ch => ({ fromLat: g.lat[ch.jStart], toLat: g.lat[ch.jEnd], transportSv: ch.transport / 1e6 })),
            solver: solveStats, ms: performance.now() - t0, source: 'wind-driven ocean',
        }, { u: () => draw(mapped(U, surf)), v: () => draw(mapped(V, surf)), upwelling: () => draw(mapped(wUp, x => x * 86400)), thermocline: () => draw(thermoD) });
    };
}
