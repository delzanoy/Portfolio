'use client';

import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { m, AnimatePresence, useReducedMotion, type Variants } from 'framer-motion';
import { careerStory } from '../data/career';
import { preloadEmojis, type EmojiSet } from './EmojiGlyph';
import SetbackLines, { type CursorMode, type IntroStyle, type SetbackLine } from './SetbackLines';

/* ----------------------------------------
   Closing statement, TL;DR variant (/preview/tldr)
   The first lines say what I do, not what ended. The setbacks the original
   opens with sit behind a TL;DR under the turn: hover (or tap) it and they
   come up. Same three beats otherwise: the lines, the turn, the ask.
---------------------------------------- */
const LAVENDER = '176,185,232'; // #b0b9e8, the bio gradient
const lav = (a: number) => `rgba(${LAVENDER},${a})`;

const EASE = [0.22, 1, 0.36, 1] as const;
const SETBACK_GAP = 0.4; // seconds between setback lines
// What I do: the lines the story opens on (same shape as careerStory.setbacks)
type Story = { text: string; emoji: string; pool: string[]; noto: { emoji: string; pool: string[] }; previews?: SetbackLine['previews'] };
const whatIDo: Story[] = [
    {
        text: 'Product designer',
        emoji: '✏️', pool: ['✏️', '🎨', '✨', '🎯', '💡', '🧠', '🪄'],
        noto: { emoji: '✏️', pool: ['✏️', '✨', '🎯', '💡', '🧠', '🪄'] },
    },
    {
        text: 'Engineer',
        emoji: '💻', pool: ['💻', '🛠️', '⚙️', '🤖', '⌨️', '🔧', '🧪'],
        noto: { emoji: '💻', pool: ['💻', '🛠️', '⚙️', '🤖', '⏳', '✨'] },
    },
    {
        text: '0 to 1',
        emoji: '🚀', pool: ['🚀', '🌱', '🛸', '🪐', '🎯', '⏳', '🧭'],
        noto: { emoji: '🚀', pool: ['🚀', '🌱', '🛸', '🪐', '🎯', '⏳'] },
    },
    {
        text: 'Design systems',
        emoji: '⚙️', pool: ['⚙️', '🧩', '📦', '🪄', '🛠️', '💡', '🧱'],
        noto: { emoji: '⚙️', pool: ['⚙️', '📦', '🪄', '🛠️', '✨', '💡'] },
    },
];

/** The turn sentence with TL;DR inline at the end of its last line, underlined. Hover,
 *  focus or tap it and what ended comes up in a dark pane under the sentence, the lines
 *  as the original draws them. `motion` carries the entrance (custom, variants, follow). */
function Turn({
    turn,
    lines,
    emojiSet,
    cursor,
    reduce,
    centered,
    className,
    motion,
}: {
    turn: string;
    lines: SetbackLine[];
    emojiSet: EmojiSet;
    cursor: CursorMode;
    reduce: boolean;
    centered: boolean;
    className: string;
    motion: React.ComponentProps<typeof m.div>;
}) {
    const [open, setOpen] = useState(false);
    const closer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
    const show = () => {
        clearTimeout(closer.current);
        setOpen(true);
    };
    // A short grace, so the pointer can cross from the cue to the pane
    const hide = () => {
        clearTimeout(closer.current);
        closer.current = setTimeout(() => setOpen(false), 160);
    };
    useEffect(() => () => clearTimeout(closer.current), []);
    // The pane is fixed under the sentence, so it's placed once, on opening
    const box = useRef<HTMLDivElement>(null);
    const [at, setAt] = useState<{ top: number; left: number } | null>(null);
    const openPane = () => {
        const r = box.current?.getBoundingClientRect();
        if (r) setAt({ top: r.bottom, left: r.left + r.width / 2 });
        show();
    };
    useEffect(() => {
        if (!open) return;
        const close = () => setOpen(false);
        const onKey = (e: KeyboardEvent) => e.key === 'Escape' && close();
        window.addEventListener('keydown', onKey);
        // Scrolling moves the sentence away from it
        window.addEventListener('scroll', close, { passive: true });
        return () => {
            window.removeEventListener('keydown', onKey);
            window.removeEventListener('scroll', close);
        };
    }, [open]);
    // Hover is for a mouse; a touch opens it by tap
    const onEnter = (e: React.PointerEvent) => {
        if (e.pointerType === 'mouse') (open ? show : openPane)();
    };
    const onLeave = (e: React.PointerEvent) => {
        if (e.pointerType === 'mouse') hide();
    };

    return (
        <m.div ref={box} {...motion} className={`relative z-30 max-w-[42ch] ${className}`}>
            <p className="text-[17px] leading-[1.6] text-white/75 sm:text-[19px]">
                {turn}{' '}
                <button
                    type="button"
                    aria-expanded={open}
                    onClick={() => (open ? setOpen(false) : openPane())}
                    onFocus={openPane}
                    onBlur={hide}
                    onPointerEnter={onEnter}
                    onPointerLeave={onLeave}
                    className={`cursor-pointer whitespace-nowrap font-medium underline decoration-1 underline-offset-[5px] transition-colors focus-visible:outline-none ${
                        open
                            ? 'text-white decoration-white'
                            : 'text-white/90 decoration-white/45 hover:text-white hover:decoration-white'
                    }`}
                >
                    TL;DR
                </button>
            </p>
            {/* Out at the body: glass can only blur what's behind it from outside the
                entrance animations' filters, which would otherwise cut it off from the page */}
            {typeof document !== 'undefined' &&
                createPortal(
                <AnimatePresence>
                    {open && at && (
                        <m.div
                            // Names the variants the lines animate with; moves nothing itself
                            initial="hidden"
                            animate="shown"
                            exit="exit"
                            variants={{ hidden: {}, shown: {}, exit: {} }}
                            role="group"
                            aria-label="What ended"
                            onPointerEnter={onEnter}
                            onPointerLeave={onLeave}
                            className="fixed z-[45] -translate-x-1/2 pt-3"
                            style={{ top: at.top, left: at.left }}
                        >
                            <m.div
                                variants={{
                                    hidden: { opacity: 0, y: reduce ? 0 : -8 },
                                    shown: { opacity: 1, y: 0, transition: { duration: 0.4, ease: EASE } },
                                    exit: { opacity: 0, y: reduce ? 0 : 6, transition: { duration: 0.18, ease: EASE } },
                                }}
                                // Frosted glass: the page blurred and dimmed behind it, a soft shadow, no edge
                                className="w-[min(calc(100vw-2.5rem),44rem)] rounded-[28px] bg-[rgba(18,18,24,0.42)] px-6 py-7 shadow-[0_30px_80px_rgba(0,0,0,0.45)] backdrop-blur-[28px] backdrop-saturate-150 sm:px-10 sm:py-9"
                            >
                                <SetbackLines
                                    lines={lines}
                                    set={emojiSet}
                                    cursor={cursor}
                                    enabled={!reduce}
                                    reduce={reduce}
                                    color={lav(0.9)}
                                    delay={0.05}
                                    centered={centered}
                                    intro="rise"
                                />
                            </m.div>
                        </m.div>
                    )}
                </AnimatePresence>,
                document.body
            )}
        </m.div>
    );
}

export default function ClosingStatementTldr({
    className = '',
    emojiSet = 'native',
    cursor = 'swap',
    delay = 0,
    align = 'center',
    fold = false,
    intro: introStyle = 'rise',
}: {
    className?: string;
    /** Seconds before the first line starts */
    delay?: number;
    /**
     * center: a centred column, text aligned left.
     * middle: centred column and centred text.
     * start: on the pinned name's left edge.
     */
    align?: 'center' | 'middle' | 'start';
    /** Used as the first screen: tighter spacing and a smaller ask on short windows */
    fold?: boolean;
    /** How the setback lines enter: words rise, or each line's emoji travels along it, writing it */
    intro?: IntroStyle;
    /** How the pointer behaves over the setback lines (see SetbackLines) */
    cursor?: CursorMode;
    /** Which emoji artwork to use: system font, Fluent 3D or animated Noto */
    emojiSet?: EmojiSet;
}) {
    const reduce = useReducedMotion();
    const { setbacks: ended, turn, ask } = careerStory;
    const setbacks = whatIDo;

    useEffect(() => {
        const all = [...setbacks, ...ended].flatMap((s) => (emojiSet === 'noto' ? s.noto.pool : s.pool));
        preloadEmojis(emojiSet, all);
    }, [emojiSet, setbacks, ended]);
    // The lines as drawn: the Noto set has its own emoji per line
    const lines = setbacks.map((s) => ({
        text: s.text,
        previews: s.previews,
        ...(emojiSet === 'noto' ? s.noto : { emoji: s.emoji, pool: s.pool }),
    }));
    const endedLines = ended.map((s) => ({
        text: s.text,
        previews: s.previews,
        ...(emojiSet === 'noto' ? s.noto : { emoji: s.emoji, pool: s.pool }),
    }));
    const writing = introStyle === 'write' && !reduce;
    // Write intro: the turn and the ask follow the lines when they're actually done
    // (the intro may wait for the emoji artwork); otherwise they're timed from the start
    const [written, setWritten] = useState(false);
    const afterSetbacks = writing ? 0 : delay + setbacks.length * SETBACK_GAP + 0.5;
    // (an own `animate` stops them inheriting the section's `initial`, so it's set here too)
    const follow = writing ? { initial: 'hidden', animate: written ? 'shown' : 'hidden' } : {};

    const line: Variants = {
        hidden: { opacity: 0, y: reduce ? 0 : 12, filter: reduce ? 'none' : 'blur(6px)' },
        shown: (delay: number) => ({
            opacity: 1,
            y: 0,
            filter: 'blur(0px)',
            transition: { delay: reduce ? 0 : delay, duration: 0.9, ease: EASE },
        }),
    };

    return (
        <m.section
            initial="hidden"
            whileInView="shown"
            viewport={{ once: true, amount: 0.25 }}
            className={`flex w-full ${
                // start: 20px on phones, 48px from 900px, matching AboutMe's pinned name
                align === 'start' ? 'justify-start px-5 min-[900px]:px-12' : 'justify-center px-5 sm:px-6'
            } ${className}`}
        >
            <div className={`w-full max-w-2xl ${align === 'middle' ? 'flex flex-col items-center text-center' : ''}`}>
                <SetbackLines
                    lines={lines}
                    set={emojiSet}
                    cursor={cursor}
                    enabled={!reduce}
                    reduce={!!reduce}
                    color={lav(0.9)}
                    delay={delay}
                    centered={align === 'middle'}
                    intro={introStyle}
                    onWritten={() => setWritten(true)}
                />

                <Turn
                    turn={turn}
                    lines={endedLines}
                    emojiSet={emojiSet}
                    cursor={cursor}
                    reduce={!!reduce}
                    centered={align === 'middle'}
                    motion={{ custom: afterSetbacks, variants: line, ...follow }}
                    className={`mt-10 sm:mt-14 ${fold ? '[@media(max-height:820px)]:sm:mt-8' : ''}`}
                />

                <m.p
                    custom={afterSetbacks + 0.5}
                    variants={line}
                    {...follow}
                    className={`mt-5 max-w-[16ch] text-[36px] font-semibold leading-[1.05] tracking-[-0.03em] text-white sm:text-[52px] ${
                        fold ? '[@media(max-height:820px)]:sm:text-[44px]' : ''
                    }`}
                    style={{ fontFamily: 'var(--font-tasa)' }}
                >
                    {ask}
                </m.p>
            </div>
        </m.section>
    );
}
