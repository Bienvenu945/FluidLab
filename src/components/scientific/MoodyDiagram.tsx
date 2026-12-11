import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Image as ImageIcon, Maximize2, Minimize2, RotateCcw } from 'lucide-react';
import { useCurveRequest } from '../../hooks/useCurveApi';
import { fetchMoodyDiagram } from '../../services/curveApi';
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

export function MoodyDiagram({
  currentReynolds,
  currentFrictionFactor,
  relativeRoughness,
  useFrenchComma = true,
  height = 380,
}: MoodyDiagramProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const chartRef = useRef<echarts.ECharts | null>(null);
  const [isMaximized, setIsMaximized] = useState(false);
  const [zoomSpan, setZoomSpan] = useState<[number, number]>([0, 100]);
  const [isDark, setIsDark] = useState(() =>
    typeof document !== 'undefined' && document.documentElement.classList.contains('dark')
  );

  const normalizedRoughness =
    typeof relativeRoughness === 'number' &&
    Number.isFinite(relativeRoughness) &&
    relativeRoughness >= 0
      ? relativeRoughness
      : null;

  const moodyRequest = useCurveRequest(
    (signal) =>
      fetchMoodyDiagram(
        {
          relative_roughness: normalizedRoughness,
          roughness_bands: ROUGHNESS_BANDS,
        },
        signal
      ),
    [normalizedRoughness],
    { debounceMs: 160 }
  );
  const moodyData = moodyRequest.data;

  useEffect(() => {
    if (typeof document === 'undefined') return;
    const obs = new MutationObserver(() => {
      setIsDark(document.documentElement.classList.contains('dark'));
    });
    obs.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    return () => obs.disconnect();
  }, []);

  useEffect(() => {
    if (!isMaximized || typeof document === 'undefined') return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsMaximized(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isMaximized]);

  const fmtNum = (val: number, decimals = 4) => {
    if (!Number.isFinite(val)) return '—';
    const s = val >= 1000 ? val.toExponential(2) : val.toFixed(decimals);
    return useFrenchComma ? s.replace('.', ',') : s;
  };

  const option = useMemo<FluidEChartsOption>(() => {
    const textColor = isDark ? '#cbd5e1' : '#334155';
    const gridColor = isDark ? 'rgba(51,65,85,0.45)' : 'rgba(148,163,184,0.35)';
    const axisColor = isDark ? '#475569' : '#94a3b8';

    const laminarPoints = moodyData
      ? moodyData.laminar.re.map((re, idx) => [re, moodyData.laminar.f[idx] ?? null])
      : [];

    const seriesList: FluidChartSeriesOption[] = [
      {
        id: 'laminar_poiseuille',
        name: 'Laminaire (f = 64/Re)',
        type: 'line',
        data: laminarPoints,
        connectNulls: false,
        showSymbol: false,
        lineStyle: { color: '#059669', width: 2.5 },
        itemStyle: { color: '#059669' },
        markArea: {
          silent: true,
          itemStyle: {
            color: isDark ? 'rgba(245, 158, 11, 0.14)' : 'rgba(245, 158, 11, 0.11)',
          },
          label: {
            show: true,
            position: 'insideTop',
            color: isDark ? '#fbbf24' : '#b45309',
            fontSize: 10,
            fontWeight: 600,
            formatter: 'Transition\n2100–4000',
          },
          data: [[{ xAxis: 2100, yAxis: 0.008 }, { xAxis: 4000, yAxis: 0.1 }]],
        },
        markLine: {
          silent: true,
          symbol: 'none',
          lineStyle: {
            color: isDark ? 'rgba(251, 191, 36, 0.7)' : 'rgba(217, 119, 6, 0.65)',
            type: 'dashed',
            width: 1.2,
          },
          label: {
            show: true,
            position: 'insideEndTop',
            color: isDark ? '#fbbf24' : '#b45309',
            fontSize: 9,
          },
          data: [
            { xAxis: 2100, name: 'Re=2100' },
            { xAxis: 4000, name: 'Re=4000' },
          ],
        },
      },
      ...(moodyData?.bands ?? []).map((band): FluidChartSeriesOption => {
        const pts = moodyData!.re_grid.map((re, idx) => [re, band.f[idx] ?? null]);
        return {
          id: `moody_band_${band.eps_d}`,
          name: `ε/D = ${useFrenchComma ? String(band.eps_d).replace('.', ',') : band.eps_d}`,
          type: 'line',
          data: pts,
          connectNulls: false,
          showSymbol: false,
          lineStyle: {
            color: isDark ? 'rgba(148, 163, 184, 0.52)' : 'rgba(71, 85, 105, 0.48)',
            width: 1.15,
          },
          itemStyle: { color: '#64748b' },
          endLabel: {
            show: true,
            formatter: () =>
              `${useFrenchComma ? String(band.eps_d).replace('.', ',') : band.eps_d}`,
            fontSize: 9,
            color: isDark ? '#94a3b8' : '#64748b',
          },
        };
      }),
    ];

    if (
      moodyData &&
      moodyData.active_roughness !== null &&
      moodyData.active_f &&
      moodyData.active_f.length === moodyData.re_grid.length
    ) {
      const activeCurve = moodyData.re_grid.map((re, idx) => [re, moodyData.active_f![idx] ?? null]);
      seriesList.push({
        id: 'active_roughness_curve',
        name: `Courbe active (ε/D = ${fmtNum(moodyData.active_roughness, 5)})`,
        type: 'line',
        data: activeCurve,
        connectNulls: false,
        showSymbol: false,
        lineStyle: { color: '#0284c7', width: 2.6 },
        itemStyle: { color: '#0284c7' },
        z: 12,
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
      const clampedRe = Math.min(1e8, Math.max(500, currentReynolds));
      const clampedF = Math.min(0.1, Math.max(0.008, currentFrictionFactor));
      seriesList.push({
        id: 'operating_point_moody',
        name: 'Point de fonctionnement courant',
        type: 'scatter',
        data: [[clampedRe, clampedF]],
        symbolSize: 13,
        itemStyle: {
          color: '#f59e0b',
          borderColor: isDark ? '#0f172a' : '#ffffff',
          borderWidth: 2.5,
        },
        label: {
          show: true,
          position: 'top',
          formatter: `Re=${fmtNum(currentReynolds, 0)} ; f=${fmtNum(currentFrictionFactor, 4)}`,
          fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
          fontSize: 10,
          fontWeight: 700,
          color: isDark ? '#fbbf24' : '#b45309',
          backgroundColor: isDark ? 'rgba(15,23,42,0.85)' : 'rgba(255,255,255,0.9)',
          padding: [2, 5],
          borderRadius: 4,
        },
        z: 20,
      });
    }

    return {
      animation: false,
      backgroundColor: 'transparent',
      grid: { left: 60, right: 44, top: 32, bottom: 64 },
      toolbox: {
        right: 8,
        top: 0,
        itemSize: 13,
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
        name: 'Nombre de Reynolds Re (échelle log)',
        nameLocation: 'middle',
        nameGap: 26,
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
        name: 'Facteur de friction Darcy f (log)',
        nameLocation: 'middle',
        nameGap: 44,
        nameTextStyle: { color: textColor, fontSize: 11, fontWeight: 600 },
        axisLine: { lineStyle: { color: axisColor } },
        axisLabel: {
          color: textColor,
          fontSize: 10,
          formatter: (val: number) => (useFrenchComma ? String(val).replace('.', ',') : String(val)),
        },
        splitLine: { show: true, lineStyle: { color: gridColor } },
      },
      dataZoom: [
        {
          type: 'inside',
          xAxisIndex: 0,
          start: zoomSpan[0],
          end: zoomSpan[1],
        },
        {
          type: 'inside',
          yAxisIndex: 0,
        },
        {
          type: 'slider',
          xAxisIndex: 0,
          height: 16,
          bottom: 4,
          start: zoomSpan[0],
          end: zoomSpan[1],
          borderColor: axisColor,
          textStyle: { color: textColor, fontSize: 10 },
        },
      ],
      series: seriesList,
    };
  }, [moodyData, currentReynolds, currentFrictionFactor, isDark, useFrenchComma, zoomSpan]);

  const optionRef = useRef(option);
  optionRef.current = option;

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const chart = echarts.init(el, undefined, { renderer: 'canvas' });
    chartRef.current = chart;
    chart.setOption(optionRef.current, { notMerge: true });
    const handleResize = () => chart.resize();
    const ro = new ResizeObserver(handleResize);
    ro.observe(el);
    const rafId = window.requestAnimationFrame(handleResize);
    return () => {
      window.cancelAnimationFrame(rafId);
      ro.disconnect();
      chart.dispose();
      chartRef.current = null;
    };
  }, [isMaximized]);

  useEffect(() => {
    chartRef.current?.setOption(option, { notMerge: true });
  }, [option]);

  const handleExportSvg = () => {
    const tmpDiv = document.createElement('div');
    const svgChart = echarts.init(tmpDiv, undefined, {
      renderer: 'svg',
      ssr: true,
      width: 900,
      height: Math.max(420, height),
    });
    svgChart.setOption(option);
    const svgStr = svgChart.renderToSVGString();
    svgChart.dispose();
    const blob = new Blob([svgStr], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'diagramme_moody_fluidlab.svg';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportPng = () => {
    if (!chartRef.current) return;
    const dataUrl = chartRef.current.getDataURL({
      type: 'png',
      pixelRatio: 2,
      backgroundColor: '#ffffff',
    });
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = 'diagramme_moody_fluidlab.png';
    a.click();
  };

  const isZoomed = zoomSpan[0] > 0 || zoomSpan[1] < 100;

  const cardContent = (
    <div
      onClick={isMaximized ? (e) => e.stopPropagation() : undefined}
      className={
        isMaximized
          ? 'w-full flex-1 min-h-0 flex flex-col bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-6 gap-3 shadow-2xl'
          : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-2.5'
      }
    >
      <div className="shrink-0 flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0">
          <h3 className="text-sm sm:text-base font-semibold text-slate-900 dark:text-white">
            Diagramme de Moody complet (Poiseuille, Transition &amp; Colebrook–White)
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Échelle log–log | Zone de transition 2100 ≤ Re ≤ 4000 | Iso-rugosités ε/D (10⁻⁵ à 0,05)
          </p>
        </div>
        <div className="no-print flex flex-wrap items-center gap-1.5 text-[11px] shrink-0">
          {currentReynolds != null && currentFrictionFactor != null && Number.isFinite(currentReynolds) && (
            <div className="px-2.5 py-1 rounded-lg bg-sky-50 dark:bg-sky-950/50 border border-sky-200 dark:border-sky-800 font-mono tabular-nums text-sky-700 dark:text-sky-300 font-semibold">
              Re = {fmtNum(currentReynolds, 0)} | f = {fmtNum(currentFrictionFactor, 4)}
            </div>
          )}
          {isZoomed && (
            <button
              type="button"
              onClick={() => setZoomSpan([0, 100])}
              title="Réinitialiser le zoom"
              className="press min-h-[40px] inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset</span>
            </button>
          )}
          <button
            type="button"
            onClick={handleExportSvg}
            title="Exporter le diagramme de Moody en SVG vectoriel"
            className="press min-h-[40px] inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <span>SVG</span>
          </button>
          <button
            type="button"
            onClick={handleExportPng}
            title="Exporter le diagramme de Moody en PNG haute résolution"
            className="press min-h-[40px] inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <ImageIcon className="w-3.5 h-3.5" />
            <span>PNG</span>
          </button>
          <button
            type="button"
            onClick={() => setIsMaximized((v) => !v)}
            title={isMaximized ? 'Réduire le diagramme' : 'Agrandir le diagramme de Moody'}
            aria-label={isMaximized ? 'Réduire le diagramme de Moody' : 'Agrandir le diagramme de Moody'}
            className={`press min-h-[44px] min-w-[44px] inline-flex items-center justify-center gap-1.5 px-2.5 rounded-lg border text-xs cursor-pointer ${
              isMaximized
                ? 'bg-[#0066CC] border-[#0066CC] text-white dark:bg-[var(--tint)] dark:border-[var(--tint)] dark:text-slate-950 font-semibold'
                : 'border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200'
            }`}
          >
            {isMaximized ? (
              <>
                <Minimize2 className="w-4 h-4" />
                <span>Réduire</span>
              </>
            ) : (
              <Maximize2 className="w-4 h-4" />
            )}
          </button>
        </div>
      </div>

      {(moodyRequest.error || moodyRequest.loading) && (
        <div className="shrink-0 flex flex-wrap items-center justify-between gap-2 text-[11px] px-3 py-1.5 rounded border border-amber-300/70 dark:border-amber-700/70 bg-amber-50/80 dark:bg-amber-950/40 text-amber-800 dark:text-amber-200">
          <span>
            {moodyRequest.error
              ? moodyRequest.error
              : 'Calcul du diagramme de Moody via le moteur Python…'}
          </span>
          {moodyRequest.error && (
            <button
              type="button"
              onClick={moodyRequest.retry}
              className="px-2 py-0.5 rounded border border-amber-400 dark:border-amber-600 font-semibold hover:bg-amber-100 dark:hover:bg-amber-900/50 cursor-pointer"
            >
              Réessayer
            </button>
          )}
        </div>
      )}

      <div className={isMaximized ? 'relative flex-1 min-h-[280px]' : ''}>
        <div
          ref={containerRef}
          className={isMaximized ? 'absolute inset-0' : 'w-full'}
          style={isMaximized ? undefined : { width: '100%', height }}
        />
      </div>
    </div>
  );

  if (isMaximized && typeof document !== 'undefined') {
    return (
      <>
        <div
          className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 flex flex-col items-center justify-center gap-3 text-center"
          style={{ minHeight: height }}
        >
          <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
            Diagramme de Moody affiché en plein écran
          </p>
          <button
            type="button"
            onClick={() => setIsMaximized(false)}
            className="press min-h-[44px] inline-flex items-center gap-1.5 px-4 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 cursor-pointer"
          >
            <Minimize2 className="w-4 h-4" />
            <span>Réduire ici</span>
          </button>
        </div>
        {createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Diagramme de Moody agrandi"
            onClick={() => setIsMaximized(false)}
            className="no-print fixed inset-0 z-[70] flex flex-col bg-slate-950/75 p-2 sm:p-5"
          >
            {cardContent}
          </div>,
          document.body
        )}
      </>
    );
  }

  return cardContent;
}
