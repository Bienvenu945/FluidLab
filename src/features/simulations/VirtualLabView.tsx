import { useMemo, useState } from 'react';
import { ChevronDown, HelpCircle } from 'lucide-react';
import { MathText } from '../../components/scientific/MathFormula';
import { useCurveRequest } from '../../hooks/useCurveApi';
import {
  fetchHydraulicProfile,
  fetchPipeSweep,
  fetchVenturiSweep,
} from '../../services/curveApi';
import {
  calculateBernoulli,
  calculateHeadLoss,
  calculateHydrostaticPressure,
  calculateVenturi,
} from '../../physics/calculations/engine';
import {
  CustomFluidSpec,
  DEFAULT_CUSTOM_FLUID,
  FlowGeometryType,
  FluidSourceMode,
  validateCustomFluidBounds,
} from '../../physics/fluids/customFluid';
import { FLUID_PRESETS, ROUGHNESS_PRESETS } from '../../physics/fluids/fluids';
import { formatScientific } from '../../physics/units/units';
import {
  FluidLabSettings,
  LabSnapshotRecord,
  TpReportRecord,
} from '../../services/storage/localStore';
import {
  EXPERIMENTS,
  LAB_FAQ_BY_EXP,
  LabExperimentId,
  LabThemeFilter,
} from './virtualLabData';
import {
  applyVirtualLabScenario,
  buildVirtualLabSnapshot,
  buildVirtualLabTpReport,
  getScenarioOptions,
} from './virtualLabScenarios';
import { VirtualLabControlsPanel } from './VirtualLabControlsPanel';
import { VirtualLabHeaderSection } from './VirtualLabHeaderSection';
import { VirtualLabStage } from './VirtualLabStage';

export type { LabExperimentId };

interface VirtualLabViewProps {
  activeExperiment: LabExperimentId;
  onSelectExperiment: (id: LabExperimentId) => void;
  settings: FluidLabSettings;
  onSaveSnapshot: (snapshot: LabSnapshotRecord) => void;
  onOpenHelp: () => void;
  onExportToTp: (draft: TpReportRecord) => void;
}

export function VirtualLabView({
  activeExperiment,
  onSelectExperiment,
  settings,
  onSaveSnapshot,
  onOpenHelp,
  onExportToTp,
}: VirtualLabViewProps) {
  const [themeFilter, setThemeFilter] = useState<LabThemeFilter>('all');
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);

  const [fluidMode, setFluidMode] = useState<FluidSourceMode>('preset');
  const [fluidId, setFluidId] = useState('water_20');
  const [customTempFluid, setCustomTempFluid] = useState<{
    name: string;
    density: number;
    dynamicViscosity: number;
    category: 'liquide' | 'gaz';
  } | null>(null);
  const [customFluid, setCustomFluid] = useState<CustomFluidSpec>(DEFAULT_CUSTOM_FLUID);
  const [customDensityUnit, setCustomDensityUnit] = useState<'kg/m3' | 'g/cm3'>('kg/m3');
  const [customViscUnit, setCustomViscUnit] = useState<'mPa.s' | 'Pa.s'>('mPa.s');
  const [customNuUnit, setCustomNuUnit] = useState<'mm2/s' | 'm2/s'>('mm2/s');

  const presetFluid = FLUID_PRESETS.find((f) => f.id === fluidId) || FLUID_PRESETS[0];
  const fluidValidation = useMemo(() => validateCustomFluidBounds(customFluid), [customFluid]);

  const fluid = useMemo(() => {
    if (fluidMode === 'custom') {
      return {
        ...presetFluid,
        name: customFluid.name.trim() || 'Fluide personnalisé',
        category: customFluid.category,
        density: Math.max(1e-4, customFluid.densityKgM3),
        dynamicViscosity: Math.max(1e-8, customFluid.dynamicViscosityPaS),
        colorHex: customFluid.colorHex,
        opacity: customFluid.opacity,
      };
    }
    if (fluidMode === 'temp' && customTempFluid) {
      return {
        ...presetFluid,
        ...customTempFluid,
        colorHex: customTempFluid.category === 'gaz' ? '#38bdf8' : '#0ea5e9',
        opacity: customTempFluid.category === 'gaz' ? 0.55 : 0.78,
      };
    }
    return {
      ...presetFluid,
      colorHex: presetFluid.id.includes('glycerin')
        ? '#f59e0b'
        : presetFluid.id.includes('oil')
          ? '#d97706'
          : presetFluid.category === 'gaz'
            ? '#7dd3fc'
            : '#0ea5e9',
      opacity: presetFluid.category === 'gaz' ? 0.55 : 0.78,
    };
  }, [fluidMode, presetFluid, customTempFluid, customFluid]);

  // Exp 1: Pipe Flow & 3D Geometry
  const [pipeD, setPipeD] = useState(80);
  const [pipeSecondaryD, setPipeSecondaryD] = useState(45);
  const [pipeQ, setPipeQ] = useState(12);
  const [pipeL, setPipeL] = useState(40);
  const [pipePInKpa, setPipePInKpa] = useState(250);
  const [flowGeometry, setFlowGeometry] = useState<FlowGeometryType>('straight');
  const [roughnessMode, setRoughnessMode] = useState<'preset' | 'custom'>('preset');
  const [roughnessId, setRoughnessId] = useState('steel_new');
  const [customRoughnessMm, setCustomRoughnessMm] = useState(0.045);
  const [kSing, setKSing] = useState(1.5);

  // Exp 2: Bernoulli
  const [bernD1, setBernD1] = useState(120);
  const [bernD2, setBernD2] = useState(65);
  const [bernQ, setBernQ] = useState(15);
  const [bernP1, setBernP1] = useState(220);
  const [bernZ2, setBernZ2] = useState(2.0);
  const [bernLoss, setBernLoss] = useState(0.3);

  // Exp 3: Venturi
  const [ventD1, setVentD1] = useState(100);
  const [ventD2, setVentD2] = useState(50);
  const [ventQ, setVentQ] = useState(9.5);
  const [ventCd, setVentCd] = useState(0.98);

  // Exp 4: Hydrostatics
  const [hydroH, setHydroH] = useState(6.5);
  const [hydroP0, setHydroP0] = useState(101.3);

  const roughnessObj = ROUGHNESS_PRESETS.find((r) => r.id === roughnessId) || ROUGHNESS_PRESETS[1];
  const activeRoughnessMm =
    roughnessMode === 'custom'
      ? Math.max(0, customRoughnessMm)
      : roughnessObj.roughnessMeters * 1000;

  const visibleExperiments = useMemo(
    () =>
      themeFilter === 'all'
        ? EXPERIMENTS
        : EXPERIMENTS.filter((exp) => exp.theme === themeFilter),
    [themeFilter]
  );

  const handleSelectThemeFilter = (nextTheme: LabThemeFilter) => {
    setThemeFilter(nextTheme);
    if (nextTheme !== 'all') {
      const currentMeta = EXPERIMENTS.find((e) => e.id === activeExperiment);
      if (currentMeta && currentMeta.theme !== nextTheme) {
        const firstMatch = EXPERIMENTS.find((e) => e.theme === nextTheme);
        if (firstMatch) onSelectExperiment(firstMatch.id);
      }
    }
  };

  const fmt = (val: number, d: number = settings.decimals) =>
    formatScientific(val, d, settings.useFrenchComma);

  const pipeResult = useMemo(
    () =>
      calculateHeadLoss({
        density: fluid.density,
        densityUnit: 'kg/m3',
        viscosity: fluid.dynamicViscosity,
        viscosityUnit: 'Pa.s',
        diameter: pipeD,
        diameterUnit: 'mm',
        length: pipeL,
        lengthUnit: 'm',
        roughness: activeRoughnessMm,
        roughnessUnit: 'mm_r',
        flowRate: pipeQ,
        flowRateUnit: 'L/s',
        kSingular: kSing,
        gravity: settings.gravity,
      }),
    [fluid, pipeD, pipeL, activeRoughnessMm, pipeQ, kSing, settings.gravity]
  );

  const pipeSecDiamM =
    flowGeometry === 'sudden_expansion'
      ? Math.max(pipeD * 1.25, pipeSecondaryD) / 1000
      : Math.min(pipeD * 0.9, pipeSecondaryD) / 1000;
  const pipePInletEffKpa = fluidMode === 'custom' ? customFluid.pressureKpa : pipePInKpa;

  const pipeProfileReq = useCurveRequest(
    (signal) =>
      fetchHydraulicProfile(
        {
          geometry: flowGeometry,
          density_kg_m3: fluid.density,
          viscosity_pa_s: fluid.dynamicViscosity,
          diameter_m: pipeD / 1000,
          secondary_diameter_m: pipeSecDiamM,
          length_m: pipeL,
          roughness_m: activeRoughnessMm / 1000,
          flow_rate_m3_s: pipeQ / 1000,
          p_inlet_kpa: pipePInletEffKpa,
          k_singular: kSing,
          gravity: settings.gravity,
        },
        signal
      ),
    [
      flowGeometry,
      fluid.density,
      fluid.dynamicViscosity,
      pipeD,
      pipeSecDiamM,
      pipeL,
      activeRoughnessMm,
      pipeQ,
      pipePInletEffKpa,
      kSing,
      settings.gravity,
    ],
    { enabled: activeExperiment === 'pipe_flow', debounceMs: 160 }
  );

  const bernResult = useMemo(
    () =>
      calculateBernoulli({
        density: fluid.density,
        densityUnit: 'kg/m3',
        flowRate: bernQ,
        flowRateUnit: 'L/s',
        d1: bernD1,
        d1Unit: 'mm',
        z1: 0,
        z1Unit: 'm',
        p1: bernP1,
        p1Unit: 'kPa',
        d2: bernD2,
        d2Unit: 'mm',
        z2: bernZ2,
        z2Unit: 'm',
        headLoss: bernLoss,
        headLossUnit: 'm',
        gravity: settings.gravity,
        outputUnit: 'kPa',
      }),
    [fluid, bernQ, bernD1, bernP1, bernD2, bernZ2, bernLoss, settings.gravity]
  );

  const venturiComputed = useMemo(() => {
    const D1 = ventD1 / 1000;
    const D2 = Math.min(ventD2, ventD1 - 5) / 1000;
    const beta = D2 / D1;
    const A1 = (Math.PI * D1 * D1) / 4;
    const A2 = (Math.PI * D2 * D2) / 4;
    const Qsi = ventQ / 1000;
    const v1 = Qsi / A1;
    const v2 = Qsi / A2;
    const dpPa = (fluid.density * (1 - Math.pow(beta, 4)) * Math.pow(Qsi / (ventCd * A2), 2)) / 2;
    const dhWater = dpPa / (fluid.density * settings.gravity);
    const engineCheck = calculateVenturi({
      d1: ventD1,
      d1Unit: 'mm',
      d2: Math.min(ventD2, ventD1 - 5),
      d2Unit: 'mm',
      deltaP: dpPa / 1000,
      deltaPUnit: 'kPa',
      density: fluid.density,
      densityUnit: 'kg/m3',
      cd: ventCd,
      outputUnit: 'L/s',
    });
    return { beta, v1, v2, dpKpa: dpPa / 1000, dhWater, engineCheck };
  }, [fluid, ventD1, ventD2, ventQ, ventCd, settings.gravity]);

  const hydroResult = useMemo(
    () =>
      calculateHydrostaticPressure({
        p0: hydroP0,
        p0Unit: 'kPa',
        density: fluid.density,
        densityUnit: 'kg/m3',
        depth: hydroH,
        depthUnit: 'm',
        gravity: settings.gravity,
        outputUnit: 'kPa',
      }),
    [fluid, hydroH, hydroP0, settings.gravity]
  );

  const handleResetExp = () => {
    setFluidMode('preset');
    setFluidId('water_20');
    if (activeExperiment === 'pipe_flow') {
      setPipeD(80);
      setPipeQ(12);
      setPipeL(40);
      setRoughnessId('steel_new');
      setKSing(1.5);
    } else if (activeExperiment === 'bernoulli') {
      setBernD1(120);
      setBernD2(65);
      setBernQ(15);
      setBernP1(220);
      setBernZ2(2.0);
      setBernLoss(0.3);
    } else if (activeExperiment === 'venturi') {
      setVentD1(100);
      setVentD2(50);
      setVentQ(9.5);
      setVentCd(0.98);
    } else {
      setHydroH(6.5);
      setHydroP0(101.3);
    }
  };

  const applyScenario = (scenarioId: string) =>
    applyVirtualLabScenario(scenarioId, {
      setFluidMode,
      setFluidId,
      setPipeD,
      setPipeQ,
      setPipeL,
      setRoughnessId,
      setKSing,
      setBernD1,
      setBernD2,
      setBernQ,
      setBernP1,
      setBernZ2,
      setBernLoss,
      setVentD1,
      setVentD2,
      setVentQ,
      setVentCd,
      setHydroH,
      setHydroP0,
    });

  const handleSaveCurrentSnapshot = () => {
    const snapshot = buildVirtualLabSnapshot({
      activeExperiment,
      fluidName: fluid.name,
      fmt,
      pipeD,
      pipeQ,
      pipeL,
      pipeResult,
      bernD1,
      bernD2,
      bernP1,
      bernZ2,
      bernResult,
      ventD1,
      ventD2,
      ventQ,
      ventDpKpa: venturiComputed.dpKpa,
      hydroH,
      hydroP0,
      hydroResult,
    });
    if (snapshot) onSaveSnapshot(snapshot);
  };

  const handleSeedTpReport = () => {
    onExportToTp(
      buildVirtualLabTpReport({
        activeExperiment,
        settings,
        fluidName: fluid.name,
        fluidDensity: fluid.density,
        fluidDynamicViscosity: fluid.dynamicViscosity,
        hydroP0,
        ventD1,
        ventD2,
        ventCd,
        pipeD,
        pipeL,
        activeRoughnessMm,
      })
    );
  };

  const pipeFlowCurveReq = useCurveRequest(
    (signal) =>
      fetchPipeSweep(
        {
          density_kg_m3: fluid.density,
          viscosity_pa_s: fluid.dynamicViscosity,
          diameter_mm: pipeD,
          length_m: pipeL,
          roughness_mm: activeRoughnessMm,
          k_singular: kSing,
          gravity: settings.gravity,
          q_min_ls: 3,
          q_max_ls: 60,
          n_points: 20,
        },
        signal
      ),
    [fluid.density, fluid.dynamicViscosity, pipeD, pipeL, activeRoughnessMm, kSing, settings.gravity],
    { enabled: activeExperiment === 'pipe_flow', debounceMs: 160 }
  );

  const bernProfileReq = useCurveRequest(
    (signal) =>
      fetchHydraulicProfile(
        {
          geometry: bernD2 < bernD1 ? 'venturi' : bernD2 > bernD1 ? 'sudden_expansion' : 'straight',
          density_kg_m3: fluid.density,
          viscosity_pa_s: fluid.dynamicViscosity,
          diameter_m: bernD1 / 1000,
          secondary_diameter_m: bernD2 / 1000,
          length_m: 12,
          roughness_m: 0.000045,
          flow_rate_m3_s: bernQ / 1000,
          p_inlet_kpa: bernP1,
          z_inlet_m: 0,
          z_outlet_m: bernZ2,
          k_singular: 0,
          gravity: settings.gravity,
        },
        signal
      ),
    [fluid.density, fluid.dynamicViscosity, bernD1, bernD2, bernQ, bernP1, bernZ2, settings.gravity],
    { enabled: activeExperiment === 'bernoulli', debounceMs: 160 }
  );

  const ventSecDiamMm = Math.min(ventD2, ventD1 - 5);

  const ventProfileReq = useCurveRequest(
    (signal) =>
      fetchHydraulicProfile(
        {
          geometry: 'venturi',
          density_kg_m3: fluid.density,
          viscosity_pa_s: fluid.dynamicViscosity,
          diameter_m: ventD1 / 1000,
          secondary_diameter_m: ventSecDiamMm / 1000,
          length_m: 2.5,
          roughness_m: 0.000045,
          flow_rate_m3_s: ventQ / 1000,
          p_inlet_kpa: 200,
          gravity: settings.gravity,
        },
        signal
      ),
    [fluid.density, fluid.dynamicViscosity, ventD1, ventSecDiamMm, ventQ, settings.gravity],
    { enabled: activeExperiment === 'venturi', debounceMs: 160 }
  );

  const ventCurveReq = useCurveRequest(
    (signal) =>
      fetchVenturiSweep(
        {
          d1_mm: ventD1,
          d2_mm: ventSecDiamMm,
          density_kg_m3: fluid.density,
          cd: ventCd,
          q_min_ls: 2,
          q_max_ls: 20,
          n_points: 10,
        },
        signal
      ),
    [ventD1, ventSecDiamMm, fluid.density, ventCd],
    { enabled: activeExperiment === 'venturi', debounceMs: 160 }
  );

  const activeMeta = EXPERIMENTS.find((e) => e.id === activeExperiment) || EXPERIMENTS[0];
  const faqList = LAB_FAQ_BY_EXP[activeExperiment] || [];

  const scenarioOptions = getScenarioOptions(activeExperiment);

  return (
    <div className="space-y-8">
      <VirtualLabHeaderSection
        activeExperiment={activeExperiment}
        activeMeta={activeMeta}
        themeFilter={themeFilter}
        visibleExperiments={visibleExperiments}
        onSelectThemeFilter={handleSelectThemeFilter}
        onSelectExperiment={onSelectExperiment}
        onResetExp={handleResetExp}
        onSeedTpReport={handleSeedTpReport}
        onSaveSnapshot={handleSaveCurrentSnapshot}
        onOpenHelp={onOpenHelp}
        onResetOpenFaq={() => setOpenFaqIdx(0)}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <VirtualLabStage
          activeExperiment={activeExperiment}
          fluid={fluid}
          settings={settings}
          fmt={fmt}
          flowGeometry={flowGeometry}
          onChangeFlowGeometry={(g) => {
            setFlowGeometry(g);
            if (g === 'venturi') setPipeSecondaryD(Math.round(pipeD * 0.55));
            else if (g === 'sudden_expansion') setPipeSecondaryD(Math.round(pipeD * 1.6));
          }}
          pipeD={pipeD}
          pipeSecondaryD={pipeSecondaryD}
          pipeL={pipeL}
          pipeQ={pipeQ}
          activeRoughnessMm={activeRoughnessMm}
          pipeResult={pipeResult}
          pipeProfileSummary={pipeProfileReq.data}
          pipeProfileLoading={pipeProfileReq.loading}
          pipeProfileError={pipeProfileReq.error}
          onRetryPipeProfile={pipeProfileReq.retry}
          pipeFlowCurve={pipeFlowCurveReq.data?.points ?? []}
          pipeFlowCurveLoading={pipeFlowCurveReq.loading}
          pipeFlowCurveError={pipeFlowCurveReq.error}
          onRetryPipeFlowCurve={pipeFlowCurveReq.retry}
          bernD1={bernD1}
          bernD2={bernD2}
          bernQ={bernQ}
          bernP1={bernP1}
          bernZ2={bernZ2}
          bernLoss={bernLoss}
          bernResult={bernResult}
          bernProfileSummary={bernProfileReq.data}
          bernProfileLoading={bernProfileReq.loading}
          bernProfileError={bernProfileReq.error}
          onRetryBernProfile={bernProfileReq.retry}
          ventD1={ventD1}
          ventD2={ventD2}
          ventQ={ventQ}
          ventCd={ventCd}
          venturiComputed={venturiComputed}
          ventProfileSummary={ventProfileReq.data}
          ventProfileLoading={ventProfileReq.loading}
          ventProfileError={ventProfileReq.error}
          onRetryVentProfile={ventProfileReq.retry}
          ventFlowCurve={ventCurveReq.data?.points ?? []}
          ventFlowCurveLoading={ventCurveReq.loading}
          ventFlowCurveError={ventCurveReq.error}
          onRetryVentFlowCurve={ventCurveReq.retry}
          hydroH={hydroH}
          hydroP0={hydroP0}
          hydroResult={hydroResult}
        />

        <VirtualLabControlsPanel
          activeExperiment={activeExperiment}
          scenarioOptions={scenarioOptions}
          onApplyScenario={applyScenario}
          fmt={fmt}
          fluidMode={fluidMode}
          onChangeFluidMode={setFluidMode}
          fluidId={fluidId}
          onChangeFluidId={setFluidId}
          onApplyTempFluid={setCustomTempFluid}
          customFluid={customFluid}
          onChangeCustomFluid={setCustomFluid}
          customDensityUnit={customDensityUnit}
          onChangeCustomDensityUnit={setCustomDensityUnit}
          customViscUnit={customViscUnit}
          onChangeCustomViscUnit={setCustomViscUnit}
          customNuUnit={customNuUnit}
          onChangeCustomNuUnit={setCustomNuUnit}
          fluidValidation={fluidValidation}
          flowGeometry={flowGeometry}
          pipeD={pipeD}
          onChangePipeD={setPipeD}
          pipeSecondaryD={pipeSecondaryD}
          onChangePipeSecondaryD={setPipeSecondaryD}
          pipeQ={pipeQ}
          onChangePipeQ={setPipeQ}
          pipeL={pipeL}
          onChangePipeL={setPipeL}
          pipePInKpa={pipePInKpa}
          onChangePipePInKpa={setPipePInKpa}
          kSing={kSing}
          onChangeKSing={setKSing}
          roughnessMode={roughnessMode}
          onChangeRoughnessMode={setRoughnessMode}
          roughnessId={roughnessId}
          onChangeRoughnessId={setRoughnessId}
          customRoughnessMm={customRoughnessMm}
          onChangeCustomRoughnessMm={setCustomRoughnessMm}
          pipeResult={pipeResult}
          bernD1={bernD1}
          onChangeBernD1={setBernD1}
          bernD2={bernD2}
          onChangeBernD2={setBernD2}
          bernQ={bernQ}
          onChangeBernQ={setBernQ}
          bernP1={bernP1}
          onChangeBernP1={setBernP1}
          bernZ2={bernZ2}
          onChangeBernZ2={setBernZ2}
          bernLoss={bernLoss}
          onChangeBernLoss={setBernLoss}
          bernResult={bernResult}
          ventD1={ventD1}
          onChangeVentD1={setVentD1}
          ventD2={ventD2}
          onChangeVentD2={setVentD2}
          ventQ={ventQ}
          onChangeVentQ={setVentQ}
          ventCd={ventCd}
          onChangeVentCd={setVentCd}
          venturiComputed={venturiComputed}
          hydroH={hydroH}
          onChangeHydroH={setHydroH}
          hydroP0={hydroP0}
          onChangeHydroP0={setHydroP0}
          hydroResult={hydroResult}
        />
      </div>

      <section aria-label="Aide expérimentale et questions fréquentes" className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
        <div className="flex items-center gap-2">
          <HelpCircle className="w-4 h-4 text-[#0066CC] dark:text-sky-400" />
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">
            Aide expérimentale & Questions fréquentes — {activeMeta.label}
          </h2>
        </div>

        <div className="divide-y divide-slate-200 dark:divide-slate-800 border-t border-slate-200 dark:border-slate-800">
          {faqList.map((item, idx) => {
            const isOpen = openFaqIdx === idx;
            return (
              <div key={item.q} className="py-3">
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => setOpenFaqIdx(isOpen ? null : idx)}
                  className="w-full flex items-center justify-between gap-4 text-left text-sm font-medium text-slate-900 dark:text-white hover:text-[#0066CC] dark:hover:text-sky-400 py-1 cursor-pointer"
                >
                  <span><MathText text={item.q} /></span>
                  <ChevronDown
                    className={`w-4 h-4 shrink-0 text-slate-500 transition-transform ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                {isOpen && (
                  <p className="mt-2 text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed pr-6">
                    <MathText text={item.a} />
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
