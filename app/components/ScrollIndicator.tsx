'use client';

import { useRef, useState } from 'react';
import {
    easeInOut,
    m,
    useMotionValueEvent,
    useReducedMotion,
    useScroll,
    useTransform,
    type MotionValue,
} from 'framer-motion';
import { crestAt } from './LightSweep';

/* ----------------------------------------
   Scroll indicator: a short bar at the foot of the screen, the cue to
   scroll. It keeps time by the light that sweeps up the screen as the
   story settles (LightSweep's clock, `sweep`): it comes up from below in
   the light's wake, blurred, and settles as the light goes on up, left
   behind. Once the light has gone, every few seconds it lifts, blurs and
   fades away upward, and comes back. It lifts away as soon as the page is
   scrolled. Under reduced motion it only fades in, and sits there.
---------------------------------------- */
const LOOP = {
    // Rests, then lifts, blurs and fades upward; comes back unseen
    y: [0, 0, -14, 0],
    opacity: [1, 1, 0, 0],
    filter: ['blur(0px)', 'blur(0px)', 'blur(6px)', 'blur(0px)'],
};

/* It comes up while the light's edge (in screen heights above the foot of
   the screen) rises from just below it to a sixth of the screen above it:
   slower than the edge, so the light draws away from it. */
const RISE_FROM = -0.03;
const RISE_TO = 0.16;
const RISE_Y = 24; // px under its place: below the foot of the screen
const RISE_BLUR = 6; // px

/** The bar on its way up, at the sweep's progress k. */
const riseAt = (k: number) => {
    const l = easeInOut(Math.min(1, Math.max(0, (crestAt(k) - RISE_FROM) / (RISE_TO - RISE_FROM))));
    const up = l >= 1;
    return {
        opacity: Math.min(1, l / 0.6).toFixed(3),
        transform: up ? 'none' : `translateY(${(RISE_Y * (1 - l)).toFixed(2)}px)`,
        filter: up ? 'none' : `blur(${(RISE_BLUR * (1 - l)).toFixed(2)}px)`,
    };
};

export default function ScrollIndicator({ sweep }: { sweep: MotionValue<number> }) {
    const reduce = useReducedMotion();
    const { scrollY } = useScroll();

    // Fades and lifts away over the first 100px of scroll
    const opacity = useTransform(scrollY, [0, 100], [1, 0]);
    const y = useTransform(scrollY, [0, 100], [0, -20]);

    // Comes up with the light: written as the clock moves, so in the light's own
    // frame. Its loop waits until the light has gone
    const rise = useRef<HTMLDivElement>(null);
    const [looping, setLooping] = useState(() => sweep.get() >= 1);
    useMotionValueEvent(sweep, 'change', (k) => {
        if (rise.current) Object.assign(rise.current.style, riseAt(k));
        if (k >= 1) setLooping(true);
    });

    return (
        <m.div
            aria-hidden
            style={{ opacity, y }}
            className="pointer-events-none fixed bottom-4 left-1/2 z-50 -translate-x-1/2"
        >
            <div
                ref={rise}
                style={riseAt(sweep.get())}
                // Under reduced motion it only fades in, in place
                className="motion-reduce:transform-none! motion-reduce:filter-none!"
            >
                <m.div
                    className="h-1.5 w-32 rounded-full bg-white/75 shadow-[0_6px_14px_rgba(0,0,0,0.35)] backdrop-blur-md mix-blend-difference"
                    animate={looping && !reduce ? LOOP : undefined}
                    transition={{ duration: 2.6, repeat: Infinity, times: [0, 0.25, 0.55, 1], ease: 'linear' }}
                />
            </div>
        </m.div>
    );
}
