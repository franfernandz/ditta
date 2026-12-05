"use client";

import { useEffect, useRef, type ReactNode } from "react";

interface ParallaxProps {
  children: ReactNode;
  /** 0 = quieto, 0.1 = sutil, 0.4 = marcado. */
  speed?: number;
  className?: string;
}

export function Parallax({ children, speed = 0.15, className }: ParallaxProps) {
  const frameRef = useRef<HTMLDivElement>(null);
  const layerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const frame = frameRef.current;
    const layer = layerRef.current;
    if (!frame || !layer) return;

    const reduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    if (reduced) return;

    let animation = 0;

    function update() {
      const rect = frame?.getBoundingClientRect();
      if (!rect || !layer) return;

      const distance = rect.top + rect.height / 2 - window.innerHeight / 2;
      layer.style.transform = `translate3d(0, ${(distance * speed).toFixed(2)}px, 0)`;
    }

    function onScroll() {
      cancelAnimationFrame(animation);
      animation = requestAnimationFrame(update);
    }

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);

    return () => {
      cancelAnimationFrame(animation);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [speed]);

  return (
    <div ref={frameRef} className={className} aria-hidden="true">
      <div ref={layerRef} className="h-full w-full will-change-transform">
        {children}
      </div>
    </div>
  );
}
