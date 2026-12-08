import { useEffect, useState } from 'react';
import { ArrowUp } from 'lucide-react';
import { MagneticButton } from './MagneticButton';
import { scrollToPageTop } from './motionUtils';

interface BackToTopButtonProps {
  thresholdPx?: number;
  label?: string;
}

export function BackToTopButton({
  thresholdPx = 280,
  label = 'Remonter en haut de la page',
}: BackToTopButtonProps) {
  const [visible, setVisible] = useState(false);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const updateScroll = () => {
      const y = window.scrollY || document.documentElement.scrollTop || 0;
      const docHeight =
        document.documentElement.scrollHeight - document.documentElement.clientHeight;
      const pct = docHeight > 0 ? Math.min(1, Math.max(0, y / docHeight)) : 0;
      setVisible(y > thresholdPx);
      setProgress(pct);
    };

    updateScroll();
    window.addEventListener('scroll', updateScroll, { passive: true });
    window.addEventListener('resize', updateScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', updateScroll);
      window.removeEventListener('resize', updateScroll);
    };
  }, [thresholdPx]);

  const radius = 19;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - progress);

  return (
    <div
      className={`no-print fixed right-4 bottom-5 sm:right-6 sm:bottom-6 z-40 transition-[opacity,transform] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
        visible
          ? 'opacity-100 translate-y-0 pointer-events-auto'
          : 'opacity-0 translate-y-4 pointer-events-none'
      }`}
    >
      <MagneticButton
        type="button"
        strength={0.32}
        onClick={() => scrollToPageTop()}
        aria-label={label}
        title={label}
        className="group relative w-12 h-12 rounded-full bg-slate-950/88 dark:bg-slate-900/90 text-slate-100 border border-cyan-400/30 shadow-[0_12px_30px_rgba(2,8,23,0.45)] backdrop-blur-xl hover:border-cyan-300/70 hover:text-cyan-300 cursor-pointer"
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 44 44"
          className="absolute inset-0 w-full h-full -rotate-90 pointer-events-none"
        >
          <circle
            cx="22"
            cy="22"
            r={radius}
            fill="none"
            stroke="rgba(148, 163, 184, 0.2)"
            strokeWidth="2"
          />
          <circle
            cx="22"
            cy="22"
            r={radius}
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
            className="text-cyan-400 transition-[stroke-dashoffset] duration-150"
          />
        </svg>
        <ArrowUp
          className="w-4 h-4 transition-transform duration-200 group-hover:-translate-y-0.5"
          aria-hidden="true"
        />
      </MagneticButton>
    </div>
  );
}
