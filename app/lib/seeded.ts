/** A small seeded random (mulberry32): the same numbers on every load. */
export function seeded(seed: number) {
    return () => {
        seed |= 0;
        seed = (seed + 0x6d2b79f5) | 0;
        let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

/** Smooth 1D value noise from 0 to 1: drifts at random, never repeats a beat. */
export function smoothNoise(seed: number) {
    const rnd = seeded(seed);
    const keys = Array.from({ length: 256 }, rnd);
    return (x: number) => {
        const i = Math.floor(x);
        const f = x - i;
        const u = f * f * (3 - 2 * f);
        const a = keys[((i % 256) + 256) % 256];
        const b = keys[(((i + 1) % 256) + 256) % 256];
        return a + (b - a) * u;
    };
}
