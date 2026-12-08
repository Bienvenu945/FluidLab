export function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function hasFinePointer(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia('(pointer: fine)').matches;
}

export function canUsePointerMotion(): boolean {
  return hasFinePointer() && !prefersReducedMotion();
}

export function scrollToPageTop(instantFallback = false): void {
  if (typeof window === 'undefined') return;
  const behavior: ScrollBehavior =
    instantFallback || prefersReducedMotion() ? 'auto' : 'smooth';
  window.scrollTo({ top: 0, behavior });
}
