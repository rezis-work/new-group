"use client";

import { useEffect, useState, type RefObject } from "react";

/**
 * Detects mobile viewport (< 1024px) or coarse touch pointer.
 * Defaults to false during SSR and updates immediately on mount/resize.
 */
export function useIsMobileOrTouch(breakpoint = 1024): boolean {
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const check = () => {
      const coarse = window.matchMedia("(pointer: coarse)").matches;
      const narrow = window.innerWidth < breakpoint;
      setIsMobile(coarse || narrow);
    };
    check();
    window.addEventListener("resize", check, { passive: true });
    return () => window.removeEventListener("resize", check);
  }, [breakpoint]);

  return isMobile;
}

/**
 * Tracks whether a container is currently near/inside the viewport so
 * off-screen WebGL canvases pause rendering (`frameloop="never"`) and
 * optionally defer initial WebGL context creation until approached.
 */
export function useCanvasVisibility(
  ref: RefObject<HTMLElement | null>,
  rootMargin = "220px 0px"
): { inView: boolean; hasEntered: boolean } {
  const [inView, setInView] = useState(false);
  const [hasEntered, setHasEntered] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      setInView(true);
      setHasEntered(true);
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        const visible = Boolean(entry?.isIntersecting);
        setInView(visible);
        if (visible) setHasEntered(true);
      },
      { rootMargin, threshold: 0.01 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [ref, rootMargin]);

  return { inView, hasEntered };
}
