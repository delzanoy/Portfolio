'use client';

import React, { useEffect, useRef, useState } from 'react';
import { m, animate, useMotionValue, useReducedMotion, useScroll, useTransform, AnimatePresence } from 'framer-motion';
import { LucideIcon } from 'lucide-react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { useInView } from 'framer-motion';
import Button from './Button';
import ProgressiveImage from './ProgressiveImage';
import dynamic from 'next/dynamic';

const EarthPreview = dynamic(() => import('./telescope-src/components/Earth'), {
    loading: () => <div className="w-full h-full bg-black/20 animate-pulse" />,
    ssr: false
});

function cn(...inputs: ClassValue[]) {
    return twMerge(clsx(inputs));
}

/** The card's cover film over its poster: loads when first allowed to play, plays
 *  only while on screen, and fades in once it's actually playing. */
function CoverVideo({ src, active }: { src: string; active: boolean }) {
    const ref = useRef<HTMLVideoElement>(null);
    // Once it has been allowed to play, keep the source loaded.
    const [wanted, setWanted] = useState(active);
    if (active && !wanted) setWanted(true);
    const [playing, setPlaying] = useState(false);
    useEffect(() => {
        const v = ref.current;
        if (!v || !wanted) return;
        if (active) v.play().catch(() => {});
        else v.pause();
    }, [active, wanted]);
    return (
        <video
            ref={ref}
            src={wanted ? src : undefined}
            muted
            loop
            playsInline
            preload="none"
            aria-hidden
            onPlaying={() => setPlaying(true)}
            className={cn("absolute inset-0 h-full w-full object-cover transition-opacity duration-700", playing ? "opacity-100" : "opacity-0")}
        />
    );
}
interface CaseStudyAction {
    label: string;
    onClick?: () => void;
    href?: string;
    variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'metal';
    size?: 'sm' | 'md' | 'lg';
    IconLeading?: LucideIcon;
    IconTrailing?: LucideIcon;
    className?: string;
}

export interface CardGlowOptions {
    /** Seconds after load before the light comes up */
    delay: number;
    /** Light colour when the card has no image to take it from (e.g. the globe) */
    color?: string;
    className?: string;
}

/* ----------------------------------------
   Card glow
   Light rising from the card's top edge, as if it were lit from below the
   fold: a heavily blurred copy of its artwork (or a plain colour), centred on
   the top edge so half of it spills up into whatever sits above. It fades
   out as the card scrolls into view, so the light hands over to the card.
---------------------------------------- */
function CardGlow({
    target,
    image,
    delay,
    color,
    className,
}: CardGlowOptions & { target: React.RefObject<HTMLDivElement | null>; image?: string }) {
    const reduce = useReducedMotion();
    // Comes up once the page's opening has played
    const intro = useMotionValue(0);
    useEffect(() => {
        if (reduce) {
            intro.set(1);
            return;
        }
        const controls = animate(intro, 1, { delay, duration: 2.2, ease: [0.22, 1, 0.36, 1] });
        return () => controls.stop();
    }, [delay, intro, reduce]);
    // Gone by the time the card's top edge is halfway up the screen
    const { scrollYProgress } = useScroll({ target, offset: ['start end', 'start 0.5'] });
    const opacity = useTransform([intro, scrollYProgress], ([i, p]: number[]) => i * (1 - p));

    return (
        <m.div
            aria-hidden
            style={{ opacity }}
            className={cn(
                'pointer-events-none absolute inset-x-[4%] top-0 h-[min(56vh,520px)] -translate-y-1/2 mix-blend-screen',
                className
            )}
        >
            <div
                className="absolute inset-0"
                style={{
                    background: image
                        ? `center / cover no-repeat url("${image.replace(/\.webp$/, '.sm.webp')}")`
                        : `radial-gradient(ellipse at 50% 50%, ${color ?? 'rgba(105,160,255,1)'} 0%, rgba(80,120,255,0.35) 38%, transparent 66%)`,
                    filter: image ? 'blur(72px) saturate(1.5)' : 'blur(36px)',
                    // Soft all round: no edge of the copy shows through the blur
                    maskImage: 'radial-gradient(ellipse 50% 50% at 50% 50%, #000 35%, transparent 100%)',
                    WebkitMaskImage: 'radial-gradient(ellipse 50% 50% at 50% 50%, #000 35%, transparent 100%)',
                    opacity: image ? 0.7 : 0.62,
                }}
            />
        </m.div>
    );
}

interface CaseStudyProps {
    /** Light the card from below the fold (see CardGlow) */
    glow?: CardGlowOptions;
    title: string;
    chips: string[];
    description: string;
    images: string[];
    cover?: { video: string; poster: string };
    actions?: CaseStudyAction[];
    className?: string;
    note?: string;
    priority?: boolean;
    tooltip?: string;
    id: string;
    isOpen?: boolean;
    onClick?: () => void;
}

const CaseStudy = React.memo(function CaseStudy({
    title = "Title",
    chips = ["Strategy", "Design System"],
    description = "Designing systems that help users win & businesses succeed.",
    images = [],
    cover,
    actions,
    className,
    note,
    priority = false,
    tooltip = "View Project",
    id,
    isOpen = false,
    onClick,
    glow,
}: CaseStudyProps) {
    const rectRef = useRef<HTMLDivElement>(null);
    const [hovered, setHovered] = useState(false);
    const [isChildHovered, setIsChildHovered] = useState(false);

    const mouseX = useMotionValue(0);
    const mouseY = useMotionValue(0);

    const checkInteractiveHover = (e: React.MouseEvent) => {
        const target = e.target as HTMLElement | null;
        const isInteractive = !!target?.closest('button, a, [role="button"]');
        if (isInteractive !== isChildHovered) {
            setIsChildHovered(isInteractive);
        }
    };

    const handleMouseMove = (e: React.MouseEvent) => {
        mouseX.set(e.clientX);
        mouseY.set(e.clientY);
        checkInteractiveHover(e);
    };
    const isInView = useInView(rectRef, {
        once: true,
        // Start as the card's top edge enters, so tall cards on phones don't wait half a screen
        margin: "0px 0px -40px 0px",
        amount: 0.1
    });
    // Defer the three.js globe (and its texture/models, ~3 MB) until the card is near the
    // viewport. Right under the story it's near from the start, so it also waits for the
    // story to play (as the glow comes up), unless the card is scrolled to first: the
    // first screen gets the bandwidth.
    const isNearView = useInView(rectRef, { once: true, margin: "400px 0px" });
    const [storyPlayed, setStoryPlayed] = useState(!glow);
    const glowDelay = glow?.delay;
    useEffect(() => {
        if (glowDelay === undefined) return;
        const t = setTimeout(() => setStoryPlayed(true), glowDelay * 1000);
        return () => clearTimeout(t);
    }, [glowDelay]);
    const showGlobe = isNearView && (storyPlayed || isInView);

    // The cover film plays while the card is on screen and the tab is visible, after
    // the story has played (or once scrolled to); never for reduced motion.
    const onScreen = useInView(rectRef, { amount: 0.3 });
    const reduceMotion = useReducedMotion();
    const [pageVisible, setPageVisible] = useState(true);
    useEffect(() => {
        if (!cover) return;
        const vis = () => setPageVisible(document.visibilityState === 'visible');
        document.addEventListener('visibilitychange', vis);
        return () => document.removeEventListener('visibilitychange', vis);
    }, [cover]);
    const coverActive = !!cover && !reduceMotion && onScreen && pageVisible && (storyPlayed || isInView);

    const mainImage = cover?.poster ?? images[0];

    return (
        <div
            ref={rectRef}
            onMouseMove={handleMouseMove}
            onMouseOver={checkInteractiveHover}
            onMouseEnter={(e) => {
                // The card can arrive under a still pointer (scrolling, closing a case study,
                // loading with the pointer already there): no mousemove, so take the position
                // here too, or the tooltip shows at the corner
                mouseX.set(e.clientX);
                mouseY.set(e.clientY);
                setHovered(true);
            }}
            onMouseLeave={() => {
                setHovered(false);
                setIsChildHovered(false);
            }}
            onClick={onClick}
            className={cn("relative flex flex-col w-full cursor-pointer group", className)}
        >
            {glow && (
                <CardGlow
                    {...glow}
                    target={rectRef}
                    // The globe card is drawn live, not from its image
                    image={id === 'telescope' ? undefined : mainImage}
                />
            )}
            <m.div
                // layoutId removed – only the image will animate
                initial={{ opacity: 0, filter: "blur(10px)", y: 20 }}
                animate={isInView ? { opacity: 1, filter: "blur(0px)", y: 0 } : {}}
                transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
                className="flex flex-col w-full gap-4 pb-16 min-[1360px]:p-6 min-[1360px]:-m-6"
            >
                {/* Background Layer (Moved inside p-6 -m-6 wrapper) */}
                <m.div
                    className="absolute inset-0 bg-white/[0.08] -z-10"
                    initial={{ scale: 0.9, opacity: 0 }}
                    animate={hovered ? { scale: 1, opacity: 1 } : { scale: 0.9, opacity: 0 }}
                    transition={{ duration: 0.4, ease: [0.23, 1, 0.32, 1] }}
                />

                <m.div
                    layoutId={id === 'telescope' ? undefined : `image-${id}`}
                    transition={{ layout: { duration: 0.72, ease: [0.22, 1, 0.36, 1] } }}
                    className={cn("w-full aspect-[2000/1366] overflow-hidden relative", id === 'telescope' ? "bg-black" : "bg-white/5")}
                    style={isOpen ? { pointerEvents: 'none' } : undefined}
                >
                    {id === 'telescope' ? (
                        <div className="w-full h-full relative pointer-events-none">
                            {showGlobe && <EarthPreview isPreview={true} />}
                        </div>
                    ) : mainImage ? (
                        <>
                            <ProgressiveImage
                                src={mainImage}
                                alt={title}
                                className={cover ? "object-cover object-center" : "object-cover object-left-top"}
                                sizes="(max-width: 768px) 100vw, 50vw"
                                priority={priority}
                            />
                            {cover && <CoverVideo src={cover.video} active={coverActive} />}
                        </>
                    ) : (
                        <div className="w-full h-full flex items-center justify-center text-white/20">
                            No Image
                        </div>
                    )}
                </m.div>

                <div className="flex flex-col gap-[16px] items-stretch justify-center w-full">
                    {/* Header Section (Left on Desktop) */}
                    <div className="flex flex-col gap-[10px] items-start justify-center">
                        {/* Title */}
                        <m.h2
                            className="text-[28px] leading-[1.1em] tracking-[-0.04em] font-[var(--font-tasa)] font-bold text-white"
                        >
                            {title}
                        </m.h2>

                        {/* Chips */}
                        <div className="flex flex-wrap gap-2">
                            {chips.map((chip, i) => (
                                <span
                                    key={i}
                                    className="px-3 py-1.5 rounded-full bg-white/10 text-[10px] uppercase tracking-[0.01em] text-[#f5f5f5b3] font-[var(--font-geist-sans)] font-medium"
                                >
                                    {chip}
                                </span>
                            ))}
                        </div>
                    </div>
                    <div className="w-full">
                        <m.p
                            className="text-[15px] leading-[1.4em] text-white/90 font-[var(--font-geist-sans)] whitespace-pre-line max-w-none min-[1360px]:max-w-md"
                        >
                            {description}
                        </m.p>
                    </div>
                    <div className='flex flex-col gap-[4px]'>
                        {actions && actions.length > 0 && (
                            <div className="flex flex-wrap gap-3">
                                {actions.map((action, i) => {
                                    const ButtonContent = (
                                        <Button
                                            key={i}
                                            variant={action.variant ?? 'outline'}
                                            size={action.size ?? 'sm'}
                                            IconLeading={action.IconLeading}
                                            IconTrailing={action.IconTrailing}
                                            onClick={action.onClick}
                                        >
                                            {action.label}
                                        </Button>
                                    );

                                    const isInternal = action.href?.startsWith('/');
                                    return action.href ? (
                                        <a
                                            key={i}
                                            href={action.href}
                                            {...(!isInternal && { target: "_blank", rel: "noopener noreferrer" })}
                                            onClick={action.onClick ? (e) => { e.preventDefault(); action.onClick!(); } : undefined}
                                            className={action.className}
                                        >
                                            {ButtonContent}
                                        </a>
                                    ) : (
                                        <div key={i} className={action.className}>
                                            {ButtonContent}
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                        {note && (
                            <div>
                                <p className="text-xs text-white/80 font-[var(--font-instrument)] italic">
                                    {note}
                                </p>
                            </div>
                        )}
                    </div>
                </div>
            </m.div>

            <AnimatePresence>
                {hovered && !isChildHovered && (
                    <m.div
                        initial={{ opacity: 0, scale: 0.8 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.8 }}
                        transition={{ duration: 0.2, ease: "easeOut" }}
                        className="pointer-events-none fixed z-[100] flex items-center justify-center rounded-full bg-white/90 px-4 py-2 backdrop-blur-sm whitespace-nowrap"
                        style={{
                            left: mouseX,
                            top: mouseY,
                            translateX: 12,
                            translateY: 12,
                        }}
                    >
                        <span className="text-[11px] font-bold uppercase tracking-wider text-black font-[var(--font-tasa)]">
                            {tooltip}
                        </span>
                    </m.div>
                )}
            </AnimatePresence>
        </div>
    );
});

export default CaseStudy;
