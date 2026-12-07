import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Beaker,
  CheckCircle2,
  FileSpreadsheet,
  HelpCircle,
  Plus,
  Thermometer,
  Trash2,
} from 'lucide-react';
import {
  PROVENANCE_LABELS,
  PumpCurvePoint,
  PumpStudyRecord,
} from '../../core/models';
import {
  analyzePumpStudy,
  combinePumpsParallel,
  combinePumpsSeries,
  computeAffinityTransform,
  computeNetworkHeadM,
} from '../../physics/calculations/pumps';
import { FLUID_PRESETS } from '../../physics/fluids/fluids';
import {
  computePumpEfficiencyHillSurface,
  coupleViscosityAndDensity,
} from '../../physics/fluids/customFluid';
import { formatScientific } from '../../physics/units/units';
import { FluidLabSettings } from '../../services/storage/localStore';
import { ScientificChart } from '../../components/scientific/ScientificChart';
import { MathFormula, MathText } from '../../components/scientific/MathFormula';
import { FluidTemperaturePicker } from '../../components/scientific/FluidTemperaturePicker';
import { Pump3DMode, Pump3DViewer } from '../../components/scientific/three/Pump3DViewer';
import { EfficiencyHill3DChart } from '../../components/scientific/three/EfficiencyHill3DChart';

interface PumpAnalysisViewProps {
  studies: PumpStudyRecord[];
  activeStudyId: string | null;
  onSelectStudyId: (id: string) => void;
  onSaveStudy: (study: PumpStudyRecord) => void;
  onDeleteStudy: (id: string) => void;
  settings: FluidLabSettings;
  onOpenHelp: () => void;
  onSendToReport: (study: PumpStudyRecord) => void;
}

export function createBlankPumpStudy(): PumpStudyRecord {
  return {
    id: `pump_${Date.now()}`,
    name: 'Nouvelle pompe (saisie manuelle)',
    manufacturer: '',
    modelRef: '',
    provenance: 'manual_entry',
    sourceNote: 'Données constructeur ou d’essai à saisir par l’utilisateur',
    qUnit: 'm3/h',
    hUnit: 'm',
    pUnit: 'kW',
    ratedSpeedRpm: 1450,
    impellerDiameterMm: 220,
    fluidName: 'Eau pure (20 °C)',
    fluidDensityKgM3: 998.2,
    fluidViscosityPaS: 1.002e-3,
    points: [
      { id: `pt_${Date.now()}_1`, q: null, h: null, pAbs: null, etaPercent: null, npshr: null, provenance: 'manual_entry' },
      { id: `pt_${Date.now()}_2`, q: null, h: null, pAbs: null, etaPercent: null, npshr: null, provenance: 'manual_entry' },
      { id: `pt_${Date.now()}_3`, q: null, h: null, pAbs: null, etaPercent: null, npshr: null, provenance: 'manual_entry' },
    ],
    network: {
      mode: 'physical_pipe',
      staticHeadM: 18,
      deltaPressureKpa: 0,
      pipeDiameterMm: 100,
      pipeLengthM: 120,
      roughnessMm: 0.045,
      kSingular: 4,
      quadCoeffK: 0.003,
      customPoints: [],
    },
    suction: {
      pAtmKpa: 101.325,
      pTankRelKpa: 0,
      zSuctionM: 1.5,
      hfSuctionM: 0.6,
      vaporPressureKpa: 2.339,
    },
    updatedAt: new Date().toISOString(),
  };
}

export function createReferenceExamplePumpStudy(): PumpStudyRecord {
  return {
    id: `pump_ex_${Date.now()}`,
    name: 'Exemple pompe centrifuge — DN 80 (1450 tr/min)',
    manufacturer: 'Données de démonstration pédagogique',
    modelRef: 'Jeu de test synthétique pour démonstration',
    provenance: 'reference_source',
    sourceNote: 'Jeu de démonstration interne FLUIDLAB (remplacer par vos courbes constructeur ISO 9906 ou banc d’essai)',
    qUnit: 'm3/h',
    hUnit: 'm',
    pUnit: 'kW',
    ratedSpeedRpm: 1450,
    impellerDiameterMm: 250,
    fluidName: 'Eau pure (20 °C)',
    fluidDensityKgM3: 998.2,
    fluidViscosityPaS: 1.002e-3,
    points: [
      { id: 'ex_1', q: 0, h: 48.5, pAbs: 5.1, etaPercent: null, npshr: 1.3, provenance: 'reference_source' },
      { id: 'ex_2', q: 20, h: 47.8, pAbs: 6.4, etaPercent: null, npshr: 1.4, provenance: 'reference_source' },
      { id: 'ex_3', q: 40, h: 45.6, pAbs: 8.1, etaPercent: null, npshr: 1.7, provenance: 'reference_source' },
      { id: 'ex_4', q: 60, h: 41.8, pAbs: 9.6, etaPercent: null, npshr: 2.2, provenance: 'reference_source' },
      { id: 'ex_5', q: 80, h: 36.2, pAbs: 10.9, etaPercent: null, npshr: 3.1, provenance: 'reference_source' },
      { id: 'ex_6', q: 100, h: 28.5, pAbs: 11.7, etaPercent: null, npshr: 4.6, provenance: 'reference_source' },
      { id: 'ex_7', q: 120, h: 18.4, pAbs: 12.0, etaPercent: null, npshr: 6.8, provenance: 'reference_source' },
    ],
    network: {
      mode: 'physical_pipe',
      staticHeadM: 18,
      deltaPressureKpa: 0,
      pipeDiameterMm: 110,
      pipeLengthM: 160,
      roughnessMm: 0.045,
      kSingular: 5.5,
      quadCoeffK: 0.0028,
      customPoints: [],
    },
    suction: {
      pAtmKpa: 101.325,
      pTankRelKpa: 0,
      zSuctionM: 1.5,
      hfSuctionM: 0.6,
      vaporPressureKpa: 2.339,
    },
    updatedAt: new Date().toISOString(),
  };
}

export function PumpAnalysisView({
  studies,
  activeStudyId,
  onSelectStudyId,
  onSaveStudy,
  onDeleteStudy,
  settings,
  onOpenHelp,
  onSendToReport,
}: PumpAnalysisViewProps) {
  const [subTab, setSubTab] = useState<'operating' | 'affinity' | 'combine' | 'npsh'>('operating');
  const [showFluidTemp, setShowFluidTemp] = useState(false);
  const [showCustomFluid, setShowCustomFluid] = useState(false);
  const [pump3dMode, setPump3dMode] = useState<Pump3DMode>('cutaway');
  const [combine3dMode, setCombine3dMode] = useState<'series' | 'parallel'>('parallel');
  const [pumpDensityUnit, setPumpDensityUnit] = useState<'kg/m3' | 'g/cm3'>('kg/m3');
  const [pumpViscUnit, setPumpViscUnit] = useState<'mPa.s' | 'Pa.s'>('mPa.s');
  const [pumpNuUnit, setPumpNuUnit] = useState<'mm2/s' | 'm2/s'>('mm2/s');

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

  const analysis = useMemo(() => {
    if (!study) return null;
    return analyzePumpStudy(study, settings.gravity);
  }, [study, settings.gravity]);

  const efficiencyHillGrid = useMemo(() => {
    if (!analysis?.fitEta || !study) return null;
    const maxQ = analysis.points.reduce((m, p) => Math.max(m, p.qUser), 10);
    return computePumpEfficiencyHillSurface({
      fitEta: analysis.fitEta,
      ratedSpeedRpm: study.ratedSpeedRpm || 1450,
      qMax: maxQ,
    });
  }, [analysis, study]);

  const affinity = useMemo(() => {
    if (!study) return null;
    return computeAffinityTransform(study, targetSpeedRpm, targetDiameterMm, trimModel);
  }, [study, targetSpeedRpm, targetDiameterMm, trimModel]);

  const secondStudy = useMemo(
    () => studies.find((s) => s.id === secondPumpId) || study,
    [studies, secondPumpId, study]
  );
  const secondAnalysis = useMemo(() => {
    if (!secondStudy) return null;
    return analyzePumpStudy(secondStudy, settings.gravity);
  }, [secondStudy, settings.gravity]);

  const combinedResults = useMemo(() => {
    if (!analysis || !secondAnalysis) return null;
    return {
      series: combinePumpsSeries(analysis, secondAnalysis),
      parallel: combinePumpsParallel(analysis, secondAnalysis),
    };
  }, [analysis, secondAnalysis]);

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
                onClick={() => onSendToReport(study)}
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
          {/* Identification & Characteristic Points Table */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Grouped Identification & Test Conditions */}
            <div className="lg:col-span-5 space-y-2">
              <div className="flex items-center justify-between px-1">
                <h2 className="text-[13px] font-medium text-[var(--label-2)]">
                  Identification &amp; conditions d’essai
                </h2>
                <span className="text-[12px] text-[var(--label-2)]">
                  {PROVENANCE_LABELS[study.provenance]}
                </span>
              </div>

              <div className="group-list">
                <div className="group-row flex-col items-stretch sm:flex-row sm:items-center gap-2 py-2">
                  <label htmlFor="pump-name" className="text-[15px] font-medium text-[var(--label)] shrink-0">
                    Nom de l’étude
                  </label>
                  <input
                    id="pump-name"
                    type="text"
                    value={study.name}
                    onChange={(e) => onSaveStudy({ ...study, name: e.target.value })}
                    className="w-full sm:max-w-[230px] sm:ml-auto min-h-[44px] px-2.5 text-[17px] sm:text-[15px] rounded-lg border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)]"
                  />
                </div>
                <div className="group-row flex-col items-stretch sm:flex-row sm:items-center gap-2 py-2">
                  <label htmlFor="pump-maker" className="text-[15px] font-medium text-[var(--label)] shrink-0">
                    Constructeur / Banc
                  </label>
                  <input
                    id="pump-maker"
                    type="text"
                    value={study.manufacturer}
                    onChange={(e) => onSaveStudy({ ...study, manufacturer: e.target.value })}
                    placeholder="Ex. KSB / Banc labo"
                    className="w-full sm:max-w-[230px] sm:ml-auto min-h-[44px] px-2.5 text-[17px] sm:text-[15px] rounded-lg border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)]"
                  />
                </div>
                <div className="group-row flex-col items-stretch sm:flex-row sm:items-center gap-2 py-2">
                  <label htmlFor="pump-ref" className="text-[15px] font-medium text-[var(--label)] shrink-0">
                    Référence / Source
                  </label>
                  <input
                    id="pump-ref"
                    type="text"
                    value={study.modelRef}
                    onChange={(e) => onSaveStudy({ ...study, modelRef: e.target.value })}
                    placeholder="Ex. Etaline 80-250"
                    className="w-full sm:max-w-[230px] sm:ml-auto min-h-[44px] px-2.5 text-[17px] sm:text-[15px] rounded-lg border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)]"
                  />
                </div>
                <div className="group-row">
                  <label htmlFor="pump-rpm" className="text-[15px] font-medium text-[var(--label)]">
                    <MathText text={"Vitesse $N_1$ (tr/min)"} />
                  </label>
                  <input
                    id="pump-rpm"
                    type="number"
                    inputMode="decimal"
                    value={study.ratedSpeedRpm ?? ''}
                    onChange={(e) =>
                      onSaveStudy({
                        ...study,
                        ratedSpeedRpm: e.target.value === '' ? null : Number(e.target.value),
                      })
                    }
                    className="w-28 min-h-[44px] px-2.5 text-right text-[17px] font-mono tabular-nums rounded-lg border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)]"
                  />
                </div>
                <div className="group-row">
                  <label htmlFor="pump-diam" className="text-[15px] font-medium text-[var(--label)]">
                    <MathText text={"Roue $D_1$ (mm)"} />
                  </label>
                  <input
                    id="pump-diam"
                    type="number"
                    inputMode="decimal"
                    value={study.impellerDiameterMm ?? ''}
                    onChange={(e) =>
                      onSaveStudy({
                        ...study,
                        impellerDiameterMm: e.target.value === '' ? null : Number(e.target.value),
                      })
                    }
                    className="w-28 min-h-[44px] px-2.5 text-right text-[17px] font-mono tabular-nums rounded-lg border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)]"
                  />
                </div>
                <div className="group-row">
                  <label htmlFor="pump-qunit" className="text-[15px] font-medium text-[var(--label)]">
                    Unité de débit
                  </label>
                  <select
                    id="pump-qunit"
                    value={study.qUnit}
                    onChange={(e) =>
                      onSaveStudy({ ...study, qUnit: e.target.value as PumpStudyRecord['qUnit'] })
                    }
                    className="min-h-[44px] px-2.5 text-[17px] sm:text-[15px] font-mono rounded-lg border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)] cursor-pointer"
                  >
                    <option value="m3/h">m³/h</option>
                    <option value="L/s">L/s</option>
                    <option value="L/min">L/min</option>
                    <option value="m3/s">m³/s</option>
                  </select>
                </div>
                <div className="group-row">
                  <label htmlFor="pump-fluid" className="text-[15px] font-medium text-[var(--label)]">
                    Fluide pompé
                  </label>
                  <select
                    id="pump-fluid"
                    value={FLUID_PRESETS.find((f) => f.name === study.fluidName)?.id || 'custom'}
                    onChange={(e) => {
                      if (e.target.value === 'custom') {
                        setShowCustomFluid(true);
                        onSaveStudy({
                          ...study,
                          fluidName:
                            FLUID_PRESETS.some((f) => f.name === study.fluidName)
                              ? 'Fluide personnalisé'
                              : study.fluidName,
                        });
                        return;
                      }
                      const fl = FLUID_PRESETS.find((f) => f.id === e.target.value);
                      if (!fl) return;
                      setShowCustomFluid(false);
                      onSaveStudy({
                        ...study,
                        fluidName: fl.name,
                        fluidDensityKgM3: fl.density,
                        fluidViscosityPaS: fl.dynamicViscosity,
                        suction: { ...study.suction, vaporPressureKpa: fl.vaporPressurePa / 1000 },
                      });
                    }}
                    className="min-h-[44px] max-w-[210px] px-2.5 text-[17px] sm:text-[15px] rounded-lg border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)] cursor-pointer"
                  >
                    {FLUID_PRESETS.filter((f) => f.category === 'liquide').map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.name}
                      </option>
                    ))}
                    <option value="custom">Personnalisé</option>
                  </select>
                </div>
                <div className="group-row">
                  <label htmlFor="pump-rho" className="text-[15px] font-medium text-[var(--label)]">
                    <MathText text={"Masse volumique $\\rho$"} />
                  </label>
                  <div className="flex items-center gap-1.5">
                    <input
                      id="pump-rho"
                      type="number"
                      inputMode="decimal"
                      step="any"
                      value={
                        pumpDensityUnit === 'g/cm3'
                          ? Number((study.fluidDensityKgM3 / 1000).toFixed(4))
                          : Number(study.fluidDensityKgM3.toFixed(2))
                      }
                      onChange={(e) => {
                        const raw = Number(e.target.value);
                        if (!Number.isFinite(raw) || raw <= 0) return;
                        const rhoSi = pumpDensityUnit === 'g/cm3' ? raw * 1000 : raw;
                        onSaveStudy({ ...study, fluidDensityKgM3: rhoSi });
                      }}
                      className="w-24 min-h-[44px] px-2.5 text-right text-[17px] font-mono tabular-nums rounded-lg border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)]"
                    />
                    <select
                      aria-label="Unité masse volumique"
                      value={pumpDensityUnit}
                      onChange={(e) => setPumpDensityUnit(e.target.value as 'kg/m3' | 'g/cm3')}
                      className="min-h-[44px] px-2 text-xs font-mono rounded-lg border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)]"
                    >
                      <option value="kg/m3">kg/m³</option>
                      <option value="g/cm3">g/cm³</option>
                    </select>
                  </div>
                </div>
                <div className="group-row">
                  <label htmlFor="pump-patm" className="text-[15px] font-medium text-[var(--label)]">
                    <MathText text={"Pression atm $p_{\\text{atm}}$ (kPa)"} />
                  </label>
                  <input
                    id="pump-patm"
                    type="number"
                    inputMode="decimal"
                    step="0.1"
                    value={study.suction.pAtmKpa}
                    onChange={(e) =>
                      onSaveStudy({
                        ...study,
                        suction: { ...study.suction, pAtmKpa: Number(e.target.value) || 101.325 },
                      })
                    }
                    className="w-28 min-h-[44px] px-2.5 text-right text-[17px] font-mono tabular-nums rounded-lg border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)]"
                  />
                </div>
                <div className="group-row">
                  <label htmlFor="pump-eta-motor" className="text-[15px] font-medium text-[var(--label)]">
                    <MathText text={"$\\eta_{\\text{moteur}}$ (%)"} />
                  </label>
                  <input
                    id="pump-eta-motor"
                    type="number"
                    inputMode="decimal"
                    step="0.5"
                    min="1"
                    max="100"
                    placeholder="Optionnel"
                    value={study.motorEfficiencyPercent ?? ''}
                    onChange={(e) =>
                      onSaveStudy({
                        ...study,
                        motorEfficiencyPercent:
                          e.target.value === '' ? null : Math.min(100, Math.max(1, Number(e.target.value))),
                      })
                    }
                    className="w-28 min-h-[44px] px-2.5 text-right text-[17px] font-mono tabular-nums rounded-lg border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)]"
                  />
                </div>
                <div className="group-row">
                  <label htmlFor="pump-eta-trans" className="text-[15px] font-medium text-[var(--label)]">
                    <MathText text={"$\\eta_{\\text{transmission}}$ (%)"} />
                  </label>
                  <input
                    id="pump-eta-trans"
                    type="number"
                    inputMode="decimal"
                    step="0.5"
                    min="1"
                    max="100"
                    placeholder="Optionnel"
                    value={study.transmissionEfficiencyPercent ?? ''}
                    onChange={(e) =>
                      onSaveStudy({
                        ...study,
                        transmissionEfficiencyPercent:
                          e.target.value === '' ? null : Math.min(100, Math.max(1, Number(e.target.value))),
                      })
                    }
                    className="w-28 min-h-[44px] px-2.5 text-right text-[17px] font-mono tabular-nums rounded-lg border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)]"
                  />
                </div>
                <div className="group-row flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setShowFluidTemp((v) => !v)}
                    className="press inline-flex items-center gap-2 text-[14px] text-[var(--label-2)] cursor-pointer"
                  >
                    <Thermometer className="w-4 h-4 text-[var(--water)]" />
                    <span className="font-mono tabular-nums">
                      <MathFormula latex="\mu" /> = {study.fluidViscosityPaS.toExponential(2)} Pa·s ·{' '}
                      <MathFormula latex="p_v" /> = {study.suction.vaporPressureKpa.toFixed(2)} kPa
                    </span>
                  </button>
                  <div className="flex items-center gap-2 ml-auto">
                    <button
                      type="button"
                      onClick={() => setShowCustomFluid((v) => !v)}
                      className="text-[13px] font-medium text-[var(--tint)] cursor-pointer"
                    >
                      {showCustomFluid ? 'Masquer saisie SI' : 'Saisie SI'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowFluidTemp((v) => !v)}
                      className="text-[13px] font-medium text-[var(--tint)] cursor-pointer"
                    >
                      {showFluidTemp ? 'Masquer f(T)' : <MathFormula latex="f(T)" />}
                    </button>
                  </div>
                </div>
              </div>

              {(showCustomFluid || !FLUID_PRESETS.some((f) => f.name === study.fluidName)) && (
                <div className="p-3.5 rounded-[14px] border border-[var(--separator)] bg-[var(--surface)] space-y-3 text-xs">
                  <div className="font-semibold text-[var(--label)]">
                    Propriétés SI personnalisées du fluide pompé
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-[11px] text-[var(--label-2)] mb-1">Nom du fluide</label>
                      <input
                        type="text"
                        value={study.fluidName}
                        onChange={(e) => onSaveStudy({ ...study, fluidName: e.target.value })}
                        className="w-full min-h-[38px] px-2.5 rounded-lg border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)]"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-[var(--label-2)] mb-1">
                        <MathText text={"Tension de vapeur $p_v$ (kPa)"} />
                      </label>
                      <input
                        type="number"
                        step="0.1"
                        min="0"
                        value={study.suction.vaporPressureKpa}
                        onChange={(e) =>
                          onSaveStudy({
                            ...study,
                            suction: {
                              ...study.suction,
                              vaporPressureKpa: Math.max(0, Number(e.target.value) || 0),
                            },
                          })
                        }
                        className="w-full min-h-[38px] px-2.5 font-mono rounded-lg border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)]"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-[var(--label-2)] mb-1">
                        <MathText text={"Viscosité dynamique $\\mu$"} />
                      </label>
                      <div className="flex gap-1">
                        <input
                          type="number"
                          step="any"
                          value={
                            pumpViscUnit === 'mPa.s'
                              ? Number((study.fluidViscosityPaS * 1000).toFixed(4))
                              : Number(study.fluidViscosityPaS.toPrecision(4))
                          }
                          onChange={(e) => {
                            const raw = Number(e.target.value);
                            if (!Number.isFinite(raw) || raw <= 0) return;
                            const muSi = pumpViscUnit === 'mPa.s' ? raw / 1000 : raw;
                            onSaveStudy({ ...study, fluidViscosityPaS: muSi });
                          }}
                          className="w-full min-h-[38px] px-2 font-mono rounded-lg border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)]"
                        />
                        <select
                          value={pumpViscUnit}
                          onChange={(e) => setPumpViscUnit(e.target.value as 'mPa.s' | 'Pa.s')}
                          className="min-h-[38px] px-1.5 font-mono rounded-lg border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)]"
                        >
                          <option value="mPa.s">mPa·s</option>
                          <option value="Pa.s">Pa·s</option>
                        </select>
                      </div>
                    </div>
                    <div>
                      <label className="block text-[11px] text-[var(--label-2)] mb-1">
                        <MathText text={"Viscosité cinématique $\\nu$"} />
                      </label>
                      <div className="flex gap-1">
                        <input
                          type="number"
                          step="any"
                          value={
                            pumpNuUnit === 'mm2/s'
                              ? Number(((study.fluidViscosityPaS / Math.max(1, study.fluidDensityKgM3)) * 1e6).toFixed(4))
                              : Number((study.fluidViscosityPaS / Math.max(1, study.fluidDensityKgM3)).toPrecision(4))
                          }
                          onChange={(e) => {
                            const raw = Number(e.target.value);
                            if (!Number.isFinite(raw) || raw <= 0) return;
                            const nuSi = pumpNuUnit === 'mm2/s' ? raw * 1e-6 : raw;
                            const coupled = coupleViscosityAndDensity({
                              driver: 'nu',
                              densityKgM3: study.fluidDensityKgM3,
                              dynamicViscosityPaS: study.fluidViscosityPaS,
                              kinematicViscosityM2S: nuSi,
                            });
                            if (coupled.valid) {
                              onSaveStudy({ ...study, fluidViscosityPaS: coupled.dynamicViscosityPaS });
                            }
                          }}
                          className="w-full min-h-[38px] px-2 font-mono rounded-lg border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)]"
                        />
                        <select
                          value={pumpNuUnit}
                          onChange={(e) => setPumpNuUnit(e.target.value as 'mm2/s' | 'm2/s')}
                          className="min-h-[38px] px-1.5 font-mono rounded-lg border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)]"
                        >
                          <option value="mm2/s">mm²/s</option>
                          <option value="m2/s">m²/s</option>
                        </select>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {showFluidTemp && (
                <FluidTemperaturePicker
                  compact
                  onApplyFluid={(f) =>
                    onSaveStudy({
                      ...study,
                      fluidName: f.name,
                      fluidDensityKgM3: f.densityKgM3,
                      fluidViscosityPaS: f.dynamicViscosityPaS,
                      suction: { ...study.suction, vaporPressureKpa: f.vaporPressureKpa },
                    })
                  }
                />
              )}
            </div>

            {/* Pump Characteristic Table */}
            <div className="lg:col-span-7 space-y-2">
              <div className="flex items-center justify-between gap-2 px-1">
                <div>
                  <h2 className="text-[13px] font-medium text-[var(--label-2)]">
                    Points constructeur / banc d’essai
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={handleAddPoint}
                  className="press inline-flex items-center gap-1 min-h-[44px] px-3 text-[14px] font-medium rounded-xl border border-[var(--separator)] bg-[var(--surface)] text-[var(--tint)] cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Ajouter un point</span>
                </button>
              </div>

              <div className="bg-[var(--surface)] border border-[var(--separator)] rounded-[14px] overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-[14px] text-left">
                    <thead className="bg-[var(--surface-2)] border-b border-[var(--separator)] text-[13px] text-[var(--label-2)]">
                      <tr>
                        <th className="py-2.5 px-2.5 font-medium"><MathText text={`$Q$ (${study.qUnit})`} /></th>
                        <th className="py-2.5 px-2.5 font-medium"><MathText text={"$H$ (m)"} /></th>
                        <th className="py-2.5 px-2.5 font-medium"><MathText text={`$P_{\\text{abs}}$ (${study.pUnit})`} /></th>
                        <th className="py-2.5 px-2.5 font-medium"><MathText text={"$\\eta$ (%)"} /></th>
                        <th className="py-2.5 px-2.5 font-medium"><MathText text={"$\\mathrm{NPSH}_r$ (m)"} /></th>
                        <th className="py-2.5 px-2.5 font-medium"><MathText text={"$\\eta$ vérifié"} /></th>
                        <th className="py-2.5 px-1"></th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--separator)] font-mono tabular-nums">
                      {study.points.map((pt) => {
                        const hydrated = analysis?.points.find((hp) => hp.id === pt.id);
                        return (
                          <tr key={pt.id}>
                            {(['q', 'h', 'pAbs', 'etaPercent', 'npshr'] as const).map((field) => (
                              <td key={field} className="p-1.5">
                                <input
                                  type="text"
                                  inputMode="decimal"
                                  value={pt[field] === null ? '' : String(pt[field])}
                                  onChange={(e) => updatePoint(pt.id, field, e.target.value)}
                                  placeholder="—"
                                  className="w-20 min-h-[44px] px-2 text-right text-[17px] sm:text-[15px] rounded-lg border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)]"
                                />
                              </td>
                            ))}
                            <td className="py-1.5 px-2.5 text-[13px] font-sans whitespace-nowrap">
                              {hydrated?.etaPercent !== null && hydrated?.etaPercent !== undefined ? (
                                <span className={hydrated.etaSource === 'calculated' ? 'text-[var(--water)] font-medium' : 'text-[var(--label)] font-medium'}>
                                  {hydrated.etaPercent.toFixed(1)} % ({hydrated.etaSource === 'calculated' ? 'calculé' : 'saisi'})
                                </span>
                              ) : (
                                <span className="text-[var(--label-2)]">Non fourni</span>
                              )}
                            </td>
                            <td className="p-1 text-right">
                              <button
                                type="button"
                                onClick={() =>
                                  onSaveStudy({
                                    ...study,
                                    points: study.points.filter((p) => p.id !== pt.id),
                                  })
                                }
                                aria-label="Supprimer ce point"
                                className="press min-w-[44px] min-h-[44px] inline-flex items-center justify-center text-[var(--label-2)] hover:text-[var(--warn)] cursor-pointer"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
                <div className="px-4 py-2.5 border-t border-[var(--separator)] bg-[var(--surface-2)] text-[13px] text-[var(--label-2)]">
                  <MathText text={"Si $P_{\\text{abs}}$ est fourni sans $\\eta$, $\\eta = \\frac{\\rho g Q H}{P_{\\text{abs}}}$ est calculé automatiquement (et réciproquement)."} />
                </div>
              </div>
            </div>
          </div>

          {/* Missing Data & Physical Warnings */}
          {analysis && (analysis.missingData.length > 0 || analysis.warnings.length > 0) && (
            <div className="space-y-2">
              {analysis.missingData.map((msg, i) => (
                <div
                  key={`miss-${i}`}
                  className="flex items-start gap-2.5 px-4 py-3 rounded-[14px] border border-[var(--separator)] bg-[var(--surface)] text-[14px] text-[var(--label)]"
                >
                  <AlertTriangle className="w-4 h-4 text-[var(--warn)] shrink-0 mt-0.5" />
                  <span>
                    <strong>Donnée absente / incomplète :</strong> {msg}
                  </span>
                </div>
              ))}
              {analysis.warnings.map((w, i) => (
                <div
                  key={`warn-${i}`}
                  className="flex items-start gap-2.5 px-4 py-3 rounded-[14px] border border-[var(--warn)]/40 bg-[var(--warn)]/8 text-[14px] text-[var(--warn)]"
                >
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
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

          {/* SUBTAB 1: Operating Point */}
          {subTab === 'operating' && analysis && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <div className="lg:col-span-4 space-y-5">
                {/* Operating Point Hero & Telemetry */}
                <div className="bg-[var(--surface)] border border-[var(--separator)] rounded-[14px] overflow-hidden">
                  <div className="p-5 border-b border-[var(--separator)] space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-[17px] font-semibold text-[var(--label)]">
                        Point de fonctionnement
                      </h3>
                      {analysis.operatingPoint.found && (
                        <span className="inline-flex items-center gap-1 text-[13px] font-medium text-[var(--water)]">
                          <CheckCircle2 className="w-4 h-4" />
                          <span>Convergé</span>
                        </span>
                      )}
                    </div>

                    {!analysis.operatingPoint.found ? (
                      <p className="text-[14px] text-[var(--label-2)]">
                        {analysis.operatingPoint.diagnostic}
                      </p>
                    ) : (
                      <div className="grid grid-cols-2 gap-4 pt-1">
                        <div>
                          <div className="text-[12px] text-[var(--label-2)]">
                            <MathText text={"Débit $Q_{\\text{op}}$"} />
                          </div>
                          <div className="text-3xl font-bold font-mono tabular-nums text-[var(--water)]">
                            {fmt(analysis.operatingPoint.qUser, 2)}
                          </div>
                          <div className="text-[13px] font-mono text-[var(--label-2)]">
                            {study.qUnit}
                          </div>
                        </div>
                        <div>
                          <div className="text-[12px] text-[var(--label-2)]">
                            <MathText text={"Hauteur $H_{\\text{op}}$"} />
                          </div>
                          <div className="text-3xl font-bold font-mono tabular-nums text-[var(--water)]">
                            {fmt(analysis.operatingPoint.hM, 2)}
                          </div>
                          <div className="text-[13px] font-mono text-[var(--label-2)]">m</div>
                        </div>
                      </div>
                    )}
                  </div>

                  {analysis.operatingPoint.found && (
                    <div className="divide-y divide-[var(--separator)]">
                      <div className="group-row">
                        <span className="text-[14px] text-[var(--label-2)]">
                          <MathText text={"Puissance hydraulique $P_{\\text{hyd}}$"} />
                        </span>
                        <span className="font-mono tabular-nums text-[15px] font-semibold text-[var(--label)]">
                          {fmt(analysis.operatingPoint.pHydKw, 2)} kW
                        </span>
                      </div>
                      <div className="group-row">
                        <span className="text-[14px] text-[var(--label-2)]">
                          <MathText text={"Puissance absorbée $P_{\\text{abs}}$"} />
                        </span>
                        <span className="font-mono tabular-nums text-[15px] font-semibold text-[var(--label)]">
                          {analysis.operatingPoint.pAbsKw !== null
                            ? `${fmt(analysis.operatingPoint.pAbsKw, 2)} kW`
                            : 'Non fournie'}
                        </span>
                      </div>
                      <div className="group-row">
                        <span className="text-[14px] text-[var(--label-2)]">
                          <MathText text={"Rendement $\\eta_{\\text{op}}$"} />
                        </span>
                        <span className="font-mono tabular-nums text-[15px] font-semibold text-[var(--label)]">
                          {analysis.operatingPoint.etaPercent !== null
                            ? `${fmt(analysis.operatingPoint.etaPercent, 1)} %`
                            : 'Non fourni'}
                        </span>
                      </div>
                      {analysis.operatingPoint.globalEfficiencyPercent != null && (
                        <div className="group-row">
                          <span className="text-[14px] text-[var(--label-2)]">
                            <MathText text={"$\\eta_{\\text{global}}$ ($m\\cdot p\\cdot t$)"} />
                          </span>
                          <span className="font-mono tabular-nums text-[15px] font-semibold text-[var(--water)]">
                            {fmt(analysis.operatingPoint.globalEfficiencyPercent, 1)} %
                          </span>
                        </div>
                      )}
                      {analysis.operatingPoint.electricalPowerKw != null && (
                        <div className="group-row">
                          <span className="text-[14px] text-[var(--label-2)]">
                            <MathText text={"Puissance électrique $P_{\\text{élec}}$"} />
                          </span>
                          <span className="font-mono tabular-nums text-[15px] font-semibold text-[var(--label)]">
                            {fmt(analysis.operatingPoint.electricalPowerKw, 2)} kW
                          </span>
                        </div>
                      )}
                      {analysis.operatingPoint.bepQUser !== null && (
                        <div className="group-row">
                          <span className="text-[14px] text-[var(--label-2)]">
                            <MathText text={"BEP ($Q / \\eta_{\\max}$)"} />
                          </span>
                          <span className="font-mono tabular-nums text-[15px] font-semibold text-[var(--label)]">
                            {fmt(analysis.operatingPoint.bepQUser, 1)} {study.qUnit} ({fmt(analysis.operatingPoint.bepEtaPercent, 1)} %)
                          </span>
                        </div>
                      )}
                      <div className="group-row">
                        <span className="text-[14px] text-[var(--label-2)]">
                          <MathText text={"$\\mathrm{NPSH}_a / \\mathrm{NPSH}_r$"} />
                        </span>
                        <span className="font-mono tabular-nums text-[15px] font-semibold text-[var(--label)]">
                          {fmt(analysis.operatingPoint.npshaM, 2)} m /{' '}
                          {analysis.operatingPoint.npshrM !== null
                            ? `${fmt(analysis.operatingPoint.npshrM, 2)} m`
                            : 'Non fourni'}
                        </span>
                      </div>
                    </div>
                  )}

                  {analysis.fitH && (
                    <div className="p-4 border-t border-[var(--separator)] bg-[var(--surface-2)] space-y-2">
                      <div className="flex items-center justify-between text-[13px] text-[var(--label-2)]">
                        <span>Régression polynomiale</span>
                        <span className="font-mono font-semibold text-[var(--label)]">
                          <MathFormula latex={`R^2 = ${analysis.fitH.r2.toFixed(4)}`} />
                        </span>
                      </div>
                      <div className="overflow-x-auto text-[13px]">
                        <MathFormula latex={analysis.fitH.equationLatex.replace(/^y\(Q\)/, 'H(Q)')} />
                      </div>
                    </div>
                  )}
                </div>

                {/* Network Resistance Grouped Form */}
                <div className="space-y-1.5">
                  <h3 className="px-1 text-[13px] font-medium text-[var(--label-2)]">
                    <MathText text={"Courbe résistante du réseau $H_{\\text{res}}(Q)$"} />
                  </h3>
                  <div className="group-list">
                    <div className="group-row flex-col items-stretch gap-2 py-2.5">
                      <label htmlFor="net-mode" className="text-[14px] font-medium text-[var(--label)]">
                        Modèle réseau
                      </label>
                      <select
                        id="net-mode"
                        value={study.network.mode}
                        onChange={(e) =>
                          onSaveStudy({
                            ...study,
                            network: {
                              ...study.network,
                              mode: e.target.value as PumpStudyRecord['network']['mode'],
                            },
                          })
                        }
                        className="w-full min-h-[44px] px-2.5 text-[17px] sm:text-[15px] rounded-lg border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)] cursor-pointer"
                      >
                        <option value="physical_pipe">Conduite réelle (Darcy–Weisbach + Colebrook)</option>
                        <option value="quadratic_k">Loi quadratique (H_g + k·Q²)</option>
                      </select>
                    </div>

                    <div className="group-row">
                      <label htmlFor="net-hg" className="text-[15px] font-medium text-[var(--label)]">
                        <MathText text={"Hauteur géométrique $H_g$ (m)"} />
                      </label>
                      <input
                        id="net-hg"
                        type="number"
                        inputMode="decimal"
                        step="0.5"
                        value={study.network.staticHeadM}
                        onChange={(e) =>
                          onSaveStudy({
                            ...study,
                            network: { ...study.network, staticHeadM: Number(e.target.value) || 0 },
                          })
                        }
                        className="w-24 min-h-[44px] px-2.5 text-right text-[17px] font-mono tabular-nums rounded-lg border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)]"
                      />
                    </div>

                    <div className="group-row">
                      <label htmlFor="net-dp" className="text-[15px] font-medium text-[var(--label)]">
                        <MathText text={"$\\Delta p$ réservoirs $p_2 - p_1$ (kPa)"} />
                      </label>
                      <input
                        id="net-dp"
                        type="number"
                        inputMode="decimal"
                        step="1"
                        value={study.network.deltaPressureKpa}
                        onChange={(e) =>
                          onSaveStudy({
                            ...study,
                            network: { ...study.network, deltaPressureKpa: Number(e.target.value) || 0 },
                          })
                        }
                        className="w-24 min-h-[44px] px-2.5 text-right text-[17px] font-mono tabular-nums rounded-lg border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)]"
                      />
                    </div>

                    {study.network.mode === 'physical_pipe' ? (
                      <>
                        <div className="group-row">
                          <label htmlFor="net-d" className="text-[15px] font-medium text-[var(--label)]">
                            <MathText text={"Diamètre conduite $D$ (mm)"} />
                          </label>
                          <input
                            id="net-d"
                            type="number"
                            inputMode="decimal"
                            value={study.network.pipeDiameterMm}
                            onChange={(e) =>
                              onSaveStudy({
                                ...study,
                                network: {
                                  ...study.network,
                                  pipeDiameterMm: Math.max(5, Number(e.target.value) || 50),
                                },
                              })
                            }
                            className="w-24 min-h-[44px] px-2.5 text-right text-[17px] font-mono tabular-nums rounded-lg border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)]"
                          />
                        </div>
                        <div className="group-row">
                          <label htmlFor="net-l" className="text-[15px] font-medium text-[var(--label)]">
                            <MathText text={"Longueur $L$ (m)"} />
                          </label>
                          <input
                            id="net-l"
                            type="number"
                            inputMode="decimal"
                            value={study.network.pipeLengthM}
                            onChange={(e) =>
                              onSaveStudy({
                                ...study,
                                network: {
                                  ...study.network,
                                  pipeLengthM: Math.max(0, Number(e.target.value) || 0),
                                },
                              })
                            }
                            className="w-24 min-h-[44px] px-2.5 text-right text-[17px] font-mono tabular-nums rounded-lg border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)]"
                          />
                        </div>
                        <div className="group-row">
                          <label htmlFor="net-eps" className="text-[15px] font-medium text-[var(--label)]">
                            <MathText text={"Rugosité $\\varepsilon$ (mm)"} />
                          </label>
                          <input
                            id="net-eps"
                            type="number"
                            inputMode="decimal"
                            step="0.005"
                            value={study.network.roughnessMm}
                            onChange={(e) =>
                              onSaveStudy({
                                ...study,
                                network: {
                                  ...study.network,
                                  roughnessMm: Math.max(0, Number(e.target.value) || 0),
                                },
                              })
                            }
                            className="w-24 min-h-[44px] px-2.5 text-right text-[17px] font-mono tabular-nums rounded-lg border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)]"
                          />
                        </div>
                        <div className="group-row">
                          <label htmlFor="net-k" className="text-[15px] font-medium text-[var(--label)]">
                            <MathText text={"Singularités $\\sum K$ (-)"} />
                          </label>
                          <input
                            id="net-k"
                            type="number"
                            inputMode="decimal"
                            step="0.5"
                            value={study.network.kSingular}
                            onChange={(e) =>
                              onSaveStudy({
                                ...study,
                                network: {
                                  ...study.network,
                                  kSingular: Math.max(0, Number(e.target.value) || 0),
                                },
                              })
                            }
                            className="w-24 min-h-[44px] px-2.5 text-right text-[17px] font-mono tabular-nums rounded-lg border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)]"
                          />
                        </div>
                      </>
                    ) : (
                      <div className="group-row">
                        <label htmlFor="net-quad" className="text-[15px] font-medium text-[var(--label)]">
                          <MathText text={"Coeff. $k$ (m/(m³/h)²)"} />
                        </label>
                        <input
                          id="net-quad"
                          type="number"
                          inputMode="decimal"
                          step="0.0005"
                          value={study.network.quadCoeffK}
                          onChange={(e) =>
                            onSaveStudy({
                              ...study,
                              network: {
                                ...study.network,
                                quadCoeffK: Math.max(0, Number(e.target.value) || 0),
                              },
                            })
                          }
                          className="w-28 min-h-[44px] px-2.5 text-right text-[17px] font-mono tabular-nums rounded-lg border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)]"
                        />
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Charts & 3D Synoptic Column */}
              <div className="lg:col-span-8 space-y-6">
                <Pump3DViewer
                  mode={pump3dMode}
                  onChangeMode={setPump3dMode}
                  pumpName={study.name}
                  ratedRpm={study.ratedSpeedRpm}
                  impellerDiameterMm={study.impellerDiameterMm}
                  qDisplay={analysis.operatingPoint.found ? analysis.operatingPoint.qUser : null}
                  qUnit={study.qUnit}
                  hOpM={analysis.operatingPoint.found ? analysis.operatingPoint.hM : null}
                  npshaM={analysis.operatingPoint.npshaM ?? analysis.npshaAtZeroFlowM}
                  npshrM={analysis.operatingPoint.npshrM}
                  combineMode={combine3dMode}
                  onChangeCombineMode={setCombine3dMode}
                  secondPumpName={secondStudy?.name}
                  useFrenchComma={settings.useFrenchComma}
                />

                {analysis.canAnalyze && (
                  <>
                    <ScientificChart
                      title="Courbe caractéristique H(Q) et courbe résistante du réseau"
                      subtitle="Points constructeur/mesures (cercles), ajustement polynomial H(Q), réseau H_res(Q) et intersection."
                      xLabel="Débit volumique Q"
                      xUnit={study.qUnit}
                      yLabel="Hauteur manométrique H"
                      yUnit="m"
                      series={[
                        {
                          id: 'h_fit',
                          name: 'Pompe H(Q) ajustée',
                          points: analysis.sampledPumpCurve.map((p) => ({ x: p.q, y: p.h })),
                          color: '#0284c7',
                          mode: 'line',
                          strokeWidth: 2.4,
                        },
                        {
                          id: 'h_raw',
                          name: 'Points saisis / importés',
                          points: analysis.points.map((p) => ({ x: p.qUser, y: p.hM })),
                          color: '#0369a1',
                          mode: 'scatter',
                        },
                        {
                          id: 'h_net',
                          name: 'Réseau H_res(Q)',
                          points: analysis.sampledPumpCurve
                            .filter((p) => p.hNet !== null)
                            .map((p) => ({ x: p.q, y: p.hNet! })),
                          color: '#dc2626',
                          mode: 'line',
                          dashed: true,
                          strokeWidth: 2,
                        },
                      ]}
                      markers={
                        analysis.operatingPoint.found &&
                        analysis.operatingPoint.qUser !== null &&
                        analysis.operatingPoint.hM !== null
                          ? [
                              {
                                x: analysis.operatingPoint.qUser,
                                y: analysis.operatingPoint.hM,
                                label: `Pt fonct. (${analysis.operatingPoint.qUser.toFixed(1)} ; ${analysis.operatingPoint.hM.toFixed(1)} m)`,
                                color: '#059669',
                              },
                            ]
                          : []
                      }
                      allowRegression={false}
                      useFrenchComma={settings.useFrenchComma}
                      exportFilePrefix="pompe_H_Q"
                    />

                    {(analysis.fitP || analysis.fitEta) && (
                      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
                        {analysis.fitEta && (
                          <ScientificChart
                            title="Courbe de rendement η(Q)"
                            xLabel="Débit Q"
                            xUnit={study.qUnit}
                            yLabel="Rendement η"
                            yUnit="%"
                            height={250}
                            series={[
                              {
                                id: 'eta_fit',
                                name: 'η(Q) ajusté',
                                points: analysis.sampledPumpCurve
                                  .filter((p) => p.eta !== null)
                                  .map((p) => ({ x: p.q, y: p.eta! })),
                                color: '#059669',
                                mode: 'line',
                              },
                              {
                                id: 'eta_pts',
                                name: 'Valeurs η',
                                points: analysis.points
                                  .filter((p) => p.etaPercent !== null)
                                  .map((p) => ({ x: p.qUser, y: p.etaPercent! })),
                                color: '#047857',
                                mode: 'scatter',
                              },
                            ]}
                            allowRegression={false}
                            useFrenchComma={settings.useFrenchComma}
                            exportFilePrefix="pompe_eta_Q"
                          />
                        )}

                        {analysis.fitP && (
                          <ScientificChart
                            title="Courbe de puissance absorbée P_abs(Q)"
                            xLabel="Débit Q"
                            xUnit={study.qUnit}
                            yLabel="Puissance P_abs"
                            yUnit="kW"
                            height={250}
                            series={[
                              {
                                id: 'p_fit',
                                name: 'P_abs(Q) ajustée',
                                points: analysis.sampledPumpCurve
                                  .filter((p) => p.pAbs !== null)
                                  .map((p) => ({ x: p.q, y: p.pAbs! })),
                                color: '#d97706',
                                mode: 'line',
                              },
                              {
                                id: 'p_pts',
                                name: 'Valeurs P_abs',
                                points: analysis.points
                                  .filter((p) => p.pAbsKw !== null)
                                  .map((p) => ({ x: p.qUser, y: p.pAbsKw! })),
                                color: '#b45309',
                                mode: 'scatter',
                              },
                            ]}
                            allowRegression={false}
                            useFrenchComma={settings.useFrenchComma}
                            exportFilePrefix="pompe_P_Q"
                          />
                        )}
                      </div>
                    )}

                    {analysis.fitNpshr && (
                      <ScientificChart
                        title="Courbe de NPSH requis NPSHr(Q) et seuil NPSHa(Q)"
                        xLabel="Débit Q"
                        xUnit={study.qUnit}
                        yLabel="NPSH"
                        yUnit="m"
                        height={250}
                        series={[
                          {
                            id: 'op_npshr',
                            name: 'NPSHr(Q) requis',
                            points: analysis.sampledPumpCurve
                              .filter((p) => p.npshr !== null)
                              .map((p) => ({ x: p.q, y: p.npshr! })),
                            color: '#dc2626',
                            mode: 'line',
                          },
                          {
                            id: 'op_npsha',
                            name: 'NPSHa(Q) installation',
                            points: analysis.sampledPumpCurve.map((p) => ({
                              x: p.q,
                              y: p.npsha ?? analysis.npshaAtZeroFlowM,
                            })),
                            color: '#059669',
                            mode: 'line',
                          },
                        ]}
                        allowRegression={false}
                        useFrenchComma={settings.useFrenchComma}
                        exportFilePrefix="pompe_npshr_Q"
                      />
                    )}

                    {efficiencyHillGrid && (
                      <EfficiencyHill3DChart
                        grid={efficiencyHillGrid}
                        qUnit={study.qUnit}
                        operatingPoint={{
                          q: analysis.operatingPoint.qUser,
                          speedRpm: study.ratedSpeedRpm,
                          etaPercent: analysis.operatingPoint.etaPercent,
                        }}
                        useFrenchComma={settings.useFrenchComma}
                      />
                    )}
                  </>
                )}
              </div>
            </div>
          )}

          {/* SUBTAB 2: Affinity Laws */}
          {subTab === 'affinity' && analysis && affinity && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <div className="lg:col-span-4 space-y-4">
                <div className="p-4 rounded-[14px] bg-[var(--surface)] border border-[var(--separator)]">
                  <MathFormula
                    latex={
                      trimModel === 'constant_width_trim'
                        ? '\\frac{Q_2}{Q_1} = \\frac{N_2}{N_1}\\frac{D_2}{D_1}, \\; \\frac{H_2}{H_1} = \\left(\\frac{N_2}{N_1}\\right)^2\\left(\\frac{D_2}{D_1}\\right)^2, \\; \\frac{P_2}{P_1} = \\left(\\frac{N_2}{N_1}\\right)^3\\left(\\frac{D_2}{D_1}\\right)^3'
                        : '\\frac{Q_2}{Q_1} = \\frac{N_2}{N_1}\\left(\\frac{D_2}{D_1}\\right)^3, \\; \\frac{H_2}{H_1} = \\left(\\frac{N_2}{N_1}\\right)^2\\left(\\frac{D_2}{D_1}\\right)^2, \\; \\frac{P_2}{P_1} = \\left(\\frac{N_2}{N_1}\\right)^3\\left(\\frac{D_2}{D_1}\\right)^5'
                    }
                    block
                    align="left"
                    caption={
                      trimModel === 'constant_width_trim'
                        ? 'Rognage roue à largeur constante'
                        : 'Similitude géométrique complète 3D'
                    }
                    copyable
                  />
                </div>
                <div className="group-list">
                  <div className="group-row">
                    <label htmlFor="aff-rpm" className="text-[15px] font-medium text-[var(--label)]">
                      <MathText text={"Vitesse $N_2$ (tr/min)"} />
                    </label>
                    <input
                      id="aff-rpm"
                      type="number"
                      inputMode="decimal"
                      step="25"
                      value={targetSpeedRpm}
                      onChange={(e) => setTargetSpeedRpm(Number(e.target.value) || 0)}
                      className="w-28 min-h-[44px] px-2.5 text-right text-[17px] font-mono tabular-nums rounded-lg border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)]"
                    />
                  </div>
                  <div className="group-row">
                    <label htmlFor="aff-diam" className="text-[15px] font-medium text-[var(--label)]">
                      <MathText text={"Roue $D_2$ (mm)"} />
                    </label>
                    <input
                      id="aff-diam"
                      type="number"
                      inputMode="decimal"
                      step="5"
                      value={targetDiameterMm}
                      onChange={(e) => setTargetDiameterMm(Number(e.target.value) || 0)}
                      className="w-28 min-h-[44px] px-2.5 text-right text-[17px] font-mono tabular-nums rounded-lg border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)]"
                    />
                  </div>
                  <div className="group-row flex-col items-stretch gap-2 py-2.5">
                    <label htmlFor="aff-model" className="text-[14px] font-medium text-[var(--label)]">
                      Modèle de similitude diamètre
                    </label>
                    <select
                      id="aff-model"
                      value={trimModel}
                      onChange={(e) =>
                        setTrimModel(e.target.value as 'constant_width_trim' | 'full_geometric_3d')
                      }
                      className="w-full min-h-[44px] px-2.5 text-[17px] sm:text-[15px] rounded-lg border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)] cursor-pointer"
                    >
                      <option value="constant_width_trim">Rognage à largeur constante (Q∝D, H∝D², P∝D³)</option>
                      <option value="full_geometric_3d">Similitude géométrique 3D (Q∝D³, H∝D², P∝D⁵)</option>
                    </select>
                  </div>
                </div>

                {affinity.assumptions.length > 0 && (
                  <ul className="list-disc pl-5 space-y-1 text-[14px] text-[var(--label-2)]">
                    {affinity.assumptions.map((a, i) => (
                      <li key={i}>{a}</li>
                    ))}
                  </ul>
                )}
                {affinity.warnings.map((w, i) => (
                  <div
                    key={i}
                    className="p-3.5 rounded-[14px] border border-[var(--warn)]/40 bg-[var(--warn)]/8 text-[14px] text-[var(--warn)]"
                  >
                    {w}
                  </div>
                ))}
              </div>

              <div className="lg:col-span-8">
                <ScientificChart
                  title="Transposition par lois d’affinité : H(Q) nominale vs H(Q) transposée"
                  xLabel="Débit volumique Q"
                  xUnit={study.qUnit}
                  yLabel="Hauteur manométrique H"
                  yUnit="m"
                  series={[
                    {
                      id: 'base',
                      name: `Nominale (${study.ratedSpeedRpm || '?'} tr/min, ${study.impellerDiameterMm || '?'} mm)`,
                      points: analysis.points.map((p) => ({ x: p.qUser, y: p.hM })),
                      color: '#0284c7',
                      mode: 'line+markers',
                    },
                    {
                      id: 'aff',
                      name: `Transposée (${targetSpeedRpm} tr/min, ${targetDiameterMm} mm)`,
                      points: affinity.transformedPoints.map((p) => ({ x: p.q, y: p.h })),
                      color: '#7c3aed',
                      mode: 'line+markers',
                    },
                    {
                      id: 'net',
                      name: 'Réseau H_res(Q)',
                      points: (affinity.transformedPoints.length > 0
                        ? affinity.transformedPoints
                        : analysis.points.map((p) => ({ q: p.qUser }))
                      )
                        .map((p) => ({
                          x: p.q,
                          y: computeNetworkHeadM(
                            p.q,
                            study.qUnit,
                            study.network,
                            study.fluidDensityKgM3,
                            study.fluidViscosityPaS,
                            settings.gravity
                          ),
                        }))
                        .filter((p): p is { x: number; y: number } => p.y !== null),
                      color: '#dc2626',
                      mode: 'line',
                      dashed: true,
                    },
                  ]}
                  allowRegression={false}
                  useFrenchComma={settings.useFrenchComma}
                  exportFilePrefix="pompe_affinite"
                />
              </div>
            </div>
          )}

          {/* SUBTAB 3: Series / Parallel */}
          {subTab === 'combine' && analysis && combinedResults && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 rounded-[14px] bg-[var(--surface)] border border-[var(--separator)]">
                  <MathFormula
                    latex="Q_{\text{série}} = Q_A = Q_B, \quad H_{\text{série}}(Q) = H_A(Q) + H_B(Q)"
                    block
                    align="left"
                    caption="Couplage en série (gain de HMT)"
                    copyable
                  />
                </div>
                <div className="p-4 rounded-[14px] bg-[var(--surface)] border border-[var(--separator)]">
                  <MathFormula
                    latex="H_{\text{parallèle}} = H_A = H_B, \quad Q_{\text{parallèle}}(H) = Q_A(H) + Q_B(H)"
                    block
                    align="left"
                    caption="Couplage en parallèle (gain de débit)"
                    copyable
                  />
                </div>
              </div>

              <div className="group-list">
                <div className="group-row flex-wrap">
                  <span className="text-[15px] text-[var(--label-2)]">Pompe A</span>
                  <span className="text-[15px] font-semibold text-[var(--label)]">{study.name}</span>
                </div>
                <div className="group-row flex-col items-stretch sm:flex-row sm:items-center gap-2 py-2">
                  <label htmlFor="pump-b-select" className="text-[15px] font-medium text-[var(--label)] shrink-0">
                    Pompe B à associer
                  </label>
                  <select
                    id="pump-b-select"
                    value={secondStudy?.id || ''}
                    onChange={(e) => setSecondPumpId(e.target.value)}
                    className="w-full sm:max-w-[320px] sm:ml-auto min-h-[44px] px-2.5 text-[17px] sm:text-[15px] rounded-lg border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)] cursor-pointer"
                  >
                    {studies.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {[...combinedResults.series.warnings, ...combinedResults.parallel.warnings].map((w, i) => (
                <div
                  key={i}
                  className="px-4 py-3 rounded-[14px] border border-[var(--separator)] bg-[var(--surface)] text-[14px] text-[var(--label-2)]"
                >
                  {w}
                </div>
              ))}

              <Pump3DViewer
                mode="series_parallel"
                combineMode={combine3dMode}
                onChangeCombineMode={setCombine3dMode}
                pumpName={study.name}
                secondPumpName={secondStudy?.name}
                ratedRpm={study.ratedSpeedRpm}
                impellerDiameterMm={study.impellerDiameterMm}
                qDisplay={analysis.operatingPoint.found ? analysis.operatingPoint.qUser : null}
                qUnit={study.qUnit}
                hOpM={analysis.operatingPoint.found ? analysis.operatingPoint.hM : null}
                npshaM={analysis.operatingPoint.npshaM ?? analysis.npshaAtZeroFlowM}
                npshrM={analysis.operatingPoint.npshrM}
                useFrenchComma={settings.useFrenchComma}
                height={340}
              />

              <ScientificChart
                title="Comparaison et associations en série / parallèle"
                subtitle="Série (débit identique, hauteurs additionnées) · Parallèle (hauteur identique, débits additionnés avec clapet anti-retour)."
                xLabel="Débit volumique Q"
                xUnit={study.qUnit}
                yLabel="Hauteur manométrique H"
                yUnit="m"
                series={[
                  {
                    id: 'pump_a',
                    name: `Pompe A (${study.name})`,
                    points: analysis.sampledPumpCurve.map((p) => ({ x: p.q, y: p.h })),
                    color: '#0284c7',
                    mode: 'line',
                  },
                  ...(secondStudy && secondStudy.id !== study.id && secondAnalysis?.canAnalyze
                    ? [
                        {
                          id: 'pump_b',
                          name: `Pompe B (${secondStudy.name})`,
                          points: secondAnalysis.sampledPumpCurve.map((p) => ({ x: p.q, y: p.h })),
                          color: '#0ea5e9',
                          mode: 'line' as const,
                          dashed: true,
                        },
                      ]
                    : []),
                  {
                    id: 'series',
                    name: 'Association en SÉRIE (A + B en H)',
                    points: combinedResults.series.points.map((p) => ({ x: p.q, y: p.h })),
                    color: '#7c3aed',
                    mode: 'line',
                  },
                  {
                    id: 'parallel',
                    name: 'Association en PARALLÈLE (A + B en Q)',
                    points: combinedResults.parallel.points.map((p) => ({ x: p.q, y: p.h })),
                    color: '#059669',
                    mode: 'line',
                  },
                  {
                    id: 'net_comb',
                    name: 'Courbe résistante réseau H_res(Q)',
                    points: (combinedResults.parallel.points.length > 0
                      ? combinedResults.parallel.points
                      : analysis.sampledPumpCurve
                    )
                      .map((p) => ({
                        x: p.q,
                        y: computeNetworkHeadM(
                          p.q,
                          study.qUnit,
                          study.network,
                          study.fluidDensityKgM3,
                          study.fluidViscosityPaS,
                          settings.gravity
                        ),
                      }))
                      .filter((p): p is { x: number; y: number } => p.y !== null),
                    color: '#dc2626',
                    mode: 'line',
                    dashed: true,
                  },
                ]}
                allowRegression={false}
                useFrenchComma={settings.useFrenchComma}
                exportFilePrefix="pompe_serie_parallele"
              />
            </div>
          )}

          {/* SUBTAB 4: NPSHa & Cavitation */}
          {subTab === 'npsh' && analysis && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <div className="lg:col-span-4 space-y-4">
                <div className="p-4 rounded-[14px] bg-[var(--surface)] border border-[var(--separator)]">
                  <MathFormula
                    latex="\mathrm{NPSH}_a(Q) = \frac{p_{\text{atm}} + p_{\text{rel}} - p_v(T)}{\rho g} + z_{\text{asp}} - h_{f,\text{asp}}(Q)"
                    block
                    align="left"
                    caption="Critère de non-cavitation : NPSHa ≥ NPSHr + 0,5 m"
                    copyable
                  />
                </div>
                <div className="group-list">
                  <div className="group-row">
                    <label htmlFor="npsh-ptank" className="text-[15px] font-medium text-[var(--label)]">
                      <MathText text={"Pression cuve $p_{\\text{rel}}$ (kPa)"} />
                    </label>
                    <input
                      id="npsh-ptank"
                      type="number"
                      inputMode="decimal"
                      step="1"
                      value={study.suction.pTankRelKpa}
                      onChange={(e) =>
                        onSaveStudy({
                          ...study,
                          suction: { ...study.suction, pTankRelKpa: Number(e.target.value) || 0 },
                        })
                      }
                      className="w-24 min-h-[44px] px-2.5 text-right text-[17px] font-mono tabular-nums rounded-lg border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)]"
                    />
                  </div>
                  <div className="group-row">
                    <label htmlFor="npsh-pv" className="text-[15px] font-medium text-[var(--label)]">
                      <MathText text={"Tension vapeur $p_v$ (kPa)"} />
                    </label>
                    <input
                      id="npsh-pv"
                      type="number"
                      inputMode="decimal"
                      step="0.1"
                      value={study.suction.vaporPressureKpa}
                      onChange={(e) =>
                        onSaveStudy({
                          ...study,
                          suction: {
                            ...study.suction,
                            vaporPressureKpa: Math.max(0, Number(e.target.value) || 0),
                          },
                        })
                      }
                      className="w-24 min-h-[44px] px-2.5 text-right text-[17px] font-mono tabular-nums rounded-lg border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)]"
                    />
                  </div>
                  <div className="group-row">
                    <label htmlFor="npsh-z" className="text-[15px] font-medium text-[var(--label)]">
                      <MathText text={"Cote aspiration $z_{\\text{asp}}$ (m)"} />
                    </label>
                    <input
                      id="npsh-z"
                      type="number"
                      inputMode="decimal"
                      step="0.25"
                      value={study.suction.zSuctionM}
                      onChange={(e) =>
                        onSaveStudy({
                          ...study,
                          suction: { ...study.suction, zSuctionM: Number(e.target.value) || 0 },
                        })
                      }
                      className="w-24 min-h-[44px] px-2.5 text-right text-[17px] font-mono tabular-nums rounded-lg border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)]"
                    />
                  </div>
                  <div className="group-row">
                    <label htmlFor="npsh-dyn-toggle" className="text-[15px] font-medium text-[var(--label)]">
                      <MathText text={"Pertes aspiration dynamiques $J_{\\text{asp}}(Q)$"} />
                    </label>
                    <input
                      id="npsh-dyn-toggle"
                      type="checkbox"
                      checked={Boolean(study.suction.useDynamicSuctionLoss)}
                      onChange={(e) =>
                        onSaveStudy({
                          ...study,
                          suction: {
                            ...study.suction,
                            useDynamicSuctionLoss: e.target.checked,
                            suctionPipeDiameterMm: study.suction.suctionPipeDiameterMm ?? study.network.pipeDiameterMm,
                            suctionPipeLengthM: study.suction.suctionPipeLengthM ?? 10,
                            suctionRoughnessMm: study.suction.suctionRoughnessMm ?? study.network.roughnessMm,
                            suctionKSingular: study.suction.suctionKSingular ?? 1.5,
                          },
                        })
                      }
                      className="w-5 h-5 accent-[var(--tint)] cursor-pointer"
                    />
                  </div>
                  {!study.suction.useDynamicSuctionLoss ? (
                    <div className="group-row">
                      <label htmlFor="npsh-hf" className="text-[15px] font-medium text-[var(--label)]">
                        <MathText text={"Pertes aspiration constantes $h_f$ (m)"} />
                      </label>
                      <input
                        id="npsh-hf"
                        type="number"
                        inputMode="decimal"
                        step="0.1"
                        value={study.suction.hfSuctionM}
                        onChange={(e) =>
                          onSaveStudy({
                            ...study,
                            suction: {
                              ...study.suction,
                              hfSuctionM: Math.max(0, Number(e.target.value) || 0),
                            },
                          })
                        }
                        className="w-24 min-h-[44px] px-2.5 text-right text-[17px] font-mono tabular-nums rounded-lg border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)]"
                      />
                    </div>
                  ) : (
                    <>
                      <div className="group-row">
                        <label htmlFor="npsh-sd" className="text-[15px] font-medium text-[var(--label)]">
                          <MathText text={"Diamètre aspiration $D_{\\text{asp}}$ (mm)"} />
                        </label>
                        <input
                          id="npsh-sd"
                          type="number"
                          inputMode="decimal"
                          value={study.suction.suctionPipeDiameterMm ?? study.network.pipeDiameterMm}
                          onChange={(e) =>
                            onSaveStudy({
                              ...study,
                              suction: {
                                ...study.suction,
                                suctionPipeDiameterMm: Math.max(5, Number(e.target.value) || 50),
                              },
                            })
                          }
                          className="w-24 min-h-[44px] px-2.5 text-right text-[17px] font-mono tabular-nums rounded-lg border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)]"
                        />
                      </div>
                      <div className="group-row">
                        <label htmlFor="npsh-sl" className="text-[15px] font-medium text-[var(--label)]">
                          <MathText text={"Longueur aspiration $L_{\\text{asp}}$ (m)"} />
                        </label>
                        <input
                          id="npsh-sl"
                          type="number"
                          inputMode="decimal"
                          value={study.suction.suctionPipeLengthM ?? 10}
                          onChange={(e) =>
                            onSaveStudy({
                              ...study,
                              suction: {
                                ...study.suction,
                                suctionPipeLengthM: Math.max(0, Number(e.target.value) || 0),
                              },
                            })
                          }
                          className="w-24 min-h-[44px] px-2.5 text-right text-[17px] font-mono tabular-nums rounded-lg border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)]"
                        />
                      </div>
                      <div className="group-row">
                        <label htmlFor="npsh-seps" className="text-[15px] font-medium text-[var(--label)]">
                          <MathText text={"Rugosité $\\varepsilon_{\\text{asp}}$ (mm)"} />
                        </label>
                        <input
                          id="npsh-seps"
                          type="number"
                          inputMode="decimal"
                          step="0.005"
                          value={study.suction.suctionRoughnessMm ?? study.network.roughnessMm}
                          onChange={(e) =>
                            onSaveStudy({
                              ...study,
                              suction: {
                                ...study.suction,
                                suctionRoughnessMm: Math.max(0, Number(e.target.value) || 0),
                              },
                            })
                          }
                          className="w-24 min-h-[44px] px-2.5 text-right text-[17px] font-mono tabular-nums rounded-lg border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)]"
                        />
                      </div>
                      <div className="group-row">
                        <label htmlFor="npsh-sk" className="text-[15px] font-medium text-[var(--label)]">
                          <MathText text={"Singularités $\\sum K_{\\text{asp}}$ (-)"} />
                        </label>
                        <input
                          id="npsh-sk"
                          type="number"
                          inputMode="decimal"
                          step="0.5"
                          value={study.suction.suctionKSingular ?? 1.5}
                          onChange={(e) =>
                            onSaveStudy({
                              ...study,
                              suction: {
                                ...study.suction,
                                suctionKSingular: Math.max(0, Number(e.target.value) || 0),
                              },
                            })
                          }
                          className="w-24 min-h-[44px] px-2.5 text-right text-[17px] font-mono tabular-nums rounded-lg border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)]"
                        />
                      </div>
                    </>
                  )}
                </div>

                <div className="group-list">
                  <div className="group-row">
                    <span className="text-[15px] text-[var(--label-2)]">
                      <MathText text={study.suction.useDynamicSuctionLoss ? '$\\mathrm{NPSH}_a$ statique ($Q = 0$)' : '$\\mathrm{NPSH}_a$ disponible'} />
                    </span>
                    <span className="text-2xl font-bold font-mono tabular-nums text-[var(--water)]">
                      {fmt(analysis.npshaAtZeroFlowM, 2)} m
                    </span>
                  </div>
                  {analysis.operatingPoint.npshrM !== null && (
                    <div className="group-row">
                      <span className="text-[15px] text-[var(--label-2)]">Marge au pt de fonct.</span>
                      <span
                        className={`text-[19px] font-bold font-mono tabular-nums ${
                          (analysis.operatingPoint.cavitationMarginM ?? 0) < 0.5
                            ? 'text-[var(--warn)]'
                            : 'text-[var(--water)]'
                        }`}
                      >
                        {fmt(analysis.operatingPoint.cavitationMarginM, 2)} m
                      </span>
                    </div>
                  )}
                  <div className="group-row">
                    <span className="text-[15px] text-[var(--label-2)]">
                      <MathText text={"$Q_{\\max}$ (marge $\\ge 0{,}5\\text{ m}$)"} />
                    </span>
                    <span className="text-[17px] font-bold font-mono tabular-nums text-[var(--label)]">
                      {analysis.qMaxCavitationUser != null
                        ? `${fmt(analysis.qMaxCavitationUser, 1)} ${study.qUnit}`
                        : 'Non atteint sur la plage'}
                    </span>
                  </div>
                </div>

                <div className="p-3.5 rounded-[14px] border border-[var(--separator)] bg-[var(--surface)] text-[13px] text-[var(--label-2)] leading-relaxed">
                  <strong className="text-[var(--label)]">Règle de sécurité (Saker Ouargli, diapo 46) :</strong>{' '}
                  <MathText text={"Ne jamais placer de vanne de réglage ou d’isolement à l’aspiration (elle crée des pertes $\\Delta h_{\\text{asp}}$ faisant chuter $\\mathrm{NPSH}_a$). Le réglage du débit par vannage doit toujours s’effectuer au refoulement."} />
                </div>
              </div>

              <div className="lg:col-span-8 space-y-6">
                <Pump3DViewer
                  mode="cavitation"
                  pumpName={study.name}
                  ratedRpm={study.ratedSpeedRpm}
                  impellerDiameterMm={study.impellerDiameterMm}
                  qDisplay={analysis.operatingPoint.found ? analysis.operatingPoint.qUser : null}
                  qUnit={study.qUnit}
                  hOpM={analysis.operatingPoint.found ? analysis.operatingPoint.hM : null}
                  npshaM={analysis.operatingPoint.npshaM ?? analysis.npshaAtZeroFlowM}
                  npshrM={analysis.operatingPoint.npshrM}
                  useFrenchComma={settings.useFrenchComma}
                  height={330}
                />

                {!analysis.fitNpshr ? (
                  <div className="bg-[var(--surface)] border border-[var(--separator)] rounded-[14px] p-10 text-center text-[15px] text-[var(--label-2)]">
                    Saisissez au moins 3 valeurs de NPSHr constructeur dans le tableau pour tracer la comparaison NPSHr(Q) vs NPSHa(Q).
                  </div>
                ) : (
                  <ScientificChart
                    title="Vérification de non-cavitation : NPSHa(Q) vs NPSHr(Q) + 0,5 mCE"
                    subtitle="Zone sûre tant que NPSHa(Q) reste au-dessus de NPSHr(Q) + 0,5 mCE (limite Q_max)."
                    xLabel="Débit volumique Q"
                    xUnit={study.qUnit}
                    yLabel="NPSH"
                    yUnit="m"
                    series={[
                      {
                        id: 'npshr_fit',
                        name: 'NPSHr(Q) requis constructeur',
                        points: analysis.sampledPumpCurve
                          .filter((p) => p.npshr !== null)
                          .map((p) => ({ x: p.q, y: p.npshr! })),
                        color: '#dc2626',
                        mode: 'line',
                      },
                      {
                        id: 'npshr_margin',
                        name: 'Seuil sécurité NPSHr(Q) + 0,5 m',
                        points: analysis.sampledPumpCurve
                          .filter((p) => p.npshrWithMargin != null)
                          .map((p) => ({ x: p.q, y: p.npshrWithMargin! })),
                        color: '#d97706',
                        mode: 'line',
                        dashed: true,
                      },
                      {
                        id: 'npshr_pts',
                        name: 'Points NPSHr saisis',
                        points: analysis.points
                          .filter((p) => p.npshrM !== null)
                          .map((p) => ({ x: p.qUser, y: p.npshrM! })),
                        color: '#991b1b',
                        mode: 'scatter',
                      },
                      {
                        id: 'npsha_line',
                        name: study.suction.useDynamicSuctionLoss
                          ? 'NPSHa(Q) dynamique installation'
                          : 'NPSHa disponible installation',
                        points: analysis.sampledPumpCurve.map((p) => ({
                          x: p.q,
                          y: p.npsha ?? analysis.npshaAtZeroFlowM,
                        })),
                        color: '#059669',
                        mode: 'line',
                      },
                    ]}
                    markers={
                      analysis.qMaxCavitationUser != null
                        ? [
                            {
                              x: analysis.qMaxCavitationUser,
                              y:
                                analysis.sampledPumpCurve.reduce((best, cur) =>
                                  Math.abs(cur.q - analysis.qMaxCavitationUser!) <
                                  Math.abs(best.q - analysis.qMaxCavitationUser!)
                                    ? cur
                                    : best
                                ).npsha ?? analysis.npshaAtZeroFlowM,
                              label: `Q_max = ${analysis.qMaxCavitationUser.toFixed(1)} ${study.qUnit}`,
                              color: '#d97706',
                            },
                          ]
                        : []
                    }
                    allowRegression={false}
                    useFrenchComma={settings.useFrenchComma}
                    exportFilePrefix="pompe_npsh"
                  />
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
