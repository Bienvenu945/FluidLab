import { useEffect, useMemo, useRef, useState } from 'react';
import { solveFrictionFactor } from '../../physics/calculations/engine';
import { echarts, FluidChartSeriesOption, FluidEChartsOption } from './echartsSetup';
import { escapeChartHtml } from './ScientificChart';

interface MoodyDiagramProps {
  currentReynolds?: number | null;
  currentFrictionFactor?: number | null;
  relativeRoughness?: number | null;
  useFrenchComma?: boolean;
  height?: number;
}

const ROUGHNESS_BANDS = [
  0.00001, 0.00005, 0.0001, 0.0002, 0.0005, 0.001, 0.002, 0.005, 0.01, 0.02, 0.05,
];

const RE_GRID = [
  4000, 5000, 7000, 1e4, 1.5e4, 2.5e4, 4e4, 6e4, 1e5, 1.5e5, 2.5e5, 5e5, 1e6, 2.5e6, 5e6, 1e7, 2.5e7, 5e7, 1e8,
];

export function MoodyDiagram({
  currentReynolds,
  currentFrictionFactor,
  relativeRoughness,
  useFrenchComma = true,
  height = 360,
}: MoodyDiagramProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const chartRef = useRef<echarts.ECharts | null>(null);
  const [isDark, setIsDark] = useState(() =>
    typeof document !== 'undefined' && document.documentElement.classList.contains('dark')
  );

  useEffect(() => {
    if (typeof document === 'undefined') return;
    const obs = new MutationObserver(() => {
      setIsDark(document.documentElement.classList.contains('dark'));
    });
    obs.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    return () => obs.disconnect();
  }, []);

  const fmtNum = (val: number, decimals = 4) => {
    const s = val >= 1000 ? val.toExponential(2) : val.toFixed(decimals);
    return useFrenchComma ? s.replace('.', ',') : s;
  };

  const option = useMemo<FluidEChartsOption>(() => {
    const textColor = isDark ? '#cbd5e1' : '#334155';
    const gridColor = isDark ? 'rgba(51,65,85,0.45)' : 'rgba(148,163,184,0.35)';
    const axisColor = isDark ? '#475569' : '#94a3b8';

    const laminarPoints = [500, 800, 1200, 1600, 2000, 2300].map((re) => [re, 64 / re]);

    const seriesList: FluidChartSeriesOption[] = [
      {
        id: 'laminar_poiseuille',
        name: 'Laminaire (f = 64/Re)',
        type: 'line',
        data: laminarPoints,
        showSymbol: false,
        lineStyle: { color: '#059669', width: 2.2 },
        itemStyle: { color: '#059669' },
      },
      ...ROUGHNESS_BANDS.map((epsD): FluidChartSeriesOption => {
        const pts = RE_GRID.map((re) => [re, solveFrictionFactor(re, epsD).f]);
        return {
          id: `moody_band_${epsD}`,
          name: `ε/D = ${useFrenchComma ? String(epsD).replace('.', ',') : epsD}`,
          type: 'line',
          data: pts,
          showSymbol: false,
          lineStyle: {
            color: isDark ? 'rgba(148, 163, 184, 0.55)' : 'rgba(71, 85, 105, 0.5)',
            width: 1.15,
          },
          itemStyle: { color: '#64748b' },
        };
      }),
    ];

    if (
      typeof relativeRoughness === 'number' &&
      Number.isFinite(relativeRoughness) &&
      relativeRoughness >= 0
    ) {
      const activeCurve = RE_GRID.map((re) => [re, solveFrictionFactor(re, relativeRoughness).f]);
      seriesList.push({
        id: 'active_roughness_curve',
        name: `Courbe active (ε/D = ${fmtNum(relativeRoughness, 5)})`,
        type: 'line',
        data: activeCurve,
        showSymbol: false,
        lineStyle: { color: '#0284c7', width: 2.4 },
        itemStyle: { color: '#0284c7' },
      });
    }

    if (
      typeof currentReynolds === 'number' &&
      Number.isFinite(currentReynolds) &&
      currentReynolds >= 400 &&
      typeof currentFrictionFactor === 'number' &&
      Number.isFinite(currentFrictionFactor) &&
      currentFrictionFactor > 0.005
    ) {
      seriesList.push({
        id: 'operating_point_moody',
        name: 'Point de fonctionnement courant',
        type: 'scatter',
        data: [[currentReynolds, currentFrictionFactor]],
        symbolSize: 12,
        itemStyle: {
          color: '#f59e0b',
          borderColor: isDark ? '#0f172a' : '#ffffff',
          borderWidth: 2,
        },
        z: 20,
      });
    }

    return {
      animation: false,
      backgroundColor: 'transparent',
      grid: { left: 58, right: 24, top: 26, bottom: 48 },
      tooltip: {
        trigger: 'item',
        backgroundColor: isDark ? 'rgba(15,23,42,0.95)' : 'rgba(255,255,255,0.96)',
        borderColor: axisColor,
        textStyle: { color: textColor, fontSize: 11 },
        formatter: (raw: unknown) => {
          const item = raw as { seriesName?: string; value?: [number, number] };
          const coords = Array.isArray(item.value) ? item.value : [0, 0];
          const safeName = escapeChartHtml(item.seriesName || 'Courbe');
          return `<div>
            <div style="font-weight:600;margin-bottom:2px;">${safeName}</div>
            <div>Re = <strong>${escapeChartHtml(fmtNum(coords[0], 0))}</strong></div>
            <div>f = <strong>${escapeChartHtml(fmtNum(coords[1], 4))}</strong></div>
          </div>`;
        },
      },
      xAxis: {
        type: 'log',
        min: 500,
        max: 1e8,
        name: 'Nombre de Reynolds Re (log)',
        nameLocation: 'middle',
        nameGap: 28,
        nameTextStyle: { color: textColor, fontSize: 11, fontWeight: 600 },
        axisLine: { lineStyle: { color: axisColor } },
        axisLabel: {
          color: textColor,
          fontSize: 10,
          formatter: (val: number) => val.toExponential(0),
        },
        splitLine: { show: true, lineStyle: { color: gridColor } },
      },
      yAxis: {
        type: 'log',
        min: 0.008,
        max: 0.1,
        name: 'Facteur de frottement f (Darcy)',
        nameLocation: 'middle',
        nameGap: 42,
        nameTextStyle: { color: textColor, fontSize: 11, fontWeight: 600 },
        axisLine: { lineStyle: { color: axisColor } },
        axisLabel: {
          color: textColor,
          fontSize: 10,
          formatter: (val: number) => (useFrenchComma ? String(val).replace('.', ',') : String(val)),
        },
        splitLine: { show: true, lineStyle: { color: gridColor } },
      },
      series: seriesList,
    };
  }, [currentReynolds, currentFrictionFactor, relativeRoughness, isDark, useFrenchComma]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const chart = echarts.init(el, undefined, { renderer: 'canvas' });
    chartRef.current = chart;
    const ro = new ResizeObserver(() => chart.resize());
    ro.observe(el);
    return () => {
      ro.disconnect();
      chart.dispose();
      chartRef.current = null;
    };
  }, []);

  useEffect(() => {
    chartRef.current?.setOption(option, { notMerge: true });
  }, [option]);

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
            Diagramme de Moody interactif (Poiseuille & Colebrook–White)
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Courbes de rugosité relative ε/D de 10⁻⁵ à 0,05 · Point courant superposé en ambre
          </p>
        </div>
        {currentReynolds && currentFrictionFactor && (
          <div className="text-xs font-mono tabular-nums text-sky-700 dark:text-sky-400">
            Re = {fmtNum(currentReynolds, 0)} · f = {fmtNum(currentFrictionFactor, 4)}
          </div>
        )}
      </div>

      <div ref={containerRef} style={{ width: '100%', height }} />
    </div>
  );
}
