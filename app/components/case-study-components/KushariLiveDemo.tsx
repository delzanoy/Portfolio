'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { track } from '../../lib/analytics';

// The real Kushari app (static build in public/kushari-app) running inside the
// case study, driven by its autopilot. The visitor can take over at any point.
// Phones, touch screens and reduced-motion visitors get the recorded film of
// the same run instead.

const APP_W = 1440;
const APP_H = 900;
/** How long the finished run holds still before it starts over. */
const HOLD_MS = 4500;
/** The app fades to its poster (the run's first frame) before reloading. */
const FADE_MS = 500;
/** On screen this long before a run starts, so scrolling past doesn't start one. */
const SETTLE_MS = 700;

type Status =
    | { kind: 'loading' }
    | { kind: 'ready' }
    | { kind: 'playing'; step: string; index: number; total: number }
    | { kind: 'done' }
    | { kind: 'yours' };

interface Props {
    /** Autopilot script id inside the app, e.g. "onboarding". */
    script: string;
    /** Page of the app the walkthrough starts on. */
    path?: string;
    film: string;
    poster: string;
    label: string;
}

function useLiveCapable() {
    const [live, setLive] = useState<boolean | null>(null);
    useEffect(() => {
        const q = window.matchMedia('(hover: hover) and (pointer: fine) and (min-width: 1024px) and (prefers-reduced-motion: no-preference)');
        const update = () => setLive(q.matches);
        update();
        q.addEventListener('change', update);
        return () => q.removeEventListener('change', update);
    }, []);
    return live;
}

export default function KushariLiveDemo({ script, path = '/kushari-app/wallets/index.html', film, poster, label }: Props) {
    const live = useLiveCapable();
    const frameRef = useRef<HTMLDivElement>(null);
    const iframeRef = useRef<HTMLIFrameElement>(null);
    const [near, setNear] = useState(false);
    const [inView, setInView] = useState(false);
    const restartRef = useRef<() => void>(() => {});
    const [pageVisible, setPageVisible] = useState(true);
    const [scale, setScale] = useState(1);
    const [run, setRun] = useState(0);
    const [status, setStatus] = useState<Status>({ kind: 'loading' });
    const [shown, setShown] = useState(false);
    const [played, setPlayed] = useState(false);
    const autoStarted = useRef(false);
    const filmTracked = useRef({ play: false, watched: false });
    const lastStep = useRef('');
    const loops = useRef(0);
    const playingRef = useRef(false);
    useEffect(() => { playingRef.current = status.kind === 'playing'; }, [status.kind]);

    // While the autopilot plays, the keyboard stays with the page (Space and arrows
    // keep scrolling). The app can grab focus by itself (autofocus, .focus() calls);
    // hand it back. A visitor's own click stops the autopilot first, so theirs stays.
    const releaseFocus = useCallback(() => {
        setTimeout(() => {
            if (playingRef.current && document.activeElement === iframeRef.current) iframeRef.current?.blur();
        }, 0);
    }, []);

    useEffect(() => {
        window.addEventListener('blur', releaseFocus);
        return () => window.removeEventListener('blur', releaseFocus);
    }, [releaseFocus]);

    useEffect(() => {
        const update = () => setPageVisible(document.visibilityState === 'visible');
        update();
        document.addEventListener('visibilitychange', update);
        return () => document.removeEventListener('visibilitychange', update);
    }, []);

    // Load the app only when the reader gets close; play it once it's on screen.
    useEffect(() => {
        const el = frameRef.current;
        if (!el) return;
        const nearIO = new IntersectionObserver(([e]) => e.isIntersecting && setNear(true), { rootMargin: '600px 0px' });
        const viewIO = new IntersectionObserver(([e]) => {
            setInView(e.intersectionRatio >= 0.6);
            // A run that leaves the screen entirely starts over, ready to play
            // from the top when the reader comes back.
            if (!e.isIntersecting && playingRef.current) restartRef.current();
        }, { threshold: [0, 0.6, 1] });
        nearIO.observe(el);
        viewIO.observe(el);
        const ro = new ResizeObserver(([e]) => setScale(e.contentRect.width / APP_W));
        ro.observe(el);
        return () => { nearIO.disconnect(); viewIO.disconnect(); ro.disconnect(); };
    }, [live]);

    const send = useCallback((cmd: 'play' | 'stop') => {
        iframeRef.current?.contentWindow?.postMessage({ target: 'kushari-autopilot', cmd }, window.location.origin);
    }, []);

    useEffect(() => {
        const onMessage = (e: MessageEvent) => {
            if (e.origin !== window.location.origin || e.source !== iframeRef.current?.contentWindow) return;
            const msg = e.data;
            if (msg?.source !== 'kushari-autopilot') return;
            if (msg.type === 'ready') { setStatus({ kind: 'ready' }); setShown(true); }
            if (msg.type === 'step') {
                setStatus({ kind: 'playing', step: msg.name, index: msg.index, total: msg.total });
                setPlayed(true);
                lastStep.current = msg.name;
                releaseFocus();
                if (msg.index === 0 && loops.current === 0) track('autopilot-start', { script });
            }
            if (msg.type === 'done') {
                setStatus({ kind: 'done' });
                if (loops.current === 0) track('autopilot-finish', { script });
            }
            if (msg.type === 'stopped') {
                setStatus({ kind: msg.reason === 'error' ? 'done' : 'yours' });
                // A click inside the app; the Take over button reports itself.
                if (msg.reason === 'takeover') track('autopilot-takeover', { script, via: 'app', step: lastStep.current });
                if (msg.reason === 'error') track('autopilot-error', { script, step: lastStep.current });
            }
            if (msg.type === 'release-focus') releaseFocus();
        };
        window.addEventListener('message', onMessage);
        return () => window.removeEventListener('message', onMessage);
    }, [releaseFocus, script]);

    // Every run, the first and each loop or replay, starts once the frame has
    // settled in view: scrolling past it, or jumping to a later chapter, doesn't.
    useEffect(() => {
        if (status.kind !== 'ready' || !inView || !(run > 0 || !autoStarted.current)) return;
        const t = setTimeout(() => {
            autoStarted.current = true;
            send('play');
        }, SETTLE_MS);
        return () => clearTimeout(t);
    }, [status.kind, inView, run, send]);

    // Fade to the poster (the run's first frame), then reload the app for a clean run.
    const restart = useCallback(() => {
        setShown(false);
        setStatus({ kind: 'loading' });
        setTimeout(() => setRun((r) => r + 1), FADE_MS);
    }, []);

    useEffect(() => { restartRef.current = restart; }, [restart]);

    const replay = () => {
        track('autopilot-replay', { script });
        restart();
    };

    // A finished run holds for a moment, then starts over, but only while the
    // reader can see it. Off screen it waits; once taken over, it never loops.
    const watching = inView && pageVisible;
    useEffect(() => {
        if (status.kind !== 'done' || !watching) return;
        const t = setTimeout(() => {
            loops.current += 1;
            restart();
        }, HOLD_MS);
        return () => clearTimeout(t);
    }, [status.kind, watching, restart]);

    const takeOver = () => {
        track('autopilot-takeover', { script, via: 'button', step: status.kind === 'done' ? 'after-run' : lastStep.current });
        send('stop');
        setStatus({ kind: 'yours' });
        iframeRef.current?.focus();
    };

    const src = `${path}?autopilot=${encodeURIComponent(script)}&autoplay=0`;

    return (
        <figure className="space-y-3">
            <div
                ref={frameRef}
                className="relative w-full overflow-hidden rounded-2xl border border-white/10 bg-black"
                style={{ aspectRatio: `${APP_W} / ${APP_H}` }}
            >
                {/* Clipped inside the border with clip-path as well as overflow: Chrome
                    doesn't always clip a scaled, fading iframe to rounded corners, and
                    the live app then painted square corners over the border. */}
                <div className="absolute inset-0 overflow-hidden rounded-[15px]" style={{ clipPath: 'inset(0 round 15px)' }}>
                {/* The film: on phones it is the demo; on desktop it holds the frame until the app is ready. */}
                {(live === false || !shown) && (
                    <video
                        className="absolute inset-0 h-full w-full object-cover"
                        src={live === false ? film : undefined}
                        poster={poster}
                        muted
                        playsInline
                        loop
                        autoPlay={live === false}
                        controls={false}
                        preload={live === false ? 'metadata' : 'none'}
                        aria-label={label}
                        onPlay={() => {
                            if (live !== false || filmTracked.current.play) return;
                            filmTracked.current.play = true;
                            track('film-play', { script });
                        }}
                        onTimeUpdate={(e) => {
                            const v = e.currentTarget;
                            if (live !== false || filmTracked.current.watched || !v.duration) return;
                            if (v.currentTime / v.duration >= 0.9) {
                                filmTracked.current.watched = true;
                                track('film-watched', { script });
                            }
                        }}
                    />
                )}

                {live && near && (
                    <iframe
                        key={run}
                        ref={iframeRef}
                        src={src}
                        title={label}
                        className="absolute left-0 top-0 origin-top-left border-0 transition-opacity duration-500"
                        style={{ width: APP_W, height: APP_H, transform: `scale(${scale})`, opacity: shown ? 1 : 0 }}
                    />
                )}
                </div>
            </div>

            {live && (
                <figcaption className="flex items-center justify-between gap-4 text-xs text-white/60 font-[var(--font-geist-mono)]">
                    <span className="flex items-center gap-3 min-w-0">
                        <span className="uppercase tracking-[0.14em] text-white/40 shrink-0">
                            {status.kind === 'yours' ? 'Live' : 'Autopilot'}
                        </span>
                        <span className="truncate">
                            {(status.kind === 'loading' || status.kind === 'ready') && played && 'Starting over…'}
                            {status.kind === 'loading' && !played && 'Loading the app…'}
                            {status.kind === 'ready' && !played && 'Starts when in view'}
                            {status.kind === 'playing' && `${String(status.index + 1).padStart(2, '0')} / ${String(status.total).padStart(2, '0')} · ${status.step}`}
                            {status.kind === 'done' && 'That’s the run. It starts over in a moment.'}
                            {status.kind === 'yours' && 'It’s yours: this is the real app.'}
                        </span>
                    </span>
                    <span className="flex items-center gap-2 shrink-0">
                        {(status.kind === 'playing' || status.kind === 'done') && (
                            <button type="button" onClick={takeOver} className="rounded-full border border-white/15 px-3 py-1.5 text-white/80 hover:text-white hover:border-white/30 transition-colors">
                                Take over
                            </button>
                        )}
                        {status.kind === 'yours' && (
                            <button type="button" onClick={replay} className="rounded-full border border-white/15 px-3 py-1.5 text-white/80 hover:text-white hover:border-white/30 transition-colors">
                                Replay
                            </button>
                        )}
                    </span>
                </figcaption>
            )}
        </figure>
    );
}
