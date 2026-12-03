import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Beaker,
  CheckCircle2,
  FileSpreadsheet,
  MessageSquareText,
  Plus,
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
import { formatScientific } from '../../physics/units/units';
import { TutorContext } from '../../services/ai/tutorClient';
import { FluidLabSettings } from '../../services/storage/localStore';
import { ScientificChart } from '../../components/scientific/ScientificChart';
import { MathFormula } from '../../components/scientific/MathFormula';
import { PumpSystemSchematic } from '../../components/scientific/HydraulicSchematics';
import { FluidTemperaturePicker } from '../../components/scientific/FluidTemperaturePicker';

interface PumpAnalysisViewProps {
  studies: PumpStudyRecord[];
  activeStudyId: string | null;
  onSelectStudyId: (id: string) => void;
  onSaveStudy: (study: PumpStudyRecord) => void;
  onDeleteStudy: (id: string) => void;
  settings: FluidLabSettings;
  onAskTutor: (ctx: TutorContext) => void;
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
  onAskTutor,
  onSendToReport,
}: PumpAnalysisViewProps) {
  const [subTab, setSubTab] = useState<'operating' | 'affinity' | 'combine' | 'npsh'>('operating');
  const [showFluidTemp, setShowFluidTemp] = useState(false);

  // Affinity local controls
  const [targetSpeedRpm, setTargetSpeedRpm] = useState(1750);
  const [targetDiameterMm, setTargetDiameterMm] = useState(250);
  const [trimModel, setTrimModel] = useState<'constant_width_trim' | 'full_geometric_3d'>('constant_width_trim');

  // Series / Parallel comparison pump
  const [secondPumpId, setSecondPumpId] = useState<string>(studies[0]?.id || '');

  const study = useMemo(
    () => studies.find((s) => s.id === activeStudyId) || studies[0] || null,
    [studies, activeStudyId]
  );

  const fmt = (val: number | null, d: number = settings.decimals) =>
    val === null || !Number.isFinite(val) ? 'Non fourni' : formatScientific(val, d, settings.useFrenchComma);

  const analysis = useMemo(() => {
    if (!study) return null;
    return analyzePumpStudy(study, settings.gravity);
  }, [study, settings.gravity]);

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

  const handleAskTutorAboutPump = () => {
    if (!study || !analysis) return;
    const op = analysis.operatingPoint;
    onAskTutor({
      source: 'pump',
      toolTitle: `Analyse pompe : ${study.name}`,
      formulaLatex: 'H_{pompe}(Q_{op}) = H_{reseau}(Q_{op}), \\quad P_{hyd} = \\rho g Q H',
      assumptions: [
        `Fluide : ${study.fluidName} (ρ = ${study.fluidDensityKgM3} kg/m³)`,
        `Vitesse nominale N = ${study.ratedSpeedRpm ?? 'non renseignée'} tr/min ; Roue D = ${study.impellerDiameterMm ?? 'non renseigné'} mm`,
        `Provenance des points : ${PROVENANCE_LABELS[study.provenance]}`,
      ],
      inputs: analysis.points.slice(0, 8).map((p, idx) => ({
        label: `Point ${idx + 1} (Q / H / η)`,
        symbol: `P_${idx + 1}`,
        value: p.qUser,
        unit: `${study.qUnit} → ${p.hM} m${p.etaPercent !== null ? ` · η=${p.etaPercent.toFixed(1)}%` : ''}`,
      })),
      result: op.found && op.qUser !== null && op.hM !== null
        ? {
            label: 'Point de fonctionnement',
            symbol: '(Q_{op}, H_{op})',
            value: op.qUser,
            unit: `${study.qUnit} @ ${op.hM.toFixed(2)} m`,
            categoryLabel: op.etaPercent !== null ? `η = ${op.etaPercent.toFixed(1)} %` : undefined,
          }
        : undefined,
      warnings: [...analysis.missingData, ...analysis.warnings],
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            Machines hydrauliques et Pompes
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Courbes H(Q), P(Q), η(Q) et NPSHr(Q), intersection réseau (Darcy-Weisbach), lois d’affinité, série/parallèle et cavitation. Aucune courbe constructeur fabriquée.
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
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg bg-sky-600 hover:bg-sky-700 text-white cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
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
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 cursor-pointer"
          >
            <Beaker className="w-3.5 h-3.5 text-sky-600" />
            <span>Exemple pompe (démonstration)</span>
          </button>
          {study && (
            <>
              <button
                type="button"
                onClick={() => onSendToReport(study)}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 cursor-pointer"
              >
                <FileSpreadsheet className="w-3.5 h-3.5 text-sky-600" />
                <span>Rapport technique</span>
              </button>
              <button
                type="button"
                onClick={handleAskTutorAboutPump}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 cursor-pointer"
              >
                <MessageSquareText className="w-3.5 h-3.5" />
                <span>Analyser avec l’IA</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* Study Switcher Bar */}
      {studies.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3">
          <span className="text-xs font-medium text-slate-500 px-1">Études enregistrées :</span>
          {studies.map((s) => (
            <div key={s.id} className="inline-flex items-center gap-1">
              <button
                type="button"
                onClick={() => {
                  onSelectStudyId(s.id);
                  setTargetSpeedRpm(s.ratedSpeedRpm || 1450);
                  setTargetDiameterMm(s.impellerDiameterMm || 220);
                }}
                className={`px-3 py-1.5 text-xs rounded-lg border cursor-pointer ${
                  study?.id === s.id
                    ? 'bg-sky-50 dark:bg-sky-950/40 border-sky-300 text-sky-700 dark:text-sky-300 font-medium'
                    : 'border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
                }`}
              >
                {s.name}
              </button>
              <button
                type="button"
                onClick={() => onDeleteStudy(s.id)}
                aria-label={`Supprimer ${s.name}`}
                className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}

      {!study ? (
        <div className="bg-white dark:bg-slate-900 border border-dashed border-slate-300 dark:border-slate-700 rounded-xl p-10 text-center space-y-3">
          <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
            Aucune étude de pompe active.
          </p>
          <p className="text-xs text-slate-500 max-w-xl mx-auto">
            Créez une nouvelle pompe pour saisir vos points constructeur (Q, H, P, η, NPSHr), importez un fichier CSV/XLSX depuis l’onglet Données, ou chargez l’exemple de démonstration.
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Metadata & Editable Characteristic Table */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Metadata & Fluid */}
            <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-sm text-slate-900 dark:text-white">
                  Identification & Conditions d’essai
                </span>
                <span className="text-[11px] text-slate-500">{PROVENANCE_LABELS[study.provenance]}</span>
              </div>

              <div>
                <label className="block text-slate-500 mb-1">Nom de l’étude / Pompe</label>
                <input
                  type="text"
                  value={study.name}
                  onChange={(e) => onSaveStudy({ ...study, name: e.target.value })}
                  className="w-full px-2.5 py-1.5 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-500 mb-1">Constructeur / Banc</label>
                  <input
                    type="text"
                    value={study.manufacturer}
                    onChange={(e) => onSaveStudy({ ...study, manufacturer: e.target.value })}
                    placeholder="Ex. KSB / Banc labo"
                    className="w-full px-2.5 py-1.5 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
                  />
                </div>
                <div>
                  <label className="block text-slate-500 mb-1">Référence / Source</label>
                  <input
                    type="text"
                    value={study.modelRef}
                    onChange={(e) => onSaveStudy({ ...study, modelRef: e.target.value })}
                    placeholder="Ex. Etaline 80-250"
                    className="w-full px-2.5 py-1.5 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-slate-500 mb-1">Vitesse N₁ (tr/min)</label>
                  <input
                    type="number"
                    value={study.ratedSpeedRpm ?? ''}
                    onChange={(e) =>
                      onSaveStudy({
                        ...study,
                        ratedSpeedRpm: e.target.value === '' ? null : Number(e.target.value),
                      })
                    }
                    className="w-full px-2.5 py-1.5 font-mono rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
                  />
                </div>
                <div>
                  <label className="block text-slate-500 mb-1">Roue D₁ (mm)</label>
                  <input
                    type="number"
                    value={study.impellerDiameterMm ?? ''}
                    onChange={(e) =>
                      onSaveStudy({
                        ...study,
                        impellerDiameterMm: e.target.value === '' ? null : Number(e.target.value),
                      })
                    }
                    className="w-full px-2.5 py-1.5 font-mono rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
                  />
                </div>
                <div>
                  <label className="block text-slate-500 mb-1">Unité de débit</label>
                  <select
                    value={study.qUnit}
                    onChange={(e) =>
                      onSaveStudy({ ...study, qUnit: e.target.value as PumpStudyRecord['qUnit'] })
                    }
                    className="w-full px-2 py-1.5 font-mono rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
                  >
                    <option value="m3/h">m³/h</option>
                    <option value="L/s">L/s</option>
                    <option value="L/min">L/min</option>
                    <option value="m3/s">m³/s</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-slate-500 mb-1">Fluide pompé</label>
                  <select
                    value={FLUID_PRESETS.find((f) => f.name === study.fluidName)?.id || 'custom'}
                    onChange={(e) => {
                      const fl = FLUID_PRESETS.find((f) => f.id === e.target.value);
                      if (!fl) return;
                      onSaveStudy({
                        ...study,
                        fluidName: fl.name,
                        fluidDensityKgM3: fl.density,
                        fluidViscosityPaS: fl.dynamicViscosity,
                        suction: { ...study.suction, vaporPressureKpa: fl.vaporPressurePa / 1000 },
                      });
                    }}
                    className="w-full px-2 py-1.5 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
                  >
                    {FLUID_PRESETS.filter((f) => f.category === 'liquide').map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.name}
                      </option>
                    ))}
                    <option value="custom">Personnalisé</option>
                  </select>
                </div>
                <div>
                  <label className="block text-slate-500 mb-1">ρ (kg/m³)</label>
                  <input
                    type="number"
                    step="0.1"
                    value={study.fluidDensityKgM3}
                    onChange={(e) =>
                      onSaveStudy({ ...study, fluidDensityKgM3: Number(e.target.value) || 998.2 })
                    }
                    className="w-full px-2.5 py-1.5 font-mono rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
                  />
                </div>
                <div>
                  <label className="block text-slate-500 mb-1">Pression atm (kPa)</label>
                  <input
                    type="number"
                    step="0.1"
                    value={study.suction.pAtmKpa}
                    onChange={(e) =>
                      onSaveStudy({
                        ...study,
                        suction: { ...study.suction, pAtmKpa: Number(e.target.value) || 101.325 },
                      })
                    }
                    className="w-full px-2.5 py-1.5 font-mono rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
                  />
                </div>
              </div>

              <div className="pt-1 flex items-center justify-between">
                <span className="text-[11px] text-slate-500">
                  μ = {study.fluidViscosityPaS.toExponential(2)} Pa·s · p_v = {study.suction.vaporPressureKpa.toFixed(2)} kPa
                </span>
                <button
                  type="button"
                  onClick={() => setShowFluidTemp((v) => !v)}
                  className="text-[11px] font-medium text-sky-700 dark:text-sky-400 hover:underline cursor-pointer"
                >
                  {showFluidTemp ? 'Masquer f(T)' : 'Ajuster fluide f(T)'}
                </button>
              </div>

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
            <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                    Tableau des points constructeur / banc d’essai
                  </h2>
                  <p className="text-[11px] text-slate-500">
                    Si P_abs est fourni sans η, η = ρgQH / P_abs est calculé automatiquement (et réciproquement). Les champs vides restent marqués non fournis.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleAddPoint}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Point</span>
                </button>
              </div>

              <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-lg">
                <table className="w-full text-xs text-left">
                  <thead className="bg-slate-50 dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800 text-slate-500">
                    <tr>
                      <th className="py-2 px-2">Q ({study.qUnit})</th>
                      <th className="py-2 px-2">H (m)</th>
                      <th className="py-2 px-2">P_abs ({study.pUnit})</th>
                      <th className="py-2 px-2">η (%)</th>
                      <th className="py-2 px-2">NPSHr (m)</th>
                      <th className="py-2 px-2">η calculé / source</th>
                      <th className="py-2 px-1"></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-slate-800 font-mono tabular-nums">
                    {study.points.map((pt) => {
                      const hydrated = analysis?.points.find((hp) => hp.id === pt.id);
                      return (
                        <tr key={pt.id}>
                          {(['q', 'h', 'pAbs', 'etaPercent', 'npshr'] as const).map((field) => (
                            <td key={field} className="p-1">
                              <input
                                type="text"
                                value={pt[field] === null ? '' : String(pt[field])}
                                onChange={(e) => updatePoint(pt.id, field, e.target.value)}
                                placeholder="—"
                                className="w-20 px-2 py-1 text-xs rounded border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950"
                              />
                            </td>
                          ))}
                          <td className="py-1 px-2 text-[11px] font-sans">
                            {hydrated?.etaPercent !== null && hydrated?.etaPercent !== undefined ? (
                              <span className={hydrated.etaSource === 'calculated' ? 'text-sky-700 dark:text-sky-400' : 'text-emerald-700 dark:text-emerald-400'}>
                                {hydrated.etaPercent.toFixed(1)} % ({hydrated.etaSource === 'calculated' ? 'calculé' : 'saisi'})
                              </span>
                            ) : (
                              <span className="text-slate-400">Non fourni</span>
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
                              className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* Missing Data & Physical Warnings */}
          {analysis && (analysis.missingData.length > 0 || analysis.warnings.length > 0) && (
            <div className="space-y-2">
              {analysis.missingData.map((msg, i) => (
                <div
                  key={`miss-${i}`}
                  className="flex items-start gap-2 px-4 py-2.5 rounded-lg border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 text-xs text-amber-900 dark:text-amber-200"
                >
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>
                    <strong>Donnée absente / incomplète :</strong> {msg}
                  </span>
                </div>
              ))}
              {analysis.warnings.map((w, i) => (
                <div
                  key={`warn-${i}`}
                  className="flex items-start gap-2 px-4 py-2.5 rounded-lg border border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/30 text-xs text-rose-900 dark:text-rose-200"
                >
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{w}</span>
                </div>
              ))}
            </div>
          )}

          {/* Analysis Mode Tabs */}
          <div className="flex flex-wrap gap-1.5 p-1 bg-slate-200/70 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl w-fit">
            {[
              { id: 'operating' as const, label: '1. Courbes & Point de fonctionnement' },
              { id: 'affinity' as const, label: '2. Lois d’affinité (N, D)' },
              { id: 'combine' as const, label: '3. Série, Parallèle & Comparaison' },
              { id: 'npsh' as const, label: '4. NPSHa & Cavitation' },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setSubTab(t.id)}
                className={`px-3.5 py-2 text-xs font-medium rounded-lg transition-colors cursor-pointer ${
                  subTab === t.id
                    ? 'bg-white dark:bg-slate-800 text-sky-700 dark:text-sky-300 shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {/* SUBTAB 1: Operating Point + Network + H(Q) / P(Q) / eta(Q) */}
          {subTab === 'operating' && analysis && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Network Configuration & Operating KPIs */}
              <div className="lg:col-span-4 space-y-5">
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3 text-xs">
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                    Courbe résistante du réseau H_res(Q)
                  </h3>
                  <select
                    value={study.network.mode}
                    onChange={(e) =>
                      onSaveStudy({
                        ...study,
                        network: { ...study.network, mode: e.target.value as PumpStudyRecord['network']['mode'] },
                      })
                    }
                    className="w-full px-2.5 py-2 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
                  >
                    <option value="physical_pipe">Conduite réelle (Darcy-Weisbach + Colebrook)</option>
                    <option value="quadratic_k">Loi quadratique simplifiée (H_g + k·Q²)</option>
                  </select>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-slate-500 mb-1">Hauteur géométrique H_g (m)</label>
                      <input
                        type="number"
                        step="0.5"
                        value={study.network.staticHeadM}
                        onChange={(e) =>
                          onSaveStudy({
                            ...study,
                            network: { ...study.network, staticHeadM: Number(e.target.value) || 0 },
                          })
                        }
                        className="w-full px-2.5 py-1.5 font-mono rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-500 mb-1">Δp réservoirs p₂-p₁ (kPa)</label>
                      <input
                        type="number"
                        step="1"
                        value={study.network.deltaPressureKpa}
                        onChange={(e) =>
                          onSaveStudy({
                            ...study,
                            network: { ...study.network, deltaPressureKpa: Number(e.target.value) || 0 },
                          })
                        }
                        className="w-full px-2.5 py-1.5 font-mono rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
                      />
                    </div>
                  </div>

                  {study.network.mode === 'physical_pipe' ? (
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-slate-500 mb-1">Diamètre conduite D (mm)</label>
                        <input
                          type="number"
                          value={study.network.pipeDiameterMm}
                          onChange={(e) =>
                            onSaveStudy({
                              ...study,
                              network: { ...study.network, pipeDiameterMm: Math.max(5, Number(e.target.value) || 50) },
                            })
                          }
                          className="w-full px-2.5 py-1.5 font-mono rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
                        />
                      </div>
                      <div>
                        <label className="block text-slate-500 mb-1">Longueur L (m)</label>
                        <input
                          type="number"
                          value={study.network.pipeLengthM}
                          onChange={(e) =>
                            onSaveStudy({
                              ...study,
                              network: { ...study.network, pipeLengthM: Math.max(0, Number(e.target.value) || 0) },
                            })
                          }
                          className="w-full px-2.5 py-1.5 font-mono rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
                        />
                      </div>
                      <div>
                        <label className="block text-slate-500 mb-1">Rugosité ε (mm)</label>
                        <input
                          type="number"
                          step="0.005"
                          value={study.network.roughnessMm}
                          onChange={(e) =>
                            onSaveStudy({
                              ...study,
                              network: { ...study.network, roughnessMm: Math.max(0, Number(e.target.value) || 0) },
                            })
                          }
                          className="w-full px-2.5 py-1.5 font-mono rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
                        />
                      </div>
                      <div>
                        <label className="block text-slate-500 mb-1">Singularités ΣK (-)</label>
                        <input
                          type="number"
                          step="0.5"
                          value={study.network.kSingular}
                          onChange={(e) =>
                            onSaveStudy({
                              ...study,
                              network: { ...study.network, kSingular: Math.max(0, Number(e.target.value) || 0) },
                            })
                          }
                          className="w-full px-2.5 py-1.5 font-mono rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
                        />
                      </div>
                    </div>
                  ) : (
                    <div>
                      <label className="block text-slate-500 mb-1">Coefficient k (m / (m³/h)²)</label>
                      <input
                        type="number"
                        step="0.0005"
                        value={study.network.quadCoeffK}
                        onChange={(e) =>
                          onSaveStudy({
                            ...study,
                            network: { ...study.network, quadCoeffK: Math.max(0, Number(e.target.value) || 0) },
                          })
                        }
                        className="w-full px-2.5 py-1.5 font-mono rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
                      />
                    </div>
                  )}
                </div>

                {/* Operating Point Results */}
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                      Point de fonctionnement
                    </h3>
                    {analysis.operatingPoint.found && (
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-600">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Convergé</span>
                      </span>
                    )}
                  </div>

                  {!analysis.operatingPoint.found ? (
                    <p className="text-xs text-slate-600 dark:text-slate-400">
                      {analysis.operatingPoint.diagnostic}
                    </p>
                  ) : (
                    <div className="space-y-2 text-xs font-mono tabular-nums">
                      <div className="p-3 rounded-lg bg-sky-50 dark:bg-sky-950/30 border border-sky-200 dark:border-sky-800 flex justify-between">
                        <span className="font-sans text-slate-600 dark:text-slate-300">Débit Q_op</span>
                        <span className="font-bold text-sky-700 dark:text-sky-300">
                          {fmt(analysis.operatingPoint.qUser, 2)} {study.qUnit}
                        </span>
                      </div>
                      <div className="p-3 rounded-lg bg-sky-50 dark:bg-sky-950/30 border border-sky-200 dark:border-sky-800 flex justify-between">
                        <span className="font-sans text-slate-600 dark:text-slate-300">Hauteur H_op</span>
                        <span className="font-bold text-sky-700 dark:text-sky-300">
                          {fmt(analysis.operatingPoint.hM, 2)} m
                        </span>
                      </div>
                      <div className="flex justify-between py-1 border-b border-slate-100 dark:border-slate-800">
                        <span className="font-sans text-slate-500">Puissance hydraulique P_hyd</span>
                        <span>{fmt(analysis.operatingPoint.pHydKw, 2)} kW</span>
                      </div>
                      <div className="flex justify-between py-1 border-b border-slate-100 dark:border-slate-800">
                        <span className="font-sans text-slate-500">Puissance absorbée P_abs</span>
                        <span>{analysis.operatingPoint.pAbsKw !== null ? `${fmt(analysis.operatingPoint.pAbsKw, 2)} kW` : 'Non fournie'}</span>
                      </div>
                      <div className="flex justify-between py-1 border-b border-slate-100 dark:border-slate-800">
                        <span className="font-sans text-slate-500">Rendement η_op</span>
                        <span>{analysis.operatingPoint.etaPercent !== null ? `${fmt(analysis.operatingPoint.etaPercent, 1)} %` : 'Non fourni'}</span>
                      </div>
                      {analysis.operatingPoint.bepQUser !== null && (
                        <div className="flex justify-between py-1 border-b border-slate-100 dark:border-slate-800">
                          <span className="font-sans text-slate-500">BEP (Q_BEP / η_max)</span>
                          <span>
                            {fmt(analysis.operatingPoint.bepQUser, 1)} {study.qUnit} ({fmt(analysis.operatingPoint.bepEtaPercent, 1)} %)
                          </span>
                        </div>
                      )}
                      <div className="flex justify-between py-1">
                        <span className="font-sans text-slate-500">NPSHa / NPSHr</span>
                        <span>
                          {fmt(analysis.operatingPoint.npshaM, 2)} m / {analysis.operatingPoint.npshrM !== null ? `${fmt(analysis.operatingPoint.npshrM, 2)} m` : 'Non fourni'}
                        </span>
                      </div>
                    </div>
                  )}

                  {analysis.fitH && (
                    <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-1.5">
                      <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                        <span>Régression polynomiale</span>
                        <span className="font-mono font-semibold">R² = {analysis.fitH.r2.toFixed(4)}</span>
                      </div>
                      <div className="p-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 overflow-x-auto">
                        <MathFormula
                          latex={analysis.fitH.equationLatex.replace(/^y\(Q\)/, 'H(Q)')}
                          className="text-xs"
                        />
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Charts & Animated Synoptic Column */}
              <div className="lg:col-span-8 space-y-6">
                <PumpSystemSchematic
                  pumpName={study.name}
                  qDisplay={analysis.operatingPoint.found ? analysis.operatingPoint.qUser : null}
                  qUnit={study.qUnit}
                  hOpM={analysis.operatingPoint.found ? analysis.operatingPoint.hM : null}
                  ratedRpm={study.ratedSpeedRpm}
                  npshaM={analysis.operatingPoint.npshaM}
                  npshrM={analysis.operatingPoint.npshrM}
                  zSuctionM={study.suction.zSuctionM}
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
                        analysis.operatingPoint.found && analysis.operatingPoint.qUser !== null && analysis.operatingPoint.hM !== null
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
                  </>
                )}
              </div>
            </div>
          )}

          {/* SUBTAB 2: Affinity Laws */}
          {subTab === 'affinity' && analysis && affinity && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <div className="lg:col-span-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4 text-xs">
                <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                  Paramètres des lois d’affinité
                </h3>
                <div>
                  <label className="block text-slate-500 mb-1">
                    Vitesse cible N₂ (tr/min) [nominale : {study.ratedSpeedRpm ?? '—'}]
                  </label>
                  <input
                    type="number"
                    step="25"
                    value={targetSpeedRpm}
                    onChange={(e) => setTargetSpeedRpm(Number(e.target.value) || 0)}
                    className="w-full px-3 py-2 font-mono rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
                  />
                </div>
                <div>
                  <label className="block text-slate-500 mb-1">
                    Diamètre de roue cible D₂ (mm) [nominal : {study.impellerDiameterMm ?? '—'}]
                  </label>
                  <input
                    type="number"
                    step="5"
                    value={targetDiameterMm}
                    onChange={(e) => setTargetDiameterMm(Number(e.target.value) || 0)}
                    className="w-full px-3 py-2 font-mono rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
                  />
                </div>
                <div>
                  <label className="block text-slate-500 mb-1">Modèle de similitude diamètre</label>
                  <select
                    value={trimModel}
                    onChange={(e) =>
                      setTrimModel(e.target.value as 'constant_width_trim' | 'full_geometric_3d')
                    }
                    className="w-full px-2.5 py-2 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
                  >
                    <option value="constant_width_trim">Rognage à largeur constante (Q∝D, H∝D², P∝D³)</option>
                    <option value="full_geometric_3d">Similitude géométrique 3D (Q∝D³, H∝D², P∝D⁵)</option>
                  </select>
                </div>

                {affinity.assumptions.length > 0 && (
                  <ul className="list-disc pl-4 space-y-1 text-slate-600 dark:text-slate-400">
                    {affinity.assumptions.map((a, i) => (
                      <li key={i}>{a}</li>
                    ))}
                  </ul>
                )}
                {affinity.warnings.map((w, i) => (
                  <div key={i} className="p-2.5 rounded border border-amber-300 bg-amber-50 dark:bg-amber-950/30 text-amber-900 dark:text-amber-200">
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
                      points: (affinity.transformedPoints.length > 0 ? affinity.transformedPoints : analysis.points.map((p) => ({ q: p.qUser })))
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

          {/* SUBTAB 3: Series / Parallel & Multi-Pump Comparison */}
          {subTab === 'combine' && analysis && combinedResults && (
            <div className="space-y-4">
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 flex flex-wrap items-center gap-4 text-xs">
                <div>
                  <span className="text-slate-500">Pompe A : </span>
                  <strong className="text-slate-900 dark:text-white">{study.name}</strong>
                </div>
                <div className="flex items-center gap-2">
                  <label className="text-slate-500">Pompe B à associer / comparer :</label>
                  <select
                    value={secondStudy?.id || ''}
                    onChange={(e) => setSecondPumpId(e.target.value)}
                    className="px-2.5 py-1.5 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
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
                <div key={i} className="px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs text-slate-600 dark:text-slate-300">
                  {w}
                </div>
              ))}

              <ScientificChart
                title="Comparaison et associations en série / parallèle"
                subtitle="Série (débit identique, hauteurs additionnées) · Parallèle (hauteur identique, débits additionnés avec gestion du clapet anti-retour)."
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
              <div className="lg:col-span-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3 text-xs">
                <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                  Conditions à l’aspiration (NPSHa)
                </h3>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-slate-500 mb-1">Pression relative cuve (kPa)</label>
                    <input
                      type="number"
                      step="1"
                      value={study.suction.pTankRelKpa}
                      onChange={(e) =>
                        onSaveStudy({
                          ...study,
                          suction: { ...study.suction, pTankRelKpa: Number(e.target.value) || 0 },
                        })
                      }
                      className="w-full px-2.5 py-1.5 font-mono rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-500 mb-1">Tension vapeur p_v (kPa)</label>
                    <input
                      type="number"
                      step="0.1"
                      value={study.suction.vaporPressureKpa}
                      onChange={(e) =>
                        onSaveStudy({
                          ...study,
                          suction: { ...study.suction, vaporPressureKpa: Math.max(0, Number(e.target.value) || 0) },
                        })
                      }
                      className="w-full px-2.5 py-1.5 font-mono rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-500 mb-1">Charge géométrique z_asp (m)</label>
                    <input
                      type="number"
                      step="0.25"
                      value={study.suction.zSuctionM}
                      onChange={(e) =>
                        onSaveStudy({
                          ...study,
                          suction: { ...study.suction, zSuctionM: Number(e.target.value) || 0 },
                        })
                      }
                      className="w-full px-2.5 py-1.5 font-mono rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-500 mb-1">Pertes aspiration h_f,asp (m)</label>
                    <input
                      type="number"
                      step="0.1"
                      value={study.suction.hfSuctionM}
                      onChange={(e) =>
                        onSaveStudy({
                          ...study,
                          suction: { ...study.suction, hfSuctionM: Math.max(0, Number(e.target.value) || 0) },
                        })
                      }
                      className="w-full px-2.5 py-1.5 font-mono rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
                    />
                  </div>
                </div>
                <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 font-mono">
                  <div>NPSHa calculé : {fmt(analysis.npshaAtZeroFlowM, 2)} m</div>
                  {analysis.operatingPoint.npshrM !== null && (
                    <div className="mt-1">
                      Marge au pt de fonct. :{' '}
                      <span className={(analysis.operatingPoint.cavitationMarginM ?? 0) < 0.5 ? 'text-rose-600 font-bold' : 'text-emerald-600 font-bold'}>
                        {fmt(analysis.operatingPoint.cavitationMarginM, 2)} m
                      </span>
                    </div>
                  )}
                </div>
              </div>

              <div className="lg:col-span-8">
                {!analysis.fitNpshr ? (
                  <div className="bg-white dark:bg-slate-900 border border-dashed border-slate-300 dark:border-slate-700 rounded-xl p-10 text-center text-xs text-slate-500">
                    Saisissez au moins 3 valeurs de NPSHr constructeur dans le tableau pour tracer la comparaison NPSHr(Q) vs NPSHa.
                  </div>
                ) : (
                  <ScientificChart
                    title="Vérification de non-cavitation : NPSHa vs NPSHr(Q)"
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
                        name: 'NPSHa disponible installation',
                        points: analysis.sampledPumpCurve.map((p) => ({
                          x: p.q,
                          y: analysis.npshaAtZeroFlowM,
                        })),
                        color: '#059669',
                        mode: 'line',
                        dashed: true,
                      },
                    ]}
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
