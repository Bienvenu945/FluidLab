import { useEffect, useRef, useState } from 'react';
import { canUsePointerMotion } from './motionUtils';

export function CustomCursor() {
  const [enabled, setEnabled] = useState(false);
  const dotRef = useRef<HTMLDivElement>(null);
  const ringRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const updateCapable = () => setEnabled(canUsePointerMotion());
    updateCapable();

    const pointerQuery = window.matchMedia('(pointer: fine)');
    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    pointerQuery.addEventListener?.('change', updateCapable);
    motionQuery.addEventListener?.('change', updateCapable);
    return () => {
      pointerQuery.removeEventListener?.('change', updateCapable);
      motionQuery.removeEventListener?.('change', updateCapable);
    };
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    if (!enabled) {
      root.classList.remove('custom-cursor-active');
      return;
    }

    let targetX = window.innerWidth / 2;
    let targetY = window.innerHeight / 2;
    let ringX = targetX;
    let ringY = targetY;
    let ringScale = 1;
    let targetScale = 1;
    let visible = false;
    let cursorMode: 'default' | 'pointer' | 'magnetic' | 'native' = 'default';
    let rafId: number | null = null;

    const applyMode = (mode: typeof cursorMode) => {
      cursorMode = mode;
      const dot = dotRef.current;
      const ring = ringRef.current;
      if (!dot || !ring) return;

      if (!visible || mode === 'native') {
        dot.style.opacity = '0';
        ring.style.opacity = '0';
        root.classList.remove('custom-cursor-active');
        return;
      }

      root.classList.add('custom-cursor-active');
      dot.style.opacity = mode === 'magnetic' ? '0.45' : '1';
      ring.style.opacity = '1';

      if (mode === 'magnetic') {
        targetScale = 1.65;
        ring.dataset.mode = 'magnetic';
      } else if (mode === 'pointer') {
        targetScale = 1.35;
        ring.dataset.mode = 'pointer';
      } else {
        targetScale = 1;
        ring.dataset.mode = 'default';
      }
    };

    const tick = () => {
      ringX += (targetX - ringX) * 0.18;
      ringY += (targetY - ringY) * 0.18;
      ringScale += (targetScale - ringScale) * 0.22;

      if (dotRef.current) {
        dotRef.current.style.transform = `translate3d(${targetX.toFixed(1)}px, ${targetY.toFixed(1)}px, 0) translate(-50%, -50%)`;
      }
      if (ringRef.current) {
        ringRef.current.style.transform = `translate3d(${ringX.toFixed(1)}px, ${ringY.toFixed(1)}px, 0) translate(-50%, -50%) scale(${ringScale.toFixed(3)})`;
      }
      rafId = requestAnimationFrame(tick);
    };

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse' && e.pointerType !== 'pen') {
        visible = false;
        applyMode('native');
        return;
      }

      targetX = e.clientX;
      targetY = e.clientY;
      visible = true;

      const target = e.target as HTMLElement | null;
      if (!target) {
        applyMode('default');
        return;
      }

      if (target.closest('canvas, input, textarea, select, [data-cursor="native"]')) {
        applyMode('native');
      } else if (target.closest('[data-magnetic="true"]')) {
        applyMode('magnetic');
      } else if (
        target.closest('button, a, [role="button"], [role="menuitem"], summary')
      ) {
        applyMode('pointer');
      } else {
        applyMode('default');
      }
    };

    const onPointerDown = () => {
      targetScale = cursorMode === 'native' ? 1 : 0.82;
    };

    const onPointerUp = () => {
      applyMode(cursorMode);
    };

    const onMouseLeave = () => {
      visible = false;
      applyMode('native');
    };

    rafId = requestAnimationFrame(tick);
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerdown', onPointerDown, { passive: true });
    window.addEventListener('pointerup', onPointerUp, { passive: true });
    document.addEventListener('mouseleave', onMouseLeave);

    return () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
      root.classList.remove('custom-cursor-active');
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointerup', onPointerUp);
      document.removeEventListener('mouseleave', onMouseLeave);
    };
  }, [enabled]);

  if (!enabled) return null;

  return (
    <div aria-hidden="true" className="no-print pointer-events-none fixed inset-0 z-[90]">
      <div
        ref={ringRef}
        data-mode="default"
        className="custom-cursor-ring fixed top-0 left-0 w-9 h-9 rounded-full border border-cyan-400/55 bg-cyan-400/5 opacity-0 transition-[opacity,border-color,background-color] duration-150"
      />
      <div
        ref={dotRef}
        className="fixed top-0 left-0 w-2 h-2 rounded-full bg-cyan-400 shadow-[0_0_12px_rgba(56,189,248,0.85)] opacity-0 transition-opacity duration-150"
      />
    </div>
  );
}
