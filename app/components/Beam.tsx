'use client';

import { useEffect, useRef } from 'react';
import { smoothNoise } from '../lib/seeded';

/* ----------------------------------------
   Beam: warm rays fanning down and right from above the top left, behaving
   like a real light. The source dims and brightens on no fixed beat, each
   ray varies a little on its own, and the rays drift by under a degree.
   Very subtle.

   Each ray is painted once, blurred, onto a small canvas that's scaled up
   to the screen; after that only its opacity and rotation change, so moving
   it costs no repaint. Runs only while `running`; holds still under reduced
   motion.
---------------------------------------- */

const WARM = '255, 200, 158';
const SOURCE = { x: 0.16, y: -0.06 }; // of the screen
const ORIGIN = `${SOURCE.x * 100}% ${SOURCE.y * 100}%`;
const SCALE = 1 / 6; // canvas pixels per CSS pixel; the blur hides the upscale
const BLUR = 22; // CSS pixels

// Each ray: where it starts and ends (degrees round the source, from the
// beam's leading edge) and how bright it peaks.
const RAYS = [
    { from: 0, peak: 8, to: 15, alpha: 0.22 },
    { from: 15, peak: 21, to: 33, alpha: 0.38 },
    { from: 33, peak: 38, to: 46, alpha: 0.28 },
    { from: 46, peak: 52, to: 62, alpha: 0.18 },
];
const LEAD = 120; // the beam's leading edge, in CSS conic degrees (0 is up)

function paintRay(canvas: HTMLCanvasElement, ray: (typeof RAYS)[number], w: number, h: number) {
    const cw = Math.max(1, Math.round(w * SCALE));
    const ch = Math.max(1, Math.round(h * SCALE));
    const sx = SOURCE.x * cw;
    const sy = SOURCE.y * ch;

    // The ray, sharp, with its fade toward the far corner.
    const flat = document.createElement('canvas');
    flat.width = cw;
    flat.height = ch;
    const f = flat.getContext('2d')!;
    // Canvas conic angles start at 3 o'clock; CSS ones at 12.
    const cone = f.createConicGradient(((LEAD - 90) * Math.PI) / 180, sx, sy);
    const at = (deg: number) => Math.min(1, Math.max(0, deg / 360));
    cone.addColorStop(0, `rgba(${WARM}, 0)`);
    cone.addColorStop(at(ray.from), `rgba(${WARM}, 0)`);
    cone.addColorStop(at(ray.peak), `rgba(${WARM}, ${ray.alpha})`);
    cone.addColorStop(at(ray.to), `rgba(${WARM}, 0)`);
    cone.addColorStop(1, `rgba(${WARM}, 0)`);
    f.fillStyle = cone;
    f.fillRect(0, 0, cw, ch);
    const reach = Math.max(Math.hypot(sx, sy), Math.hypot(cw - sx, sy), Math.hypot(sx, ch - sy), Math.hypot(cw - sx, ch - sy));
    const fade = f.createRadialGradient(sx, sy, 0, sx, sy, reach);
    fade.addColorStop(0, 'rgba(0,0,0,1)');
    fade.addColorStop(0.45, 'rgba(0,0,0,0.6)');
    fade.addColorStop(0.85, 'rgba(0,0,0,0)');
    f.globalCompositeOperation = 'destination-in';
    f.fillStyle = fade;
    f.fillRect(0, 0, cw, ch);

    // Then softened, once.
    canvas.width = cw;
    canvas.height = ch;
    const c = canvas.getContext('2d')!;
    c.clearRect(0, 0, cw, ch);
    c.filter = `blur(${BLUR * SCALE}px)`;
    c.drawImage(flat, 0, 0);
}

export default function Beam({ running }: { running: boolean }) {
    const holder = useRef<HTMLDivElement>(null);
    const rays = useRef<(HTMLCanvasElement | null)[]>([]);
    const glow = useRef<HTMLDivElement>(null);
    const runningRef = useRef(running);
    const kick = useRef<() => void>(() => {});

    // Paint the rays, and again when the screen changes size.
    useEffect(() => {
        const el = holder.current;
        if (!el) return;
        let w = 0;
        let h = 0;
        const paint = () => {
            const r = el.getBoundingClientRect();
            if (Math.round(r.width) === w && Math.round(r.height) === h) return;
            w = Math.round(r.width);
            h = Math.round(r.height);
            RAYS.forEach((ray, i) => {
                const c = rays.current[i];
                if (c) paintRay(c, ray, w, h);
            });
        };
        const ro = new ResizeObserver(paint);
        ro.observe(el);
        paint();
        return () => ro.disconnect();
    }, []);

    // Let the light live.
    useEffect(() => {
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

        const source = smoothNoise(3);
        const sway = smoothNoise(5);
        const own = RAYS.map((_, i) => ({ glow: smoothNoise(11 + i), drift: smoothNoise(23 + i), pace: 3.4 + i * 0.9 }));

        let t = 0;
        let last = 0;
        let raf = 0;

        const frame = (now: number) => {
            raf = 0;
            if (!runningRef.current || document.hidden) return;
            if (last) t += Math.min(0.05, (now - last) / 1000);
            last = now;

            // The source: between 84% and full, a new level every few seconds.
            const level = 0.84 + 0.16 * source(t / 5.5);
            const lean = (sway(t / 9) - 0.5) * 1.4; // degrees, all rays together
            own.forEach((n, i) => {
                const el = rays.current[i];
                if (!el) return;
                el.style.opacity = String(level * (0.88 + 0.12 * n.glow(t / n.pace)));
                el.style.transform = `rotate(${lean + (n.drift(t / 7 + i) - 0.5) * 0.7}deg)`;
            });
            if (glow.current) glow.current.style.opacity = String(0.7 + 0.3 * ((level - 0.84) / 0.16));
            raf = requestAnimationFrame(frame);
        };
        const start = () => {
            if (raf || !runningRef.current) return;
            last = 0;
            raf = requestAnimationFrame(frame);
        };
        kick.current = start;
        start();
        document.addEventListener('visibilitychange', start);
        return () => {
            document.removeEventListener('visibilitychange', start);
            if (raf) cancelAnimationFrame(raf);
        };
    }, []);

    // Keep going through the fade-out, then rest.
    useEffect(() => {
        if (running) {
            runningRef.current = true;
            kick.current();
            return;
        }
        const id = window.setTimeout(() => {
            runningRef.current = false;
        }, 2600);
        return () => window.clearTimeout(id);
    }, [running]);

    return (
        <div ref={holder} className="absolute inset-0">
            {RAYS.map((_, i) => (
                <canvas
                    key={i}
                    ref={(el) => {
                        rays.current[i] = el;
                    }}
                    aria-hidden
                    className="absolute inset-0 h-full w-full"
                    style={{ transformOrigin: ORIGIN, willChange: 'transform, opacity' }}
                />
            ))}
            {/* Where the beam enters; brightens with the source */}
            <div
                ref={glow}
                className="absolute inset-0"
                style={{ willChange: 'opacity', background: `radial-gradient(ellipse 34% 26% at 16% 0%, rgba(${WARM}, 0.3), transparent 70%)` }}
            />
        </div>
    );
}
