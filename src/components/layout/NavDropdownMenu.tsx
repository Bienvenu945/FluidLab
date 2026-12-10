import React, { useEffect, useRef } from 'react';
import { ChevronDown, ChevronRight } from 'lucide-react';
import type { NavSectionId } from './AppShell';

export interface DropdownNavItem {
  id: NavSectionId;
  label: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
}

interface NavDropdownMenuProps {
  id: string;
  label: string;
  items: DropdownNavItem[];
  activeSection: NavSectionId;
  isOpen: boolean;
  isDarkShowcase: boolean;
  onOpenChange: (open: boolean) => void;
  onSelect: (section: NavSectionId) => void;
}

export function NavDropdownMenu({
  id,
  label,
  items,
  activeSection,
  isOpen,
  isDarkShowcase,
  onOpenChange,
  onSelect,
}: NavDropdownMenuProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const closeTimerRef = useRef<number | null>(null);
  const hasActiveChild = items.some((item) => item.id === activeSection);

  const clearTimer = () => {
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  };

  useEffect(() => {
    return () => clearTimer();
  }, []);

  useEffect(() => {
    if (!isOpen) return;

    const handleDocClick = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        onOpenChange(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onOpenChange(false);
      }
    };

    document.addEventListener('mousedown', handleDocClick);
    window.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleDocClick);
      window.removeEventListener('keydown', handleKey);
    };
  }, [isOpen, onOpenChange]);

  const handleMouseEnter = () => {
    clearTimer();
    onOpenChange(true);
  };

  const handleMouseLeave = () => {
    clearTimer();
    closeTimerRef.current = window.setTimeout(() => {
      onOpenChange(false);
    }, 140);
  };

  const triggerTextClass = isDarkShowcase
    ? isOpen || hasActiveChild
      ? 'text-cyan-300 bg-white/8'
      : 'text-slate-200 hover:text-white hover:bg-white/6'
    : isOpen || hasActiveChild
      ? 'text-[var(--tint)] bg-cyan-500/10'
      : 'text-[var(--label-2)] hover:text-[var(--label)] hover:bg-black/5 dark:hover:bg-white/6';

  return (
    <div
      ref={containerRef}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      className="relative"
    >
      <button
        type="button"
        id={`nav-trigger-${id}`}
        aria-haspopup="menu"
        aria-expanded={isOpen}
        aria-controls={`nav-menu-${id}`}
        onClick={() => onOpenChange(!isOpen)}
        className={`hover-feedback press min-h-[40px] px-3 py-1.5 rounded-xl inline-flex items-center gap-1.5 text-[13px] font-medium whitespace-nowrap shrink-0 cursor-pointer ${triggerTextClass}`}
      >
        <span>{label}</span>
        <ChevronDown
          className={`w-3.5 h-3.5 transition-transform duration-200 ${
            isOpen ? 'rotate-180 text-cyan-400' : 'opacity-70'
          }`}
          aria-hidden="true"
        />
      </button>

      {isOpen && (
        <div
          id={`nav-menu-${id}`}
          role="menu"
          aria-labelledby={`nav-trigger-${id}`}
          className={`absolute left-0 top-full pt-2 z-50 w-76 origin-top-left animate-in fade-in ${
            isDarkShowcase
              ? 'text-slate-100'
              : 'text-[var(--label)]'
          }`}
        >
          <div
            className={`rounded-[20px] border p-2 shadow-2xl backdrop-blur-2xl ${
              isDarkShowcase
                ? 'border-white/12 bg-[#0B1120]/95 shadow-[0_24px_60px_rgba(2,6,23,0.75)]'
                : 'border-[var(--separator)] bg-[var(--surface)]/95 shadow-[0_20px_50px_rgba(15,23,42,0.16)]'
            }`}
          >
            <div className="space-y-0.5">
              {items.map((item) => {
                const Icon = item.icon;
                const active = activeSection === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      onSelect(item.id);
                      onOpenChange(false);
                    }}
                    className={`group w-full flex items-start gap-3 px-3 py-2.5 rounded-[12px] text-left transition-colors duration-150 cursor-pointer ${
                      active
                        ? isDarkShowcase
                          ? 'bg-cyan-400/14 text-cyan-300'
                          : 'bg-cyan-500/12 text-[var(--tint)]'
                        : isDarkShowcase
                          ? 'text-slate-200 hover:bg-white/7 hover:text-white'
                          : 'text-[var(--label)] hover:bg-black/5 dark:hover:bg-white/6'
                    }`}
                  >
                    <div
                      className={`mt-0.5 w-8 h-8 rounded-[8px] flex items-center justify-center shrink-0 border transition-colors ${
                        active
                          ? 'border-cyan-400/40 bg-cyan-400/15 text-cyan-400'
                          : isDarkShowcase
                            ? 'border-white/10 bg-white/5 text-slate-300 group-hover:border-cyan-400/35 group-hover:text-cyan-300'
                            : 'border-[var(--separator)] bg-[var(--bg)] text-[var(--tint)] group-hover:border-cyan-400/40'
                      }`}
                    >
                      <Icon className="w-4 h-4" aria-hidden="true" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[13px] font-semibold leading-tight truncate">
                          {item.label}
                        </span>
                        <ChevronRight
                          className="w-3.5 h-3.5 opacity-0 -translate-x-1 transition-all duration-150 group-hover:opacity-80 group-hover:translate-x-0 shrink-0"
                          aria-hidden="true"
                        />
                      </div>
                      <p
                        className={`text-[11px] leading-snug mt-0.5 line-clamp-1 ${
                          isDarkShowcase ? 'text-slate-400' : 'text-[var(--label-2)]'
                        }`}
                      >
                        {item.description}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
