// Sunlight at the top of the atmosphere: daily-mean insolation by latitude and time of year, for any axial tilt, any
// strength of sunlight and a round or stretched orbit. DOM-free.
//
// Calendar: t in months from the start of the month after the northern winter solstice (Earth: 1 January); month m
// is centred on t = m + 0.5. The northern spring equinox falls at t = 2.63 (Earth: 20 March).

export const SOLAR_CONSTANT = 1361;          // W/m²
export const EQUINOX_MONTH = 2.63;

/** Daily-mean insolation (W/m²) at latitude φ (radians) when the solar declination is δ (radians). */
export function dailyInsolation(phi, delta, S0 = SOLAR_CONSTANT) {
    const x = -Math.tan(phi) * Math.tan(delta);
    const h0 = x >= 1 ? 0 : x <= -1 ? Math.PI : Math.acos(x);           // hour angle of sunset (polar night / day)
    return (S0 / Math.PI) * (h0 * Math.sin(phi) * Math.sin(delta) + Math.cos(phi) * Math.cos(delta) * Math.sin(h0));
}

/** Solar declination (radians) at time t (months), for axial tilt in degrees. */
export function declination(t, tiltDeg) {
    const L = 2 * Math.PI * (t - EQUINOX_MONTH) / 12;                    // solar longitude
    return Math.asin(Math.sin(tiltDeg * Math.PI / 180) * Math.sin(L));
}

/** The orbit's settings as Earth has them, but for its slight stretch (0.0167), left out: a round orbit. */
export const ORBIT_DEFAULTS = Object.freeze({ tiltDeg: 23.44, sunlight: 1, eccentricity: 0, closestMonth: 0.1 });

/**
 * A planet's orbit: { tiltDeg, sunlight (× Earth's), eccentricity (0 round … < 1), closestMonth (when the planet is
 * nearest its sun, in months of the calendar above; Earth: 0.1, 4 January) } → the sun at any time of year:
 *   declination(t)   radians
 *   nearness(t)      sunlight at that distance, × the mean distance's: (a/r)²
 *   sun(phi, t)      daily-mean sunlight at latitude φ (radians), W/m²
 * Kepler: near its sun a planet moves fast, so the near season is short as well as strong. The spring equinox stays at
 * EQUINOX_MONTH, and the year keeps its length. A round orbit of sunlight 1 gives dailyInsolation's own numbers exactly.
 */
export function makeOrbit(options = {}) {
    const o = {}; for (const k in ORBIT_DEFAULTS) o[k] = options?.[k] ?? ORBIT_DEFAULTS[k];
    const { tiltDeg, sunlight, closestMonth } = o, e = Math.max(0, Math.min(0.9, o.eccentricity));
    const trueAnomaly = (t) => {
        const turn = (t - closestMonth) / 12, M = 2 * Math.PI * (turn - Math.round(turn));
        let E = M + e * Math.sin(M);
        for (let k = 0; k < 12; k++) E -= (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E));
        return 2 * Math.atan2(Math.sqrt(1 + e) * Math.sin(E / 2), Math.sqrt(1 - e) * Math.cos(E / 2));
    };
    const nuEquinox = e > 0 ? trueAnomaly(EQUINOX_MONTH) : 0, sinTilt = Math.sin(tiltDeg * Math.PI / 180);
    const decl = e > 0 ? (t) => Math.asin(sinTilt * Math.sin(trueAnomaly(t) - nuEquinox)) : (t) => declination(t, tiltDeg);
    const nearness = e > 0 ? (t) => ((1 + e * Math.cos(trueAnomaly(t))) / (1 - e * e)) ** 2 : () => 1;
    return {
        ...o, eccentricity: e, declination: decl, nearness,
        sun: (phi, t) => dailyInsolation(phi, decl(t), SOLAR_CONSTANT * sunlight * nearness(t)),
        /** Harmonics of the year the sunlight needs (two for Earth's; a stretched orbit or a steep tilt has sharper seasons). */
        harmonics: e > 0.05 || tiltDeg > 40 ? 4 : 2,
    };
}

/** How high the sun stands at latitude φ: the cosine of its zenith angle, averaged over the year's sunlight there (0–1). */
function sunHeight(orbit, phi) {
    let s = 0, n = 0;
    for (let k = 0; k < 24; k++) {
        const d = orbit.declination(k / 2), a = Math.sin(phi) * Math.sin(d), b = Math.cos(phi) * Math.cos(d), x = -a / Math.max(1e-9, b);
        const h0 = x >= 1 ? 0 : x <= -1 ? Math.PI : Math.acos(x), near = orbit.nearness(k / 2);
        s += near * (a * a * h0 + 2 * a * b * Math.sin(h0) + b * b * (h0 / 2 + Math.sin(2 * h0) / 4)); n += near * (a * h0 + b * Math.sin(h0));
    }
    return n > 0 ? s / n : 0;
}

/**
 * The latitude (degrees, 0–90) on Earth where the sun stands as high, over the year, as it does at each of these latitudes
 * on this planet. What depends on a low sun rather than on latitude itself (how much sunlight is reflected, a pole's damped
 * summer) goes by this: on a planet tilted past about 54° the poles get a high sun, and the equator a lower one. At Earth's
 * tilt on a round orbit it is the latitude itself, exactly.
 */
export function earthLikeLatitude(latDeg, orbit) {
    const abs = Float64Array.from(latDeg, Math.abs);
    if (orbit.tiltDeg === ORBIT_DEFAULTS.tiltDeg && !(orbit.eccentricity > 0)) return abs;
    const earth = makeOrbit(), step = 0.5, ref = Float64Array.from({ length: 181 }, (_, k) => sunHeight(earth, k * step * Math.PI / 180));
    return abs.map((la) => {
        const q = sunHeight(orbit, la * Math.PI / 180);
        if (q >= ref[0]) return 0;
        for (let k = 1; k < ref.length; k++) if (q >= ref[k]) return step * (k - 1 + (ref[k - 1] - q) / (ref[k - 1] - ref[k]));
        return 90;
    });
}

/**
 * Insolation per latitude row at NT evenly spaced times of year (t_k = 12·k / NT months).
 * @param {Float64Array} latDeg  row latitudes
 * @param {object} orbit  makeOrbit's
 * @returns {Float64Array} NT × rows, time-major
 */
export function insolationTable(latDeg, orbit, NT = 24) {
    const rows = latDeg.length, out = new Float64Array(NT * rows);
    for (let k = 0; k < NT; k++) {
        const delta = orbit.declination(12 * k / NT), S = SOLAR_CONSTANT * orbit.sunlight * orbit.nearness(12 * k / NT);
        for (let j = 0; j < rows; j++) out[k * rows + j] = dailyInsolation(latDeg[j] * Math.PI / 180, delta, S);
    }
    return out;
}
