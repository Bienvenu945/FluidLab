import { useMemo } from 'react';
import { ArrowRight, Calculator, FileSpreadsheet, FolderKanban, Gauge, Clock3 } from 'lucide-react';
import type { NavSectionId } from '../../components/layout/AppShell';
import type { EngineeringProject } from '../../core/models';
import type { CalculatorToolId } from '../../physics/types';
import type { FluidLabState } from '../../services/storage/localStore';

interface DashboardRecentWorkProps {
  state: FluidLabState;
  activeProject?: EngineeringProject;
  isEn: boolean;
  onNavigate: (section: NavSectionId) => void;
  onOpenCalculatorTool: (toolId: CalculatorToolId) => void;
}

interface RecentWorkEntry {
  id: string;
  kindLabel: string;
  title: string;
  detail: string;
  timestamp: string;
  icon: typeof Calculator;
  onResume: () => void;
}

export function DashboardRecentWork({
  state,
  activeProject,
  isEn,
  onNavigate,
  onOpenCalculatorTool,
}: DashboardRecentWorkProps) {
  const recentItems = useMemo<RecentWorkEntry[]>(() => {
    const list: RecentWorkEntry[] = [];
    const calcs = activeProject?.calculations ?? state.calculations;

    for (const calc of calcs) {
      list.push({
        id: `calc_${calc.id}`,
        kindLabel: isEn ? 'SI Solver' : 'Calcul SI',
        title: calc.toolTitle,
        detail: `${calc.primaryResult.label} · ${calc.primaryResult.value.toPrecision(4)} ${calc.primaryResult.unit}`,
        timestamp: calc.timestamp,
        icon: Calculator,
        onResume: () => onOpenCalculatorTool(calc.toolId),
      });
    }

    for (const study of activeProject?.pumpStudies ?? []) {
      list.push({
        id: `pump_${study.id}`,
        kindLabel: isEn ? 'Pump H(Q)' : 'Pompe H(Q)',
        title: study.name,
        detail: `${study.points.length} ${isEn ? 'points' : 'points'} · ${study.fluidName}`,
        timestamp: study.updatedAt,
        icon: Gauge,
        onResume: () => onNavigate('pumps'),
      });
    }

    for (const report of state.tpReports) {
      list.push({
        id: `report_${report.id}`,
        kindLabel: isEn ? 'Report' : 'Rapport',
        title: report.title,
        detail: `${report.fluidName} · ${report.trials.length} ${isEn ? 'trials' : 'essais'}`,
        timestamp: report.updatedAt || report.date,
        icon: FileSpreadsheet,
        onResume: () => onNavigate('tp'),
      });
    }

    return list
      .sort((a, b) => (b.timestamp || '').localeCompare(a.timestamp || ''))
      .slice(0, 3);
  }, [activeProject, state.calculations, state.tpReports, isEn, onOpenCalculatorTool, onNavigate]);

  const formatDate = (value: string) => {
    if (!value) return '';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return value;
    return new Intl.DateTimeFormat(isEn ? 'en' : 'fr', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    }).format(date);
  };

  return (
    <section
      aria-label={isEn ? 'Recent work' : 'Travaux récents'}
      className="mx-auto w-full max-w-6xl space-y-4"
    >
      <div className="flex flex-wrap items-end justify-between gap-3 px-1">
        <div>
          <div className="mb-1 flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.16em] text-[var(--tint)]">
            <Clock3 className="h-3.5 w-3.5" aria-hidden="true" />
            {isEn ? 'Workspace activity' : 'Activité de l’espace'}
          </div>
          <h2 className="text-lg font-bold text-[var(--label)]">
            {isEn ? 'Recent work' : 'Travaux récents'}
          </h2>
          <p className="mt-0.5 text-xs text-[var(--label-2)]">
            {isEn ? 'Pick up where you left off.' : 'Reprenez une étude là où vous l’avez laissée.'}
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('history')}
          className="press inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-[var(--separator)] bg-[var(--surface)] px-3 text-xs font-semibold text-[var(--label-2)] transition-colors hover:border-[var(--tint)] hover:text-[var(--tint)]"
        >
          <FolderKanban className="h-3.5 w-3.5" aria-hidden="true" />
          <span className="max-w-[180px] truncate">
            {activeProject?.name || (isEn ? 'Projects' : 'Projets')}
          </span>
          <ArrowRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        </button>
      </div>

      {recentItems.length === 0 ? (
        <div className="relative overflow-hidden rounded-2xl border border-dashed border-[var(--separator)] bg-[var(--surface)] p-5 sm:p-7">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex min-w-0 items-start gap-3">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[var(--tint)]/10 text-[var(--tint)]">
                <Calculator className="h-5 w-5" aria-hidden="true" />
              </span>
              <div className="min-w-0 space-y-1">
                <h3 className="text-sm font-semibold text-[var(--label)]">
                  {isEn ? 'Your workspace is ready' : 'Votre espace de travail est prêt'}
                </h3>
                <p className="max-w-xl text-xs leading-relaxed text-[var(--label-2)] sm:text-sm">
                  {isEn
                    ? 'Start an SI calculation, analyse a pump curve or create your first laboratory report. Your recent work will appear here.'
                    : 'Lancez un calcul SI, analysez une courbe de pompe ou créez votre premier rapport de laboratoire. Vos travaux récents apparaîtront ici.'}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('calculator')}
              className="press inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-xl bg-[var(--tint)] px-4 text-xs font-bold text-white shadow-sm transition-opacity hover:opacity-90 dark:text-slate-950"
            >
              <span>{isEn ? 'Open solvers' : 'Ouvrir les calculateurs'}</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-3">
          {recentItems.map((item) => {
            const Icon = item.icon;
            return (
              <article
                key={item.id}
                className="group min-w-0 rounded-2xl border border-[var(--separator)] bg-[var(--surface)] p-4 shadow-xs transition-all hover:-translate-y-0.5 hover:border-[var(--tint)] hover:shadow-md"
              >
                <div className="flex items-start justify-between gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--tint)]">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <span className="rounded-full border border-[var(--separator)] bg-[var(--surface-2)] px-2.5 py-1 text-[10px] font-semibold text-[var(--label-2)]">
                    {item.kindLabel}
                  </span>
                </div>
                <h3 className="mt-4 truncate text-sm font-bold text-[var(--label)]">{item.title}</h3>
                <p className="mt-1 min-h-10 break-words text-xs leading-relaxed text-[var(--label-2)]">
                  {item.detail}
                </p>
                <div className="mt-4 flex items-center justify-between gap-2 border-t border-[var(--separator)] pt-3">
                  <span className="truncate text-[10px] text-[var(--label-2)]">{formatDate(item.timestamp)}</span>
                  <button
                    type="button"
                    onClick={item.onResume}
                    className="press inline-flex min-h-[36px] shrink-0 items-center gap-1.5 rounded-lg px-2.5 text-xs font-bold text-[var(--tint)] transition-colors hover:bg-[var(--tint)]/10"
                  >
                    {isEn ? 'Resume' : 'Reprendre'}
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
