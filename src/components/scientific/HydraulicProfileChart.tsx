import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Download, Image as ImageIcon, Maximize2, Minimize2 } from 'lucide-react';
import { HydraulicProfilePoint } from '../../physics/fluids/customFluid';
import { sanitizeCsvCell } from '../../services/data/tabularImport';
import { echarts, FluidEChartsOption } from './echartsSetup';
import { escapeChartHtml } from './ScientificChart';

interface HydraulicProfileChartProps {
  title?: string;
  subtitle?: string;
  points: HydraulicProfilePoint[];
  useFrenchComma?: boolean;
  height?: number;
  loading?: boolean;
  error?: string | null;
  onRetry?: () => void;
}

export function HydraulicProfileChart({
  title = 'Profil hydraulique axial — Ligne piézométrique (LP) & Ligne de charge totale (LCT)',
  subtitle = 'Évolution de H = p/(ρg) + v²/(2g) + z et de LP = p/(ρg) + z le long de l’abscisse x',
  points,
  useFrenchComma = true,
  height = 310,
  loading = false,
  error = null,
  onRetry,
}: HydraulicProfileChartProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const chartRef = useRef<echarts.ECharts | null>(null);
  const [isMaximized, setIsMaximized] = useState(false);
  const [showPressureKpa, setShowPressureKpa] = useState(false);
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

  const fmt = (val: number, d = 2) => {
    if (!Number.isFinite(val)) return '—';
    const s = val.toFixed(d);
    return useFrenchComma ? s.replace('.', ',') : s;
  };

  const option = useMemo<FluidEChartsOption>(() => {
    const textColor = isDark ? '#cbd5e1' : '#334155';
    const axisColor = isDark ? '#475569' : '#94a3b8';
    const splitColor = isDark ? 'rgba(51,65,85,0.45)' : 'rgba(148,163,184,0.35)';

    if (showPressureKpa) {
      return {
        animation: false,
        backgroundColor: 'transparent',
        grid: { left: 62, right: 24, top: 32, bottom: 58 },
        toolbox: {
          right: 6,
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
          trigger: 'axis',
          axisPointer: { type: 'cross' },
          backgroundColor: isDark ? 'rgba(15,23,42,0.95)' : 'rgba(255,255,255,0.96)',
          borderColor: axisColor,
          textStyle: { color: textColor, fontSize: 11 },
          formatter: (raw: unknown) => {
            const list = Array.isArray(raw) ? raw : [raw];
            const first = list[0] as { dataIndex?: number };
            const pt = points[first?.dataIndex ?? 0];
            if (!pt) return '';
            return `<div>
              <div style="font-weight:600;margin-bottom:3px;">x = ${escapeChartHtml(fmt(pt.xM, 2))} m</div>
              <div>Pression statique p : <strong>${escapeChartHtml(fmt(pt.pressureKpa, 2))} kPa</strong></div>
              <div>Vitesse locale v : <strong>${escapeChartHtml(fmt(pt.velocityMs, 2))} m/s</strong></div>
              <div>Diamètre local D : <strong>${escapeChartHtml(fmt(pt.localDiameterM * 1000, 1))} mm</strong></div>
            </div>`;
          },
        },
        xAxis: {
          type: 'value',
          name: 'Abscisse axiale x (m)',
          nameLocation: 'middle',
          nameGap: 26,
          nameTextStyle: { color: textColor, fontSize: 11, fontWeight: 600 },
          axisLine: { lineStyle: { color: axisColor } },
          axisLabel: { color: textColor, fontSize: 10, formatter: (v: number) => fmt(v, 1) },
          splitLine: { lineStyle: { color: splitColor } },
        },
        yAxis: {
          type: 'value',
          name: 'Pression statique p (kPa)',
          nameLocation: 'middle',
          nameGap: 44,
          nameTextStyle: { color: textColor, fontSize: 11, fontWeight: 600 },
          axisLine: { lineStyle: { color: axisColor } },
          axisLabel: { color: textColor, fontSize: 10, formatter: (v: number) => fmt(v, 1) },
          splitLine: { lineStyle: { color: splitColor } },
        },
        dataZoom: [
          { type: 'inside', xAxisIndex: 0 },
          { type: 'inside', yAxisIndex: 0 },
          { type: 'slider', xAxisIndex: 0, height: 15, bottom: 4 },
        ],
        series: [
          {
            id: 'p_kpa_profile',
            name: 'Pression statique p(x)',
            type: 'line',
            data: points.map((p) => [p.xM, p.pressureKpa]),
            connectNulls: false,
            showSymbol: false,
            smooth: true,
            lineStyle: { color: '#0284c7', width: 2.6 },
            areaStyle: { color: 'rgba(2, 132, 199, 0.14)' },
          },
        ],
      };
    }

    return {
      animation: false,
      backgroundColor: 'transparent',
      grid: { left: 62, right: 24, top: 32, bottom: 58 },
      toolbox: {
        right: 6,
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
        trigger: 'axis',
        axisPointer: { type: 'cross' },
        backgroundColor: isDark ? 'rgba(15,23,42,0.95)' : 'rgba(255,255,255,0.96)',
        borderColor: axisColor,
        textStyle: { color: textColor, fontSize: 11 },
        formatter: (raw: unknown) => {
          const list = Array.isArray(raw) ? raw : [raw];
          const first = list[0] as { dataIndex?: number };
          const pt = points[first?.dataIndex ?? 0];
          if (!pt) return '';
          return `<div>
            <div style="font-weight:600;margin-bottom:3px;">x = ${escapeChartHtml(fmt(pt.xM, 2))} m</div>
            <div>Charge totale (LCT) H : <strong>${escapeChartHtml(fmt(pt.totalEnergyHeadM, 3))} m</strong></div>
            <div>Ligne piézométrique (LP) : <strong>${escapeChartHtml(fmt(pt.piezometricHeadM, 3))} m</strong></div>
            <div>Pression p : <strong>${escapeChartHtml(fmt(pt.pressureKpa, 2))} kPa</strong> | v = <strong>${escapeChartHtml(fmt(pt.velocityMs, 2))} m/s</strong></div>
          </div>`;
        },
      },
      xAxis: {
        type: 'value',
        name: 'Abscisse axiale x (m)',
        nameLocation: 'middle',
        nameGap: 26,
        nameTextStyle: { color: textColor, fontSize: 11, fontWeight: 600 },
        axisLine: { lineStyle: { color: axisColor } },
        axisLabel: { color: textColor, fontSize: 10, formatter: (v: number) => fmt(v, 1) },
        splitLine: { lineStyle: { color: splitColor } },
      },
      yAxis: {
        type: 'value',
        name: 'Hauteur hydraulique (mCE)',
        nameLocation: 'middle',
        nameGap: 44,
        nameTextStyle: { color: textColor, fontSize: 11, fontWeight: 600 },
        axisLine: { lineStyle: { color: axisColor } },
        axisLabel: { color: textColor, fontSize: 10, formatter: (v: number) => fmt(v, 1) },
        splitLine: { lineStyle: { color: splitColor } },
      },
      dataZoom: [
        { type: 'inside', xAxisIndex: 0 },
        { type: 'inside', yAxisIndex: 0 },
        { type: 'slider', xAxisIndex: 0, height: 15, bottom: 4 },
      ],
      series: [
        {
          id: 'lct_energy_line',
          name: 'Ligne d’énergie LCT (H)',
          type: 'line',
          data: points.map((p) => [p.xM, p.totalEnergyHeadM]),
          connectNulls: false,
          showSymbol: false,
          lineStyle: { color: '#dc2626', width: 2.2, type: 'dashed' },
          itemStyle: { color: '#dc2626' },
        },
        {
          id: 'lp_piezometric_line',
          name: 'Ligne piézométrique LP (p/ρg + z)',
          type: 'line',
          data: points.map((p) => [p.xM, p.piezometricHeadM]),
          connectNulls: false,
          showSymbol: false,
          smooth: true,
          lineStyle: { color: '#0284c7', width: 2.6 },
          itemStyle: { color: '#0284c7' },
          areaStyle: { color: 'rgba(2, 132, 199, 0.12)' },
        },
      ],
    };
  }, [points, showPressureKpa, isDark, useFrenchComma]);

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

  const handleExportCsv = () => {
    const header = ['x (m)', 'D_local (mm)', 'v (m/s)', 'LP (mCE)', 'LCT (mCE)', 'p (kPa)']
      .map(sanitizeCsvCell)
      .join(';');
    const rows = points.map((p) =>
      [
        p.xM.toFixed(3),
        (p.localDiameterM * 1000).toFixed(2),
        p.velocityMs.toFixed(4),
        p.piezometricHeadM.toFixed(4),
        p.totalEnergyHeadM.toFixed(4),
        p.pressureKpa.toFixed(3),
      ].join(';')
    );
    const blob = new Blob([`\uFEFF${header}\n${rows.join('\n')}`], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'profil_hydraulique_fluidlab.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportSvg = () => {
    const tmpDiv = document.createElement('div');
    const svgChart = echarts.init(tmpDiv, undefined, {
      renderer: 'svg',
      ssr: true,
      width: 820,
      height,
    });
    svgChart.setOption(option);
    const svgStr = svgChart.renderToSVGString();
    svgChart.dispose();
    const blob = new Blob([svgStr], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'profil_hydraulique_fluidlab.svg';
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
    a.download = 'profil_hydraulique_fluidlab.png';
    a.click();
  };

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
            {title}
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">{subtitle}</p>
        </div>

        <div className="no-print flex flex-wrap items-center gap-1.5 text-[11px] shrink-0">
          <button
            type="button"
            onClick={() => setShowPressureKpa((v) => !v)}
            className={`press min-h-[40px] px-2.5 py-1 rounded-lg border font-medium cursor-pointer ${
              showPressureKpa
                ? 'bg-sky-600 border-sky-600 text-white'
                : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
            }`}
          >
            {showPressureKpa ? 'Pression p (kPa)' : 'LP & LCT (mCE)'}
          </button>
          <button
            type="button"
            onClick={handleExportCsv}
            className="press min-h-[40px] inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>CSV</span>
          </button>
          <button
            type="button"
            onClick={handleExportSvg}
            className="press min-h-[40px] inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <span>SVG</span>
          </button>
          <button
            type="button"
            onClick={handleExportPng}
            className="press min-h-[40px] inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <ImageIcon className="w-3.5 h-3.5" />
            <span>PNG</span>
          </button>
          <button
            type="button"
            onClick={() => setIsMaximized((v) => !v)}
            aria-label={isMaximized ? 'Réduire le profil hydraulique' : 'Agrandir le profil hydraulique'}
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

      {(error || loading) && (
        <div className="shrink-0 flex flex-wrap items-center justify-between gap-2 text-[11px] px-3 py-1.5 rounded border border-amber-300/70 dark:border-amber-700/70 bg-amber-50/80 dark:bg-amber-950/40 text-amber-800 dark:text-amber-200">
          <span>{error || 'Calcul du profil hydraulique via le moteur Python…'}</span>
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

      <div className={isMaximized ? 'relative flex-1 min-h-[260px]' : ''}>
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
            Profil hydraulique affiché en plein écran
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
            aria-label="Profil hydraulique agrandi"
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
