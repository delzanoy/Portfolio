'use client';

import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { ArrowDown, ArrowUpRight } from 'lucide-react';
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

// Decisions: what else was on the table, what it cost. `null` marks a line still
// to be written; it shows as a visible blank, never as filler.
type Decision = { title: string | null; considered: string | null; chose: string | null; why: string | null; cost: string | null };

const decisions: Decision[] = [
    {
        title: 'How money leaves',
        considered: 'A confirm modal on Send: check the details, click Confirm, and the money moves.',
        chose: 'Proposals as a first-class object. Sending creates a proposal that waits for the approvers the wallet’s policy names, then executes.',
        why: 'The risk sits before the money moves. A modal asks one person to check their own work; a proposal puts the spend in front of the people who answer for it, against the wallet’s rule.',
        cost: 'More screens, and a user who just wants to move money meets a queue.',
    },
    {
        title: 'Where the work happens',
        considered: 'A dashboard per wallet, each shaped by its custody model.',
        chose: 'One workspace across every wallet: one queue of proposals, one ledger of transactions, one view of assets, whatever holds the funds.',
        why: 'Two custody models, one operating model. Finance should be able to read a payment without first knowing whether it came from an MPC Vault or a Safe.',
        cost: 'Every wallet has to share one vocabulary.',
    },
    {
        title: 'Who has to wait',
        considered: 'A size threshold: small payments execute at once, and only large ones wait for approvers.',
        chose: 'No exceptions. Every send is a proposal, whatever its size.',
        why: 'One rule is easy to explain, and every payment leaves the same trail for an audit. A threshold adds a second rule to explain and a gap to audit.',
        cost: 'Routine payments queue behind large ones. I’d now let the wallet’s policy set a threshold below which a send executes without a queue.',
    },
];

// A line still to be written. Visible on purpose, so it can't pass for content.
function Blank({ hint }: { hint: string }) {
    return <span className="text-amber-200/70 italic">[ To write: {hint} ]</span>;
}

// The sign-off from the earlier case study: the rest of the story is still in
// the inkwell. Clicking the address copies it; a caret blinks after it.
function WriteToMe() {
    const [copied, setCopied] = useState(false);
    const copyEmail = async () => {
        try {
            await navigator.clipboard.writeText('delanoykunil@gmail.com');
            track('contact-email', { from: 'kushari' });
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        } catch {}
    };
    return (
        <section aria-label="Get in touch" className="border-t border-white/10 pt-12 md:pt-16">
            <p className="max-w-2xl text-[14px] leading-[1.6em] text-white/70 md:text-[15px]">
                The rest of this story is still in the inkwell. Got thoughts, feedback, or just want to talk shop?
                <br className="hidden md:block" />
                {' '}I&rsquo;m all ears at{' '}
                <button
                    type="button"
                    onClick={copyEmail}
                    className="relative inline cursor-pointer border-b border-blue-400/30 font-semibold text-blue-400 transition-colors hover:border-blue-300 hover:text-blue-300"
                >
                    delanoykunil@gmail.com
                    <span
                        aria-hidden
                        className={`pointer-events-none absolute bottom-full left-1/2 mb-3 -translate-x-1/2 whitespace-nowrap rounded bg-white px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-black shadow-xl transition-all duration-200 ${copied ? 'translate-y-0 opacity-100' : 'translate-y-2.5 opacity-0'}`}
                    >
                        Email copied!
                    </span>
                </button>
                <span role="status" className="sr-only">{copied ? 'Email copied' : ''}</span>
                <span aria-hidden className="ml-1.5 inline-block h-[1.1em] w-[2px] translate-y-[0.2em] bg-blue-400 animate-[caret-blink_1s_steps(1)_infinite] motion-reduce:animate-none" />
            </p>
        </section>
    );
}

// Touchpoints: the chapters as a list, with one preview stage beside it that plays
// each chapter's card cut in turn. Below them, every chapter in order; the list
// jumps to one. Chapters without a poster are still being recorded.
type Chapter = { n: string; name: string; line: string; poster?: string; preview?: string };

const chapters: Chapter[] = [
    { n: '01', name: 'Onboarding', line: 'Who you are, what your team is called, where the treasury lives.', poster: '/media/kushari/onboarding-card.jpg', preview: '/media/kushari/onboarding-card.mp4' },
    { n: '02', name: 'Proposals', line: 'Proposals make the treasury’s future state reviewable before it becomes irreversible.', poster: '/media/kushari/proposals-card.jpg', preview: '/media/kushari/proposals-card.mp4' },
    { n: '03', name: 'Transactions', line: 'A transaction history finance can read in its own language, not a block explorer.', poster: '/media/kushari/transactions-card.jpg', preview: '/media/kushari/transactions-card.mp4' },
    { n: '04', name: 'Wallets', line: 'Two custody models, one operating model, and a policy on every wallet.', poster: '/media/kushari/wallets-card.jpg', preview: '/media/kushari/wallets-card.mp4' },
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

const walletBeats: Beat[] = [
    {
        name: 'Two ways to operate',
        what: 'MPC Vaults sign by threshold; Gnosis Safes bring an existing multisig. Both sit side by side, tracked wallets beneath.',
        why: 'Two custody models, one operating model.',
    },
    {
        name: 'The snapshot',
        what: 'A wallet opens on what is proposed, what is available and the total. Make deposit shows the address; Send tokens starts a proposal. Below, its proposals, assets and transactions.',
        why: 'Money already promised to a proposal is not money you can spend.',
    },
    {
        name: 'The policy',
        what: 'Who must sign and how many, the limit per transaction, the networks and assets allowed. An admin changes it in place: four of six approvers, $10,000 a transaction. A treasury manager can only propose a change; approvers and compliance can’t make one.',
        why: 'The rule lives with the money it guards.',
    },
    {
        name: 'Watch only',
        what: 'A tracked wallet shows its total, assets and transactions: nothing proposed, no policy, no sending.',
        why: 'Watching is not operating.',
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
    '03': {
        statement: 'A transaction history finance can read in its own language, not a block explorer.',
        script: 'transactions',
        path: '/kushari-app/transactions/view-all/index.html',
        film: '/media/kushari/transactions-film.mp4',
        poster: '/media/kushari/transactions-poster.jpg',
        label: 'Kushari transactions: read the ledger, open a payment, reclassify it, search and export, played by autopilot in the real app',
        beats: transactionBeats,
    },
    '04': {
        statement: 'Two custody models, one operating model, and a policy on every wallet: who signs, how many, and how much.',
        script: 'wallets',
        path: '/kushari-app/wallets/index.html',
        film: '/media/kushari/wallets-film.mp4',
        poster: '/media/kushari/wallets-poster.jpg',
        label: 'Kushari wallets: vaults, safes and tracked wallets, a wallet snapshot, deposit, previews and a tracked wallet, played by autopilot in the real app',
        beats: walletBeats,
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

// One chapter's card cut on the stage. Shown layers crossfade; only the playing
// one runs, and its progress fills the bar on that chapter's row in the list.
function StageLayer({ chapter, shown, playing, onEnded, bar }: {
    chapter: Chapter;
    shown: boolean;
    playing: boolean;
    onEnded: () => void;
    bar: () => HTMLElement | null;
}) {
    const videoRef = useRef<HTMLVideoElement>(null);
    const [started, setStarted] = useState(false);

    useEffect(() => {
        const v = videoRef.current;
        if (!v || !playing) return;
        if (v.ended || v.currentTime < PREVIEW_START) v.currentTime = PREVIEW_START;
        v.play().catch(() => {});
        let raf = 0;
        const tick = () => {
            const el = bar();
            if (el && v.duration) {
                const k = (v.currentTime - PREVIEW_START) / (v.duration - PREVIEW_START);
                el.style.transform = `scaleX(${Math.min(1, Math.max(0, k))})`;
            }
            raf = requestAnimationFrame(tick);
        };
        raf = requestAnimationFrame(tick);
        // Paused, not rewound: off screen and back, it carries on where it was.
        return () => {
            cancelAnimationFrame(raf);
            v.pause();
        };
    }, [playing, bar]);

    const ended = () => {
        setStarted(false);
        const el = bar();
        if (el) el.style.transform = 'scaleX(0)';
        onEnded();
    };

    return (
        // Clipped inside the stage's border: Chrome doesn't always clip fading video
        // layers to the parent's rounded corners.
        <span aria-hidden className={`absolute inset-0 overflow-hidden rounded-[15px] transition-opacity duration-500 ${shown ? 'opacity-100' : 'opacity-0'}`} style={{ clipPath: 'inset(0 round 15px)' }}>
            {chapter.poster ? (
                <>
                    {chapter.preview && (
                        <video
                            ref={videoRef}
                            src={chapter.preview}
                            muted
                            playsInline
                            preload={shown ? 'auto' : 'none'}
                            onPlaying={() => setStarted(true)}
                            onEnded={ended}
                            className="absolute inset-0 h-full w-full object-cover"
                        />
                    )}
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                        src={chapter.poster}
                        alt=""
                        loading="lazy"
                        className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-500 ${playing && started ? 'opacity-0' : 'opacity-100'}`}
                    />
                </>
            ) : (
                <span className="absolute inset-0 flex items-center justify-center">
                    <span className="font-[var(--font-geist-mono)] text-[10px] uppercase tracking-[0.16em] text-white/30">Recording soon</span>
                </span>
            )}
        </span>
    );
}

function UpcomingChapter({ chapter }: { chapter: Chapter }) {
    return (
        <section id={`chapter-${chapter.n}`} aria-labelledby={`chapter-${chapter.n}-title`} className="scroll-mt-6 grid gap-6 lg:grid-cols-12 lg:items-end">
            <div className="lg:col-span-5 space-y-3">
                <p className={label}>Chapter {chapter.n}</p>
                <h2 id={`chapter-${chapter.n}-title`} className={`${heading} text-3xl md:text-4xl`}>{chapter.name}</h2>
            </div>
            <div className="lg:col-span-7 space-y-4">
                <p className="text-lg md:text-xl leading-snug text-white/80 font-[var(--font-geist-sans)]">{chapter.line}</p>
                <p className="text-sm text-white/45">
                    This chapter is being recorded. Until then, the app itself is open to explore.
                </p>
                <LinkOut href="/kushari-app/wallets/" event="kushari-open-app">Open the app</LinkOut>
            </div>
        </section>
    );
}

function LiveChapterPanel({ chapter, live }: { chapter: Chapter; live: LiveChapter }) {
    const id = `chapter-${chapter.n}-title`;
    return (
        <section id={`chapter-${chapter.n}`} aria-labelledby={id} className="scroll-mt-6 space-y-10">
            <div className="space-y-3 max-w-3xl">
                <p className={label}>Chapter {chapter.n}</p>
                <h2 id={id} className={`${heading} text-3xl md:text-4xl`}>{chapter.name}</h2>
                <p className="pt-1 text-lg md:text-xl leading-snug text-white/80 font-[var(--font-geist-sans)]">
                    {live.statement}
                </p>
            </div>

            <KushariLiveDemo script={live.script} path={live.path} film={live.film} poster={live.poster} label={live.label} />

            <ol className="grid gap-x-10 gap-y-8 sm:grid-cols-2 md:grid-cols-4">
                {live.beats.map((b, i) => (
                    <li key={b.name} className="space-y-3">
                        <p className="flex items-baseline gap-2">
                            <span className="font-[var(--font-geist-mono)] text-xs text-white/40">{String.fromCharCode(65 + i)}</span>
                            <span className="text-sm font-semibold text-white">{b.name}</span>
                        </p>
                        <p className="text-sm text-white/70 leading-relaxed">{b.what}</p>
                        <p className="text-sm text-white/45 leading-relaxed">{b.why}</p>
                    </li>
                ))}
            </ol>
        </section>
    );
}

export default function KushariCaseStudyV3({}: KushariCaseStudyProps) {
    // The stage plays the card cuts one at a time, in order, while it's on screen
    // and the tab is visible; none play for reduced motion. Pointing at a chapter
    // puts its cut on the stage, and the sequence carries on from there.
    const previewIds = chapters.filter((c) => c.preview).map((c) => c.n);
    const touchRef = useRef<HTMLDivElement>(null);
    const barRefs = useRef<Record<string, HTMLSpanElement | null>>({});
    const reduced = useReducedMotion();
    const [inView, setInView] = useState(false);
    const [pageVisible, setPageVisible] = useState(true);
    const [previewIndex, setPreviewIndex] = useState(0);
    const [pointed, setPointed] = useState<string | null>(null);
    useEffect(() => {
        const el = touchRef.current;
        if (!el) return;
        const io = new IntersectionObserver(([e]) => setInView(e.isIntersecting), { threshold: 0.25 });
        io.observe(el);
        const vis = () => setPageVisible(document.visibilityState === 'visible');
        document.addEventListener('visibilitychange', vis);
        return () => {
            io.disconnect();
            document.removeEventListener('visibilitychange', vis);
        };
    }, []);
    const sequenced = previewIds[previewIndex % previewIds.length];
    const staged = pointed ?? sequenced;
    const playing = !reduced && inView && pageVisible && staged === sequenced ? sequenced : null;
    const nextPreview = () => setPreviewIndex((i) => (i + 1) % previewIds.length);
    const point = (n: string | null) => {
        const i = n ? previewIds.indexOf(n) : -1;
        if (i >= 0 && !reduced) {
            setPreviewIndex(i);
            setPointed(null);
        } else {
            setPointed(n);
        }
    };
    const bars = useRef<Record<string, () => HTMLSpanElement | null>>({});
    const barFor = (n: string) => (bars.current[n] ??= () => barRefs.current[n] ?? null);

    const jump = (n: string) => {
        track('kushari-chapter-select', { chapter: chapters.find((c) => c.n === n)?.name ?? n });
        document.getElementById(`chapter-${n}`)?.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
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
                        <div className="space-y-3 pt-4">
                            <p className={label}>What I set out to find out</p>
                            <p className={body}>
                                <a
                                    href="https://koshance.com/"
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    data-umami-event="kushari-koshance"
                                    className="text-white underline decoration-white/30 underline-offset-4 hover:decoration-white/70 transition-colors"
                                >
                                    Koshance
                                </a>
                                {' '}was designed with assumptions, and it never launched. I started Kushari from one
                                question: what would a finance team actually need to see before they trust a spend? The answer
                                was not a better send flow but a review step, because the risk sits before the money moves,
                                not after. A confirm modal would have asked one person to check their own work; a proposal
                                puts the spend in front of the people who answer for it, at the cost of a queue for anyone who
                                just wants to move money.
                            </p>
                        </div>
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
                    <div className="grid gap-x-10 gap-y-8 sm:grid-cols-2 lg:grid-cols-4">
                        {principles.map((p) => (
                            <div key={p.name} className="space-y-2">
                                <p className="text-sm font-semibold text-white">{p.name}</p>
                                <p className="text-sm text-white/55 leading-relaxed">{p.line}</p>
                            </div>
                        ))}
                    </div>
                </section>

                {/* ── Decisions ─────────────────────────────────────── */}
                <section className="space-y-6">
                    <p className={label}>Decisions</p>
                    <div className="grid gap-x-10 gap-y-12 md:grid-cols-3">
                        {decisions.map((d, i) => (
                            <div key={i} className="space-y-4">
                                <p className="flex items-baseline gap-2">
                                    <span className="font-[var(--font-geist-mono)] text-xs text-white/40">{String(i + 1).padStart(2, '0')}</span>
                                    <span className="text-sm font-semibold text-white">{d.title ?? <Blank hint="a decision you’d now make differently" />}</span>
                                </p>
                                <dl className="space-y-3 text-sm leading-relaxed">
                                    {([
                                        ['Considered', d.considered],
                                        ['Chose', d.chose],
                                        ['Why', d.why],
                                        ['Cost', d.cost],
                                    ] as const).map(([k, v]) => (
                                        <div key={k} className="space-y-1">
                                            <dt className={label}>{k}</dt>
                                            <dd className={k === 'Cost' ? 'text-white/85' : 'text-white/60'}>{v ?? <Blank hint={k.toLowerCase()} />}</dd>
                                        </div>
                                    ))}
                                </dl>
                            </div>
                        ))}
                    </div>
                </section>

                {/* ── Touchpoints ───────────────────────────────────── */}
                <section aria-label="Touchpoints" className="space-y-6">
                    <p className={label}>Touchpoints</p>
                    <div ref={touchRef} className="grid gap-4 lg:gap-6 lg:grid-cols-12 lg:items-stretch">
                        {/* The stage: on phones above the list, on desktop beside it */}
                        <button
                            type="button"
                            onClick={() => jump(staged)}
                            aria-label={`Go to chapter ${staged}, ${chapters.find((c) => c.n === staged)?.name}`}
                            className="relative block w-full overflow-hidden rounded-2xl border border-white/10 bg-black lg:order-2 lg:col-span-7"
                            style={{ aspectRatio: '16 / 10' }}
                        >
                            {chapters.map((c) => (
                                <StageLayer
                                    key={c.n}
                                    chapter={c}
                                    shown={c.n === staged}
                                    playing={c.n === playing}
                                    onEnded={nextPreview}
                                    bar={barFor(c.n)}
                                />
                            ))}
                        </button>

                        <nav aria-label="Chapters" className="flex flex-col border-t border-white/10 lg:order-1 lg:col-span-5">
                            {chapters.map((c) => {
                                const onStage = staged === c.n;
                                return (
                                    <a
                                        key={c.n}
                                        href={`#chapter-${c.n}`}
                                        onClick={(e) => { e.preventDefault(); jump(c.n); }}
                                        onMouseEnter={() => point(c.n)}
                                        onMouseLeave={() => setPointed(null)}
                                        onFocus={() => point(c.n)}
                                        onBlur={() => setPointed(null)}
                                        className="group relative flex flex-1 items-start gap-4 border-b border-white/10 px-1 py-5 text-left"
                                    >
                                        <span className={`w-5 shrink-0 font-[var(--font-geist-mono)] text-xs pt-1 transition-colors duration-300 ${onStage ? 'text-white/70' : 'text-white/35'}`}>{c.n}</span>
                                        <span className="block flex-1 space-y-1.5">
                                            <span className="flex items-baseline justify-between gap-3">
                                                <span className={`text-base md:text-lg font-semibold transition-colors duration-300 ${onStage ? 'text-white' : 'text-white/65 group-hover:text-white/90'}`}>{c.name}</span>
                                                <ArrowDown size={14} aria-hidden className="shrink-0 self-center text-white/30 opacity-0 transition-opacity duration-300 group-hover:opacity-100 group-focus-visible:opacity-100" />
                                            </span>
                                            <span className={`block text-sm leading-snug transition-colors duration-300 ${onStage ? 'text-white/65' : 'text-white/45'}`}>{c.line}</span>
                                        </span>
                                        {/* Progress of this chapter's cut while it plays on the stage */}
                                        <span aria-hidden className={`absolute inset-x-0 -bottom-px h-px overflow-hidden transition-opacity duration-300 ${c.n === playing ? 'opacity-100' : 'opacity-0'}`}>
                                            <span
                                                ref={(el) => { barRefs.current[c.n] = el; }}
                                                className="block h-full w-full origin-left bg-white/80"
                                                style={{ transform: 'scaleX(0)' }}
                                            />
                                        </span>
                                    </a>
                                );
                            })}
                        </nav>
                    </div>
                </section>

                {/* ── Chapters, in order ─────────────────────────────── */}
                {chapters.map((c) => (
                    <div key={c.n} className="border-t border-white/10 pt-12 md:pt-16">
                        {liveChapters[c.n] ? (
                            <LiveChapterPanel chapter={c} live={liveChapters[c.n]} />
                        ) : (
                            <UpcomingChapter chapter={c} />
                        )}
                    </div>
                ))}

                {/* ── Write to me ───────────────────────────────────── */}
                <WriteToMe />

            </div>
        </article>
    );
}
