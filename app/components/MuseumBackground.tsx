'use client';

import { useScroll } from "framer-motion";
import { useState, useEffect } from "react";
import { useMuseumLights } from "./museumLights";
import ConsoleLights from "./ConsoleLights";

export default function MuseumBackground({ className }: { className?: string }) {
  const { scrollYProgress } = useScroll();
  const [nearBottom, setAtBottom] = useState(false);
  // On near the bottom, or while a section asks for them (LightsWhileInView)
  const atBottom = useMuseumLights() || nearBottom;

  useEffect(() => {
    return scrollYProgress.on("change", (latest) => {
      // Toggle when user is near the bottom (95% scrolled)
      setAtBottom(latest > 0.95);
    });
  }, [scrollYProgress]);

  return (
    <div className={`absolute inset-0 overflow-hidden pointer-events-none ${className ?? ""}`}>
      {/* Deep base — pure black while the lights are off */}
      <div className="absolute inset-0 bg-[#000000]" />

      {/* The lights: a warm beam, a blue-grey room and orbiting specks */}
      <ConsoleLights on={atBottom} />

      {/* Vignette */}
      <div
        className="absolute inset-0"
        style={{
          backgroundImage: `radial-gradient(circle at 50% 50%, transparent 60%, rgba(0,0,0,0.8) 100%)`
        }}
      />
    </div>
  );
}
