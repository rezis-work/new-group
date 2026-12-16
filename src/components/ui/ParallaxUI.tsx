"use client";

import { useEffect, useRef, useState } from "react";
import {
  motion,
  useMotionTemplate,
  useMotionValue,
  useScroll,
  useSpring,
  useTransform,
} from "framer-motion";
import { useAppStore } from "@/store/useAppStore";
import { useIsMobileOrTouch } from "@/hooks/useMobileAndVisibility";

const CHAPTERS = [
  { id: "hero-3d", num: "01", label: "3D Skyline" },
  { id: "residences-3d", num: "02", label: "Single Flats" },
  { id: "portfolio-3d", num: "03", label: "16 Towers" },
  { id: "frame-lab", num: "04", label: "Frame Lab" },
  { id: "tbilisi-atlas", num: "05", label: "Tbilisi Map" },
] as const;

export function ScrollTelemetryRail() {
  const { conciergeOpen, finderOpen, aiOpen } = useAppStore();
  const { scrollYProgress } = useScroll();
  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 120,
    damping: 24,
  });
  const [pct, setPct] = useState(0);
  const [activeId, setActiveId] = useState<string>("hero-3d");

  useEffect(() => {
    const unsub = scrollYProgress.on("change", (v) => {
      setPct(Math.round(v * 100));
    });

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting && entry.target.id) {
            setActiveId(entry.target.id);
          }
        }
      },
      { rootMargin: "-35% 0px -45% 0px", threshold: 0.05 }
    );

    CHAPTERS.forEach((c) => {
      const el = document.getElementById(c.id);
      if (el) observer.observe(el);
    });

    return () => {
      unsub();
      observer.disconnect();
    };
  }, [scrollYProgress]);

  if (conciergeOpen || finderOpen || aiOpen) return null;

  const jumpTo = (e: React.MouseEvent, id: string) => {
    e.preventDefault();
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  return (
    <aside
      aria-label="Page chapters"
      className="hidden xl:flex fixed right-3.5 top-1/2 -translate-y-1/2 z-30 flex-col items-end gap-2"
    >
      <div className="glass-panel rounded-2xl px-2.5 py-3 flex flex-col items-end gap-2 border-white/10">
        <div className="text-[9px] font-mono-tech text-[#D9B682] tracking-[0.2em] self-center">
          {String(pct).padStart(2, "0")}%
        </div>

        <div className="relative w-1 h-20 rounded-full bg-white/10 overflow-hidden self-center">
          <motion.div
            className="w-full origin-top bg-gradient-to-b from-[#D9B682] via-[#2A8CE6] to-[#22C58B] rounded-full"
            style={{ height: "100%", scaleY: smoothProgress }}
          />
        </div>

        <div className="flex flex-col items-end gap-2 pt-1">
          {CHAPTERS.map((c) => {
            const active = activeId === c.id;
            return (
              <a
                key={c.id}
                href={`#${c.id}`}
                onClick={(e) => jumpTo(e, c.id)}
                className={`group relative flex items-center gap-2 text-[10px] font-mono-tech transition-all ${
                  active
                    ? "text-[#D9B682] font-bold"
                    : "text-slate-500 hover:text-slate-200"
                }`}
              >
                <span className="pointer-events-none absolute right-10 px-2 py-0.5 rounded bg-[#080C12]/95 border border-white/15 text-[10px] text-white opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap shadow-xl">
                  {c.label}
                </span>
                <span>{c.num}</span>
                <span
                  className={`h-1.5 rounded-full transition-all ${
                    active
                      ? "w-3.5 bg-[#D9B682] shadow-[0_0_8px_#D9B682]"
                      : "w-1.5 bg-white/25 group-hover:bg-white/60"
                  }`}
                />
              </a>
            );
          })}
        </div>
      </div>
    </aside>
  );
}

/**
 * Interactive 3D Perspective Tilt + Dynamic Specular Glare Card
 */
export function ParallaxCard3D({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const isMobile = useIsMobileOrTouch();
  const ref = useRef<HTMLDivElement>(null);
  const rotateX = useSpring(useMotionValue(0), { stiffness: 240, damping: 24 });
  const rotateY = useSpring(useMotionValue(0), { stiffness: 240, damping: 24 });
  const liftY = useSpring(useMotionValue(0), { stiffness: 260, damping: 24 });
  const glareX = useMotionValue(50);
  const glareY = useMotionValue(50);
  const glareOpacity = useSpring(useMotionValue(0), { stiffness: 220, damping: 28 });

  const glareBg = useMotionTemplate`radial-gradient(380px circle at ${glareX}% ${glareY}%, rgba(217, 182, 130, 0.18), transparent 65%)`;

  if (isMobile) {
    return <div className={`relative h-full ${className}`}>{children}</div>;
  }

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    rotateX.set((0.5 - py) * 8);
    rotateY.set((px - 0.5) * 8);
    liftY.set(-4);
    glareX.set(px * 100);
    glareY.set(py * 100);
    glareOpacity.set(1);
  };

  const handleMouseLeave = () => {
    rotateX.set(0);
    rotateY.set(0);
    liftY.set(0);
    glareOpacity.set(0);
  };

  return (
    <motion.div
      ref={ref}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={{
        transformPerspective: 1100,
        rotateX,
        rotateY,
        y: liftY,
        transformStyle: "preserve-3d",
      }}
      className={`relative h-full will-change-transform ${className}`}
    >
      {children}
      <motion.div
        className="pointer-events-none absolute inset-0 rounded-[inherit] z-20"
        style={{ background: glareBg, opacity: glareOpacity }}
      />
    </motion.div>
  );
}

/**
 * Scroll-Driven Oversized Architectural Watermark Drifting Horizontally
 */
export function ParallaxWatermark({
  text,
  direction = 1,
}: {
  text: string;
  direction?: 1 | -1;
}) {
  const isMobile = useIsMobileOrTouch();
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start end", "end start"],
  });
  const x = useTransform(
    scrollYProgress,
    [0, 1],
    [`${-7 * direction}%`, `${7 * direction}%`]
  );

  if (isMobile) {
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none select-none absolute inset-x-0 top-6 overflow-hidden z-0"
      >
        <div className="font-display text-[13vw] font-bold leading-none whitespace-nowrap watermark-stroke opacity-45 text-center">
          {text}
        </div>
      </div>
    );
  }

  return (
    <div
      ref={ref}
      aria-hidden="true"
      className="pointer-events-none select-none absolute inset-x-0 top-6 overflow-hidden z-0"
    >
      <motion.div
        style={{ x }}
        className="font-display text-[13vw] font-bold leading-none whitespace-nowrap watermark-stroke opacity-65 text-center"
      >
        {text}
      </motion.div>
    </div>
  );
}

/**
 * Scroll-Driven 3D Depth Elevation Wrapper for 3D Canvases & Spotlight Panels
 */
export function ParallaxStageReveal({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const isMobile = useIsMobileOrTouch();
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start end", "end start"],
  });
  const y = useTransform(scrollYProgress, [0, 0.45, 1], [32, 0, -20]);
  const scale = useTransform(scrollYProgress, [0, 0.35, 1], [0.975, 1, 0.995]);

  // Avoid CSS transform recompositing WebGL canvases every frame on mobile
  if (isMobile) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      ref={ref}
      style={{ y, scale }}
      className={`will-change-transform ${className}`}
    >
      {children}
    </motion.div>
  );
}
