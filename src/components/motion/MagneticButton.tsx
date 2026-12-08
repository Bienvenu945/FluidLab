import React, { useRef } from 'react';
import { canUsePointerMotion } from './motionUtils';

export interface MagneticButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  strength?: number;
  innerStrength?: number;
  children: React.ReactNode;
}

export function MagneticButton({
  strength = 0.28,
  innerStrength = 0.14,
  className = '',
  children,
  onPointerMove,
  onPointerLeave,
  disabled,
  type = 'button',
  ...rest
}: MagneticButtonProps) {
  const btnRef = useRef<HTMLButtonElement>(null);
  const innerRef = useRef<HTMLSpanElement>(null);
  const frameRef = useRef<number | null>(null);

  const handlePointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    onPointerMove?.(e);
    if (disabled || !canUsePointerMotion()) return;
    const el = btnRef.current;
    if (!el) return;

    const rect = el.getBoundingClientRect();
    const relX = e.clientX - (rect.left + rect.width / 2);
    const relY = e.clientY - (rect.top + rect.height / 2);

    const maxShift = 10;
    const tx = Math.max(-maxShift, Math.min(maxShift, relX * strength));
    const ty = Math.max(-maxShift, Math.min(maxShift, relY * strength));
    const ix = Math.max(-5, Math.min(5, relX * innerStrength));
    const iy = Math.max(-5, Math.min(5, relY * innerStrength));

    if (frameRef.current) cancelAnimationFrame(frameRef.current);
    frameRef.current = requestAnimationFrame(() => {
      if (btnRef.current) {
        btnRef.current.style.transform = `translate3d(${tx.toFixed(2)}px, ${ty.toFixed(2)}px, 0)`;
      }
      if (innerRef.current) {
        innerRef.current.style.transform = `translate3d(${ix.toFixed(2)}px, ${iy.toFixed(2)}px, 0)`;
      }
    });
  };

  const handlePointerLeave = (e: React.PointerEvent<HTMLButtonElement>) => {
    onPointerLeave?.(e);
    if (frameRef.current) {
      cancelAnimationFrame(frameRef.current);
      frameRef.current = null;
    }
    if (btnRef.current) {
      btnRef.current.style.transform = 'translate3d(0px, 0px, 0)';
    }
    if (innerRef.current) {
      innerRef.current.style.transform = 'translate3d(0px, 0px, 0)';
    }
  };

  return (
    <button
      ref={btnRef}
      type={type}
      disabled={disabled}
      data-magnetic={disabled ? undefined : 'true'}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className={`press magnetic-btn inline-flex items-center justify-center transition-[transform,background-color,border-color,box-shadow,color] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] ${className}`}
      {...rest}
    >
      <span
        ref={innerRef}
        className="inline-flex items-center justify-center gap-2 transition-transform duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] pointer-events-none"
      >
        {children}
      </span>
    </button>
  );
}
