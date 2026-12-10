import { useEffect, useState } from 'react';

export function ScrollProgressBar() {
  const [ratio, setRatio] = useState(0);

  useEffect(() => {
    const update = () => {
      const y = window.scrollY || document.documentElement.scrollTop || 0;
      const total = document.documentElement.scrollHeight - document.documentElement.clientHeight;
      setRatio(total > 24 ? Math.max(0, Math.min(1, y / total)) : 0);
    };
    update();
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update, { passive: true });
    return () => {
      window.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
    };
  }, []);

  if (ratio <= 0.005) return null;

  return (
    <div
      aria-hidden="true"
      className="no-print fixed top-0 left-0 right-0 z-50 h-[2px] pointer-events-none"
    >
      <div
        style={{ transform: `scaleX(${ratio})` }}
        className="h-full w-full origin-left bg-gradient-to-r from-cyan-400 via-sky-400 to-cyan-300 transition-transform duration-100 ease-out"
      />
    </div>
  );
}
