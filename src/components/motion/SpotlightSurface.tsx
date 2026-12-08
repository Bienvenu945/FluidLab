import React, { useRef } from 'react';
import { canUsePointerMotion } from './motionUtils';

interface SpotlightSurfaceProps {
  children: React.ReactNode;
  className?: string;
  spotlightColor?: string;
  radiusPx?: number;
}

export function SpotlightSurface({
  children,
  className = '',
  spotlightColor = 'rgba(56, 189, 248, 0.14)',
  radiusPx = 460,
}: SpotlightSurfaceProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<number | null>(null);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!canUsePointerMotion()) return;
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    if (frameRef.current) cancelAnimationFrame(frameRef.current);
    frameRef.current = requestAnimationFrame(() => {
      if (!containerRef.current) return;
      containerRef.current.style.setProperty('--spotlight-x', `${x.toFixed(1)}px`);
      containerRef.current.style.setProperty('--spotlight-y', `${y.toFixed(1)}px`);
      containerRef.current.style.setProperty('--spotlight-opacity', '1');
    });
  };

  const handlePointerLeave = () => {
    if (frameRef.current) {
      cancelAnimationFrame(frameRef.current);
      frameRef.current = null;
    }
    if (containerRef.current) {
      containerRef.current.style.setProperty('--spotlight-opacity', '0');
    }
  };

  return (
    <div
      ref={containerRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      style={
        {
          '--spotlight-color': spotlightColor,
          '--spotlight-radius': `${radiusPx}px`,
        } as React.CSSProperties
      }
      className={`spotlight-surface relative ${className}`}
    >
      <div
        aria-hidden="true"
        className="spotlight-glow pointer-events-none absolute inset-0 rounded-[inherit] transition-opacity duration-300"
      />
      {children}
    </div>
  );
}
