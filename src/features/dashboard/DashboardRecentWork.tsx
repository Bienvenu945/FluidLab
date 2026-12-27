import { useMemo } from 'react';
import { ArrowRight, Calculator, FileSpreadsheet, FolderKanban, Gauge } from 'lucide-react';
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

  return (
    <section
      aria-label={isEn ? 'Recent work' : 'Travaux récents'}
      className="max-w-2xl mx-auto space-y-3"
    >
      <div className="flex items-center justify-between gap-3 px-1">
        <h2 className="text-sm font-semibold text-[var(--label)]">
          {isEn ? 'Recent work' : 'Travaux récents'}
        </h2>
        <button
          type="button"
          onClick={() => onNavigate('history')}
          className="press inline-flex items-center gap-1.5 text-xs font-medium text-[var(--label-2)] hover:text-[var(--tint)] transition-colors cursor-pointer"
        >
          <FolderKanban className="w-3.5 h-3.5" aria-hidden="true" />
          <span className="truncate max-w-[200px]">
            {activeProject?.name || (isEn ? 'Projects' : 'Projets')}
          </span>
          <ArrowRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        </button>
      </div>

      {recentItems.length === 0 ? (
        <div className="group-list">
          <div className="group-row flex-wrap sm:flex-nowrap">
            <div className="min-w-0 flex-1 space-y-0.5">
              <div className="text-sm font-medium text-[var(--label)]">
                {isEn ? 'Ready for your first hydraulic study' : 'Prêt pour votre première étude hydraulique'}
              </div>
              <p className="text-xs text-[var(--label-2)]">
                {isEn
                  ? 'Launch an SI solver or explore a 3D turbomachinery assembly.'
                  : 'Lancez un solveur SI ou inspectez une machine tournante en 3D.'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('calculator')}
              className="press shrink-0 min-h-[38px] px-3.5 rounded-xl bg-[var(--tint)] text-white dark:text-slate-950 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <span>{isEn ? 'Start' : 'Commencer'}</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      ) : (
        <div className="group-list">
          {recentItems.map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.id} className="group-row">
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <div className="w-9 h-9 rounded-xl border border-[var(--separator)] bg-[var(--surface-2)] flex items-center justify-center text-[var(--tint)] shrink-0">
                    <Icon className="w-4 h-4" aria-hidden="true" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-medium text-[var(--label)] truncate">
                      {item.title}
                    </div>
                    <div className="text-xs text-[var(--label-2)] truncate">
                      {item.kindLabel} · {item.detail}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={item.onResume}
                  className="press shrink-0 min-h-[36px] px-3 rounded-lg border border-[var(--separator)] bg-[var(--surface-2)] hover:border-[var(--tint)] hover:text-[var(--tint)] text-xs font-medium text-[var(--label)] cursor-pointer transition-colors"
                >
                  {isEn ? 'Resume' : 'Reprendre'}
                </button>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
