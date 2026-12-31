import { useEffect, useMemo, useRef } from 'react';
import { echarts, FluidEChartsOption } from '../../components/scientific/echartsSetup';
import type {
  CompressorMetrics,
  PistonCyclePoint,
} from '../../physics/machines/compressors';
import { ScientificChart } from '../../components/scientific/ScientificChart';

interface CompressorThermoChartsProps {
  metrics: CompressorMetrics;
  activeCyclePoint: PistonCyclePoint | null;
  useFrenchComma: boolean;
}

export function CompressorThermoCharts({
  metrics,
  activeCyclePoint,
  useFrenchComma,
}: CompressorThermoChartsProps) {
  const pvElRef = useRef<HTMLDivElement | null>(null);
  const tsElRef = useRef<HTMLDivElement | null>(null);
  const pvChartRef = useRef<echarts.ECharts | null>(null);
  const tsChartRef = useRef<echarts.ECharts | null>(null);

  const isDark =
    typeof document !== 'undefined' && document.documentElement.classList.contains('dark');

  const fmtTick = (val: number) => {
    if (!Number.isFinite(val)) return '';
    const str = Number(val.toPrecision(3)).toString();
    return useFrenchComma ? str.replace('.', ',') : str;
  };

  const basePvOption = useMemo<FluidEChartsOption>(() => {
    const textColor = isDark ? '#cbd5e1' : '#334155';
    const axisColor = isDark ? '#475569' : '#cbd5e1';
    const splitColor = isDark ? 'rgba(71,85,105,0.35)' : 'rgba(148,163,184,0.3)';
    return {
      animation: false,
      backgroundColor: 'transparent',
      grid: { left: 56, right: 20, top: 32, bottom: 44 },
      toolbox: {
        right: 6,
        top: 0,
        itemSize: 12,
        iconStyle: { borderColor: textColor },
        feature: {
          dataZoom: {
            yAxisIndex: 'all',
            title: { zoom: 'Zoom fenêtre', back: 'Annuler zoom' },
          },
          restore: { title: 'Réinitialiser' },
        },
      },
      tooltip: {
        trigger: 'item',
        axisPointer: { type: 'cross' },
        backgroundColor: isDark ? 'rgba(15,23,42,0.95)' : 'rgba(255,255,255,0.96)',
        borderColor: axisColor,
        textStyle: { color: textColor, fontSize: 11, fontFamily: 'ui-monospace, monospace' },
      },
      xAxis: {
        type: 'value',
        name: 'Volume normalisé V / Vmax (-)',
        nameLocation: 'middle',
        nameGap: 24,
        min: 0,
        max: 1.05,
        nameTextStyle: { color: textColor, fontSize: 11, fontWeight: 600 },
        axisLine: { lineStyle: { color: axisColor } },
        axisLabel: {
          color: textColor,
          fontSize: 10,
          fontFamily: 'ui-monospace, monospace',
          formatter: (v: number) => fmtTick(v),
        },
        splitLine: { lineStyle: { color: splitColor } },
      },
      yAxis: {
        type: 'value',
        name: 'Pression p (bar abs)',
        nameLocation: 'middle',
        nameGap: 38,
        nameTextStyle: { color: textColor, fontSize: 11, fontWeight: 600 },
        axisLine: { lineStyle: { color: axisColor } },
        axisLabel: {
          color: textColor,
          fontSize: 10,
          fontFamily: 'ui-monospace, monospace',
          formatter: (v: number) => fmtTick(v),
        },
        splitLine: { lineStyle: { color: splitColor } },
      },
      dataZoom: [
        { type: 'inside', xAxisIndex: 0 },
        { type: 'inside', yAxisIndex: 0 },
      ],
      series: [
        {
          id: 'pv_isentropic',
          name: 'Compression isentropique (pv^γ)',
          type: 'line',
          connectNulls: false,
          showSymbol: false,
          data: metrics.diagrams.pvIsentropicRef.map((pt) => [pt.vNorm, pt.pBar]),
          lineStyle: { color: '#94a3b8', width: 1.8, type: 'dashed' },
        },
        {
          id: 'pv_cycle',
          name: 'Cycle réel / indiqué',
          type: 'line',
          connectNulls: false,
          showSymbol: false,
          data: metrics.diagrams.pvCurve.map((pt) => [pt.vNorm, pt.pBar]),
          lineStyle: { color: '#0284c7', width: 2.6 },
          areaStyle: { color: 'rgba(2,132,199,0.11)' },
        },
        {
          id: 'pv_moving_point',
          name: 'Position piston 3D',
          type: 'scatter',
          symbolSize: 13,
          z: 10,
          itemStyle: {
            color: '#ef4444',
            borderColor: '#ffffff',
            borderWidth: 2,
          },
          data: activeCyclePoint
            ? [[activeCyclePoint.volumeNorm, activeCyclePoint.pressureBar]]
            : [[metrics.diagrams.pvCurve[0]?.vNorm ?? 1, metrics.diagrams.pvCurve[0]?.pBar ?? 1]],
        },
      ],
    };
  }, [metrics.diagrams, isDark, useFrenchComma]);

  const baseTsOption = useMemo<FluidEChartsOption>(() => {
    const textColor = isDark ? '#cbd5e1' : '#334155';
    const axisColor = isDark ? '#475569' : '#cbd5e1';
    const splitColor = isDark ? 'rgba(71,85,105,0.35)' : 'rgba(148,163,184,0.3)';
    return {
      animation: false,
      backgroundColor: 'transparent',
      grid: { left: 58, right: 20, top: 32, bottom: 44 },
      toolbox: {
        right: 6,
        top: 0,
        itemSize: 12,
        iconStyle: { borderColor: textColor },
        feature: {
          dataZoom: {
            yAxisIndex: 'all',
            title: { zoom: 'Zoom fenêtre', back: 'Annuler zoom' },
          },
          restore: { title: 'Réinitialiser' },
        },
      },
      tooltip: {
        trigger: 'item',
        axisPointer: { type: 'cross' },
        backgroundColor: isDark ? 'rgba(15,23,42,0.95)' : 'rgba(255,255,255,0.96)',
        borderColor: axisColor,
        textStyle: { color: textColor, fontSize: 11, fontFamily: 'ui-monospace, monospace' },
      },
      xAxis: {
        type: 'value',
        name: 'Entropie Δs (J/(kg·K))',
        nameLocation: 'middle',
        nameGap: 24,
        nameTextStyle: { color: textColor, fontSize: 11, fontWeight: 600 },
        axisLine: { lineStyle: { color: axisColor } },
        axisLabel: {
          color: textColor,
          fontSize: 10,
          fontFamily: 'ui-monospace, monospace',
          formatter: (v: number) => fmtTick(v),
        },
        splitLine: { lineStyle: { color: splitColor } },
      },
      yAxis: {
        type: 'value',
        name: 'Température T (K)',
        nameLocation: 'middle',
        nameGap: 40,
        scale: true,
        nameTextStyle: { color: textColor, fontSize: 11, fontWeight: 600 },
        axisLine: { lineStyle: { color: axisColor } },
        axisLabel: {
          color: textColor,
          fontSize: 10,
          fontFamily: 'ui-monospace, monospace',
          formatter: (v: number) => fmtTick(v),
        },
        splitLine: { lineStyle: { color: splitColor } },
      },
      dataZoom: [
        { type: 'inside', xAxisIndex: 0 },
        { type: 'inside', yAxisIndex: 0 },
      ],
      series: [
        {
          id: 'ts_isentropic',
          name: 'Référence isentropique (Δs = 0)',
          type: 'line',
          connectNulls: false,
          showSymbol: true,
          symbolSize: 6,
          data: metrics.diagrams.tsIsentropic.map((pt) => [pt.sJkgK, pt.tempK]),
          lineStyle: { color: '#10b981', width: 2, type: 'dashed' },
          itemStyle: { color: '#10b981' },
        },
        {
          id: 'ts_real',
          name: 'Trajet réel étagé',
          type: 'line',
          connectNulls: false,
          showSymbol: true,
          symbolSize: 7,
          data: metrics.diagrams.tsReal.map((pt) => [pt.sJkgK, pt.tempK]),
          lineStyle: { color: '#f59e0b', width: 2.5 },
          itemStyle: { color: '#f59e0b' },
        },
        {
          id: 'ts_moving_point',
          name: 'État instantané',
          type: 'scatter',
          symbolSize: 12,
          z: 10,
          itemStyle: {
            color: '#ef4444',
            borderColor: '#ffffff',
            borderWidth: 2,
          },
          data: activeCyclePoint
            ? [[activeCyclePoint.entropyJkgK, activeCyclePoint.tempK]]
            : [[0, metrics.t1K]],
        },
      ],
    };
  }, [metrics.diagrams, metrics.t1K, isDark, useFrenchComma]);

  // Mount PV & TS ECharts instances once
  useEffect(() => {
    const pvEl = pvElRef.current;
    const tsEl = tsElRef.current;
    if (!pvEl || !tsEl) return;

    const pvChart = echarts.init(pvEl, undefined, { renderer: 'canvas' });
    const tsChart = echarts.init(tsEl, undefined, { renderer: 'canvas' });
    pvChartRef.current = pvChart;
    tsChartRef.current = tsChart;

    pvChart.setOption(basePvOption, { notMerge: true });
    tsChart.setOption(baseTsOption, { notMerge: true });

    const ro = new ResizeObserver(() => {
      pvChart.resize();
      tsChart.resize();
    });
    ro.observe(pvEl);
    ro.observe(tsEl);

    return () => {
      ro.disconnect();
      pvChart.dispose();
      tsChart.dispose();
      pvChartRef.current = null;
      tsChartRef.current = null;
    };
  }, []);

  // Re-apply base curves when compressor parameters change
  useEffect(() => {
    pvChartRef.current?.setOption(basePvOption, { notMerge: true });
  }, [basePvOption]);

  useEffect(() => {
    tsChartRef.current?.setOption(baseTsOption, { notMerge: true });
  }, [baseTsOption]);

  // Fast incremental update of moving dot position synced with 3D crank angle
  useEffect(() => {
    if (!activeCyclePoint) return;
    pvChartRef.current?.setOption({
      series: [
        {
          id: 'pv_moving_point',
          data: [[activeCyclePoint.volumeNorm, activeCyclePoint.pressureBar]],
        },
      ],
    });
    tsChartRef.current?.setOption({
      series: [
        {
          id: 'ts_moving_point',
          data: [[activeCyclePoint.entropyJkgK, activeCyclePoint.tempK]],
        },
      ],
    });
  }, [activeCyclePoint]);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Diagramme P–V */}
        <div className="bg-[var(--surface)] border border-[var(--separator)] rounded-2xl p-4 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                Diagramme indicateur P–V (Clapeyron)
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Point rouge synchronisé avec la position instantanée 3D
              </p>
            </div>
            {activeCyclePoint && (
              <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 font-mono tabular-nums text-xs px-2.5 py-1 rounded-md border border-[var(--separator)] bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-200">
                <span>{activeCyclePoint.phaseLabelFr}</span>
                <span>θ = {activeCyclePoint.thetaDeg.toFixed(0)}°</span>
                <span>p = {fmtTick(activeCyclePoint.pressureBar)} bar</span>
              </div>
            )}
          </div>
          <div ref={pvElRef} className="w-full h-[300px]" />
        </div>

        {/* Diagramme T–s */}
        <div className="bg-[var(--surface)] border border-[var(--separator)] rounded-2xl p-4 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                Diagramme entropique T–s (étagement & irréversibilités)
              </h3>
              <p className="flex flex-wrap gap-x-3 gap-y-0.5 text-xs text-slate-500 dark:text-slate-400">
                <span>Vert : compression isentropique</span>
                <span>Ambre : évolution réelle refroidie</span>
              </p>
            </div>
            {activeCyclePoint && (
              <div className="font-mono tabular-nums text-xs px-2.5 py-1 rounded-md border border-[var(--separator)] bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-200">
                T = {fmtTick(activeCyclePoint.tempCelsius)} °C ({fmtTick(activeCyclePoint.tempK)} K)
              </div>
            )}
          </div>
          <div ref={tsElRef} className="w-full h-[300px]" />
        </div>
      </div>

      {/* Centrifugal Compressor Surge/Choke Characteristic Map */}
      {metrics.centrifugalMap && (
        <ScientificChart
          title="Carte caractéristique centrifuge — Rapport de pression r(Q_corr), Pompage (Surge) & Blocage (Choke)"
          subtitle={
            metrics.centrifugalMap.regimeStatus === 'surge'
              ? 'Régime instable : point de fonctionnement à gauche de la ligne de pompage (inversion périodique de débit)'
              : metrics.centrifugalMap.regimeStatus === 'choke'
                ? 'Blocage sonique atteint : section critique saturée à Ma → 1'
                : `Plage stable entre pompage (${metrics.centrifugalMap.surgeFlowM3h.toFixed(0)} m³/h) et blocage (${metrics.centrifugalMap.chokeFlowM3h.toFixed(0)} m³/h)`
          }
          xLabel="Débit volumique corrigé Q_corr"
          yLabel="Rapport de pression total r = p₂ / p₁"
          xUnit="m³/h"
          yUnit="-"
          allowLogScale={false}
          allowRegression={false}
          useFrenchComma={useFrenchComma}
          exportFilePrefix="carte_compresseur_centrifuge"
          height={320}
          series={[
            {
              id: 'active_map',
              name: `Iso-vitesse active (${metrics.speedRpm} tr/min)`,
              color: '#0284c7',
              mode: 'line',
              strokeWidth: 2.6,
              points: metrics.centrifugalMap.activeCurve.map((p) => ({
                x: p.flowM3h,
                y: p.ratio,
              })),
            },
            {
              id: 'nominal_map',
              name: 'Iso-vitesse nominale (IGV 0°)',
              color: '#64748b',
              mode: 'line',
              dashed: true,
              points: metrics.centrifugalMap.nominalCurve.map((p) => ({
                x: p.flowM3h,
                y: p.ratio,
              })),
            },
            {
              id: 'surge_line',
              name: 'Ligne de pompage (Surge limit)',
              color: '#ef4444',
              mode: 'line',
              dashed: true,
              strokeWidth: 2.2,
              points: metrics.centrifugalMap.surgeLine.map((p) => ({
                x: p.flowM3h,
                y: p.ratio,
              })),
            },
            {
              id: 'choke_line',
              name: 'Limite de blocage sonique (Choke)',
              color: '#d97706',
              mode: 'line',
              dashed: true,
              strokeWidth: 2.2,
              points: metrics.centrifugalMap.chokeLine.map((p) => ({
                x: p.flowM3h,
                y: p.ratio,
              })),
            },
          ]}
          markers={[
            {
              x: metrics.centrifugalMap.operatingFlowM3h,
              y: metrics.centrifugalMap.operatingRatio,
              label:
                metrics.centrifugalMap.regimeStatus === 'surge'
                  ? 'POMPAGE !'
                  : metrics.centrifugalMap.regimeStatus === 'choke'
                    ? 'BLOCAGE'
                    : 'Point actif',
              color:
                metrics.centrifugalMap.regimeStatus === 'normal' ? '#10b981' : '#ef4444',
            },
          ]}
        />
      )}
    </div>
  );
}
