import { MutableRefObject, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Download,
  Image as ImageIcon,
  Maximize2,
  Minimize2,
  Move,
  RotateCcw,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { echarts, FluidChartSeriesOption, FluidEChartsOption } from './echartsSetup';
import { evaluatePolynomial, fitPolynomial } from '../../physics/calculations/pumps';
import { sanitizeCsvCell } from '../../services/data/tabularImport';
import { MathFormula } from './MathFormula';

export function escapeChartHtml(raw: unknown): string {
  return String(raw ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function safeCssColor(raw: unknown): string {
  const s = typeof raw === 'string' ? raw.trim() : '';
  return /^#[0-9a-f]{3,8}$/i.test(s) ? s : '#0284c7';
}

export interface ChartPoint {
  x: number;
  y: number | null;
  errY?: number;
  label?: string;
}

export interface ChartSeries {
  id: string;
  name: string;
  points: ChartPoint[];
  color: string;
  mode: 'line' | 'scatter' | 'line+markers';
  dashed?: boolean;
  strokeWidth?: number;
}

export interface ChartMarker {
  x: number;
  y: number;
  label: string;
  color: string;
}

interface ScientificChartProps {
  title: string;
  subtitle?: string;
  xLabel: string;
  yLabel: string;
  xUnit?: string;
  yUnit?: string;
  series: ChartSeries[];
  markers?: ChartMarker[];
  height?: number;
  allowLogScale?: boolean;
  initialLogX?: boolean;
  allowRegression?: boolean;
  useFrenchComma?: boolean;
  exportFilePrefix?: string;
  captureRef?: MutableRefObject<(() => string | null) | null>;
  loading?: boolean;
  error?: string | null;
  onRetry?: () => void;
}

export function ScientificChart({
  title,
  subtitle,
  xLabel,
  yLabel,
  xUnit,
  yUnit,
  series,
  markers = [],
  height = 330,
  allowLogScale = true,
  initialLogX = false,
  allowRegression = true,
  useFrenchComma = true,
  exportFilePrefix = 'courbe_fluidlab',
  captureRef,
  loading = false,
  error = null,
  onRetry,
}: ScientificChartProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const chartRef = useRef<echarts.ECharts | null>(null);

  const [hiddenIds, setHiddenIds] = useState<string[]>([]);
  const [logX, setLogX] = useState(initialLogX);
  const [logY, setLogY] = useState(false);
  const [showFit, setShowFit] = useState(false);
  const [fitDegree, setFitDegree] = useState<1 | 2>(2);
  const [precision, setPrecision] = useState<2 | 3 | 4>(3);
  const [autoScaleY, setAutoScaleY] = useState(true);
  const [zoomSpan, setZoomSpan] = useState<[number, number]>([0, 100]);
  const [isMaximized, setIsMaximized] = useState(false);
  const [isDark, setIsDark] = useState(() =>
    typeof document !== 'undefined' && document.documentElement.classList.contains('dark')
  );
  const [hoverInfo, setHoverInfo] = useState<{
    seriesName: string;
    x: number;
    y: number;
  } | null>(null);

  useEffect(() => {
    if (!isMaximized || typeof document === 'undefined') return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsMaximized(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isMaximized]);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    const obs = new MutationObserver(() => {
      setIsDark(document.documentElement.classList.contains('dark'));
    });
    obs.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    return () => obs.disconnect();
  }, []);

  const visibleSeries = useMemo(
    () => series.filter((s) => !hiddenIds.includes(s.id) && s.points.length > 0),
    [series, hiddenIds]
  );
  const visibleSeriesRef = useRef(visibleSeries);
  visibleSeriesRef.current = visibleSeries;

  const allPoints = useMemo(() => {
    const pts = visibleSeries.flatMap((s) => s.points);
    const mPts = markers.map((m) => ({ x: m.x, y: m.y }));
    return [...pts, ...mPts].filter(
      (p): p is { x: number; y: number } =>
        typeof p.x === 'number' &&
        Number.isFinite(p.x) &&
        typeof p.y === 'number' &&
        Number.isFinite(p.y)
    );
  }, [visibleSeries, markers]);

  const canLogX = useMemo(() => allPoints.length > 0 && allPoints.every((p) => p.x > 0), [allPoints]);
  const canLogY = useMemo(() => allPoints.length > 0 && allPoints.every((p) => p.y > 0), [allPoints]);

  const effectiveLogX = logX && canLogX;
  const effectiveLogY = logY && canLogY;

  const regressionTargetPoints = useMemo(() => {
    if (!showFit || !allowRegression || visibleSeries.length === 0) return [];
    const target = visibleSeries.find((s) => s.mode === 'scatter') || visibleSeries[0];
    return target.points.filter(
      (p): p is { x: number; y: number } =>
        typeof p.x === 'number' &&
        Number.isFinite(p.x) &&
        typeof p.y === 'number' &&
        Number.isFinite(p.y)
    );
  }, [showFit, allowRegression, visibleSeries]);

  const { fitResult, fitOverlayPoints } = useMemo(() => {
    if (!showFit || !allowRegression || regressionTargetPoints.length < 3) {
      return { fitResult: null, fitOverlayPoints: [] as Array<{ x: number; y: number }> };
    }
    const xs = regressionTargetPoints.map((p) => p.x);
    const ys = regressionTargetPoints.map((p) => p.y);
    const fit = fitPolynomial(xs, ys, fitDegree);
    if (!fit) {
      return { fitResult: null, fitOverlayPoints: [] as Array<{ x: number; y: number }> };
    }
    const minX = Math.min(...xs);
    const maxX = Math.max(...xs);
    const span = maxX - minX;
    const nPts = 60;
    const overlay: Array<{ x: number; y: number }> = [];
    for (let i = 0; i < nPts; i++) {
      const xVal = span > 0 ? minX + (span * i) / (nPts - 1) : minX;
      const yVal = evaluatePolynomial(fit.coefficients, xVal);
      if (Number.isFinite(yVal)) {
        overlay.push({ x: xVal, y: yVal });
      }
    }
    return { fitResult: fit, fitOverlayPoints: overlay };
  }, [showFit, allowRegression, regressionTargetPoints, fitDegree]);

  const fmtTick = (val: number) => {
    if (!Number.isFinite(val)) return '';
    const abs = Math.abs(val);
    let str = '';
    if (abs === 0) str = '0';
    else if (abs >= 1e4 || abs < 1e-2) str = val.toExponential(Math.max(1, precision - 1));
    else str = Number(val.toPrecision(precision)).toString();
    return useFrenchComma ? str.replace('.', ',') : str;
  };

  const chartOption = useMemo<FluidEChartsOption>(() => {
    const textColor = isDark ? '#cbd5e1' : '#334155';
    const axisLineColor = isDark ? '#334155' : '#cbd5e1';
    const splitLineColor = isDark ? 'rgba(51,65,85,0.45)' : 'rgba(148,163,184,0.35)';

    const echartsSeries: FluidChartSeriesOption[] = visibleSeries.map((s) => {
      const sortedPts =
        s.mode === 'scatter' ? s.points : [...s.points].sort((a, b) => a.x - b.x);
      const dataCoords = sortedPts.map((pt) => [
        pt.x,
        pt.y !== null && Number.isFinite(pt.y) ? pt.y : null,
      ]);

      if (s.mode === 'scatter') {
        return {
          id: s.id,
          name: s.name,
          type: 'scatter',
          data: dataCoords.filter(([, yVal]) => yVal !== null),
          symbolSize: 8,
          itemStyle: {
            color: s.color,
            borderColor: isDark ? '#0f172a' : '#ffffff',
            borderWidth: 1.5,
          },
        };
      }

      return {
        id: s.id,
        name: s.name,
        type: 'line',
        data: dataCoords,
        connectNulls: false,
        showSymbol: s.mode === 'line+markers',
        symbolSize: 6,
        smooth: false,
        lineStyle: {
          color: s.color,
          width: s.strokeWidth || 2.2,
          type: s.dashed ? 'dashed' : 'solid',
        },
        itemStyle: {
          color: s.color,
        },
      };
    });

    if (fitResult && fitOverlayPoints.length > 0) {
      const fitPoints = fitOverlayPoints.map((pt) => [pt.x, pt.y]);
      echartsSeries.push({
        id: 'poly_fit_overlay',
        name: `Régression deg ${fitResult.degree} (R² = ${fitResult.r2.toFixed(3)})`,
        type: 'line',
        data: fitPoints,
        connectNulls: false,
        showSymbol: false,
        lineStyle: {
          color: '#d97706',
          width: 2,
          type: 'dashed',
        },
        itemStyle: { color: '#d97706' },
      });
    }

    if (markers.length > 0) {
      echartsSeries.push({
        id: 'operating_markers',
        name: 'Points remarquables',
        type: 'scatter',
        data: markers.map((m) => ({
          value: [m.x, m.y],
          name: m.label,
          itemStyle: {
            color: m.color,
            borderColor: isDark ? '#0f172a' : '#ffffff',
            borderWidth: 2,
          },
        })),
        symbolSize: 11,
        label: {
          show: true,
          formatter: (p) => String((p.data as { name?: string })?.name || ''),
          position: 'top',
          fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
          fontSize: 10,
          color: textColor,
        },
        z: 10,
      });
    }

    return {
      animation: false,
      backgroundColor: 'transparent',
      grid: {
        left: 62,
        right: 26,
        top: visibleSeries.length > 1 ? 50 : 32,
        bottom: 62,
      },
      toolbox: {
        right: 6,
        top: 0,
        itemSize: 13,
        iconStyle: {
          borderColor: textColor,
        },
        feature: {
          dataZoom: {
            yAxisIndex: 'all',
            title: { zoom: 'Zoom fenêtre', back: 'Annuler zoom' },
          },
          restore: { title: 'Réinitialiser' },
        },
      },
      legend:
        visibleSeries.length > 1
          ? {
              type: 'scroll',
              top: 18,
              left: 8,
              right: 64,
              itemWidth: 14,
              itemHeight: 8,
              pageIconSize: 10,
              textStyle: {
                color: textColor,
                fontSize: 11,
                fontFamily: '-apple-system, BlinkMacSystemFont, system-ui, sans-serif',
              },
              pageTextStyle: { color: textColor, fontSize: 10 },
            }
          : undefined,
      tooltip: {
        trigger: 'axis',
        axisPointer: {
          type: 'cross',
          lineStyle: { color: '#0284c7', width: 1, type: 'dashed' },
          crossStyle: { color: '#0284c7', width: 1, type: 'dashed' },
          label: {
            backgroundColor: isDark ? '#1e293b' : '#0f172a',
            formatter: (params) => fmtTick(Number(params.value)),
          },
        },
        backgroundColor: isDark ? 'rgba(15,23,42,0.95)' : 'rgba(255,255,255,0.96)',
        borderColor: axisLineColor,
        textStyle: {
          color: textColor,
          fontSize: 11,
          fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
        },
        formatter: (rawParams) => {
          const items = Array.isArray(rawParams) ? rawParams : [rawParams];
          if (items.length === 0) return '';
          const safeXUnit = escapeChartHtml(xUnit || '');
          const safeYUnit = escapeChartHtml(yUnit || '');
          const lines = items.map((it) => {
            const coords: [number | null, number | null] = Array.isArray(it.value)
              ? (it.value as [number | null, number | null])
              : [null, null];
            const dotColor = safeCssColor(it.color);
            const dot = `<span style="display:inline-block;margin-right:6px;border-radius:1px;width:12px;height:3px;vertical-align:middle;background-color:${dotColor};"></span>`;
            const safeSeriesName = escapeChartHtml(it.seriesName ?? '');
            const xStr =
              coords[0] !== null && Number.isFinite(coords[0])
                ? `${fmtTick(coords[0])}${safeXUnit ? ` ${safeXUnit}` : ''}`
                : 'hors domaine';
            const yStr =
              coords[1] !== null && Number.isFinite(coords[1])
                ? `${fmtTick(coords[1])}${safeYUnit ? ` ${safeYUnit}` : ''}`
                : 'hors domaine';
            return `<div style="display:flex;justify-content:space-between;gap:12px;">
              <span>${dot}${safeSeriesName}</span>
              <strong>(${xStr}; ${yStr})</strong>
            </div>`;
          });
          return lines.join('');
        },
      },
      xAxis: {
        type: effectiveLogX ? 'log' : 'value',
        name: xLabel,
        nameLocation: 'middle',
        nameGap: 26,
        nameTextStyle: {
          color: textColor,
          fontSize: 11,
          fontWeight: 600,
          fontFamily: '-apple-system, BlinkMacSystemFont, system-ui, sans-serif',
        },
        axisLine: { lineStyle: { color: axisLineColor } },
        axisLabel: {
          color: textColor,
          fontSize: 10,
          fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
          formatter: (val: number) => fmtTick(val),
        },
        splitLine: { lineStyle: { color: splitLineColor } },
      },
      yAxis: {
        type: effectiveLogY ? 'log' : 'value',
        scale: autoScaleY,
        name: yLabel,
        nameLocation: 'middle',
        nameGap: 44,
        nameTextStyle: {
          color: textColor,
          fontSize: 11,
          fontWeight: 600,
          fontFamily: '-apple-system, BlinkMacSystemFont, system-ui, sans-serif',
        },
        axisLine: { lineStyle: { color: axisLineColor } },
        axisLabel: {
          color: textColor,
          fontSize: 10,
          fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
          formatter: (val: number) => fmtTick(val),
        },
        splitLine: { lineStyle: { color: splitLineColor } },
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
          borderColor: axisLineColor,
          textStyle: { color: textColor, fontSize: 10 },
        },
      ],
      series: echartsSeries,
    };
  }, [
    visibleSeries,
    fitResult,
    fitOverlayPoints,
    markers,
    isDark,
    effectiveLogX,
    effectiveLogY,
    autoScaleY,
    precision,
    xLabel,
    yLabel,
    xUnit,
    yUnit,
    zoomSpan,
    useFrenchComma,
  ]);

  const chartOptionRef = useRef(chartOption);
  chartOptionRef.current = chartOption;

  // Mount & update Apache ECharts instance (re-mounts cleanly across inline/maximized portal)
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const chart = echarts.init(el, undefined, { renderer: 'canvas' });
    chartRef.current = chart;
    chart.setOption(chartOptionRef.current, { notMerge: true });

    chart.on('updateAxisPointer', (ev: unknown) => {
      const event = ev as { axesInfo?: Array<{ value?: number }> };
      const xVal = event?.axesInfo?.[0]?.value;
      const currentSeries = visibleSeriesRef.current;
      if (typeof xVal === 'number' && Number.isFinite(xVal) && currentSeries[0]?.points.length) {
        let best = currentSeries[0].points[0];
        let bestName = currentSeries[0].name;
        let minDx = Infinity;
        for (const s of currentSeries) {
          for (const pt of s.points) {
            if (pt.y === null || !Number.isFinite(pt.y)) continue;
            const dx = Math.abs(pt.x - xVal);
            if (dx < minDx) {
              minDx = dx;
              best = pt;
              bestName = s.name;
            }
          }
        }
        if (best && best.y !== null && Number.isFinite(best.y)) {
          setHoverInfo({ seriesName: bestName, x: best.x, y: best.y });
        }
      }
    });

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
    if (chartRef.current) {
      chartRef.current.setOption(chartOption, { notMerge: true });
    }
  }, [chartOption]);

  useEffect(() => {
    if (!captureRef) return;
    captureRef.current = () => {
      if (!chartRef.current || allPoints.length === 0) return null;
      return chartRef.current.getDataURL({
        type: 'png',
        pixelRatio: 2,
        backgroundColor: '#ffffff',
      });
    };
    return () => {
      captureRef.current = null;
    };
  }, [captureRef, allPoints.length]);

  const handleZoomIn = () => {
    setZoomSpan(([s, e]) => {
      const mid = (s + e) / 2;
      const half = Math.max(5, (e - s) * 0.35);
      return [Math.max(0, mid - half), Math.min(100, mid + half)];
    });
  };

  const handleZoomOut = () => {
    setZoomSpan(([s, e]) => {
      const mid = (s + e) / 2;
      const half = Math.min(50, (e - s) * 0.7);
      return [Math.max(0, mid - half), Math.min(100, mid + half)];
    });
  };

  const handleResetZoom = () => {
    setZoomSpan([0, 100]);
  };

  const handleExportCsv = () => {
    const header = [
      sanitizeCsvCell('Série'),
      sanitizeCsvCell(xUnit ? `${xLabel} (${xUnit})` : xLabel),
      sanitizeCsvCell(yUnit ? `${yLabel} (${yUnit})` : yLabel),
      sanitizeCsvCell('Incertitude Y'),
    ].join(';');
    const lines = visibleSeries.flatMap((s) =>
      s.points.map((pt) => [sanitizeCsvCell(s.name), pt.x, pt.y ?? '', pt.errY ?? ''].join(';'))
    );
    const blob = new Blob([`\uFEFF${header}\n${lines.join('\n')}`], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${exportFilePrefix}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportSvg = () => {
    const tmpDiv = document.createElement('div');
    const svgChart = echarts.init(tmpDiv, undefined, {
      renderer: 'svg',
      ssr: true,
      width: 780,
      height,
    });
    svgChart.setOption(chartOption);
    const svgStr = svgChart.renderToSVGString();
    svgChart.dispose();
    const blob = new Blob([svgStr], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${exportFilePrefix}.svg`;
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
    a.download = `${exportFilePrefix}.png`;
    a.click();
  };

  const isZoomed = zoomSpan[0] > 0 || zoomSpan[1] < 100;

  const chartCardContent = (
    <div
      onClick={isMaximized ? (e) => e.stopPropagation() : undefined}
      className={
        isMaximized
          ? 'w-full flex-1 min-h-0 flex flex-col bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-6 gap-3 shadow-2xl'
          : 'min-w-0 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3 sm:p-4 space-y-3 shadow-sm'
      }
    >
      {/* Header & Controls */}
      <div className="flex min-w-0 flex-col md:flex-row md:items-start md:justify-between gap-3 shrink-0">
        <div className="min-w-0">
          <h3 className="text-sm sm:text-base font-semibold leading-snug text-slate-900 dark:text-white break-words">
            {title}
          </h3>
          {subtitle && <p className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400 break-words">{subtitle}</p>}
        </div>

        <div className="no-print flex w-full min-w-0 flex-wrap items-center gap-1.5 text-xs md:w-auto md:justify-end">
          {allowLogScale && (
            <>
              <button
                type="button"
                disabled={!canLogX}
                onClick={() => setLogX((v) => !v)}
                className={`press min-h-[40px] px-2.5 py-1 rounded-lg border font-mono cursor-pointer disabled:opacity-40 ${
                  effectiveLogX
                    ? 'bg-sky-600 border-sky-600 text-white'
                    : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                }`}
                title={canLogX ? 'Basculer l’axe X en échelle logarithmique' : 'Log X impossible (valeurs ≤ 0)'}
              >
                Log X
              </button>
              <button
                type="button"
                disabled={!canLogY}
                onClick={() => setLogY((v) => !v)}
                className={`press min-h-[40px] px-2.5 py-1 rounded-lg border font-mono cursor-pointer disabled:opacity-40 ${
                  effectiveLogY
                    ? 'bg-sky-600 border-sky-600 text-white'
                    : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                }`}
                title={canLogY ? 'Basculer l’axe Y en échelle logarithmique' : 'Log Y impossible (valeurs ≤ 0)'}
              >
                Log Y
              </button>
            </>
          )}

          {allowRegression && (
            <button
              type="button"
              onClick={() => setShowFit((v) => !v)}
              className={`press min-h-[40px] px-2.5 py-1 rounded-lg border cursor-pointer ${
                showFit
                  ? 'bg-amber-600 border-amber-600 text-white'
                  : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
              }`}
            >
              Régression {showFit ? `deg ${fitDegree}` : ''}
            </button>
          )}

          {showFit && (
            <button
              type="button"
              onClick={() => setFitDegree((d) => (d === 1 ? 2 : 1))}
              className="press min-h-[40px] px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 font-mono cursor-pointer"
            >
              Deg {fitDegree === 1 ? '1→2' : '2→1'}
            </button>
          )}

          <button
            type="button"
            onClick={() => setAutoScaleY((v) => !v)}
            className={`press min-h-[40px] px-2.5 py-1 rounded-lg border font-mono cursor-pointer ${
              autoScaleY
                ? 'bg-slate-800 border-slate-800 text-white dark:bg-slate-200 dark:border-slate-200 dark:text-slate-900'
                : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
            }`}
            title="Auto-adaptation de l'échelle verticale Y"
          >
            Auto Y
          </button>

          <button
            type="button"
            onClick={() => setPrecision((p) => (p === 2 ? 3 : p === 3 ? 4 : 2))}
            className="press min-h-[40px] px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 font-mono cursor-pointer"
            title="Changer la précision décimale des axes et du curseur"
          >
            .{precision}d
          </button>

          <button
            type="button"
            onClick={handleZoomIn}
            title="Zoom avant"
            aria-label="Zoom avant"
            className="press min-w-[40px] min-h-[40px] inline-flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <ZoomIn className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={handleZoomOut}
            title="Zoom arrière"
            aria-label="Zoom arrière"
            className="press min-w-[40px] min-h-[40px] inline-flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <ZoomOut className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={handleResetZoom}
            disabled={!isZoomed}
            title="Réinitialiser le zoom"
            aria-label="Réinitialiser le zoom"
            className="press min-w-[40px] min-h-[40px] inline-flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={handleExportCsv}
            disabled={allPoints.length === 0}
            className="press min-h-[40px] inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>CSV</span>
          </button>
          <button
            type="button"
            onClick={handleExportSvg}
            disabled={allPoints.length === 0}
            className="press min-h-[40px] inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 cursor-pointer"
          >
            <span>SVG</span>
          </button>
          <button
            type="button"
            onClick={handleExportPng}
            disabled={allPoints.length === 0}
            className="press min-h-[40px] inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 cursor-pointer"
          >
            <ImageIcon className="w-3.5 h-3.5" />
            <span>PNG</span>
          </button>

          <button
            type="button"
            onClick={() => setIsMaximized((v) => !v)}
            title={isMaximized ? 'Réduire le graphique' : 'Agrandir le graphique en plein écran'}
            aria-label={isMaximized ? 'Réduire le graphique' : 'Agrandir le graphique'}
            className={`press min-h-[44px] min-w-[44px] inline-flex items-center justify-center gap-1.5 px-2.5 rounded-lg border cursor-pointer ${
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

      {/* Interactive Cursor & Regression Status Strip */}
      <div className="shrink-0 flex min-w-0 flex-wrap items-center justify-between gap-2 text-xs font-mono text-slate-600 dark:text-slate-400 bg-slate-50 dark:bg-slate-950 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-800">
        <div>
          {hoverInfo ? (
            <span className="inline-flex flex-wrap items-center gap-x-3 gap-y-0.5 text-slate-900 dark:text-slate-100 font-semibold">
              <span>{hoverInfo.seriesName}</span>
              <span>X = {fmtTick(hoverInfo.x)} {xUnit || ''}</span>
              <span>Y = {fmtTick(hoverInfo.y)} {yUnit || ''}</span>
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5">
              <Move className="w-3 h-3" />
              <span>Apache ECharts — Survolez pour lire les coordonnées, molette ou curseur bas pour zoomer</span>
            </span>
          )}
        </div>
        {fitResult && (
          <div className="flex items-center gap-2 text-amber-700 dark:text-amber-400 overflow-x-auto">
            <span>Ajustement :</span>
            <MathFormula latex={fitResult.equationLatex} />
            <span className="pl-2 border-l border-amber-500/30">R² = {fitResult.r2.toFixed(4)}</span>
          </div>
        )}
      </div>

      {(error || loading) && (
        <div className="shrink-0 flex flex-wrap items-center justify-between gap-2 text-xs px-3 py-1.5 rounded border border-amber-300/70 dark:border-amber-700/70 bg-amber-50/80 dark:bg-amber-950/40 text-amber-800 dark:text-amber-200">
          <span>{error || 'Calcul scientifique en cours…'}</span>
          {error && onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="px-2 py-0.5 rounded border border-amber-400 dark:border-amber-600 font-semibold hover:bg-amber-100 dark:hover:bg-amber-900/50 cursor-pointer"
            >
              Réessayer
            </button>
          )}
        </div>
      )}

      {/* Apache ECharts Canvas Container */}
      <div
        className={`relative min-w-0 w-full rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950 overflow-hidden ${
          isMaximized ? 'flex-1 min-h-[260px]' : ''
        }`}
      >
        <div
          ref={containerRef}
          className={isMaximized ? 'absolute inset-0' : 'w-full'}
          style={isMaximized ? undefined : { width: '100%', height }}
        />
        {allPoints.length === 0 && (
          <div className="absolute inset-0 flex items-center justify-center bg-slate-50/90 dark:bg-slate-950/90 text-xs text-slate-500 dark:text-slate-400">
            {loading ? 'Calcul des courbes en cours…' : 'Aucune donnée valide à tracer.'}
          </div>
        )}
      </div>

      {/* Toggleable Legend */}
      {series.length > 0 && (
        <div className="shrink-0 flex flex-wrap items-center gap-2 text-xs">
          {series.map((s) => {
            const hidden = hiddenIds.includes(s.id);
            return (
              <button
                key={s.id}
                type="button"
                onClick={() =>
                  setHiddenIds((prev) =>
                    prev.includes(s.id) ? prev.filter((id) => id !== s.id) : [...prev, s.id]
                  )
                }
                className={`press min-h-[36px] inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border transition-opacity cursor-pointer ${
                  hidden
                    ? 'opacity-45 border-slate-200 dark:border-slate-800'
                    : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950'
                }`}
              >
                <span
                  className="w-3 h-1.5 rounded-sm shrink-0"
                  style={{ backgroundColor: s.color }}
                />
                <span className="text-slate-700 dark:text-slate-300">{s.name}</span>
              </button>
            );
          })}
        </div>
      )}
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
            Graphique « {title} » affiché en plein écran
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
            aria-label={`Graphique agrandi : ${title}`}
            onClick={() => setIsMaximized(false)}
            className="no-print fixed inset-0 z-[70] flex flex-col bg-slate-950/75 p-2 sm:p-5"
          >
            {chartCardContent}
          </div>,
          document.body
        )}
      </>
    );
  }

  return chartCardContent;
}
