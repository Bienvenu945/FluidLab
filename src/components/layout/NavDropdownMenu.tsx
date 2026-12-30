import React, { useEffect, useState } from 'react';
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
  onOpenChange: (open: boolean) => void;
  onSelect: (section: NavSectionId) => void;
}

export function NavDropdownMenu({
  id,
  label,
  items,
  activeSection,
  isOpen,
  onOpenChange,
  onSelect,
}: NavDropdownMenuProps) {
  const containerRef = React.useRef<HTMLDivElement>(null);
  const closeTimerRef = React.useRef<number | null>(null);
  const hasActiveChild = items.some((item) => item.id === activeSection);
  const [hovered, setHovered] = useState(false);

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
    setHovered(true);
    clearTimer();
    onOpenChange(true);
  };

  const handleMouseLeave = () => {
    setHovered(false);
    clearTimer();
    closeTimerRef.current = window.setTimeout(() => {
      onOpenChange(false);
    }, 140);
  };

  const triggerActive = isOpen || hasActiveChild || hovered;

  return (
    <div
      ref={containerRef}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      className="relative shrink-0"
    >
      <button
        type="button"
        id={`nav-trigger-${id}`}
        aria-expanded={isOpen}
        aria-controls={`nav-menu-${id}`}
        onClick={() => onOpenChange(!isOpen)}
        className={`press min-h-[40px] px-2.5 xl:px-3 py-1.5 rounded-xl inline-flex items-center gap-1.5 text-[13px] font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
          triggerActive
            ? 'text-[var(--tint)] bg-[var(--surface-2)]'
            : 'text-[var(--label-2)] hover:text-[var(--label)] hover:bg-[var(--surface-2)]'
        }`}
      >
        <span>{label}</span>
        <ChevronDown
          className={`w-3.5 h-3.5 transition-transform duration-200 shrink-0 ${
            isOpen ? 'rotate-180 text-[var(--tint)]' : 'opacity-70'
          }`}
          aria-hidden="true"
        />
      </button>

      {isOpen && (
        <div
          id={`nav-menu-${id}`}
          role="menu"
          aria-labelledby={`nav-trigger-${id}`}
          className="absolute left-0 top-full pt-2 z-50 w-76 origin-top-left text-[var(--label)]"
        >
          <div className="rounded-2xl border border-[var(--separator)] bg-[var(--surface)] p-2 shadow-xl">
            <div className="space-y-0.5">
              {items.map((item) => {
                const Icon = item.icon;
                const active = activeSection === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    role="menuitem"
                    aria-current={active ? 'page' : undefined}
                    onClick={() => {
                      onSelect(item.id);
                      onOpenChange(false);
                    }}
                    className={`group w-full flex items-start gap-3 px-3 py-2.5 rounded-xl text-left transition-colors duration-150 cursor-pointer ${
                      active
                        ? 'bg-[var(--accent)] text-[var(--tint)]'
                        : 'text-[var(--label)] hover:bg-[var(--surface-2)]'
                    }`}
                  >
                    <div
                      className={`mt-0.5 w-8 h-8 rounded-lg flex items-center justify-center shrink-0 border transition-colors ${
                        active
                          ? 'border-[var(--tint)]/45 bg-[var(--surface)] text-[var(--tint)]'
                          : 'border-[var(--separator)] bg-[var(--bg)] text-[var(--tint)]'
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
                          className="w-3.5 h-3.5 opacity-0 -translate-x-1 transition-all duration-150 group-hover:opacity-80 group-hover:translate-x-0 shrink-0 text-[var(--tint)]"
                          aria-hidden="true"
                        />
                      </div>
                      <p className="text-xs text-[var(--label-2)] leading-snug mt-0.5 line-clamp-1">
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
