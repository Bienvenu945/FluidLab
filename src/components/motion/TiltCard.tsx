import React, { useRef } from 'react';
import { canUsePointerMotion } from './motionUtils';

interface TiltCardProps {
  children: React.ReactNode;
  className?: string;
  maxTiltDeg?: number;
  scale?: number;
  glare?: boolean;
  onClick?: () => void;
  role?: string;
  tabIndex?: number;
  ariaLabel?: string;
}

export function TiltCard({
  children,
  className = '',
  maxTiltDeg = 6,
  scale = 1.012,
  glare = true,
  onClick,
  role,
  tabIndex,
  ariaLabel,
}: TiltCardProps) {
  const cardRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<number | null>(null);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!canUsePointerMotion()) return;
    const el = cardRef.current;
    if (!el) return;

    const rect = el.getBoundingClientRect();
    const px = Math.max(0, Math.min(1, (e.clientX - rect.left) / Math.max(rect.width, 1)));
    const py = Math.max(0, Math.min(1, (e.clientY - rect.top) / Math.max(rect.height, 1)));

    const rotateY = (px - 0.5) * maxTiltDeg * 2;
    const rotateX = (0.5 - py) * maxTiltDeg * 2;

    if (frameRef.current) cancelAnimationFrame(frameRef.current);
    frameRef.current = requestAnimationFrame(() => {
      if (!cardRef.current) return;
      cardRef.current.style.transform = `perspective(1050px) rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}px) scale3d(${scale}, ${scale}, 1)`;
      cardRef.current.style.setProperty('--tilt-px', `${(px * 100).toFixed(1)}%`);
      cardRef.current.style.setProperty('--tilt-py', `${(py * 100).toFixed(1)}%`);
      cardRef.current.style.setProperty('--tilt-glare', '1');
    });
  };

  const handlePointerLeave = () => {
    if (frameRef.current) {
      cancelAnimationFrame(frameRef.current);
      frameRef.current = null;
    }
    if (!cardRef.current) return;
    cardRef.current.style.transform = 'perspective(1050px) rotateX(0deg) rotateY(0deg) scale3d(1, 1, 1)';
    cardRef.current.style.setProperty('--tilt-glare', '0');
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (!onClick) return;
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onClick();
    }
  };

  return (
    <div
      ref={cardRef}
      onClick={onClick}
      onKeyDown={onClick ? handleKeyDown : undefined}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      role={role}
      tabIndex={tabIndex}
      aria-label={ariaLabel}
      className={`tilt-card relative will-change-transform transition-[transform,border-color,box-shadow] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${className}`}
    >
      {glare && (
        <div
          aria-hidden="true"
          className="tilt-glare pointer-events-none absolute inset-0 rounded-[inherit] transition-opacity duration-300"
        />
      )}
      {children}
    </div>
  );
}
