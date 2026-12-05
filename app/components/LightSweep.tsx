'use client';

import { useEffect, useRef } from 'react';
import type { MotionValue } from 'framer-motion';

/* ----------------------------------------
   Light sweep: once, as the story settles (`delay`), a body of lavender
   light gathers at the foot of the screen, rises through it and dissolves
   into the top, the way Marked's dictation glow passes over its page. Where
   it passes, the story is seen as if through glass:

   - its leading edge is a lens: the type swells as the edge goes over it,
     taller for a moment, then settles (only ever up and down: a sideways
     stretch that changes down a line slants its letters, like italics);
   - behind the lens the glass is frosted: what's under it blurs, and
     clears again as the light trails off;
   - the light is brightest along its edge, paler at the front, deeper
     violet as it trails off, with slow drifts inside; a faint halo runs
     ahead of it, and is the first of it seen, gathering at the bottom.

   All three ride one crest (the middle leads, the sides follow), set each
   frame from one clock, so the bend, the frost and the light never part.
   The light is a small WebGL shader at half resolution. The glass is one
   SVG filter on the story: a map drawn once (green: the swell; blue: where
   it's frosted) rides up with the crest, the story is displaced by it,
   blurred, and the blur shown where the map says. (A backdrop blur can't
   do the frost here: the page's dark is a fixed layer behind the story, so
   a backdrop holds only the type, and its blur sits over the sharp type
   as a halo.) Each part is on only while the sweep runs, then taken down.

   Skipped under reduced motion, without WebGL, or if the page has already
   moved on. Safari gets the light but not the glass (its SVG filters on
   HTML are slow), and so does a screen that can't keep up.

   Its clock (0 to 1) is shared through `progress`, for what keeps time by
   the light: the bar at the foot of the screen (ScrollIndicator) comes up
   behind its edge and is left there. The clock runs even when the light
   can't be shown, and goes straight to its end if the page has moved on.
---------------------------------------- */

const DURATION = 2800; // ms: gathers at the bottom, crosses, dissolves into the top
const SCALE = 0.5; // light canvas pixels per CSS pixel: it's all soft
const FILTER_ID = 'light-sweep-lens'; // one sweep per page

const smooth = (a: number, b: number, x: number) => {
    const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
    return t * t * (3 - 2 * t);
};
const easeInOut = (k: number) => (k < 0.5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2);

/* The crest's height at the middle of the screen, in screen heights from
   the bottom: from just below the screen to well above it. The sides follow
   the middle by up to ARC, less on a narrow screen, where the same lag
   would bow it into a dome: it never bows more than ARC_W of its width.
   Depth below the crest (d) is in screen heights. */
const ARC = 0.12;
const ARC_W = 0.075;
const arcFor = (w: number, h: number) => Math.min(ARC, (ARC_W * w) / h);
const lagAt = (x: number, arc: number) => arc * (2 * x - 1) ** 2;
/** The light's edge (its middle) at progress k, in screen heights from the foot of the screen. */
export const crestAt = (k: number) => -0.06 + 1.48 * easeInOut(k);
/** In as it gathers, out as it dissolves into the top. */
const envelopeAt = (k: number) => smooth(0, 0.2, k) * (1 - smooth(0.6, 1, k));

/* The glass map covers these depths (plus the arc at the sides). */
const MAP_FROM = -0.14;
const MAP_TO = 0.6;

/* The lens: a swell centred on the edge, under its brightest line, in clear
   glass: the frost comes in only once it has passed, or the type would swell
   unseen, already blurred. Wide enough to hold a line of the story's type. */
const BULGE_AT = 0.01;
const BULGE_W = 0.13;
const SWELL = 0.3; // taller by 1 / (1 - SWELL) at its centre: 1.43x

/* The frost: comes in behind the lens, clears as the light trails off. */
const frostAt = (d: number) => smooth(0.09, 0.19, d) * (1 - smooth(0.28, 0.58, d));

const VERT = `
attribute vec2 p;
void main() { gl_Position = vec4(p, 0.0, 1.0); }
`;

const FRAG = `
precision highp float;
uniform vec2 uRes;
uniform float uTime;
uniform float uCrest;  // the crest's height at the middle, from the bottom
uniform float uEnv;    // 0..1: in from below, out into the top
uniform float uArc;    // how far the sides follow the middle

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
               mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
}
float fbm(vec2 p) {
    float v = 0.0, a = 0.5;
    for (int i = 0; i < 4; i++) { v += a * noise(p); p *= 2.03; a *= 0.5; }
    return v;
}

void main() {
    vec2 uv = gl_FragCoord.xy / uRes;          // y = 0 at the bottom
    float aspect = uRes.x / uRes.y;
    float x = uv.x;

    // Depth below the crest, which arcs: the middle leads, the sides follow.
    float lag = uArc * (2.0 * x - 1.0) * (2.0 * x - 1.0);
    float d = uCrest - lag - uv.y;

    // The body: a soft leading edge, a brighter line just behind it where
    // the glass turns (over the lens's swell), then a long fade. Ahead of
    // the edge, a faint halo: while the crest is still below the screen it
    // is the light gathering at the bottom, as a sky brightens before sunrise.
    float lead = smoothstep(-0.03, 0.04, d);
    float body = exp(-max(d, 0.0) / 0.36);
    float rim = exp(-pow((d - ${BULGE_AT.toFixed(3)}) / 0.03, 2.0));
    float halo = (1.0 - lead) * exp(min(d, 0.0) / 0.09);

    // Slow drifts inside, rising a little faster than the light.
    float n = fbm(vec2(x * aspect * 1.4, uv.y * 1.8 - uTime * 0.5));
    float m = fbm(vec2(x * aspect * 0.7 + 3.1, uv.y * 0.9 - uTime * 0.25));
    float glow = (lead * body + 0.4 * halo) * (0.7 + 0.55 * n) + 0.4 * lead * rim;

    // Strongest in the middle, faint at the sides (where the pinned name sits).
    float side = smoothstep(0.0, 0.42, x) * smoothstep(1.0, 0.58, x);
    glow *= mix(0.35, 1.0, side) * (0.85 + 0.3 * m) * uEnv;

    // Pale at the front, lavender in the body, deeper violet as it trails off.
    vec3 front = vec3(0.76, 0.80, 1.00);
    vec3 mid = vec3(0.57, 0.55, 1.00);
    vec3 back = vec3(0.36, 0.26, 0.84);
    vec3 col = mix(front, mid, smoothstep(0.0, 0.2, d));
    col = mix(col, back, smoothstep(0.2, 0.65, d));

    // A grain of dither, so the long gradient doesn't band.
    float a = clamp(glow * 0.5 + (hash(gl_FragCoord.xy) - 0.5) / 255.0, 0.0, 0.55);
    gl_FragColor = vec4(col * a, a);
}
`;

function compile(gl: WebGLRenderingContext, type: number, src: string) {
    const s = gl.createShader(type);
    if (!s) return null;
    gl.shaderSource(s, src);
    gl.compileShader(s);
    return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null;
}

function canvas2d(w: number, h: number) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d');
    return ctx ? { c, ctx, img: ctx.createImageData(w, h) } : null;
}

/** The glass for a story `h` tall, as a map: green moves things up and down
 *  about 128 (the lens), blue says how frosted (the frost). Returns the map,
 *  its displacement scale and its height. */
function glassMap(h: number, arc: number) {
    const cols = 128;
    const rows = 256;
    const span = MAP_TO - MAP_FROM + arc;
    const peak = 0.2862; // largest t(1 - t²)²
    const scale = 2.02 * SWELL * BULGE_W * peak * h;
    const out = canvas2d(cols, rows);
    if (!out) return null;
    const { c, ctx, img } = out;
    for (let i = 0; i < cols; i++) {
        const lag = lagAt(i / (cols - 1), arc);
        for (let j = 0; j < rows; j++) {
            const d = MAP_FROM + (j / (rows - 1)) * span - lag;
            const t = (d - BULGE_AT) / BULGE_W;
            // Each point reads from nearer the bulge's centre, so it magnifies
            const dy = Math.abs(t) < 1 ? -(d - BULGE_AT) * h * SWELL * (1 - t * t) ** 2 : 0;
            const k = (j * cols + i) * 4;
            img.data[k] = 128;
            img.data[k + 1] = Math.round(127.5 + (255 * dy) / scale);
            img.data[k + 2] = Math.round(255 * frostAt(d));
            img.data[k + 3] = 255;
        }
    }
    ctx.putImageData(img, 0, 0);
    return { url: c.toDataURL(), scale, height: span * h };
}

/** WebKit (Safari, and every browser on iOS): its SVG filters on HTML run slow. */
function isWebKit() {
    const ua = navigator.userAgent;
    return (
        /iP(hone|ad|od)/.test(ua) ||
        (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1) ||
        (/AppleWebKit/.test(ua) && !/Chrome|Chromium|Edg|OPR/.test(ua))
    );
}

export default function LightSweep({
    delay,
    progress,
    className,
    children,
}: {
    delay: number;
    /** The sweep's clock, 0 to 1, for what keeps time by the light */
    progress?: MotionValue<number>;
    className?: string;
    children: React.ReactNode;
}) {
    const ref = useRef<HTMLCanvasElement>(null);
    const content = useRef<HTMLDivElement>(null);
    const glassImage = useRef<SVGFEImageElement>(null);
    const glassBend = useRef<SVGFEDisplacementMapElement>(null);
    const glassBlur = useRef<SVGFEGaussianBlurElement>(null);
    const glassFrost = useRef<SVGFEColorMatrixElement>(null);

    useEffect(() => {
        // The clock waits at 0 for the sweep. Once, when the story has settled, if the
        // reader is still at the top and watching; if not, it goes straight to its end.
        progress?.set(0);
        const movedOn = () => document.hidden || window.scrollY > window.innerHeight * 0.5;

        // Without the light, the clock still runs, from when the light would have
        const clockOnly = () => {
            if (!progress) return;
            let tick = 0;
            const id = window.setTimeout(() => {
                if (movedOn()) {
                    progress.set(1);
                    return;
                }
                let start = 0;
                const step = (now: number) => {
                    if (!start) start = now;
                    const k = Math.min(1, (now - start) / DURATION);
                    progress.set(k);
                    tick = k < 1 ? requestAnimationFrame(step) : 0;
                };
                tick = requestAnimationFrame(step);
            }, delay * 1000);
            return () => {
                window.clearTimeout(id);
                cancelAnimationFrame(tick);
            };
        };

        const canvas = ref.current;
        const body = content.current;
        const image = glassImage.current;
        const bend = glassBend.current;
        const blur = glassBlur.current;
        const frost = glassFrost.current;
        if (!canvas || !body || !image || !bend || !blur || !frost) return clockOnly();
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return clockOnly();

        const gl = canvas.getContext('webgl', { premultipliedAlpha: true, antialias: false });
        if (!gl) return clockOnly();
        const vs = compile(gl, gl.VERTEX_SHADER, VERT);
        const fs = compile(gl, gl.FRAGMENT_SHADER, FRAG);
        const prog = vs && fs ? gl.createProgram() : null;
        if (!prog || !vs || !fs) return clockOnly();
        gl.attachShader(prog, vs);
        gl.attachShader(prog, fs);
        gl.linkProgram(prog);
        if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return clockOnly();

        gl.useProgram(prog);
        gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
        const loc = gl.getAttribLocation(prog, 'p');
        gl.enableVertexAttribArray(loc);
        gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
        const uRes = gl.getUniformLocation(prog, 'uRes');
        const uTime = gl.getUniformLocation(prog, 'uTime');
        const uCrest = gl.getUniformLocation(prog, 'uCrest');
        const uEnv = gl.getUniformLocation(prog, 'uEnv');
        const uArc = gl.getUniformLocation(prog, 'uArc');

        let glass = !isWebKit();
        let bendScale = 0;
        let h = 0;
        const setFrost = (a: number) =>
            frost.setAttribute('values', `0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 ${a.toFixed(3)} 0 0`);

        // Sizes everything to the story as it is now.
        const fit = () => {
            const r = body.getBoundingClientRect();
            h = r.height;
            canvas.width = Math.max(1, Math.round(r.width * SCALE));
            canvas.height = Math.max(1, Math.round(h * SCALE));
            gl.viewport(0, 0, canvas.width, canvas.height);
            gl.uniform2f(uRes, canvas.width, canvas.height);
            const arc = arcFor(r.width, h);
            gl.uniform1f(uArc, arc);
            if (!glass) return;
            const map = glassMap(h, arc);
            if (!map) {
                glass = false;
                return;
            }
            bendScale = map.scale;
            // Frosted harder on wide screens, where the type is larger. The blur is
            // held: its strength comes and goes through the frost's mask instead,
            // as every new blur size costs the GPU a new program, mid-sweep
            blur.setAttribute('stdDeviation', (2.5 + 3.5 * Math.min(1, r.width / 1440)).toFixed(2));
            image.setAttribute('href', map.url);
            image.setAttributeNS('http://www.w3.org/1999/xlink', 'xlink:href', map.url);
            image.setAttribute('width', String(r.width));
            image.setAttribute('height', String(map.height));
        };

        // One frame of the sweep at progress k.
        let level = 1; // the glass's strength: eased out if the screen can't keep up
        const draw = (k: number, seconds: number) => {
            const crest = crestAt(k);
            const env = envelopeAt(k);
            const edge = (1 - crest) * h; // the crest's middle, from the story's top

            gl.uniform1f(uTime, seconds);
            gl.uniform1f(uCrest, crest);
            gl.uniform1f(uEnv, env);
            gl.clearColor(0, 0, 0, 0);
            gl.clear(gl.COLOR_BUFFER_BIT);
            gl.drawArrays(gl.TRIANGLES, 0, 3);

            if (glass) {
                image.setAttribute('y', (edge + MAP_FROM * h).toFixed(1));
                bend.setAttribute('scale', (bendScale * env * level).toFixed(2));
                setFrost(env * level);
            }
        };

        const show = () => {
            canvas.style.visibility = 'visible';
            if (glass) body.style.filter = `url(#${FILTER_ID})`;
        };
        const takeDown = () => {
            body.style.filter = '';
            canvas.style.display = 'none';
            gl.getExtension('WEBGL_lose_context')?.loseContext();
        };

        let raf = 0;
        let start = 0;
        let last = 0;
        const gaps: number[] = [];
        const frame = (now: number) => {
            raf = 0;
            if (!start) start = now;
            const k = Math.min(1, (now - start) / DURATION);
            progress?.set(k);

            // If the glass costs more than the screen can give, ease it out and drop it
            if (glass && last) {
                if (gaps.length < 14) gaps.push(now - last);
                else if (level === 1 && gaps.slice(2).sort((a, b) => a - b)[6] > 22) level = 0.99;
                if (level < 1) {
                    level = Math.max(0, level - 0.2);
                    if (level === 0) {
                        glass = false;
                        body.style.filter = '';
                    }
                }
            }
            last = now;

            if (k < 1) {
                draw(k, (now - start) / 1000);
                raf = requestAnimationFrame(frame);
            } else {
                takeDown();
            }
        };

        // Warm up now, while the page is still coming in: the GPU builds the light's
        // and the glass's programs the first time they're drawn, a stall of a tenth
        // of a second or more each. Built now, unseen (the light drawn at nothing,
        // the glass all but still), so the sweep starts clean.
        fit();
        gl.uniform1f(uEnv, 0);
        gl.uniform1f(uCrest, -1);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        let warm = 0;
        if (glass) {
            bend.setAttribute('scale', '0.01');
            setFrost(0.001);
            body.style.filter = `url(#${FILTER_ID})`;
            warm = requestAnimationFrame(() => {
                warm = requestAnimationFrame(() => {
                    warm = 0;
                    if (!raf) body.style.filter = '';
                });
            });
        }

        // The sweep: once the story has settled, unless the page has moved on
        const id = window.setTimeout(() => {
            if (movedOn()) {
                progress?.set(1);
                return;
            }
            fit();
            show();
            raf = requestAnimationFrame(frame);
        }, delay * 1000);

        return () => {
            window.clearTimeout(id);
            if (raf) cancelAnimationFrame(raf);
            if (warm) cancelAnimationFrame(warm);
            body.style.filter = '';
        };
    }, [delay, progress]);

    return (
        // Its own stacking context, so the light always sits over the story
        <div className={`relative isolate ${className ?? ''}`}>
            {/* The glass. The map (still ground everywhere else: 128 is no move, no
                blue no frost) moves the story up and down; the moved story is blurred;
                the blur shows where the map is blue, the sharp story everywhere else */}
            <svg aria-hidden width="0" height="0" className="absolute">
                <filter id={FILTER_ID} primitiveUnits="userSpaceOnUse" colorInterpolationFilters="sRGB">
                    <feFlood floodColor="rgb(128,128,0)" result="still" />
                    <feImage ref={glassImage} x="0" y="-10000" width="1" height="1" preserveAspectRatio="none" result="glass" />
                    <feComposite in="glass" in2="still" operator="over" result="map" />
                    <feDisplacementMap ref={glassBend} in="SourceGraphic" in2="map" scale="0" xChannelSelector="R" yChannelSelector="G" result="bent" />
                    <feGaussianBlur ref={glassBlur} in="bent" stdDeviation="0" result="blurred" />
                    <feColorMatrix ref={glassFrost} in="map" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 0 0" result="frost" />
                    <feComposite in="blurred" in2="frost" operator="in" result="frosted" />
                    <feComposite in="bent" in2="frost" operator="out" result="clear" />
                    <feComposite in="frosted" in2="clear" operator="arithmetic" k1="0" k2="1" k3="1" k4="0" />
                </filter>
            </svg>
            <div ref={content} className="relative">
                {children}
            </div>
            <canvas
                ref={ref}
                aria-hidden
                className="pointer-events-none absolute inset-0 z-[1] h-full w-full"
                style={{ mixBlendMode: 'screen', visibility: 'hidden' }}
            />
        </div>
    );
}
