'use client';

import { useEffect, useRef, type RefObject } from 'react';

/* ----------------------------------------
   Button nebula: how a primary button answers the pointer. The timings
   and shapes are measured frame by frame from a 60fps recording of the
   PRO badge in Aave Pro; lengths are in the button's height, h.

   On hover, in this order:
   1. The button lifts: a touch brighter, with a rim of light. 0.32s,
      easing out.
   2. Light gathers round it: a smooth halo hugging the edge that thins
      into a faint nebula, half as bright 0.38h out and gone by 1.2h. The
      nebula is smoke: lumpy at its rim, with patches of fine wisps
      streaming out from the edge, all of it drawn slowly inward. 0.6s,
      easing in and out, so it follows the lift rather than racing it.
   3. Stars fall in: born 0.9-1.4h out, each sinking straight at the
      button and quickening as it nears, fading in over 0.3s and out
      before it arrives. The first come at once.
   On leave the order holds: the lift goes (0.3s), the stars fade (0.4s),
   the light lingers a moment, then sinks (0.45s).

   All of it is drawn on one canvas that reaches past the button (the
   button clips its own children), and only while there is something to
   draw. Under reduced motion the light still comes and goes, but
   nothing moves.
---------------------------------------- */

/** Canvas reach past the button, in h: room for the farthest star */
const REACH = 1.6;

/* The light: the button's blue, as light. At the edge, at full */
const LIGHT = [77, 140, 255] as const;
const LIGHT_A = 0.42;
const STAR = [205, 220, 255] as const;

/** Light at x (in h) out from the edge: 1 at the edge, half by 0.38h,
 *  gone by 1.2h (fitted to the recording) */
const profileAt = (x: number) => (x <= 0 ? 1 : (1 / (1 + (x / 0.38) ** 1.8)) * (1 - smooth(0.45, 1.2, x)));

/* Inward drift, like gravity: K / (x + X0) h a second at x out, so 0.4h/s
   far out, quickening to 1.3h/s close in. Wisps and stars alike */
const K = 0.55;
const X0 = 0.19;

/* The smoke: noise laid round the edge (so it streams out from it) and
   carried inward with the drift. Sizes are in h along the edge; flows
   are noise cells passing a point each second, which also sets how far
   out each feature draws. Matched side by side against the recording */
const NOISE_ROWS = 32; // noise rows before it repeats outward
const LUMP = { cell: 0.6, flow: 0.6, depth: 0.8, from: 0.12, to: 0.6 }; // the rim's lumps
const WISP = { cell: 0.26, flow: 0.9, sharp: 1.0, curve: 1.2, low: 0.62, high: 0.85, from: 0.12, to: 0.7 }; // fine streaks
const PATCH = { cell: 0.55, flow: 0.6, share: 0.85 }; // where the wisps show
/** CSS px between nebula samples: it is soft, and drawn up smooth */
const gridFor = (h: number) => Math.min(2, Math.max(1.25, h / 20));

/* Timing, in seconds */
const LIFT_IN = 0.32;
const LIFT_OUT = 0.3;
const GLOW_IN = 0.6;
const GLOW_OUT = 0.45;
const STARS_IN = 0.15;
const STARS_OUT = 0.4;
const BURST = 0.32; // the first stars arrive over this
const BURST_SHARE = 0.7; // of the stars at once; being all fresh, they are all bright

/* Stars */
const STAR_RISE = 0.3;
const STAR_LIFE = [0.6, 1.8] as const; // as mixed as recorded
const STAR_MEAN = (STAR_LIFE[0] + STAR_LIFE[1]) / 2;
const STAR_BORN = [0.9, 1.4] as const; // h out from the edge
const STAR_R = 0.085; // sprite radius in h (about 3px across at half height, at 40px)
const STAR_R_MIN = 3; // px
const STARS_PER_PX = 13 / 201.7; // at once, per px of edge at h = 40 (the recorded pill showed about 10)

/* Stars are born at a steady rate. The first ones, all arriving at once,
   live only as long as stars caught at a random moment have left to
   live, so they thin out just as fast as the steady ones fill in: the
   count holds from the first moment instead of pulsing. */
const lifeLeft = () => {
    const [a, b] = STAR_LIFE;
    for (;;) {
        const r = Math.random() * b;
        if (r < a || Math.random() < (b - r) / (b - a)) return Math.max(0.35, r);
    }
};

type Ease = (x: number) => number;
const linear: Ease = (x) => x;
const outQuad: Ease = (x) => 1 - (1 - x) * (1 - x);
const inOutQuad: Ease = (x) => (x < 0.5 ? 2 * x * x : 1 - (2 - 2 * x) ** 2 / 2);
const outSine: Ease = (x) => Math.sin((x * Math.PI) / 2);
const inOutSine: Ease = (x) => (1 - Math.cos(Math.PI * x)) / 2;

function smooth(a: number, b: number, x: number) {
    const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
    return t * t * (3 - 2 * t);
}

/** A value easing toward its target. A reversal starts from where it is,
 *  over the share of the full duration still to cover (as CSS does). */
class Level {
    value = 0;
    private from = 0;
    private to = 0;
    private start = 0;
    private dur = 0;
    private ease: Ease = linear;

    aim(to: number, now: number, full: number, ease: Ease) {
        if (to === this.to) return;
        this.from = this.value;
        this.to = to;
        this.start = now;
        this.dur = full * Math.abs(to - this.from);
        this.ease = ease;
    }

    at(now: number) {
        const x = this.dur > 0 ? (now - this.start) / this.dur : 1;
        this.value = x >= 1 ? this.to : this.from + (this.to - this.from) * this.ease(Math.max(0, x));
        return this.value;
    }
}

/** Gradient noise on a lattice that wraps both ways (cols x rows) */
function noise(lat: Float32Array, cols: number, rows: number, u: number, v: number) {
    const fu = Math.floor(u);
    const fv = Math.floor(v);
    const x = u - fu;
    const y = v - fv;
    let i0 = fu % cols;
    if (i0 < 0) i0 += cols;
    let j0 = fv % rows;
    if (j0 < 0) j0 += rows;
    const i1 = i0 + 1 === cols ? 0 : i0 + 1;
    const j1 = j0 + 1 === rows ? 0 : j0 + 1;
    const k00 = (j0 * cols + i0) * 2;
    const k10 = (j0 * cols + i1) * 2;
    const k01 = (j1 * cols + i0) * 2;
    const k11 = (j1 * cols + i1) * 2;
    const n00 = lat[k00] * x + lat[k00 + 1] * y;
    const n10 = lat[k10] * (x - 1) + lat[k10 + 1] * y;
    const n01 = lat[k01] * x + lat[k01 + 1] * (y - 1);
    const n11 = lat[k11] * (x - 1) + lat[k11 + 1] * (y - 1);
    const fx = x * x * x * (x * (x * 6 - 15) + 10);
    const fy = y * y * y * (y * (y * 6 - 15) + 10);
    const a = n00 + fx * (n10 - n00);
    return a + fy * (n01 + fx * (n11 - n01) - a);
}

function lattice(cols: number, rows: number) {
    const lat = new Float32Array(cols * rows * 2);
    for (let k = 0; k < cols * rows; k++) {
        const a = Math.random() * Math.PI * 2;
        lat[k * 2] = Math.cos(a);
        lat[k * 2 + 1] = Math.sin(a);
    }
    return lat;
}

/** The button's outline as a pill: a spine of half-length a, radius r.
 *  s runs round it (from the top left, clockwise), rho is the distance
 *  from the spine. Gives the point, from the button's centre. */
function pointAt(s: number, rho: number, a: number, r: number): [number, number] {
    if (s < 2 * a) return [-a + s, -rho];
    s -= 2 * a;
    if (s < Math.PI * r) {
        const f = s / r - Math.PI / 2;
        return [a + rho * Math.cos(f), rho * Math.sin(f)];
    }
    s -= Math.PI * r;
    if (s < 2 * a) return [a - s, rho];
    s -= 2 * a;
    const f = s / r + Math.PI / 2;
    return [-a + rho * Math.cos(f), rho * Math.sin(f)];
}

type Star = { s: number; x: number; age: number; life: number; peak: number; size: number; pace: number };

type Geometry = {
    W: number;
    H: number;
    h: number;
    a: number;
    r: number;
    perimeter: number;
    cols: [number, number, number]; // noise cells round the edge: lumps, wisps, patches
    base: Float32Array; // light at each sample, at full
    lump: Float32Array; // depth of the lumps at each sample
    wisp: Float32Array; // depth of the wisps at each sample
    u: Float32Array; // place round the edge, 0-1
    v: Float32Array; // time of flight in from the sample, s
    image: ImageData;
    buffer: HTMLCanvasElement;
    population: number;
    starR: number;
};

export default function ButtonNebula({ active, lift }: { active: boolean; lift: RefObject<HTMLElement | null> }) {
    const canvas = useRef<HTMLCanvasElement>(null);
    const activeRef = useRef(active);
    const wake = useRef<() => void>(() => {});

    useEffect(() => {
        activeRef.current = active;
        wake.current();
    }, [active]);

    useEffect(() => {
        const el = canvas.current;
        const wrap = el?.parentElement;
        const ctx = el?.getContext('2d');
        if (!el || !wrap || !ctx) return;

        let geo: Geometry | null = null;
        let latLump = new Float32Array(0);
        let latWisp = new Float32Array(0);
        let latWisp2 = new Float32Array(0);
        let latPatch = new Float32Array(0);
        let sprite: HTMLCanvasElement | null = null;
        let dpr = 1;

        const build = () => {
            const w = wrap.offsetWidth;
            const h = wrap.offsetHeight;
            if (!w || !h) return;
            const m = Math.round(REACH * h);
            const W = w + 2 * m;
            const H = h + 2 * m;
            dpr = Math.min(2, window.devicePixelRatio || 1);
            Object.assign(el.style, { left: `${-m}px`, top: `${-m}px`, width: `${W}px`, height: `${H}px` });
            el.width = Math.round(W * dpr);
            el.height = Math.round(H * dpr);

            const r = h / 2;
            const a = Math.max(0, (w - h) / 2);
            const perimeter = 4 * a + 2 * Math.PI * r;
            const colsFor = (cell: number) => Math.max(4, Math.round(perimeter / (cell * h)));
            const cols: Geometry['cols'] = [colsFor(LUMP.cell), colsFor(WISP.cell), colsFor(PATCH.cell)];
            latLump = lattice(cols[0], NOISE_ROWS);
            latWisp = lattice(cols[1], NOISE_ROWS);
            latWisp2 = lattice(cols[1] * 2, NOISE_ROWS);
            latPatch = lattice(cols[2], NOISE_ROWS);

            const grid = gridFor(h);
            const gw = Math.ceil(W / grid);
            const gh = Math.ceil(H / grid);
            const n = gw * gh;
            const base = new Float32Array(n);
            const lump = new Float32Array(n);
            const wisp = new Float32Array(n);
            const u = new Float32Array(n);
            const v = new Float32Array(n);
            const buffer = document.createElement('canvas');
            buffer.width = gw;
            buffer.height = gh;
            const image = buffer.getContext('2d')!.createImageData(gw, gh);
            for (let j = 0; j < gh; j++) {
                for (let i = 0; i < gw; i++) {
                    const k = j * gw + i;
                    // Sample at the texel's centre, from the button's centre
                    const dx = ((i + 0.5) * W) / gw - W / 2;
                    const dy = ((j + 0.5) * H) / gh - H / 2;
                    let s: number;
                    let rho: number;
                    if (Math.abs(dx) <= a) {
                        rho = Math.abs(dy);
                        s = dy < 0 ? dx + a : 2 * a + Math.PI * r + (a - dx);
                    } else if (dx > a) {
                        rho = Math.hypot(dx - a, dy);
                        s = 2 * a + r * (Math.atan2(dy, dx - a) + Math.PI / 2);
                    } else {
                        rho = Math.hypot(dx + a, dy);
                        let f = Math.atan2(dy, dx + a);
                        if (f < 0) f += Math.PI * 2;
                        s = 4 * a + Math.PI * r + r * (f - Math.PI / 2);
                    }
                    const x = Math.max(0, (rho - r) / h);
                    base[k] = LIGHT_A * profileAt(x);
                    lump[k] = LUMP.depth * smooth(LUMP.from, LUMP.to, x);
                    wisp[k] = smooth(WISP.from, WISP.to, x);
                    u[k] = (((s % perimeter) + perimeter) % perimeter) / perimeter;
                    // Time of flight in from x: noise read at (this + the clock) moves at the drift's speed
                    v[k] = ((x * x) / 2 + X0 * x) / K;
                    image.data[k * 4] = LIGHT[0];
                    image.data[k * 4 + 1] = LIGHT[1];
                    image.data[k * 4 + 2] = LIGHT[2];
                }
            }

            const starR = Math.max(STAR_R * h, STAR_R_MIN);
            // A soft round star: a gaussian, gone at the sprite's edge
            sprite = document.createElement('canvas');
            sprite.width = sprite.height = 32;
            const sx = sprite.getContext('2d')!;
            const grad = sx.createRadialGradient(16, 16, 0, 16, 16, 16);
            for (let q = 0; q <= 10; q++) {
                const alpha = q === 10 ? 0 : Math.exp(-(((q / 10) * 2.6) ** 2) / 2);
                grad.addColorStop(q / 10, `rgba(${STAR[0]}, ${STAR[1]}, ${STAR[2]}, ${alpha.toFixed(3)})`);
            }
            sx.fillStyle = grad;
            sx.fillRect(0, 0, 32, 32);

            const population = Math.min(24, Math.max(8, Math.round(STARS_PER_PX * perimeter * (h / 40))));
            geo = { W, H, h, a, r, perimeter, cols, base, lump, wisp, u, v, image, buffer, population, starR };
        };

        build();
        const ro = new ResizeObserver(() => {
            build();
            wake.current();
        });
        ro.observe(wrap);

        const liftLevel = new Level();
        const glow = new Level();
        const shine = new Level();
        const stars: Star[] = [];
        let raf = 0;
        let last = 0;
        let clock = 0; // drives the wisps
        let was = false;
        let still = false; // reduced motion: nothing moves

        let nextBirth = 0;
        const spawn = (delay: number, life = STAR_LIFE[0] + Math.random() * (STAR_LIFE[1] - STAR_LIFE[0])): Star => ({
            s: Math.random() * (geo?.perimeter ?? 1),
            x: STAR_BORN[0] + Math.random() * (STAR_BORN[1] - STAR_BORN[0]),
            age: -delay,
            life,
            peak: 0.22 + 0.58 * Math.random() ** 1.6,
            size: 0.8 + Math.random() * 0.45,
            pace: 0.8 + Math.random() * 0.45,
        });

        const draw = (g: Geometry, G: number, S: number) => {
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            ctx.globalCompositeOperation = 'source-over';
            ctx.globalAlpha = 1;
            ctx.clearRect(0, 0, g.W, g.H);

            if (G > 0.001) {
                const { base, lump, wisp, u, v, image } = g;
                const [cl, cw, cp] = g.cols;
                const data = image.data;
                const t = still ? 0 : clock;
                for (let k = 0; k < base.length; k++) {
                    const b = base[k] * G;
                    if (b < 0.002) {
                        data[k * 4 + 3] = 0;
                        continue;
                    }
                    let light = b;
                    const tv = v[k] + t;
                    if (lump[k] > 0) light *= 1 + lump[k] * noise(latLump, cl, NOISE_ROWS, u[k] * cl, tv * LUMP.flow);
                    const ws = wisp[k];
                    if (ws > 0) {
                        // Bright where the noise crosses zero: thin streaks, long outward
                        const f = noise(latWisp, cw, NOISE_ROWS, u[k] * cw, tv * WISP.flow) +
                            0.5 * noise(latWisp2, cw * 2, NOISE_ROWS, u[k] * cw * 2, tv * WISP.flow * 2 + 5.3);
                        const ridge = Math.max(0, 1 - Math.abs(f) * WISP.sharp) ** WISP.curve;
                        // ...in patches
                        const patch = smooth(-0.15, 0.15, noise(latPatch, cp, NOISE_ROWS, u[k] * cp, tv * PATCH.flow));
                        light *= 1 + (WISP.low + WISP.high * ridge - 1) * ws * (1 - PATCH.share + PATCH.share * patch);
                    }
                    data[k * 4 + 3] = light * 255;
                }
                g.buffer.getContext('2d')!.putImageData(image, 0, 0);
                ctx.imageSmoothingEnabled = true;
                ctx.imageSmoothingQuality = 'high';
                ctx.drawImage(g.buffer, 0, 0, g.W, g.H);
            }

            if (S > 0.001 && sprite && stars.length) {
                ctx.globalCompositeOperation = 'lighter';
                for (const st of stars) {
                    if (st.age <= 0) continue;
                    const rise = Math.min(STAR_RISE, st.life * 0.4);
                    const env = outQuad(Math.min(1, st.age / rise)) * (1 - smooth(0, 1, (st.age - rise) / (st.life - rise)));
                    const alpha = st.peak * env * smooth(0.04, 0.2, st.x) * S;
                    if (alpha < 0.004) continue;
                    const [px, py] = pointAt(st.s, g.r + st.x * g.h, g.a, g.r);
                    const R = g.starR * st.size;
                    ctx.globalAlpha = Math.min(1, alpha);
                    ctx.drawImage(sprite, g.W / 2 + px - R, g.H / 2 + py - R, 2 * R, 2 * R);
                }
                ctx.globalAlpha = 1;
                ctx.globalCompositeOperation = 'source-over';
            }
        };

        const frame = (ms: number) => {
            raf = 0;
            const g = geo;
            if (!g) return;
            const now = ms / 1000;
            const dt = last ? Math.min(0.05, now - last) : 0;
            last = now;
            if (!still) clock += dt;

            const on = activeRef.current;
            let burst = false;
            if (on !== was) {
                was = on;
                if (on) {
                    still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
                    liftLevel.aim(1, now, LIFT_IN, outQuad);
                    glow.aim(1, now, GLOW_IN, inOutQuad);
                    shine.aim(1, now, STARS_IN, outQuad);
                    burst = true;
                } else {
                    liftLevel.aim(0, now, LIFT_OUT, outSine);
                    glow.aim(0, now, GLOW_OUT, inOutSine);
                    shine.aim(0, now, STARS_OUT, linear);
                    // Stars not yet born stay unborn
                    for (let i = stars.length - 1; i >= 0; i--) if (stars[i].age < 0) stars.splice(i, 1);
                }
            }
            const L = liftLevel.at(now);
            const G = glow.at(now);
            const S = shine.at(now);
            if (lift.current) lift.current.style.opacity = L.toFixed(3);

            // Stars sink in; the spent ones go, and while hovered others replace them
            for (let i = stars.length - 1; i >= 0; i--) {
                const st = stars[i];
                st.age += dt;
                if (st.age <= 0) continue;
                st.x -= ((K * st.pace) / (st.x + X0)) * dt;
                if (st.age >= st.life || st.x <= 0.02) stars.splice(i, 1);
            }
            if (on && !still) {
                const gap = () => (STAR_MEAN / g.population) * (0.5 + Math.random());
                if (burst) {
                    const first = Math.round(g.population * BURST_SHARE);
                    for (let k = 0; k < first; k++) stars.push(spawn(((k + Math.random()) / first) * BURST, lifeLeft()));
                    nextBirth = now + gap();
                }
                if (now - nextBirth > 1) nextBirth = now; // back from a hidden tab: no flood
                for (; nextBirth <= now; nextBirth += gap()) stars.push(spawn(0));
            }

            draw(g, G, S);

            const busy = on || L > 0 || G > 0 || (S > 0 && stars.length > 0);
            if (busy) raf = requestAnimationFrame(frame);
            else {
                last = 0;
                stars.length = 0;
                ctx.setTransform(1, 0, 0, 1, 0, 0);
                ctx.clearRect(0, 0, el.width, el.height);
            }
        };

        wake.current = () => {
            if (!raf) raf = requestAnimationFrame(frame);
        };
        if (activeRef.current) wake.current();

        return () => {
            cancelAnimationFrame(raf);
            ro.disconnect();
            wake.current = () => {};
        };
    }, [lift]);

    // Sized once measured; until then, nothing
    return <canvas ref={canvas} aria-hidden className="pointer-events-none absolute z-0 size-0" />;
}
