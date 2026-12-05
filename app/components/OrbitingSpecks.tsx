'use client';

import { useEffect, useRef } from 'react';
import { seeded } from '../lib/seeded';

/* ----------------------------------------
   Orbiting specks: out-of-focus specks of warm light in a band below the
   middle, a few straying up into the beam. Each one circles slowly round
   where it sits, on a small orbit tilted the same way as all the others, as
   if they share one plane. Drawn on a canvas so the specks stay round.

   Calm: an orbit takes 25 to 60 seconds. Runs only while `running`; holds
   one still frame under reduced motion.
---------------------------------------- */

const WARM = '255, 200, 158';
const FLAT = 0.42; // orbits seen at a tilt

type Speck = { x: number; y: number; size: number; soft: boolean; alpha: number; orbit: number; w: number; a0: number; tw: number; ph: number };

function makeSpecks(): Speck[] {
    const rnd = seeded(7);
    return Array.from({ length: 120 }, () => {
        // Most sit in a band below the middle; a few stray up into the beam.
        const inBand = rnd() < 0.9;
        const y = inBand ? 0.76 + (rnd() + rnd() - 1) * 0.11 : 0.04 + rnd() * 0.22;
        const soft = rnd() < 0.35;
        return {
            x: rnd(),
            y,
            size: soft ? 14 + rnd() * 22 : 3 + rnd() * 5,
            soft,
            alpha: soft ? 0.14 + rnd() * 0.2 : 0.4 + rnd() * 0.5,
            orbit: soft ? 24 + rnd() * 44 : 12 + rnd() * 34,
            w: (Math.PI * 2) / (25 + rnd() * 35),
            a0: rnd() * Math.PI * 2,
            tw: (Math.PI * 2) / (10 + rnd() * 14),
            ph: rnd() * Math.PI * 2,
        };
    });
}

function makeSprite(centre: string, mid: string, at: number) {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const g = c.getContext('2d')!;
    const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    grad.addColorStop(0, centre);
    grad.addColorStop(at, mid);
    grad.addColorStop(1, `rgba(${WARM}, 0)`);
    g.fillStyle = grad;
    g.fillRect(0, 0, 64, 64);
    return c;
}

export default function OrbitingSpecks({ running, className }: { running: boolean; className?: string }) {
    const ref = useRef<HTMLCanvasElement>(null);
    const runningRef = useRef(running);
    const kick = useRef<() => void>(() => {});

    useEffect(() => {
        const canvas = ref.current;
        const ctx = canvas?.getContext('2d');
        if (!canvas || !ctx) return;

        const specks = makeSpecks();
        // Sharp specks: a bright pale centre. Soft ones: an even warm disc.
        const sharp = makeSprite('rgba(255, 236, 214, 1)', `rgba(${WARM}, 0.8)`, 0.4);
        const soft = makeSprite(`rgba(${WARM}, 0.9)`, `rgba(${WARM}, 0.35)`, 0.45);
        const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

        let w = 0;
        let h = 0;
        let dpr = 1;
        let t = 0;
        let last = 0;
        let raf = 0;

        const draw = () => {
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            ctx.clearRect(0, 0, w, h);
            for (const s of specks) {
                const a = s.a0 + t * s.w;
                const X = s.x * w + Math.cos(a) * s.orbit;
                const Y = s.y * h + Math.sin(a) * s.orbit * FLAT;
                ctx.globalAlpha = s.alpha * (0.72 + 0.28 * Math.sin(t * s.tw + s.ph));
                ctx.drawImage(s.soft ? soft : sharp, X - s.size / 2, Y - s.size / 2, s.size, s.size);
            }
            ctx.globalAlpha = 1;
        };

        const resize = () => {
            dpr = Math.min(2, window.devicePixelRatio || 1);
            w = canvas.clientWidth;
            h = canvas.clientHeight;
            canvas.width = Math.round(w * dpr);
            canvas.height = Math.round(h * dpr);
            draw();
        };

        const loop = (now: number) => {
            raf = 0;
            if (!runningRef.current || document.hidden) return;
            // Clamp the step so a stalled tab doesn't jump the specks on.
            if (last) t += Math.min(0.05, (now - last) / 1000);
            last = now;
            draw();
            raf = requestAnimationFrame(loop);
        };
        const start = () => {
            if (still || raf || !runningRef.current) return;
            last = 0;
            raf = requestAnimationFrame(loop);
        };
        kick.current = start;

        const ro = new ResizeObserver(resize);
        ro.observe(canvas);
        resize();
        start();
        document.addEventListener('visibilitychange', start);
        return () => {
            ro.disconnect();
            document.removeEventListener('visibilitychange', start);
            if (raf) cancelAnimationFrame(raf);
        };
    }, []);

    // Keep moving through the fade-out, then rest.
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

    return <canvas ref={ref} aria-hidden className={className} style={{ width: '100%', height: '100%' }} />;
}
