import { useMemo } from 'react';
import { TurbineCommonMetrics } from '../../physics/machines/turbines';
import { EfficiencyHillGrid } from '../../physics/fluids/customFluid';
import { FluidLabSettings } from '../../services/storage/localStore';
import { ScientificChart } from '../../components/scientific/ScientificChart';
import { LazyEfficiencyHill3DChart } from '../../components/scientific/three/LazyThreeViewers';

interface TurbineChartsPanelProps {
  metrics: TurbineCommonMetrics;
  settings: FluidLabSettings;
  loading?: boolean;
  error?: string | null;
  onRetry?: () => void;
}

export function TurbineChartsPanel({
  metrics,
  settings,
  loading = false,
  error = null,
  onRetry,
}: TurbineChartsPanelProps) {
  const etaSeries = useMemo(
    () => [
      {
        id: 'eta-turbine',
        name: 'Rendement global η (%)',
        points: metrics.efficiencyCurve.map((pt) => ({
          x: Number(pt.qM3s.toFixed(3)),
          y: Number(pt.efficiencyPercent.toFixed(2)),
          label: `Ouv. ${pt.openingPct.toFixed(0)} %`,
        })),
        color: '#0284c7',
        mode: 'line+markers' as const,
        strokeWidth: 2.5,
      },
    ],
    [metrics.efficiencyCurve]
  );

  const powerSeries = useMemo(
    () => [
      {
        id: 'p-shaft-turbine',
        name: 'Puissance arbre P_arbre (kW)',
        points: metrics.efficiencyCurve.map((pt) => ({
          x: Number(pt.qM3s.toFixed(3)),
          y: Number(pt.shaftPowerKw.toFixed(2)),
          label: `Ouv. ${pt.openingPct.toFixed(0)} %`,
        })),
        color: '#10b981',
        mode: 'line+markers' as const,
        strokeWidth: 2.5,
      },
    ],
    [metrics.efficiencyCurve]
  );

  const hillGrid = useMemo<EfficiencyHillGrid>(() => {
    const flat = metrics.hillGrid.zGrid.flat();
    const maxEta = flat.length > 0 ? Math.max(...flat, 1) : 100;
    const minEta = flat.length > 0 ? Math.min(...flat) : 0;
    return {
      qValues: metrics.hillGrid.xValues,
      speedValues: metrics.hillGrid.yValues,
      etaGrid: metrics.hillGrid.zGrid,
      maxEta,
      minEta,
    };
  }, [metrics.hillGrid]);

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        <ScientificChart
          title="Courbe de rendement η(Q)"
          subtitle="Variation avec l’ouverture distributeur / pointeau à chute nette constante"
          xLabel="Débit turbiné Q"
          yLabel="Rendement global η"
          xUnit="m³/s"
          yUnit="%"
          series={etaSeries}
          markers={[
            {
              x: Number(metrics.qM3s.toFixed(3)),
              y: Number(metrics.efficiencyPercent.toFixed(2)),
              label: `Point actif (${metrics.efficiencyPercent.toFixed(1)} %)`,
              color: '#059669',
            },
          ]}
          allowLogScale={false}
          allowRegression={false}
          loading={loading}
          error={error}
          onRetry={onRetry}
          useFrenchComma={settings.useFrenchComma}
          exportFilePrefix={`turbine_${metrics.type}_rendement`}
          height={310}
        />

        <ScientificChart
          title="Puissance mécanique sur l’arbre P_arbre(Q)"
          subtitle="Puissance utile délivrée après pertes hydrauliques et mécaniques"
          xLabel="Débit turbiné Q"
          yLabel="Puissance arbre"
          xUnit="m³/s"
          yUnit="kW"
          series={powerSeries}
          markers={[
            {
              x: Number(metrics.qM3s.toFixed(3)),
              y: Number(metrics.shaftPowerKw.toFixed(2)),
              label: `Point actif (${metrics.shaftPowerKw.toFixed(1)} kW)`,
              color: '#0284c7',
            },
          ]}
          allowLogScale={false}
          allowRegression={false}
          loading={loading}
          error={error}
          onRetry={onRetry}
          useFrenchComma={settings.useFrenchComma}
          exportFilePrefix={`turbine_${metrics.type}_puissance`}
          height={310}
        />
      </div>

      <LazyEfficiencyHill3DChart
        grid={hillGrid}
        qUnit="m³/s"
        operatingPoint={{
          q: metrics.qM3s,
          speedRpm: metrics.speedRpm,
          etaPercent: metrics.efficiencyPercent,
        }}
        useFrenchComma={settings.useFrenchComma}
        height={350}
      />
    </div>
  );
}
