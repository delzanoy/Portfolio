'use client';

import { Fragment, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { AnimatePresence, LayoutGroup, m } from 'framer-motion';
import { ArrowUpRight } from 'lucide-react';
import type { Tweet } from 'react-tweet/api';
import type { CaseStudyData } from '../data/caseStudies';
import KushariLiveDemo from './case-study-components/KushariLiveDemo';
import { track } from '../lib/analytics';

// Kushari, told through its touchpoints in the order a user meets them. Each
// chapter is one live walkthrough of the real app (autopilot, with take-over)
// and the film of that same run for phones. Earlier versions: /preview/kushari-v1,
// /preview/kushari-v2.

// Same props as the earlier versions, so the homepage modal can swap between them.
export interface KushariCaseStudyProps {
    data?: CaseStudyData;
    tweet?: Tweet;
}

const principles = [
    { name: 'Reduce friction', line: 'One workspace for actions, approvals and status.' },
    { name: 'Speak in workflows', line: 'Propose → Review → Approve → Execute, not raw transactions.' },
    { name: 'Make risk visible', line: 'Clear thresholds, policy checks and execution states.' },
    { name: 'Ship to learn', line: 'Working prototypes to test flows before polish.' },
];

// Touchpoints: a grid of small cards, three to a row, each a preview and one line.
// One chapter is open at a time, beneath the grid; Onboarding is open to start.
// Chapters without a poster are still being recorded.
type Chapter = { n: string; name: string; line: string; poster?: string; preview?: string };

const chapters: Chapter[] = [
    { n: '01', name: 'Onboarding', line: 'Who you are, what your team is called, where the treasury lives.', poster: '/media/kushari/onboarding-card.jpg', preview: '/media/kushari/onboarding-card.mp4' },
    { n: '02', name: 'Proposals', line: 'Proposals make the treasury’s future state reviewable before it becomes irreversible.', poster: '/media/kushari/proposals-card.jpg', preview: '/media/kushari/proposals-card.mp4' },
    { n: '03', name: 'Wallets', line: 'Two custody models, one operating model: propose, review, approve, execute.' },
    { n: '04', name: 'Transactions', line: 'A transaction history finance can read in its own language, not a block explorer.', poster: '/media/kushari/transactions-card.jpg', preview: '/media/kushari/transactions-card.mp4' },
];

type Beat = { name: string; what: string; why: string };

const onboardingBeats: Beat[] = [
    {
        name: 'Identity',
        what: 'Pick a colour, shape the gradient, type your name. The card flips into your avatar.',
        why: 'Signers recognise each other in the approval queue. A generated avatar means no grey circles.',
    },
    {
        name: 'Workspace',
        what: 'The name field sits exactly where the workspace switcher lives.',
        why: 'The product teaches where things are by putting them there.',
    },
    {
        name: 'Wallets',
        what: 'Two ways to hold a treasury, MPC Vault and Gnosis Safe, plus Tracked wallets to watch any EVM address.',
        why: 'Two custody models, one operating model. Everything else can still be watched.',
    },
    {
        name: 'Payoff',
        what: 'The app returns with your avatar and Acme Co. in the sidebar.',
        why: 'What you just made is already part of the product.',
    },
];

const proposalBeats: Beat[] = [
    {
        name: 'Propose',
        what: 'Send tokens: asset, recipient, amount, a note and a classification. Submitting signs it, and it joins Needs approval.',
        why: 'Money leaves as a proposal, never as a transaction.',
    },
    {
        name: 'Read the policy',
        what: 'The review shows the wallet’s threshold, who has signed and who hasn’t.',
        why: 'You approve against the rule, not against a hash.',
    },
    {
        name: 'Sign with 2FA',
        what: 'A note, then a second factor. Your signature meets the threshold.',
        why: 'Moving money takes two deliberate steps, never one stray click.',
    },
    {
        name: 'Execute or discard',
        what: 'It moves to Ready to execute and goes out in one action. A rejection lands in Discarded.',
        why: 'Every proposal ends somewhere you can find it.',
    },
];

const transactionBeats: Beat[] = [
    {
        name: 'The ledger',
        what: 'Every movement across every wallet in one list: type and time, wallet and network, counterparty, in, out, classification.',
        why: 'Finance reads columns, not hashes.',
    },
    {
        name: 'Who and why',
        what: 'Open a payment and the proposal’s story is still there: who initiated, who approved, who executed, the gas and the hash.',
        why: 'The approval trail travels with the money.',
    },
    {
        name: 'Speak finance',
        what: 'Reclassify it in place, from a list your team keeps, or add a new category.',
        why: 'The books use the team’s words, not the chain’s.',
    },
    {
        name: 'Find it, hand it off',
        what: 'Search by those words, then export what you found as CSV.',
        why: 'What finance needs leaves in the format finance uses.',
    },
];

// Chapters with a live autopilot embed and a film of the same run.
type LiveChapter = {
    statement: string;
    script: string;
    path?: string;
    film: string;
    poster: string;
    label: string;
    beats: Beat[];
};

const liveChapters: Record<string, LiveChapter> = {
    '01': {
        statement: 'Onboarding asks two things, who you are and what your team is called, then shows you where the treasury will live.',
        script: 'onboarding',
        film: '/media/kushari/onboarding-film.mp4',
        poster: '/media/kushari/onboarding-poster.jpg',
        label: 'Kushari onboarding, played by autopilot in the real app',
        beats: onboardingBeats,
    },
    '02': {
        statement: 'Proposals make the treasury’s future state reviewable before it becomes irreversible.',
        script: 'proposals',
        path: '/kushari-app/wallets/5/index.html',
        film: '/media/kushari/proposals-film.mp4',
        poster: '/media/kushari/proposals-poster.jpg',
        label: 'Kushari proposals: propose a transfer, approve, execute and reject, played by autopilot in the real app',
        beats: proposalBeats,
    },
    '04': {
        statement: 'A transaction history finance can read in its own language, not a block explorer.',
        script: 'transactions',
        path: '/kushari-app/transactions/view-all/index.html',
        film: '/media/kushari/transactions-film.mp4',
        poster: '/media/kushari/transactions-poster.jpg',
        label: 'Kushari transactions: read the ledger, open a payment, reclassify it, search and export, played by autopilot in the real app',
        beats: transactionBeats,
    },
};

const label = 'text-[11px] uppercase tracking-[0.16em] text-white/45 font-[var(--font-geist-mono)]';
const heading = 'font-[var(--font-tasa)] font-semibold tracking-tight text-white';
const body = 'text-white/70 leading-relaxed font-[var(--font-geist-sans)]';

function LinkOut({ href, event, children }: { href: string; event: string; children: React.ReactNode }) {
    return (
        <a
            href={href}
            data-umami-event={event}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-full border border-white/15 px-3.5 py-2 text-sm text-white/80 hover:text-white hover:border-white/30 transition-colors"
        >
            {children}
            <ArrowUpRight size={14} />
        </a>
    );
}

// The card's isometric macro loop. Plays while hovered (mouse) or while on screen
// (touch), and not while its own chapter is open below, which already plays it.
const reducedQuery = '(prefers-reduced-motion: reduce)';
// Past the loop's fade from black, so the poster hands over to a lit frame.
const PREVIEW_START = 0.3;

function useReducedMotion() {
    return useSyncExternalStore(
        (onChange) => {
            const q = window.matchMedia(reducedQuery);
            q.addEventListener('change', onChange);
            return () => q.removeEventListener('change', onChange);
        },
        () => window.matchMedia(reducedQuery).matches,
        () => false,
    );
}

// Card previews play one at a time, in order: when one reaches its end, the next
// starts, and after the last it comes back round. Each shows its progress.
function CardPreview({ poster, preview, active, onEnded }: { poster: string; preview?: string; active: boolean; onEnded: () => void }) {
    const videoRef = useRef<HTMLVideoElement>(null);
    const barRef = useRef<HTMLSpanElement>(null);
    const [started, setStarted] = useState(false);

    useEffect(() => {
        const v = videoRef.current;
        if (!v || !active) return;
        if (v.ended || v.currentTime < PREVIEW_START) v.currentTime = PREVIEW_START;
        v.play().catch(() => {});
        let raf = 0;
        const tick = () => {
            const bar = barRef.current;
            if (bar && v.duration) {
                const k = (v.currentTime - PREVIEW_START) / (v.duration - PREVIEW_START);
                bar.style.transform = `scaleX(${Math.min(1, Math.max(0, k))})`;
            }
            raf = requestAnimationFrame(tick);
        };
        raf = requestAnimationFrame(tick);
        // Paused, not rewound: off screen and back, it carries on where it was.
        return () => {
            cancelAnimationFrame(raf);
            v.pause();
        };
    }, [active]);

    const ended = () => {
        setStarted(false);
        if (barRef.current) barRef.current.style.transform = 'scaleX(0)';
        onEnded();
    };

    return (
        <span className="relative block h-full w-full">
            {preview && (
                <video
                    ref={videoRef}
                    src={preview}
                    muted
                    playsInline
                    preload={active ? 'auto' : 'none'}
                    aria-hidden
                    onPlaying={() => setStarted(true)}
                    onEnded={ended}
                    className="absolute inset-0 h-full w-full object-cover"
                />
            )}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
                src={poster}
                alt=""
                loading="lazy"
                className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-500 ${active && started ? 'opacity-0' : 'opacity-75 group-hover:opacity-100'}`}
            />
            {preview && (
                <span aria-hidden className="absolute inset-x-3 bottom-3 h-[2px] overflow-hidden rounded-full bg-white/15">
                    <span
                        ref={barRef}
                        className="block h-full w-full origin-left rounded-full bg-white/80"
                        style={{ transform: 'scaleX(0)' }}
                    />
                </span>
            )}
        </span>
    );
}

const lgQuery = '(min-width: 1024px)';
function useGridColumns() {
    return useSyncExternalStore(
        (onChange) => {
            const q = window.matchMedia(lgQuery);
            q.addEventListener('change', onChange);
            return () => q.removeEventListener('change', onChange);
        },
        () => (window.matchMedia(lgQuery).matches ? 3 : 2),
        () => 3,
    );
}

function UpcomingChapter({ chapter }: { chapter: Chapter }) {
    return (
        <div className="pt-10 grid gap-6 lg:grid-cols-12 lg:items-end">
            <div className="lg:col-span-5 space-y-3">
                <p className={label}>Chapter {chapter.n}</p>
                <h2 className={`${heading} text-3xl md:text-4xl`}>{chapter.name}</h2>
            </div>
            <div className="lg:col-span-7 space-y-4">
                <p className="text-lg md:text-xl leading-snug text-white/80 font-[var(--font-geist-sans)]">{chapter.line}</p>
                <p className="text-sm text-white/45">
                    This chapter is being recorded. Until then, the app itself is open to explore.
                </p>
                <LinkOut href="/kushari-app/wallets/" event="kushari-open-app">Open the app</LinkOut>
            </div>
        </div>
    );
}

function LiveChapterPanel({ chapter, live }: { chapter: Chapter; live: LiveChapter }) {
    const id = `chapter-${chapter.n}`;
    return (
        <div className="space-y-10 pt-10" aria-labelledby={id}>
            <div className="space-y-3 max-w-3xl">
                <p className={label}>Chapter {chapter.n}</p>
                <h2 id={id} className={`${heading} text-3xl md:text-4xl`}>{chapter.name}</h2>
                <p className="pt-1 text-lg md:text-xl leading-snug text-white/80 font-[var(--font-geist-sans)]">
                    {live.statement}
                </p>
            </div>

            <KushariLiveDemo script={live.script} path={live.path} film={live.film} poster={live.poster} label={live.label} />

            <ol className="grid gap-px overflow-hidden rounded-2xl border border-white/10 bg-white/10 md:grid-cols-4">
                {live.beats.map((b, i) => (
                    <li key={b.name} className="bg-[#070707] p-5 space-y-3">
                        <p className="flex items-baseline gap-2">
                            <span className="font-[var(--font-geist-mono)] text-xs text-white/40">{String.fromCharCode(65 + i)}</span>
                            <span className="text-sm font-semibold text-white">{b.name}</span>
                        </p>
                        <p className="text-sm text-white/70 leading-relaxed">{b.what}</p>
                        <p className="text-sm text-white/45 leading-relaxed">{b.why}</p>
                    </li>
                ))}
            </ol>
        </div>
    );
}

export default function KushariCaseStudyV3({}: KushariCaseStudyProps) {
    const [open, setOpen] = useState('01');
    const cols = useGridColumns();

    // Card previews: one plays at a time while the grid is on screen and the tab
    // is visible; none play for reduced motion.
    const previewIds = chapters.filter((c) => c.preview).map((c) => c.n);
    const gridRef = useRef<HTMLDivElement>(null);
    const reduced = useReducedMotion();
    const [gridInView, setGridInView] = useState(false);
    const [pageVisible, setPageVisible] = useState(true);
    const [previewIndex, setPreviewIndex] = useState(0);
    useEffect(() => {
        const el = gridRef.current;
        if (!el) return;
        const io = new IntersectionObserver(([e]) => setGridInView(e.isIntersecting), { threshold: 0.25 });
        io.observe(el);
        const vis = () => setPageVisible(document.visibilityState === 'visible');
        document.addEventListener('visibilitychange', vis);
        return () => {
            io.disconnect();
            document.removeEventListener('visibilitychange', vis);
        };
    }, []);
    const playingCard = !reduced && gridInView && pageVisible ? previewIds[previewIndex % previewIds.length] : null;
    const nextPreview = () => setPreviewIndex((i) => (i + 1) % previewIds.length);
    const cardRefs = useRef<Record<string, HTMLButtonElement | null>>({});
    // The open chapter sits right after its card's row; the cards after it follow.
    const openIndex = chapters.findIndex((c) => c.n === open);
    const panelAfter = Math.min(chapters.length, (Math.floor(openIndex / cols) + 1) * cols) - 1;

    const select = (n: string) => {
        if (n === open) return;
        setOpen(n);
        track('kushari-chapter-select', { chapter: chapters.find((c) => c.n === n)?.name ?? n });
        // Once the old chapter has folded away, bring the chosen card to the top.
        setTimeout(() => {
            const top = cardRefs.current[n]?.getBoundingClientRect().top;
            if (top !== undefined && (top < 0 || top > window.innerHeight * 0.55)) {
                cardRefs.current[n]?.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }
        }, 560);
    };

    return (
        <article className="min-h-screen bg-[#070707] text-white rounded-[24px] overflow-hidden">
            <div className="max-w-6xl mx-auto px-5 md:px-10 lg:px-14 py-14 md:py-20 space-y-20 md:space-y-28">

                {/* ── Hero ─────────────────────────────────────────────── */}
                <header className="space-y-8">
                    <p className={label}>Case study · Crypto treasury · 2026</p>
                    <div className="space-y-5">
                        <h1 className={`${heading} text-4xl md:text-6xl`}>Kushari</h1>
                        <p className="max-w-3xl text-xl md:text-2xl leading-snug text-white/85 font-[var(--font-geist-sans)]">
                            Not a wallet, not a custody provider, but the operating system for crypto finance teams.
                        </p>
                    </div>
                    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 border-t border-white/10 pt-6">
                        <div className="space-y-1.5">
                            <p className={label}>Role</p>
                            <p className="text-sm text-white/80">Sole contributor</p>
                            <p className="text-sm text-white/50">Discovery → Research → UI design → Prototyping → Product demo → Website</p>
                        </div>
                        <div className="space-y-1.5">
                            <p className={label}>Custody</p>
                            <p className="text-sm text-white/80">MPC Vaults and Gnosis Safe</p>
                            <p className="text-sm text-white/50">One policy and approval layer over both, plus watch-only tracked wallets</p>
                        </div>
                        <div className="flex flex-wrap items-start gap-2 lg:justify-end">
                            <LinkOut href="/kushari-app/wallets/" event="kushari-open-app">Open the app</LinkOut>
                            <LinkOut href="/kushari-app/designsystem/tokens/" event="kushari-design-tokens">Design tokens</LinkOut>
                        </div>
                    </div>
                </header>

                {/* ── Context ──────────────────────────────────────────── */}
                <section className="grid gap-10 md:grid-cols-2">
                    <div className="space-y-4">
                        <p className={label}>Problem</p>
                        <p className={`${body} text-lg`}>
                            Crypto treasury work is fragmented across wallets, spreadsheets and chats. Approvals are slow and
                            error-prone, and non-technical stakeholders can&apos;t trust what they can&apos;t audit.
                        </p>
                    </div>
                    <div className="space-y-4">
                        <p className={label}>For</p>
                        <ul className={`${body} space-y-3`}>
                            <li>Crypto-active companies and DAOs that need multi-sig governance, approvals and recovery safeguards.</li>
                            <li>Finance and ops teams that need real-time visibility of reserves, counterparties and settlement.</li>
                        </ul>
                    </div>
                </section>

                {/* ── Principles ───────────────────────────────────────── */}
                <section className="space-y-6">
                    <p className={label}>Principles</p>
                    <div className="grid gap-px overflow-hidden rounded-2xl border border-white/10 bg-white/10 sm:grid-cols-2 lg:grid-cols-4">
                        {principles.map((p) => (
                            <div key={p.name} className="bg-[#070707] p-5 space-y-2">
                                <p className="text-sm font-semibold text-white">{p.name}</p>
                                <p className="text-sm text-white/55 leading-relaxed">{p.line}</p>
                            </div>
                        ))}
                    </div>
                </section>

                {/* ── Touchpoints ───────────────────────────────────── */}
                <section aria-label="Touchpoints" className="space-y-6">
                    <p className={label}>Touchpoints</p>
                    <LayoutGroup>
                        <div ref={gridRef} role="tablist" aria-label="Chapters" className="grid gap-2.5 sm:gap-3 grid-cols-2 lg:grid-cols-3">
                            {chapters.map((c, i) => {
                                const selected = open === c.n;
                                return (
                                    <Fragment key={c.n}>
                                        <m.button
                                            ref={(el: HTMLButtonElement | null) => { cardRefs.current[c.n] = el; }}
                                            layout="position"
                                            transition={{ layout: { duration: 0.5, ease: [0.22, 1, 0.36, 1] } }}
                                            type="button"
                                            role="tab"
                                            id={`chapter-${c.n}-tab`}
                                            aria-selected={selected}
                                            aria-controls="chapter-panel"
                                            onClick={() => select(c.n)}
                                            className={`group scroll-mt-6 text-left rounded-2xl border p-2.5 transition-colors duration-300 ${selected ? 'border-white/35 bg-white/[0.05]' : 'border-white/10 hover:border-white/25'}`}
                                        >
                                            <span className="block overflow-hidden rounded-xl bg-black" style={{ aspectRatio: '16 / 10' }}>
                                                {c.poster ? (
                                                    <CardPreview poster={c.poster} preview={c.preview} active={c.n === playingCard} onEnded={nextPreview} />
                                                ) : (
                                                    <span className="flex h-full w-full items-center justify-center border border-dashed border-white/10 rounded-xl">
                                                        <span className="font-[var(--font-geist-mono)] text-[9px] sm:text-[10px] uppercase tracking-[0.16em] text-white/25">Recording soon</span>
                                                    </span>
                                                )}
                                            </span>
                                            <span className="block px-1.5 pt-3 pb-1 space-y-1.5">
                                                <span className="flex items-baseline gap-2">
                                                    <span className="font-[var(--font-geist-mono)] text-xs text-white/40">{c.n}</span>
                                                    <span className={`text-sm font-semibold ${selected ? 'text-white' : 'text-white/80'}`}>{c.name}</span>
                                                </span>
                                                <span className="block text-xs sm:text-sm text-white/55 leading-snug">{c.line}</span>
                                            </span>
                                        </m.button>

                                        {/* The open chapter, spanning the row right after its card's row */}
                                        <AnimatePresence initial={false}>
                                            {i === panelAfter && (
                                                <m.div
                                                    key={open}
                                                    id="chapter-panel"
                                                    role="tabpanel"
                                                    aria-labelledby={`chapter-${open}-tab`}
                                                    style={{ gridColumn: '1 / -1' }}
                                                    initial={{ height: 0, opacity: 0 }}
                                                    animate={{ height: 'auto', opacity: 1 }}
                                                    exit={{ height: 0, opacity: 0 }}
                                                    transition={{ height: { duration: 0.5, ease: [0.22, 1, 0.36, 1] }, opacity: { duration: 0.3 } }}
                                                    className="overflow-hidden"
                                                >
                                                    <div className="pb-8 md:pb-12">
                                                        {liveChapters[open] ? (
                                                            <LiveChapterPanel key={open} chapter={chapters[openIndex]} live={liveChapters[open]} />
                                                        ) : (
                                                            <UpcomingChapter chapter={chapters[openIndex]} />
                                                        )}
                                                    </div>
                                                </m.div>
                                            )}
                                        </AnimatePresence>
                                    </Fragment>
                                );
                            })}
                        </div>
                    </LayoutGroup>
                </section>

            </div>
        </article>
    );
}
