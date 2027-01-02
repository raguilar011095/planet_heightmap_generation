// The Climate panel every tool shares (Generate, Import, Evolution): a climate to start from, the sliders — temperature,
// rain, seasons; and folded, the sun and the orbit — a sentence on what they make, and what came of them: the planet's
// average temperature, its rain and its ice, now and before the last change. The page mounts it into its Climate section
// and asks it for the climate's options; every control works on the climate alone, never on the land's history.
//
// Settings (each page's links, codes and files keep them; what is missing is Earth's, so everything shared before the
// orbit's controls opens as it was):
//   temp    W/m² of forcing, −30 … 30 (shown as the °C it comes to)     rain    −1 … 1: × 0.5 … 1.5 evaporation
//   tilt    axial tilt, whole °, 0 … 90 (23: Earth's 23.44)              sun     sunlight, % of Earth's, 80 … 120
//   orbit   eccentricity × 100, 0 … 40                                   near    the month nearest its sun, 0 … 11
//   frozen  1: starts as an ice world, and stays one if the sun cannot thaw it

export const CLIMATE_EARTH = Object.freeze({ temp: 0, rain: 0, tilt: 23, sun: 100, orbit: 0, near: 0, frozen: 0 });
const LIMITS = { temp: [-30, 30, 2], rain: [-1, 1, 0.1], tilt: [0, 90, 1], sun: [80, 120, 1], orbit: [0, 40, 5], near: [0, 11, 1], frozen: [0, 1, 1] };
const KEYS = Object.keys(CLIMATE_EARTH), ORBIT_KEYS = ['tilt', 'sun', 'orbit', 'near', 'frozen'];
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

/** Any settings made whole: numbers on their steps, within their ranges; what is missing, Earth's. */
export function cleanClimate(s = {}) {
    const out = {};
    for (const k of KEYS) {
        const [lo, hi, step] = LIMITS[k], v = Number(s[k] ?? CLIMATE_EARTH[k]);
        out[k] = Number.isFinite(v) ? +(lo + Math.round((Math.max(lo, Math.min(hi, v)) - lo) / step) * step).toFixed(2) : CLIMATE_EARTH[k];
    }
    if (!out.orbit) out.near = 0;                          // (a round orbit has no nearest month)
    return out;
}
/** The climate's options (v2/js/climate/climate.js planetClimate). */
export function climateOptionsOf(s) {
    const o = { greenhouseWm2: s.temp, precipScale: Math.max(0, 1 + 0.5 * s.rain) };
    if (s.tilt !== CLIMATE_EARTH.tilt) o.tiltDeg = s.tilt;
    if (s.sun !== 100) o.sunlight = s.sun / 100;
    if (s.orbit) { o.eccentricity = s.orbit / 100; o.closestMonth = s.near + 0.5; }
    if (s.frozen) o.startFrozen = true;
    return o;
}
/** One string per climate: 'temp|rain', as it always was, and the orbit's settings after it where they are not Earth's. */
export const climateKeyOf = (s) => `${s.temp}|${s.rain}` + (ORBIT_KEYS.some((k) => s[k] !== CLIMATE_EARTH[k]) ? `|${ORBIT_KEYS.map((k) => s[k]).join('|')}` : '');
export function climateFromKey(key) {
    const [temp, rain, ...rest] = String(key ?? '').split('|').map(Number);
    return cleanClimate({ temp: temp || 0, rain: rain || 0, ...(rest.length === ORBIT_KEYS.length ? Object.fromEntries(ORBIT_KEYS.map((k, i) => [k, rest[i]])) : {}) });
}
/** A link's parameters: only what is not Earth's. (greenhouse, rain: as links have always had them.) */
export const climateToQuery = (s) => (s.temp ? `&greenhouse=${s.temp}` : '') + (s.rain ? `&rain=${s.rain}` : '') + ORBIT_KEYS.filter((k) => s[k] !== CLIMATE_EARTH[k]).map((k) => `&${k}=${s[k]}`).join('');
export function climateFromQuery(url) {
    const s = {}, temp = url.get('greenhouse') ?? (url.get('temp') !== null ? 2 * Number(url.get('temp')) : null);      // (temp=: an older link's slider, in °C)
    if (temp !== null) s.temp = temp;
    if (url.get('rain') !== null) s.rain = url.get('rain');
    for (const k of ORBIT_KEYS) if (url.get(k) !== null) s[k] = url.get(k);
    return cleanClimate(s);
}

// ── the climates to start from ──
const PRESETS = [
    ['earth', 'Earth-like', {}],
    ['iceage', 'Ice age', { temp: -12 }],
    ['hothouse', 'Hothouse', { temp: 20 }],
    ['desert', 'Desert world', { temp: 6, rain: -1 }],
    ['wet', 'Rainy world', { temp: 6, rain: 1 }],
    ['still', 'No seasons', { tilt: 0 }],
    ['strong', 'Strong seasons', { tilt: 45 }],
    ['tipped', 'Tipped on its side', { tilt: 90 }],
    ['orbit', 'Long winter, short summer', { orbit: 30, near: 6, sun: 96 }],
    ['frozen', 'Frozen planet', { frozen: 1 }],
].map(([id, label, s]) => ({ id, label, s: cleanClimate(s) }));
const presetOf = (s) => PRESETS.find((p) => KEYS.every((k) => p.s[k] === s[k])) ?? null;

// ── in words ──
// What the Temperature slider comes to, °C: the planet's average on Earth and on a generated supercontinent world (their
// mean), worked out with everything else Earth's. A cooling is amplified by the ice, and past about −26 runs away.
const WARMTH = [[-26, -25], [-20, -17.5], [-10, -8], [-5, -4], [0, 0], [10, 7], [20, 12.5], [30, 18.5]];
function warmthOf(w) {
    if (w < WARMTH[0][0]) return null;
    for (let i = 1; i < WARMTH.length; i++) { const [x1, y1] = WARMTH[i], [x0, y0] = WARMTH[i - 1]; if (w <= x1) return y0 + (y1 - y0) * (w - x0) / (x1 - x0); }
    return WARMTH.at(-1)[1];
}
const signed = (v, unit) => `${v > 0 ? '+' : v < 0 ? '−' : ''}${Math.abs(v)}${unit}`;
const swingOf = (orbit) => ((100 + orbit) / (100 - orbit)) ** 2;
const VALUE = {
    temp: (s) => { const t = warmthOf(s.temp); return !s.temp ? 'As Earth' : t === null ? 'Freezes over' : `about ${signed(Math.round(t), ' °C')}`; },
    rain: (s) => (s.rain ? signed(Math.round(50 * s.rain), '%') : 'As Earth'),
    tilt: (s) => (s.tilt === 23 ? '23° · Earth' : `${s.tilt}°`),
    sun: (s) => (s.sun === 100 ? 'As Earth' : `${s.sun}%`),
    orbit: (s) => (s.orbit ? `sun varies ×${swingOf(s.orbit).toFixed(1)}` : 'Round'),
};
/** What the settings make, in a sentence or two. */
export function climateWords(s) {
    const out = [];
    if (s.tilt <= 5) out.push('Hardly any seasons: every month is much like the next.');
    else if (s.tilt < 18) out.push('Gentle seasons.');
    else if (s.tilt > 54) out.push(`Over the year the poles get more sun than the equator: summers of endless day and winters of endless night, and the cold gathers round the equator${s.tilt >= 75 ? ' instead' : ''}.`);
    else if (s.tilt > 30) out.push('Strong seasons: hot summers and hard winters, far into the tropics.');
    if (s.orbit) {
        const m = MONTHS[s.near], north = s.near >= 3 && s.near <= 8;
        out.push(`The whole planet gets its strongest sun around ${m}, ×${swingOf(s.orbit).toFixed(1)} the weakest. ${north ? 'The north has short, hot summers and long, cold winters; the south is milder.' : 'The south has short, hot summers and long, cold winters; the north is milder.'}`);
    }
    const t = warmthOf(s.temp);
    if (s.frozen) out.push('It starts as an ice world, and stays one unless it is warm enough to thaw.');
    else if (t === null || s.sun <= 85) out.push('Too cold to hold its seas open: the ice reaches the equator.');
    else if (s.temp <= -20 || s.sun <= 90) out.push('Deep cold: ice sheets and sea ice far from the poles.');
    return out.join(' ');
}

// ── what came of it ──
/** The planet in three numbers, from a climate's 1° grid (v2/js/evolution/climate-fields.js): its average temperature at sea
 *  level (°C), the rain on its land (mm a year), and the share of it under snow or ice through the year (%). */
export function climateFigures(C) {
    if (!C?.T?.year || !C.P?.year || !C.grid) return null;
    const { w, h } = C.grid;
    let T = 0, P = 0, ice = 0, all = 0, land = 0;
    for (let j = 0; j < h; j++) {
        const a = Math.cos((0.5 - (j + 0.5) / h) * Math.PI);
        for (let i = 0; i < w; i++) {
            const c = j * w + i, t = C.T.year[c];
            if (t !== t) continue;
            T += a * t; all += a;
            if (C.sea[c]) ice += a * (C.seaIce?.year?.[c] ?? C.ice?.[c] ?? 0);
            else { P += a * 12 * C.P.year[c]; land += a; ice += a * Math.max(C.iceSheet?.[c] ?? 0, C.snow?.year?.[c] ?? 0); }
        }
    }
    return all ? { temp: T / all, rain: land ? P / land : 0, ice: 100 * ice / all } : null;
}
const FIGURES = [['temp', 'Temperature', (v) => `${v < 0 && Math.round(v) ? '−' : ''}${Math.abs(Math.round(v))} °C`], ['rain', 'Yearly rain', (v) => `${(Math.round(v / 10) * 10).toLocaleString()} mm`], ['ice', 'Snow, ice', (v) => `${Math.round(v)}%`]];

const tip = (text) => `<span class="tip" data-tip="${text.replace(/&/g, '&amp;').replace(/"/g, '&quot;')}">?</span>`;
const row = (key, id, label, tipText, [left, right]) => `
    <div class="cg">
        <label for="s${id}">${label} ${tip(tipText)} <span class="v" id="v${id}"></span></label>
        <input type="range" id="s${id}" data-climate="${key}" min="${LIMITS[key][0]}" max="${LIMITS[key][1]}" step="${LIMITS[key][2]}" value="${CLIMATE_EARTH[key]}">
        <div class="slider-hint"><span>${left}</span><span>${right}</span></div>
    </div>`;

/**
 * Mount the panel into `body` (the Climate section's), its one-line summary into `summary`.
 * `note`: what a change does on this page; `onInput(settings)`: while a slider moves; `onChange(settings)`: a change made
 * (a slider let go, a climate picked) — the page works the climate out again.
 */
export function mountClimatePanel(body, { summary = null, note = '', onInput = () => {}, onChange = () => {} } = {}) {
    body.classList.add('climate-panel');
    body.innerHTML = `
    <div class="cg">
        <label for="climatePreset">Start from ${tip('A climate to begin with: pick one, then move the sliders from there. Earth-like puts everything back')}</label>
        <select id="climatePreset">${PRESETS.map((p) => `<option value="${p.id}">${p.label}</option>`).join('')}<option value="own" hidden>Your own</option></select>
    </div>
    ${row('temp', 'Tmp', 'Temperature', 'Warms or cools the whole planet. The °C is about what the planet’s average comes to; each world answers a little differently (see the result below). Snow and ice amplify a cooling: near the cold end the whole planet freezes over. Warm worlds are wetter, cold ones drier', ['Colder', 'Warmer'])}
    ${row('rain', 'Prc', 'Rain', 'More or less water taken up from the seas and the land, so about this much more or less rain overall. Where it falls still follows the winds and the mountains', ['Drier', 'Wetter'])}
    ${row('tilt', 'Tlt', 'Seasons', 'How far the planet leans: its axial tilt. 0° has no seasons, Earth’s 23° has ours, and past 54° the poles get more sun over the year than the equator', ['None', 'Extreme'])}
    <details class="climate-more" id="climateMoreSet">
        <summary>Sun and orbit</summary>
        ${row('sun', 'Sun', 'Sunlight', 'How strong its sun is, as a share of Earth’s. Small steps matter: 95% is about 9 °C colder, 105% about 8 °C warmer, and at 85% the planet freezes over', ['Dimmer', 'Brighter'])}
        ${row('orbit', 'Orb', 'Orbit', 'How stretched the orbit is. On a round one the sun is as strong all year; on a stretched one the whole planet warms as it comes near its sun and cools as it swings away. (×2.3 is an eccentricity of 0.2; Earth’s is 0.017, nearly round)', ['Round', 'Stretched'])}
        <div class="cg" id="nearRow" hidden>
            <label for="sNer">Nearest its sun in ${tip('The month the planet passes closest to its sun. That half of the year is stronger and shorter: in July it sharpens the north’s seasons and softens the south’s; in January, the other way round')}</label>
            <select id="sNer" data-climate="near">${MONTHS.map((m, i) => `<option value="${i}">${m}</option>`).join('')}</select>
        </div>
        <label class="toggle-label"><input type="checkbox" id="sFrz" data-climate="frozen"><span class="toggle-track"><span class="toggle-thumb"></span></span>Start as an ice world ${tip('White ice throws the sunlight back, so a planet that has frozen over stays frozen under a sun that would keep it warm. Turn Temperature or Sunlight up to see what it takes to thaw it')}</label>
    </details>
    <p class="climate-words" id="climateWords" hidden></p>
    <div class="climate-result" id="climateResult" aria-live="polite" hidden></div>
    <div class="climate-land" id="climateLand" hidden>
        <div class="climate-land-row is-done"><b>Climate maps</b><span id="climateLandMaps"></span></div>
        <div class="climate-land-row"><b id="climateLandWhat"></b><span>climate before</span></div>
        <p>Found one you like? <b>Update the land</b>, the main button, brings the rest along (<span id="climateLandCost"></span>).</p>
    </div>
    ${note ? `<div class="climate-hint">${note}</div>` : ''}`;
    const $ = (id) => body.querySelector(`#${id}`), s = { ...CLIMATE_EARTH }, controls = [...body.querySelectorAll('[data-climate]')];
    const ID = { temp: 'Tmp', rain: 'Prc', tilt: 'Tlt', sun: 'Sun', orbit: 'Orb' };
    let now = null, before = null, nowId = null, nowOf = null, busy = false, lastPreset = 'earth';

    const line = () => {
        const p = presetOf(s);
        if (p) return p.label;
        return [s.temp && VALUE.temp(s), s.rain && `${VALUE.rain(s)} rain`, s.tilt !== 23 && `${s.tilt}° tilt`, s.sun !== 100 && `${s.sun}% sun`, s.orbit && 'stretched orbit', s.frozen && 'ice world'].filter(Boolean).join(' · ');
    };
    /** The controls and the words, from the settings. */
    function show() {
        for (const el of controls) {
            const k = el.dataset.climate;
            if (el.type === 'checkbox') el.checked = !!s[k]; else if (Number(el.value) !== s[k]) el.value = s[k];
        }
        for (const [k, id] of Object.entries(ID)) { const t = VALUE[k](s); $(`v${id}`).textContent = t; $(`s${id}`).setAttribute('aria-valuetext', t); }
        $('nearRow').hidden = !s.orbit;
        const p = presetOf(s);
        lastPreset = $('climatePreset').value = p?.id ?? 'own';
        const words = climateWords(s);
        $('climateWords').textContent = words; $('climateWords').hidden = !words;
        if (summary) summary.textContent = line();
    }
    function showResult() {
        const el = $('climateResult');
        el.hidden = !now && !busy;
        el.classList.toggle('busy', busy);
        const cmp = before && now;
        el.innerHTML = (busy ? '<div class="climate-busy">Working out the new climate…</div>' : '') + (now
            ? `<table><thead><tr><th scope="col">This planet</th>${cmp ? '<th scope="col">Before</th>' : ''}<th scope="col">Now</th></tr></thead><tbody>${FIGURES.map(([k, label, f]) => `<tr><th scope="row">${label}</th>${cmp ? `<td>${f(before[k])}</td>` : ''}<td><b>${f(now[k])}</b></td></tr>`).join('')}</tbody></table>` : '');
    }
    const take = (el) => {
        s[el.dataset.climate] = el.type === 'checkbox' ? Number(el.checked) : Number(el.value);
        Object.assign(s, cleanClimate(s));
    };
    for (const el of controls) {
        // (a slider let go; the keyboard's steps, once they stop)
        el.addEventListener('input', () => { take(el); show(); onInput({ ...s }); });
        el.addEventListener('change', () => { take(el); show(); changed(); });
    }
    $('climatePreset').addEventListener('change', (e) => {
        const p = PRESETS.find((x) => x.id === e.target.value);
        if (!p) { e.target.value = lastPreset; return; }
        Object.assign(s, p.s);
        if (ORBIT_KEYS.some((k) => k !== 'tilt' && s[k] !== CLIMATE_EARTH[k])) $('climateMoreSet').open = true;
        show(); onInput({ ...s }); changed();
    });
    let timer = 0, told = climateKeyOf(s);
    function changed() {
        clearTimeout(timer);
        timer = setTimeout(() => { const key = climateKeyOf(s); if (key === told) return; told = key; onChange({ ...s }); }, 250);
    }
    show();
    focusOnPhones(body.closest('details'));
    return {
        get settings() { return { ...s }; },
        get key() { return climateKeyOf(s); },
        get options() { return climateOptionsOf(s); },
        get query() { return climateToQuery(s); },
        get words() { return line(); },
        get isEarth() { return climateKeyOf(s) === climateKeyOf(CLIMATE_EARTH); },
        /** Set from a link, a code or a file: the controls follow, and nothing is worked out. */
        set(next) { clearTimeout(timer); Object.assign(s, cleanClimate(next)); told = climateKeyOf(s); if (ORBIT_KEYS.some((k) => k !== 'tilt' && s[k] !== CLIMATE_EARTH[k])) $('climateMoreSet').open = true; show(); },
        /** A climate worked out (or null while there is none): its figures, beside those of the one before it. `id`: the same
         *  place and time — another world or moment starts afresh. */
        result(C, id = '') {
            // (none yet for this place and time: the figures before it stay, to compare with)
            if (id === nowId && (!C || C === nowOf)) return;
            before = C && id === nowId ? now ?? before : null;
            now = climateFigures(C); nowOf = C; nowId = id; showResult();
        },
        /** A planet sculpted by another climate than the one set (Evolution's detailed moment): what follows the new climate
         *  already, what does not, and what bringing it along costs (the page's main button does). null: nothing to say. {what, cost, busy} */
        land(st) {
            const el = $('climateLand');
            el.hidden = !st;
            if (!st) return;
            $('climateLandMaps').textContent = st.busy ? 'working…' : 'up to date';
            $('climateLandWhat').textContent = st.what;
            $('climateLandCost').textContent = st.cost;
        },
        busy(on) { if (on !== busy) { busy = on; showResult(); } },
    };
}

/** On a phone the open Climate section is a short sheet of its own (#ui.climate-focus: its stylesheet, and js/open-area.js), the
 *  planet in view above it: until the section is folded, or the sheet closed — opened again by its handle, it is whole. */
function focusOnPhones(section) {
    const ui = document.getElementById('ui');
    if (!ui || !section) return;
    section.addEventListener('toggle', () => { if (!section.open) ui.classList.remove('climate-focus'); else if (!ui.classList.contains('collapsed')) ui.classList.add('climate-focus'); });
    new MutationObserver(() => {
        // (once it has slid down: it would change height on the way)
        if (ui.classList.contains('collapsed') && ui.classList.contains('climate-focus')) setTimeout(() => { if (ui.classList.contains('collapsed')) ui.classList.remove('climate-focus'); }, 400);
    }).observe(ui, { attributes: true, attributeFilter: ['class'] });
}

/** Open the Climate section in the side panel, and bring it into view (the layer bar's Change climate). */
export function openClimateSection() {
    const ui = document.getElementById('ui'), section = document.getElementById('climateSection');
    if (!ui || !section) return;
    if (ui.classList.contains('collapsed')) {
        // (a phone: the bottom sheet up — its handle answers a finger, not a click; else the side panel's own button)
        if (matchMedia('(max-width: 768px)').matches) ui.classList.remove('collapsed'); else document.getElementById('sidebarToggle')?.click();
    }
    section.open = true;
    ui.classList.add('climate-focus');                          // (a phone's short sheet: focusOnPhones)
    requestAnimationFrame(() => {
        section.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
        section.classList.remove('called'); void section.offsetWidth; section.classList.add('called');
        document.getElementById('climatePreset')?.focus({ preventScroll: true });
    });
}
