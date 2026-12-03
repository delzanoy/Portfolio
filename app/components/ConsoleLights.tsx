'use client';

import { m } from 'framer-motion';
import Beam from './Beam';
import OrbitingSpecks from './OrbitingSpecks';

/* ----------------------------------------
   Console lights: the lit layers of MuseumBackground in a game-console-menu
   mood. A deep blue-grey room, a soft warm beam from the top left that
   dims, brightens and drifts like a real light (see Beam), haze along the
   floor, and out-of-focus specks of light in a band below the story, each
   on a slow orbit (see OrbitingSpecks). Comes on and goes off with the
   museum lights.
---------------------------------------- */

export default function ConsoleLights({ on }: { on: boolean }) {
    return (
        <m.div
            className="absolute inset-0"
            initial={{ opacity: 0 }}
            animate={{ opacity: on ? 1 : 0 }}
            transition={{ duration: 2.4, ease: 'easeOut' }}
        >
            {/* The room: blue-grey, a little lighter toward the floor */}
            <div className="absolute inset-0" style={{ background: 'linear-gradient(180deg, #07090f 0%, #0b0e16 55%, #12151c 100%)' }} />

            {/* The beam, fading in once, then alive (see Beam) */}
            <m.div
                className="absolute inset-0"
                initial={{ opacity: 0 }}
                animate={on ? { opacity: [0, 1, 0.85, 1] } : { opacity: 0 }}
                transition={{ duration: 6, delay: on ? 0.8 : 0, ease: 'easeInOut' }}
            >
                <Beam running={on} />
            </m.div>
            {/* Haze along the floor */}
            <div className="absolute inset-0" style={{ background: 'radial-gradient(ellipse 80% 28% at 30% 100%, rgba(150, 156, 168, 0.14), transparent 70%)' }} />

            {/* Specks of light, each on a slow orbit */}
            <OrbitingSpecks running={on} className="absolute inset-0" />
        </m.div>
    );
}
