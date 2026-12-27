import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Beaker,
  FileSpreadsheet,
  HelpCircle,
  Plus,
  Trash2,
} from 'lucide-react';
import { PumpCurvePoint, PumpStudyRecord } from '../../core/models';
import {
  analyzePumpStudy,
  combinePumpsParallel,
  combinePumpsSeries,
  computeAffinityTransform,
  computeNetworkHeadMeters,
  PumpAnalysisOutput,
} from '../../physics/calculations/pumps';
import { simulateCentrifugalLive } from '../../physics/machines/pumps';
import { computePumpEfficiencyHillSurface } from '../../physics/fluids/customFluid';
import { formatScientific } from '../../physics/units/units';
import { FluidLabSettings } from '../../services/storage/localStore';
import { MathText } from '../../components/scientific/MathFormula';
import type {
  MachineViewerHandle,
  PumpFamilyType,
} from '../../components/scientific/three/LazyThreeViewers';
import type { Pump3DMode } from '../../components/scientific/three/Pump3DViewer';
import { createBlankPumpStudy, createReferenceExamplePumpStudy } from './pumpPresets';
import { PumpSetupPanel } from './PumpSetupPanel';
import { PumpOperatingTab } from './PumpOperatingTab';
import { PumpAffinityData, PumpAffinityTab } from './PumpAffinityTab';
import { PumpCombineData, PumpCombineTab } from './PumpCombineTab';
import { PumpNpshTab } from './PumpNpshTab';
import { PumpFamiliesTab } from './PumpFamiliesTab';

export { createBlankPumpStudy, createReferenceExamplePumpStudy };

interface PumpAnalysisViewProps {
  studies: PumpStudyRecord[];
  activeStudyId: string | null;
  onSelectStudyId: (id: string) => void;
  onSaveStudy: (study: PumpStudyRecord) => void;
  onDeleteStudy: (id: string) => void;
  settings: FluidLabSettings;
  onOpenHelp: () => void;
  requestedPumpType?: 'centrifugal' | PumpFamilyType | null;
  onClearRequestedPumpType?: () => void;
  onSendToReport: (
    study: PumpStudyRecord,
    captures?: { assembled?: string | null; exploded?: string | null },
    analysis?: PumpAnalysisOutput | null
  ) => void;
}

export function PumpAnalysisView({
  studies,
  activeStudyId,
  onSelectStudyId,
  onSaveStudy,
  onDeleteStudy,
  settings,
  onOpenHelp,
  requestedPumpType,
  onClearRequestedPumpType,
  onSendToReport,
}: PumpAnalysisViewProps) {
  const pumpViewerRef = useRef<MachineViewerHandle | null>(null);
  const [subTab, setSubTab] = useState<'operating' | 'affinity' | 'combine' | 'npsh' | 'families'>('operating');
  const [requestedFamily, setRequestedFamily] = useState<PumpFamilyType | null>(null);
  const [pump3dMode, setPump3dMode] = useState<Pump3DMode>('cutaway');
  const [combine3dMode, setCombine3dMode] = useState<'series' | 'parallel'>('parallel');

  useEffect(() => {
    if (!requestedPumpType) return;
    if (requestedPumpType === 'centrifugal') {
      setSubTab('operating');
      onClearRequestedPumpType?.();
    } else {
      setRequestedFamily(requestedPumpType);
      setSubTab('families');
      onClearRequestedPumpType?.();
    }
  }, [requestedPumpType, onClearRequestedPumpType]);

  const [targetSpeedRpm, setTargetSpeedRpm] = useState(1750);
  const [targetDiameterMm, setTargetDiameterMm] = useState(250);
  const [trimModel, setTrimModel] = useState<'constant_width_trim' | 'full_geometric_3d'>('constant_width_trim');
  const [secondPumpId, setSecondPumpId] = useState<string>(studies[0]?.id || '');

  const study = useMemo(
    () => studies.find((s) => s.id === activeStudyId) || studies[0] || null,
    [studies, activeStudyId]
  );

  const fmt = (val: number | null, d: number = settings.decimals) =>
    val === null || !Number.isFinite(val)
      ? 'Non fourni'
      : formatScientific(val, d, settings.useFrenchComma);

  const centrifugalSim = useMemo(() => {
    if (!study) return null;
    return simulateCentrifugalLive(study, settings.gravity);
  }, [study, settings.gravity]);

  const analysis = centrifugalSim?.effective ?? null;

  const efficiencyHillGrid = useMemo(() => {
    if (!study || !analysis) return null;
    const qMax =
      analysis.points.length > 0
        ? Math.max(...analysis.points.map((p) => p.qUser))
        : 0;
    return computePumpEfficiencyHillSurface(
      analysis.fitEta,
      centrifugalSim?.effectiveSpeedRpm || study.ratedSpeedRpm || 1450,
      qMax
    );
  }, [study, analysis, centrifugalSim]);

  const affinityData = useMemo<PumpAffinityData | null>(() => {
    if (!study || !analysis) return null;
    const res = computeAffinityTransform(
      study,
      targetSpeedRpm,
      targetDiameterMm,
      trimModel === 'full_geometric_3d' ? 'full_similarity' : 'constant_width_trim',
      settings.gravity
    );
    const allQs = [
      ...analysis.points.map((p) => p.qUser),
      ...res.transformedPoints.map((p) => p.q),
    ].filter((q) => Number.isFinite(q) && q >= 0);
    const qMin = allQs.length > 0 ? Math.min(...allQs) : 0;
    const qMax = allQs.length > 0 ? Math.max(...allQs) : 0;
    const nPts = 31;
    const networkPoints: Array<{ x: number; y: number }> = [];
    if (qMax > qMin) {
      for (let i = 0; i < nPts; i++) {
        const q = qMin + ((qMax - qMin) * i) / (nPts - 1);
        const hNet = computeNetworkHeadMeters(
          q,
          study.qUnit,
          study.network,
          study.fluidDensityKgM3,
          study.fluidViscosityPaS,
          settings.gravity
        );
        if (hNet !== null && Number.isFinite(hNet)) {
          networkPoints.push({ x: q, y: hNet });
        }
      }
    }
    return { ...res, networkPoints };
  }, [study, analysis, targetSpeedRpm, targetDiameterMm, trimModel, settings.gravity]);

  const secondStudy = useMemo(
    () => studies.find((s) => s.id === secondPumpId) || study,
    [studies, secondPumpId, study]
  );

  const combineData = useMemo<PumpCombineData | null>(() => {
    if (!study || !secondStudy) return null;
    const pumpA = analyzePumpStudy(study, settings.gravity);
    const pumpB = analyzePumpStudy(secondStudy, settings.gravity);
    const series = combinePumpsSeries(study, secondStudy, settings.gravity);
    const parallel = combinePumpsParallel(study, secondStudy, settings.gravity);
    const allQs = [
      ...pumpA.sampledPumpCurve.map((p) => p.q),
      ...pumpB.sampledPumpCurve.map((p) => p.q),
      ...series.points.map((p) => p.q),
      ...parallel.points.map((p) => p.q),
    ].filter((q) => Number.isFinite(q) && q >= 0);
    const qMin = allQs.length > 0 ? Math.min(...allQs) : 0;
    const qMax = allQs.length > 0 ? Math.max(...allQs) : 0;
    const nPts = 31;
    const networkPoints: Array<{ x: number; y: number }> = [];
    if (qMax > qMin) {
      for (let i = 0; i < nPts; i++) {
        const q = qMin + ((qMax - qMin) * i) / (nPts - 1);
        const hNet = computeNetworkHeadMeters(
          q,
          study.qUnit,
          study.network,
          study.fluidDensityKgM3,
          study.fluidViscosityPaS,
          settings.gravity
        );
        if (hNet !== null && Number.isFinite(hNet)) {
          networkPoints.push({ x: q, y: hNet });
        }
      }
    }
    return { pumpA, pumpB, series, parallel, networkPoints };
  }, [study, secondStudy, settings.gravity]);

  const updatePoint = (ptId: string, field: keyof PumpCurvePoint, raw: string) => {
    if (!study) return;
    const trimmed = raw.trim();
    const num = trimmed === '' ? null : Number(trimmed.replace(',', '.'));
    const nextVal = num !== null && Number.isFinite(num) ? num : null;
    const updatedPoints = study.points.map((p) =>
      p.id === ptId ? { ...p, [field]: nextVal } : p
    );
    onSaveStudy({ ...study, points: updatedPoints, updatedAt: new Date().toISOString() });
  };

  const handleAddPoint = () => {
    if (!study) return;
    const nextPts: PumpCurvePoint[] = [
      ...study.points,
      {
        id: `pt_${Date.now()}`,
        q: null,
        h: null,
        pAbs: null,
        etaPercent: null,
        npshr: null,
        provenance: 'manual_entry',
      },
    ];
    onSaveStudy({ ...study, points: nextPts, updatedAt: new Date().toISOString() });
  };

  return (
    <div className="space-y-6">
      {/* Editorial Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <h1 className="text-[28px] sm:text-[32px] font-bold tracking-tight text-[var(--label)]">
            Machines hydrauliques et Pompes
          </h1>
          <p className="text-[15px] text-[var(--label-2)] mt-1">
            <MathText text={"Courbes $H(Q)$, $P(Q)$, $\\eta(Q)$ et $\\mathrm{NPSH}_r(Q)$, intersection réseau (Darcy–Weisbach), affinité $N/D$, série/parallèle et cavitation."} />
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => {
              const created = createBlankPumpStudy();
              onSaveStudy(created);
              onSelectStudyId(created.id);
            }}
            className="press inline-flex items-center gap-1.5 min-h-[44px] px-3.5 text-[14px] font-semibold rounded-xl bg-[var(--tint)] text-white dark:text-slate-950 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Nouvelle pompe</span>
          </button>
          <button
            type="button"
            onClick={() => {
              const ex = createReferenceExamplePumpStudy();
              onSaveStudy(ex);
              onSelectStudyId(ex.id);
              setTargetSpeedRpm(1750);
              setTargetDiameterMm(250);
            }}
            className="press inline-flex items-center gap-1.5 min-h-[44px] px-3.5 text-[14px] font-medium rounded-xl border border-[var(--separator)] bg-[var(--surface)] text-[var(--label)] cursor-pointer"
          >
            <Beaker className="w-4 h-4 text-[var(--tint)]" />
            <span>Exemple pompe</span>
          </button>
          {study && (
            <>
              <button
                type="button"
                onClick={() => {
                  const assembled = pumpViewerRef.current?.captureSnapshot({
                    explodeFactor: 0,
                    includeHotspots: false,
                  });
                  const exploded = pumpViewerRef.current?.captureSnapshot({
                    explodeFactor: 0.85,
                    includeHotspots: true,
                  });
                  onSendToReport(study, { assembled, exploded }, analysis);
                }}
                className="press inline-flex items-center gap-1.5 min-h-[44px] px-3.5 text-[14px] font-medium rounded-xl border border-[var(--separator)] bg-[var(--surface)] text-[var(--label)] cursor-pointer"
              >
                <FileSpreadsheet className="w-4 h-4 text-[var(--tint)]" />
                <span>Rapport PDF</span>
              </button>
              <button
                type="button"
                onClick={onOpenHelp}
                className="press inline-flex items-center gap-1.5 min-h-[44px] px-3.5 text-[14px] font-medium rounded-xl border border-[var(--separator)] bg-[var(--surface)] text-[var(--tint)] cursor-pointer"
              >
                <HelpCircle className="w-4 h-4" />
                <span>Tutoriel pompes</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* Study Switcher Bar */}
      {studies.length > 0 && (
        <div className="flex items-center gap-2 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible">
          {studies.map((s) => {
            const isActive = study?.id === s.id;
            return (
              <div
                key={s.id}
                className={`inline-flex items-center rounded-xl border shrink-0 overflow-hidden ${
                  isActive
                    ? 'bg-[var(--surface)] border-[var(--tint)]'
                    : 'bg-[var(--surface)] border-[var(--separator)]'
                }`}
              >
                <button
                  type="button"
                  onClick={() => {
                    onSelectStudyId(s.id);
                    setTargetSpeedRpm(s.ratedSpeedRpm || 1450);
                    setTargetDiameterMm(s.impellerDiameterMm || 220);
                  }}
                  className={`press min-h-[44px] pl-3.5 pr-2 text-[14px] font-medium cursor-pointer ${
                    isActive ? 'text-[var(--tint)]' : 'text-[var(--label)]'
                  }`}
                >
                  {s.name}
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteStudy(s.id)}
                  aria-label={`Supprimer ${s.name}`}
                  className="press min-w-[44px] min-h-[44px] inline-flex items-center justify-center text-[var(--label-2)] hover:text-[var(--warn)] border-l border-[var(--separator)] cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            );
          })}
        </div>
      )}

      {!study ? (
        <div className="bg-[var(--surface)] border border-[var(--separator)] rounded-[14px] p-10 text-center space-y-2">
          <p className="text-[17px] font-medium text-[var(--label)]">
            Aucune étude de pompe active
          </p>
          <p className="text-[15px] text-[var(--label-2)] max-w-xl mx-auto">
            <MathText text={"Créez une nouvelle pompe pour saisir vos points constructeur ($Q$, $H$, $P$, $\\eta$, $\\mathrm{NPSH}_r$), importez un fichier CSV/XLSX depuis l’onglet Données ou chargez l’exemple type."} />
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          <PumpSetupPanel
            study={study}
            analysis={analysis}
            onSaveStudy={onSaveStudy}
            onUpdatePoint={updatePoint}
            onAddPoint={handleAddPoint}
          />

          {/* Missing Data & Physical Warnings */}
          {analysis && (analysis.missingData.length > 0 || analysis.warnings.length > 0) && (
            <div className="space-y-2">
              {analysis.missingData.map((msg, i) => (
                <div
                  key={`miss-${i}`}
                  className="flex min-w-0 items-start gap-2.5 px-4 py-3 rounded-[14px] border border-sky-200/80 dark:border-sky-800/50 bg-sky-50/60 dark:bg-sky-950/15 text-[14px] leading-relaxed text-[var(--label)]"
                >
                  <AlertTriangle className="w-4 h-4 text-sky-600 dark:text-sky-400 shrink-0 mt-0.5" />
                  <span>
                    <strong>Donnée absente / incomplète :</strong> {msg}
                  </span>
                </div>
              ))}
              {analysis.warnings.map((w, i) => (
                <div
                  key={`warn-${i}`}
                  className="flex min-w-0 items-start gap-2.5 px-4 py-3 rounded-[14px] border border-amber-300/70 dark:border-amber-700/50 bg-amber-50/70 dark:bg-amber-950/20 text-[14px] leading-relaxed text-amber-900 dark:text-amber-100"
                >
                  <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                  <span>{w}</span>
                </div>
              ))}
            </div>
          )}

          {/* Analysis Mode Segmented Strip */}
          <nav
            aria-label="Analyses de la pompe"
            className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible"
          >
            {[
              { id: 'operating' as const, label: '1. Point de fonctionnement' },
              { id: 'affinity' as const, label: '2. Lois d’affinité ($N, D$)' },
              { id: 'combine' as const, label: '3. Série & Parallèle' },
              { id: 'npsh' as const, label: '4. $\\mathrm{NPSH}_a$ & Cavitation' },
              { id: 'families' as const, label: '5. Engrenages, Piston & Axiale' },
            ].map((t) => {
              const isActive = subTab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setSubTab(t.id)}
                  className={`press min-h-[44px] px-4 rounded-xl border text-[14px] font-medium whitespace-nowrap shrink-0 cursor-pointer ${
                    isActive
                      ? 'bg-[var(--surface)] border-[var(--tint)] text-[var(--tint)]'
                      : 'bg-[var(--surface)] border-[var(--separator)] text-[var(--label-2)]'
                  }`}
                >
                  <MathText text={t.label} />
                </button>
              );
            })}
          </nav>

          {subTab === 'operating' && centrifugalSim && (
            <PumpOperatingTab
              study={study}
              simulation={centrifugalSim}
              efficiencyHillGrid={efficiencyHillGrid}
              secondPumpName={secondStudy?.name}
              pump3dMode={pump3dMode}
              onChangePump3dMode={setPump3dMode}
              combine3dMode={combine3dMode}
              onChangeCombine3dMode={setCombine3dMode}
              settings={settings}
              fmt={fmt}
              onSaveStudy={onSaveStudy}
              pump3dViewerRef={pumpViewerRef}
            />
          )}

          {subTab === 'affinity' && analysis && (
            <PumpAffinityTab
              study={study}
              analysis={centrifugalSim?.baseline ?? analysis}
              affinity={affinityData}
              targetSpeedRpm={targetSpeedRpm}
              onChangeTargetSpeedRpm={setTargetSpeedRpm}
              targetDiameterMm={targetDiameterMm}
              onChangeTargetDiameterMm={setTargetDiameterMm}
              trimModel={trimModel}
              onChangeTrimModel={setTrimModel}
              settings={settings}
            />
          )}

          {subTab === 'combine' && analysis && (
            <PumpCombineTab
              studies={studies}
              study={study}
              analysis={analysis}
              secondStudy={secondStudy}
              combinedResults={combineData}
              onChangeSecondPumpId={setSecondPumpId}
              combine3dMode={combine3dMode}
              onChangeCombine3dMode={setCombine3dMode}
              settings={settings}
            />
          )}

          {subTab === 'npsh' && analysis && (
            <PumpNpshTab
              study={study}
              analysis={analysis}
              settings={settings}
              fmt={fmt}
              onSaveStudy={onSaveStudy}
            />
          )}

          {subTab === 'families' && (
            <PumpFamiliesTab
              settings={settings}
              requestedFamily={requestedFamily}
              onClearRequestedFamily={() => setRequestedFamily(null)}
            />
          )}
        </div>
      )}
    </div>
  );
}
