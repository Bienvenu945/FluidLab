import { FormEvent } from 'react';
import { RotateCcw, Sparkles, Thermometer } from 'lucide-react';
import { FLUID_PRESETS, ROUGHNESS_PRESETS } from '../../physics/fluids/fluids';
import { FluidSourceMode } from '../../physics/fluids/customFluid';
import { CalculatorToolId, ValidationIssue } from '../../physics/types';
import { getUnitsForQuantity } from '../../physics/units/units';
import { FluidTemperaturePicker } from '../../components/scientific/FluidTemperaturePicker';
import { MathFormula, MathText } from '../../components/scientific/MathFormula';
import {
  CalculatorNumberRow,
  CalculatorNumberUnitRow,
  CalculatorSelectRow,
} from './CalculatorFieldRow';
import {
  CALCULATOR_TOOLS,
  TOOLS_WITH_ENGINEERING_PRESET,
  TOOLS_WITH_FLUID_PRESET,
} from './calculatorToolsMeta';

export interface CalculatorFormState {
  diameter: string;
  diameterUnit: string;
  areaOutUnit: string;
  flowMode: 'find_velocity' | 'find_flow' | 'volume_time';
  flowRate: string;
  flowRateUnit: string;
  velocity: string;
  velocityUnit: string;
  volumeVal: string;
  volumeUnit: string;
  timeVal: string;
  timeUnit: string;
  massVal: string;
  massUnit: string;
  density: string;
  densityUnit: string;
  viscosity: string;
  viscosityUnit: string;
  fluidSourceMode: FluidSourceMode;
  fluidNameCustom: string;
  kinematicViscosity: string;
  kinematicViscosityUnit: string;
  fluidTempC: string;
  fluidPressure: string;
  fluidPressureUnit: string;
  liveAutoCalc: boolean;
  fluidBoundErrors: string[];
  fluidBoundWarnings: string[];
  p0: string;
  p0Unit: string;
  depth: string;
  depthUnit: string;
  pressureOutUnit: string;
  d1: string;
  d1Unit: string;
  d2: string;
  d2Unit: string;
  z1: string;
  z2: string;
  p1: string;
  p1Unit: string;
  bernLoss: string;
  pipeLength: string;
  pipeLengthUnit: string;
  roughness: string;
  roughnessUnit: string;
  kSingular: string;
  venturiDp: string;
  venturiDpUnit: string;
  venturiCd: string;
  pitotDp: string;
  pitotDpUnit: string;
  pitotCp: string;
  orificeD: string;
  orificeDUnit: string;
  orificeSmallD: string;
  orificeSmallDUnit: string;
  orificeCd: string;
  parL1: string;
  parL1Unit: string;
  parEps1: string;
  parEps1Unit: string;
  parK1: string;
  parL2: string;
  parL2Unit: string;
  parEps2: string;
  parEps2Unit: string;
  parK2: string;
  pAtm: string;
  pAtmUnit: string;
  pTankRel: string;
  pTankRelUnit: string;
  pVapor: string;
  pVaporUnit: string;
  zSuction: string;
  zSuctionUnit: string;
  hfSuction: string;
  hfSuctionUnit: string;
  npshrVal: string;
  // Volumetric pump (Saker Ouargli)
  volMode: 'rotary' | 'piston';
  volDisp: string;
  volDispUnit: string;
  pistonAction: string;
  pistonDiam: string;
  pistonDiamUnit: string;
  pistonStroke: string;
  pistonStrokeUnit: string;
  pumpRpm: string;
  etaVol: string;
  pumpDp: string;
  pumpDpUnit: string;
  etaPump: string;
  etaTrans: string;
  etaMotor: string;
  // Poiseuille & Stokes (Landau & Lifchitz § 17, § 20)
  spMode: 'poiseuille' | 'stokes';
  particleRadius: string;
  particleRadiusUnit: string;
  particleDensity: string;
  particleDensityUnit: string;
  // Compressible / Mach (Landau & Lifchitz § 83-90)
  compTempC: string;
  compGamma: string;
  compRs: string;
}

export interface CalculatorFormSetters {
  setDiameter: (v: string) => void;
  setDiameterUnit: (v: string) => void;
  setAreaOutUnit: (v: string) => void;
  setFlowMode: (v: 'find_velocity' | 'find_flow' | 'volume_time') => void;
  setFlowRate: (v: string) => void;
  setFlowRateUnit: (v: string) => void;
  setVelocity: (v: string) => void;
  setVelocityUnit: (v: string) => void;
  setVolumeVal: (v: string) => void;
  setVolumeUnit: (v: string) => void;
  setTimeVal: (v: string) => void;
  setTimeUnit: (v: string) => void;
  setMassVal: (v: string) => void;
  setMassUnit: (v: string) => void;
  setDensity: (v: string) => void;
  setDensityUnit: (v: string) => void;
  setViscosity: (v: string) => void;
  setViscosityUnit: (v: string) => void;
  setFluidSourceMode: (m: FluidSourceMode) => void;
  setFluidNameCustom: (v: string) => void;
  onChangeDensityWithCoupling: (val: string, unit?: string) => void;
  onChangeMuWithCoupling: (val: string, unit?: string) => void;
  onChangeNuWithCoupling: (val: string, unit?: string) => void;
  setFluidTempC: (v: string) => void;
  setFluidPressure: (v: string) => void;
  setFluidPressureUnit: (v: string) => void;
  setLiveAutoCalc: (v: boolean) => void;
  setP0: (v: string) => void;
  setP0Unit: (v: string) => void;
  setDepth: (v: string) => void;
  setDepthUnit: (v: string) => void;
  setPressureOutUnit: (v: string) => void;
  setD1: (v: string) => void;
  setD1Unit: (v: string) => void;
  setD2: (v: string) => void;
  setD2Unit: (v: string) => void;
  setZ1: (v: string) => void;
  setZ2: (v: string) => void;
  setP1: (v: string) => void;
  setP1Unit: (v: string) => void;
  setBernLoss: (v: string) => void;
  setPipeLength: (v: string) => void;
  setPipeLengthUnit: (v: string) => void;
  setRoughness: (v: string) => void;
  setRoughnessUnit: (v: string) => void;
  setKSingular: (v: string) => void;
  setVenturiDp: (v: string) => void;
  setVenturiDpUnit: (v: string) => void;
  setVenturiCd: (v: string) => void;
  setPitotDp: (v: string) => void;
  setPitotDpUnit: (v: string) => void;
  setPitotCp: (v: string) => void;
  setOrificeD: (v: string) => void;
  setOrificeDUnit: (v: string) => void;
  setOrificeSmallD: (v: string) => void;
  setOrificeSmallDUnit: (v: string) => void;
  setOrificeCd: (v: string) => void;
  setParL1: (v: string) => void;
  setParL1Unit: (v: string) => void;
  setParEps1: (v: string) => void;
  setParEps1Unit: (v: string) => void;
  setParK1: (v: string) => void;
  setParL2: (v: string) => void;
  setParL2Unit: (v: string) => void;
  setParEps2: (v: string) => void;
  setParEps2Unit: (v: string) => void;
  setParK2: (v: string) => void;
  setPAtm: (v: string) => void;
  setPAtmUnit: (v: string) => void;
  setPTankRel: (v: string) => void;
  setPTankRelUnit: (v: string) => void;
  setPVapor: (v: string) => void;
  setPVaporUnit: (v: string) => void;
  setZSuction: (v: string) => void;
  setZSuctionUnit: (v: string) => void;
  setHfSuction: (v: string) => void;
  setHfSuctionUnit: (v: string) => void;
  setNpshrVal: (v: string) => void;
  setVolMode: (v: 'rotary' | 'piston') => void;
  setVolDisp: (v: string) => void;
  setVolDispUnit: (v: string) => void;
  setPistonAction: (v: string) => void;
  setPistonDiam: (v: string) => void;
  setPistonDiamUnit: (v: string) => void;
  setPistonStroke: (v: string) => void;
  setPistonStrokeUnit: (v: string) => void;
  setPumpRpm: (v: string) => void;
  setEtaVol: (v: string) => void;
  setPumpDp: (v: string) => void;
  setPumpDpUnit: (v: string) => void;
  setEtaPump: (v: string) => void;
  setEtaTrans: (v: string) => void;
  setEtaMotor: (v: string) => void;
  setSpMode: (v: 'poiseuille' | 'stokes') => void;
  setParticleRadius: (v: string) => void;
  setParticleRadiusUnit: (v: string) => void;
  setParticleDensity: (v: string) => void;
  setParticleDensityUnit: (v: string) => void;
  setCompTempC: (v: string) => void;
  setCompGamma: (v: string) => void;
  setCompRs: (v: string) => void;
}

interface CalculatorInputsFormProps {
  activeTool: CalculatorToolId;
  state: CalculatorFormState;
  setters: CalculatorFormSetters;
  showFluidTemp: boolean;
  onToggleFluidTemp: () => void;
  onApplyFluidPreset: (fluidId: string) => void;
  onApplyRoughnessPreset: (roughnessId: string) => void;
  onLoadEngineeringPreset: () => void;
  onResetFeedback: () => void;
  onSubmit: (e: FormEvent) => void;
  errors: ValidationIssue[];
}

export function CalculatorInputsForm({
  activeTool,
  state,
  setters,
  showFluidTemp,
  onToggleFluidTemp,
  onApplyFluidPreset,
  onApplyRoughnessPreset,
  onLoadEngineeringPreset,
  onResetFeedback,
  onSubmit,
  errors,
}: CalculatorInputsFormProps) {
  const hasFluidPreset = TOOLS_WITH_FLUID_PRESET.has(activeTool);
  const hasEngineeringPreset = TOOLS_WITH_ENGINEERING_PRESET.has(activeTool);
  const activeToolMeta = CALCULATOR_TOOLS.find((t) => t.id === activeTool);

  return (
    <form onSubmit={onSubmit} className="lg:col-span-5 space-y-5">
      {/* Section Header + Quick Actions */}
      <div className="flex items-center justify-between gap-2 px-1">
        <h2 className="text-[17px] font-semibold text-[var(--label)]">
          Paramètres d’entrée
        </h2>
        <div className="flex items-center gap-1">
          {hasEngineeringPreset && (
            <button
              type="button"
              onClick={onLoadEngineeringPreset}
              className="press inline-flex items-center gap-1.5 min-h-[44px] px-2.5 rounded-lg text-[14px] font-medium text-[var(--tint)] cursor-pointer"
            >
              <Sparkles className="w-4 h-4" />
              <span>Exemple type</span>
            </button>
          )}
          <button
            type="button"
            onClick={onResetFeedback}
            className="press inline-flex items-center gap-1.5 min-h-[44px] px-2.5 rounded-lg text-[14px] text-[var(--label-2)] cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Effacer</span>
          </button>
        </div>
      </div>

      {activeToolMeta?.formulaLatex && (
        <div className="px-3.5 py-2.5 rounded-[14px] bg-[var(--surface)] border border-[var(--separator)] overflow-x-auto">
          <MathFormula latex={activeToolMeta.formulaLatex} block align="left" />
        </div>
      )}

      {/* Fluid Reference & Custom SI Properties Section */}
      {hasFluidPreset && (
        <div className="space-y-2.5">
          <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-[var(--surface-2)] border border-[var(--separator)]">
            {[
              { id: 'preset' as const, label: 'Catalogue' },
              { id: 'temp' as const, label: 'Corrélation f(T)' },
              { id: 'custom' as const, label: 'Personnalisé' },
            ].map((mode) => (
              <button
                key={mode.id}
                type="button"
                onClick={() => {
                  setters.setFluidSourceMode(mode.id);
                  if (mode.id === 'temp' && !showFluidTemp) onToggleFluidTemp();
                }}
                className={`press min-h-[42px] px-2 text-[13px] font-medium rounded-lg transition-colors cursor-pointer ${
                  state.fluidSourceMode === mode.id
                    ? 'bg-[var(--surface)] text-[var(--tint)] border border-[var(--separator)]'
                    : 'text-[var(--label-2)]'
                }`}
              >
                {mode.label}
              </button>
            ))}
          </div>

          {state.fluidSourceMode === 'preset' && (
            <div className="group-list">
              <CalculatorSelectRow
                id="fluid-preset"
                label="Fluide de référence"
                value=""
                onChange={onApplyFluidPreset}
                placeholder="Choisir un fluide..."
                options={FLUID_PRESETS.map((f) => ({
                  value: f.id,
                  label: `${f.name} (${f.density} kg/m³)`,
                }))}
              />
              <button
                type="button"
                onClick={() => {
                  setters.setFluidSourceMode('temp');
                  if (!showFluidTemp) onToggleFluidTemp();
                }}
                className="group-row press w-full text-left cursor-pointer"
              >
                <span className="inline-flex items-center gap-2 text-[14px] font-medium text-[var(--label)]">
                  <Thermometer className="w-4 h-4 text-[var(--water)]" />
                  <span><MathText text={"Ajuster selon $T$ (°C) ou passer en mode Personnalisé"} /></span>
                </span>
                <span className="text-[13px] font-medium text-[var(--tint)] shrink-0">
                  Régler
                </span>
              </button>
            </div>
          )}

          {state.fluidSourceMode === 'temp' && (
            <FluidTemperaturePicker
              compact
              onApplyFluid={(f) => {
                setters.onChangeDensityWithCoupling(String(f.densityKgM3), 'kg/m3');
                setters.onChangeMuWithCoupling(
                  String(Number((f.dynamicViscosityPaS * 1000).toPrecision(4))),
                  'mPa.s'
                );
                setters.setFluidTempC(String(f.temperatureC));
                setters.setPVapor(String(f.vaporPressureKpa));
                setters.setPVaporUnit('kPa');
              }}
            />
          )}

          {state.fluidSourceMode === 'custom' && (
            <div className="space-y-2">
              <div className="px-1 text-[13px] font-medium text-[var(--label-2)]">
                <MathText text={"Fluide personnalisé ($\\mu = \\rho\\,\\nu$ couplés automatiquement)"} />
              </div>
              <div className="group-list">
                <div className="group-row flex-col items-stretch sm:flex-row sm:items-center gap-2 py-2">
                  <label htmlFor="custom-fluid-name" className="text-[14px] font-medium text-[var(--label)] shrink-0">
                    Désignation fluide
                  </label>
                  <input
                    id="custom-fluid-name"
                    type="text"
                    value={state.fluidNameCustom}
                    onChange={(e) => setters.setFluidNameCustom(e.target.value)}
                    placeholder="Ex. Huile ISO VG 46"
                    className="w-full sm:max-w-[210px] sm:ml-auto min-h-[42px] px-2.5 text-[15px] rounded-lg border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)]"
                  />
                </div>
                <CalculatorNumberUnitRow
                  id="custom-rho"
                  label={"Masse volumique ($\\rho$)"}
                  value={state.density}
                  onChangeValue={(v) => setters.onChangeDensityWithCoupling(v, state.densityUnit)}
                  unitValue={state.densityUnit}
                  onChangeUnit={(u) => setters.onChangeDensityWithCoupling(state.density, u)}
                  quantity="density"
                />
                <CalculatorNumberUnitRow
                  id="custom-mu"
                  label={"Viscosité dynamique ($\\mu$)"}
                  value={state.viscosity}
                  onChangeValue={(v) => setters.onChangeMuWithCoupling(v, state.viscosityUnit)}
                  unitValue={state.viscosityUnit}
                  onChangeUnit={(u) => setters.onChangeMuWithCoupling(state.viscosity, u)}
                  quantity="dynamicViscosity"
                />
                <CalculatorNumberUnitRow
                  id="custom-nu"
                  label={"Viscosité cinématique ($\\nu$)"}
                  value={state.kinematicViscosity}
                  onChangeValue={(v) => setters.onChangeNuWithCoupling(v, state.kinematicViscosityUnit)}
                  unitValue={state.kinematicViscosityUnit}
                  onChangeUnit={(u) => setters.onChangeNuWithCoupling(state.kinematicViscosity, u)}
                  quantity="kinematicViscosity"
                />
                <CalculatorNumberRow
                  id="custom-temp"
                  label={"Température ($T$)"}
                  unitHint="°C"
                  value={state.fluidTempC}
                  onChangeValue={setters.setFluidTempC}
                />
                <CalculatorNumberUnitRow
                  id="custom-press"
                  label={"Pression statique ($P$)"}
                  value={state.fluidPressure}
                  onChangeValue={setters.setFluidPressure}
                  unitValue={state.fluidPressureUnit}
                  onChangeUnit={setters.setFluidPressureUnit}
                  quantity="pressure"
                />
              </div>
              {state.fluidBoundErrors.length > 0 && (
                <div className="p-3 rounded-xl border border-[var(--warn)]/45 bg-[var(--warn)]/10 text-[13px] text-[var(--warn)] space-y-0.5">
                  {state.fluidBoundErrors.map((err, i) => (
                    <div key={i}>{err}</div>
                  ))}
                </div>
              )}
              {state.fluidBoundWarnings.length > 0 && (
                <div className="p-3 rounded-xl border border-amber-500/40 bg-amber-500/10 text-[13px] text-amber-700 dark:text-amber-300 space-y-0.5">
                  {state.fluidBoundWarnings.map((w, i) => (
                    <div key={i}>{w}</div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Tool-specific Grouped Parameter Lists */}
      {activeTool === 'section' && (
        <div className="group-list">
          <CalculatorNumberUnitRow
            id="calc-d"
            label={"Diamètre intérieur ($D$)"}
            value={state.diameter}
            onChangeValue={setters.setDiameter}
            unitValue={state.diameterUnit}
            onChangeUnit={setters.setDiameterUnit}
            quantity="length"
            enterKeyHint="done"
          />
          <CalculatorSelectRow
            id="area-out-unit"
            label="Unité du résultat"
            value={state.areaOutUnit}
            onChange={setters.setAreaOutUnit}
            options={getUnitsForQuantity('area').map((u) => ({
              value: u.id,
              label: `${u.label} (${u.symbol})`,
            }))}
          />
        </div>
      )}

      {activeTool === 'flow' && (
        <div className="space-y-4">
          <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-[var(--surface-2)] border border-[var(--separator)]">
            {[
              { id: 'find_velocity' as const, label: 'Vitesse $v$' },
              { id: 'find_flow' as const, label: 'Débit $A\\cdot v$' },
              { id: 'volume_time' as const, label: 'Débit $V/t$' },
            ].map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setters.setFlowMode(m.id)}
                className={`press min-h-[44px] px-2 text-[14px] font-medium rounded-lg transition-colors cursor-pointer ${
                  state.flowMode === m.id
                    ? 'bg-[var(--surface)] text-[var(--tint)] border border-[var(--separator)]'
                    : 'text-[var(--label-2)]'
                }`}
              >
                <MathText text={m.label} />
              </button>
            ))}
          </div>

          <div className="group-list">
            {state.flowMode === 'volume_time' ? (
              <>
                <CalculatorNumberUnitRow
                  id="calc-vol"
                  label={"Volume recueilli ($V$)"}
                  value={state.volumeVal}
                  onChangeValue={setters.setVolumeVal}
                  unitValue={state.volumeUnit}
                  onChangeUnit={setters.setVolumeUnit}
                  quantity="volume"
                />
                <CalculatorNumberUnitRow
                  id="calc-t"
                  label={"Durée mesurée ($t$)"}
                  value={state.timeVal}
                  onChangeValue={setters.setTimeVal}
                  unitValue={state.timeUnit}
                  onChangeUnit={setters.setTimeUnit}
                  quantity="time"
                  enterKeyHint="done"
                />
                <CalculatorSelectRow
                  id="flow-out-unit"
                  label="Unité de débit"
                  value={state.flowRateUnit}
                  onChange={setters.setFlowRateUnit}
                  options={getUnitsForQuantity('flowRate').map((u) => ({
                    value: u.id,
                    label: `${u.label} (${u.symbol})`,
                  }))}
                />
              </>
            ) : (
              <>
                <CalculatorNumberUnitRow
                  id="calc-d-flow"
                  label={"Diamètre intérieur ($D$)"}
                  value={state.diameter}
                  onChangeValue={setters.setDiameter}
                  unitValue={state.diameterUnit}
                  onChangeUnit={setters.setDiameterUnit}
                  quantity="length"
                />
                {state.flowMode === 'find_velocity' ? (
                  <CalculatorNumberUnitRow
                    id="calc-q-flow"
                    label={"Débit volumique ($Q$)"}
                    value={state.flowRate}
                    onChangeValue={setters.setFlowRate}
                    unitValue={state.flowRateUnit}
                    onChangeUnit={setters.setFlowRateUnit}
                    quantity="flowRate"
                    enterKeyHint="done"
                  />
                ) : (
                  <CalculatorNumberUnitRow
                    id="calc-v-flow"
                    label={"Vitesse moyenne ($v$)"}
                    value={state.velocity}
                    onChangeValue={setters.setVelocity}
                    unitValue={state.velocityUnit}
                    onChangeUnit={setters.setVelocityUnit}
                    quantity="velocity"
                    enterKeyHint="done"
                  />
                )}
              </>
            )}
          </div>
        </div>
      )}

      {activeTool === 'density' && (
        <div className="group-list">
          <CalculatorNumberUnitRow
            id="calc-m"
            label={"Masse ($m$)"}
            value={state.massVal}
            onChangeValue={setters.setMassVal}
            unitValue={state.massUnit}
            onChangeUnit={setters.setMassUnit}
            quantity="mass"
          />
          <CalculatorNumberUnitRow
            id="calc-v-den"
            label={"Volume ($V$)"}
            value={state.volumeVal}
            onChangeValue={setters.setVolumeVal}
            unitValue={state.volumeUnit}
            onChangeUnit={setters.setVolumeUnit}
            quantity="volume"
            enterKeyHint="done"
          />
          <CalculatorSelectRow
            id="density-out-unit"
            label="Unité de sortie"
            value={state.densityUnit}
            onChange={setters.setDensityUnit}
            options={getUnitsForQuantity('density').map((u) => ({
              value: u.id,
              label: `${u.label} (${u.symbol})`,
            }))}
          />
        </div>
      )}

      {activeTool === 'hydrostatics' && (
        <div className="group-list">
          <CalculatorNumberUnitRow
            id="calc-p0"
            label={"Pression en surface ($p_0$)"}
            value={state.p0}
            onChangeValue={setters.setP0}
            unitValue={state.p0Unit}
            onChangeUnit={setters.setP0Unit}
            quantity="pressure"
          />
          <CalculatorNumberUnitRow
            id="calc-rho-h"
            label={"Masse volumique ($\\rho$)"}
            value={state.density}
            onChangeValue={setters.setDensity}
            unitValue={state.densityUnit}
            onChangeUnit={setters.setDensityUnit}
            quantity="density"
          />
          <CalculatorNumberUnitRow
            id="calc-h"
            label={"Profondeur ($h$)"}
            value={state.depth}
            onChangeValue={setters.setDepth}
            unitValue={state.depthUnit}
            onChangeUnit={setters.setDepthUnit}
            quantity="length"
            enterKeyHint="done"
          />
          <CalculatorSelectRow
            id="pressure-out-unit"
            label="Unité du résultat"
            value={state.pressureOutUnit}
            onChange={setters.setPressureOutUnit}
            options={getUnitsForQuantity('pressure').map((u) => ({
              value: u.id,
              label: `${u.label} (${u.symbol})`,
            }))}
          />
        </div>
      )}

      {activeTool === 'reynolds' && (
        <div className="group-list">
          <CalculatorNumberUnitRow
            id="calc-rho-re"
            label={"Masse volumique ($\\rho$)"}
            value={state.density}
            onChangeValue={setters.setDensity}
            unitValue={state.densityUnit}
            onChangeUnit={setters.setDensityUnit}
            quantity="density"
          />
          <CalculatorNumberUnitRow
            id="calc-v-re"
            label={"Vitesse moyenne ($v$)"}
            value={state.velocity}
            onChangeValue={setters.setVelocity}
            unitValue={state.velocityUnit}
            onChangeUnit={setters.setVelocityUnit}
            quantity="velocity"
          />
          <CalculatorNumberUnitRow
            id="calc-d-re"
            label={"Diamètre intérieur ($D$)"}
            value={state.diameter}
            onChangeValue={setters.setDiameter}
            unitValue={state.diameterUnit}
            onChangeUnit={setters.setDiameterUnit}
            quantity="length"
          />
          <CalculatorNumberUnitRow
            id="calc-mu-re"
            label={"Viscosité dynamique ($\\mu$)"}
            value={state.viscosity}
            onChangeValue={setters.setViscosity}
            unitValue={state.viscosityUnit}
            onChangeUnit={setters.setViscosityUnit}
            quantity="dynamicViscosity"
            enterKeyHint="done"
          />
        </div>
      )}

      {activeTool === 'bernoulli' && (
        <div className="space-y-4">
          <div className="group-list">
            <CalculatorNumberUnitRow
              id="calc-rho-b"
              label={"Masse volumique ($\\rho$)"}
              value={state.density}
              onChangeValue={setters.setDensity}
              unitValue={state.densityUnit}
              onChangeUnit={setters.setDensityUnit}
              quantity="density"
            />
            <CalculatorNumberUnitRow
              id="calc-q-b"
              label={"Débit volumique ($Q$)"}
              value={state.flowRate}
              onChangeValue={setters.setFlowRate}
              unitValue={state.flowRateUnit}
              onChangeUnit={setters.setFlowRateUnit}
              quantity="flowRate"
            />
            <CalculatorNumberUnitRow
              id="calc-d1-b"
              label={"Diamètre section 1 ($D_1$)"}
              value={state.d1}
              onChangeValue={setters.setD1}
              unitValue={state.d1Unit}
              onChangeUnit={setters.setD1Unit}
              quantity="length"
            />
            <CalculatorNumberUnitRow
              id="calc-d2-b"
              label={"Diamètre section 2 ($D_2$)"}
              value={state.d2}
              onChangeValue={setters.setD2}
              unitValue={state.d2Unit}
              onChangeUnit={setters.setD2Unit}
              quantity="length"
            />
          </div>

          <div className="space-y-1.5">
            <div className="px-1 text-[13px] font-medium text-[var(--label-2)]">
              Pression, cotes et pertes de charge
            </div>
            <div className="group-list">
              <CalculatorNumberUnitRow
                id="calc-p1-b"
                label={"Pression section 1 ($p_1$)"}
                value={state.p1}
                onChangeValue={setters.setP1}
                unitValue={state.p1Unit}
                onChangeUnit={setters.setP1Unit}
                quantity="pressure"
              />
              <CalculatorNumberRow
                id="calc-z1"
                label={"Altitude $z_1$"}
                unitHint="m"
                value={state.z1}
                onChangeValue={setters.setZ1}
              />
              <CalculatorNumberRow
                id="calc-z2"
                label={"Altitude $z_2$"}
                unitHint="m"
                value={state.z2}
                onChangeValue={setters.setZ2}
              />
              <CalculatorNumberRow
                id="calc-dh"
                label={"Perte de charge $\\Delta H$ ($1 \\to 2$)"}
                unitHint="m"
                value={state.bernLoss}
                onChangeValue={setters.setBernLoss}
                enterKeyHint="done"
              />
            </div>
          </div>
        </div>
      )}

      {activeTool === 'head_loss' && (
        <div className="space-y-4">
          <div className="group-list">
            <CalculatorSelectRow
              id="roughness-preset"
              label={"Matériau (rugosité $\\varepsilon$)"}
              value=""
              onChange={onApplyRoughnessPreset}
              placeholder="Choisir un matériau..."
              options={ROUGHNESS_PRESETS.map((r) => ({
                value: r.id,
                label: `${r.material} (${r.roughnessMeters * 1000} mm)`,
              }))}
            />
            <CalculatorNumberUnitRow
              id="calc-rho-hl"
              label={"Masse volumique ($\\rho$)"}
              value={state.density}
              onChangeValue={setters.setDensity}
              unitValue={state.densityUnit}
              onChangeUnit={setters.setDensityUnit}
              quantity="density"
            />
            <CalculatorNumberUnitRow
              id="calc-mu-hl"
              label={"Viscosité dynamique ($\\mu$)"}
              value={state.viscosity}
              onChangeValue={setters.setViscosity}
              unitValue={state.viscosityUnit}
              onChangeUnit={setters.setViscosityUnit}
              quantity="dynamicViscosity"
            />
          </div>

          <div className="space-y-1.5">
            <div className="px-1 text-[13px] font-medium text-[var(--label-2)]">
              Conduite et écoulement
            </div>
            <div className="group-list">
              <CalculatorNumberUnitRow
                id="calc-d-hl"
                label={"Diamètre intérieur ($D$)"}
                value={state.diameter}
                onChangeValue={setters.setDiameter}
                unitValue={state.diameterUnit}
                onChangeUnit={setters.setDiameterUnit}
                quantity="length"
              />
              <CalculatorNumberUnitRow
                id="calc-l-hl"
                label={"Longueur droite ($L$)"}
                value={state.pipeLength}
                onChangeValue={setters.setPipeLength}
                unitValue={state.pipeLengthUnit}
                onChangeUnit={setters.setPipeLengthUnit}
                quantity="length"
              />
              <CalculatorNumberUnitRow
                id="calc-eps-hl"
                label={"Rugosité absolue ($\\varepsilon$)"}
                value={state.roughness}
                onChangeValue={setters.setRoughness}
                unitValue={state.roughnessUnit}
                onChangeUnit={setters.setRoughnessUnit}
                quantity="roughness"
              />
              <CalculatorNumberUnitRow
                id="calc-q-hl"
                label={"Débit volumique ($Q$)"}
                value={state.flowRate}
                onChangeValue={setters.setFlowRate}
                unitValue={state.flowRateUnit}
                onChangeUnit={setters.setFlowRateUnit}
                quantity="flowRate"
              />
              <CalculatorNumberRow
                id="calc-k-hl"
                label={"Pertes singulières ($\\sum K$)"}
                value={state.kSingular}
                onChangeValue={setters.setKSingular}
                enterKeyHint="done"
              />
            </div>
          </div>
        </div>
      )}

      {activeTool === 'venturi' && (
        <div className="group-list">
          <CalculatorNumberUnitRow
            id="calc-d1-v"
            label={"Diamètre amont ($D_1$)"}
            value={state.d1}
            onChangeValue={setters.setD1}
            unitValue={state.d1Unit}
            onChangeUnit={setters.setD1Unit}
            quantity="length"
          />
          <CalculatorNumberUnitRow
            id="calc-d2-v"
            label={"Diamètre au col ($D_2$)"}
            value={state.d2}
            onChangeValue={setters.setD2}
            unitValue={state.d2Unit}
            onChangeUnit={setters.setD2Unit}
            quantity="length"
          />
          <CalculatorNumberUnitRow
            id="calc-dp-v"
            label={"Pression différentielle ($\\Delta p$)"}
            value={state.venturiDp}
            onChangeValue={setters.setVenturiDp}
            unitValue={state.venturiDpUnit}
            onChangeUnit={setters.setVenturiDpUnit}
            quantity="pressure"
          />
          <CalculatorNumberUnitRow
            id="calc-rho-v"
            label={"Masse volumique ($\\rho$)"}
            value={state.density}
            onChangeValue={setters.setDensity}
            unitValue={state.densityUnit}
            onChangeUnit={setters.setDensityUnit}
            quantity="density"
          />
          <CalculatorNumberRow
            id="calc-cd-v"
            label={"Coefficient de décharge ($C_d$)"}
            value={state.venturiCd}
            onChangeValue={setters.setVenturiCd}
            enterKeyHint="done"
          />
        </div>
      )}

      {activeTool === 'pitot' && (
        <div className="group-list">
          <CalculatorNumberUnitRow
            id="calc-dp-pitot"
            label={"Pression dynamique ($\\Delta p$)"}
            value={state.pitotDp}
            onChangeValue={setters.setPitotDp}
            unitValue={state.pitotDpUnit}
            onChangeUnit={setters.setPitotDpUnit}
            quantity="pressure"
          />
          <CalculatorNumberUnitRow
            id="calc-rho-pitot"
            label={"Masse volumique ($\\rho$)"}
            value={state.density}
            onChangeValue={setters.setDensity}
            unitValue={state.densityUnit}
            onChangeUnit={setters.setDensityUnit}
            quantity="density"
          />
          <CalculatorNumberRow
            id="calc-cp-pitot"
            label={"Coefficient de sonde ($C_p$)"}
            value={state.pitotCp}
            onChangeValue={setters.setPitotCp}
            enterKeyHint="done"
          />
        </div>
      )}

      {activeTool === 'orifice' && (
        <div className="group-list">
          <CalculatorNumberUnitRow
            id="calc-d-orif"
            label={"Diamètre de conduite ($D$)"}
            value={state.orificeD}
            onChangeValue={setters.setOrificeD}
            unitValue={state.orificeDUnit}
            onChangeUnit={setters.setOrificeDUnit}
            quantity="length"
          />
          <CalculatorNumberUnitRow
            id="calc-smalld-orif"
            label={"Diamètre d’orifice ($d$)"}
            value={state.orificeSmallD}
            onChangeValue={setters.setOrificeSmallD}
            unitValue={state.orificeSmallDUnit}
            onChangeUnit={setters.setOrificeSmallDUnit}
            quantity="length"
          />
          <CalculatorNumberUnitRow
            id="calc-dp-orif"
            label={"Pression différentielle ($\\Delta p$)"}
            value={state.venturiDp}
            onChangeValue={setters.setVenturiDp}
            unitValue={state.venturiDpUnit}
            onChangeUnit={setters.setVenturiDpUnit}
            quantity="pressure"
          />
          <CalculatorNumberUnitRow
            id="calc-rho-orif"
            label={"Masse volumique ($\\rho$)"}
            value={state.density}
            onChangeValue={setters.setDensity}
            unitValue={state.densityUnit}
            onChangeUnit={setters.setDensityUnit}
            quantity="density"
          />
          <CalculatorNumberRow
            id="calc-cd-orif"
            label={"Coefficient de décharge ($C_d$ ISO)"}
            value={state.orificeCd}
            onChangeValue={setters.setOrificeCd}
            enterKeyHint="done"
          />
        </div>
      )}

      {activeTool === 'parallel_pipes' && (
        <div className="space-y-4">
          <div className="group-list">
            <CalculatorNumberUnitRow
              id="calc-qtot-par"
              label={"Débit total entrant ($Q_{\\text{tot}}$)"}
              value={state.flowRate}
              onChangeValue={setters.setFlowRate}
              unitValue={state.flowRateUnit}
              onChangeUnit={setters.setFlowRateUnit}
              quantity="flowRate"
            />
            <CalculatorNumberUnitRow
              id="calc-rho-par"
              label={"Masse volumique ($\\rho$)"}
              value={state.density}
              onChangeValue={setters.setDensity}
              unitValue={state.densityUnit}
              onChangeUnit={setters.setDensityUnit}
              quantity="density"
            />
            <CalculatorNumberUnitRow
              id="calc-mu-par"
              label={"Viscosité dynamique ($\\mu$)"}
              value={state.viscosity}
              onChangeValue={setters.setViscosity}
              unitValue={state.viscosityUnit}
              onChangeUnit={setters.setViscosityUnit}
              quantity="dynamicViscosity"
            />
          </div>

          <div className="space-y-1.5">
            <div className="px-1 text-[13px] font-medium text-[var(--label-2)]">
              Branche 1
            </div>
            <div className="group-list">
              <CalculatorNumberUnitRow
                id="calc-d1-par"
                label={"Diamètre $D_1$"}
                value={state.d1}
                onChangeValue={setters.setD1}
                unitValue={state.d1Unit}
                onChangeUnit={setters.setD1Unit}
                quantity="length"
              />
              <CalculatorNumberUnitRow
                id="calc-l1-par"
                label={"Longueur $L_1$"}
                value={state.parL1}
                onChangeValue={setters.setParL1}
                unitValue={state.parL1Unit}
                onChangeUnit={setters.setParL1Unit}
                quantity="length"
              />
              <CalculatorNumberUnitRow
                id="calc-eps1-par"
                label={"Rugosité $\\varepsilon_1$"}
                value={state.parEps1}
                onChangeValue={setters.setParEps1}
                unitValue={state.parEps1Unit}
                onChangeUnit={setters.setParEps1Unit}
                quantity="roughness"
              />
              <CalculatorNumberRow
                id="calc-k1-par"
                label={"Singularités $\\sum K_1$"}
                value={state.parK1}
                onChangeValue={setters.setParK1}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="px-1 text-[13px] font-medium text-[var(--label-2)]">
              Branche 2
            </div>
            <div className="group-list">
              <CalculatorNumberUnitRow
                id="calc-d2-par"
                label={"Diamètre $D_2$"}
                value={state.d2}
                onChangeValue={setters.setD2}
                unitValue={state.d2Unit}
                onChangeUnit={setters.setD2Unit}
                quantity="length"
              />
              <CalculatorNumberUnitRow
                id="calc-l2-par"
                label={"Longueur $L_2$"}
                value={state.parL2}
                onChangeValue={setters.setParL2}
                unitValue={state.parL2Unit}
                onChangeUnit={setters.setParL2Unit}
                quantity="length"
              />
              <CalculatorNumberUnitRow
                id="calc-eps2-par"
                label={"Rugosité $\\varepsilon_2$"}
                value={state.parEps2}
                onChangeValue={setters.setParEps2}
                unitValue={state.parEps2Unit}
                onChangeUnit={setters.setParEps2Unit}
                quantity="roughness"
              />
              <CalculatorNumberRow
                id="calc-k2-par"
                label={"Singularités $\\sum K_2$"}
                value={state.parK2}
                onChangeValue={setters.setParK2}
                enterKeyHint="done"
              />
            </div>
          </div>
        </div>
      )}

      {activeTool === 'npsha' && (
        <div className="group-list">
          <CalculatorNumberUnitRow
            id="calc-patm-n"
            label={"Pression atmosphérique ($p_{\\text{atm}}$)"}
            value={state.pAtm}
            onChangeValue={setters.setPAtm}
            unitValue={state.pAtmUnit}
            onChangeUnit={setters.setPAtmUnit}
            quantity="pressure"
          />
          <CalculatorNumberUnitRow
            id="calc-prel-n"
            label={"Pression relative réservoir ($p_{\\text{rel}}$)"}
            value={state.pTankRel}
            onChangeValue={setters.setPTankRel}
            unitValue={state.pTankRelUnit}
            onChangeUnit={setters.setPTankRelUnit}
            quantity="pressure"
          />
          <CalculatorNumberUnitRow
            id="calc-pv-n"
            label={"Pression de vapeur $p_v(T)$"}
            value={state.pVapor}
            onChangeValue={setters.setPVapor}
            unitValue={state.pVaporUnit}
            onChangeUnit={setters.setPVaporUnit}
            quantity="pressure"
          />
          <CalculatorNumberUnitRow
            id="calc-rho-n"
            label={"Masse volumique ($\\rho$)"}
            value={state.density}
            onChangeValue={setters.setDensity}
            unitValue={state.densityUnit}
            onChangeUnit={setters.setDensityUnit}
            quantity="density"
          />
          <CalculatorNumberUnitRow
            id="calc-z-n"
            label={"Cote aspiration ($z_{\\text{asp}}$)"}
            value={state.zSuction}
            onChangeValue={setters.setZSuction}
            unitValue={state.zSuctionUnit}
            onChangeUnit={setters.setZSuctionUnit}
            quantity="length"
          />
          <CalculatorNumberUnitRow
            id="calc-hf-n"
            label={"Pertes aspiration ($h_{f,\\text{asp}}$)"}
            value={state.hfSuction}
            onChangeValue={setters.setHfSuction}
            unitValue={state.hfSuctionUnit}
            onChangeUnit={setters.setHfSuctionUnit}
            quantity="length"
          />
          <CalculatorNumberRow
            id="calc-npshr-n"
            label={"$\\mathrm{NPSH}_r$ constructeur (optionnel)"}
            unitHint="m"
            value={state.npshrVal}
            onChangeValue={setters.setNpshrVal}
            enterKeyHint="done"
          />
        </div>
      )}

      {activeTool === 'volumetric_pump' && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-[var(--surface-2)] border border-[var(--separator)]">
            {[
              { id: 'rotary' as const, label: 'Rotative ($\\mathrm{Cyl}$)' },
              { id: 'piston' as const, label: 'À piston ($d, L_c$)' },
            ].map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setters.setVolMode(m.id)}
                className={`press min-h-[44px] px-2 text-[14px] font-medium rounded-lg transition-colors cursor-pointer ${
                  state.volMode === m.id
                    ? 'bg-[var(--surface)] text-[var(--tint)] border border-[var(--separator)]'
                    : 'text-[var(--label-2)]'
                }`}
              >
                <MathText text={m.label} />
              </button>
            ))}
          </div>

          <div className="group-list">
            {state.volMode === 'rotary' ? (
              <CalculatorNumberUnitRow
                id="calc-vol-disp"
                label={"Cylindrée par tour ($\\mathrm{Cyl}$)"}
                value={state.volDisp}
                onChangeValue={setters.setVolDisp}
                unitValue={state.volDispUnit}
                onChangeUnit={setters.setVolDispUnit}
                quantity="volume"
              />
            ) : (
              <>
                <CalculatorSelectRow
                  id="calc-piston-action"
                  label={"Action du piston ($k$)"}
                  value={state.pistonAction}
                  onChange={setters.setPistonAction}
                  options={[
                    { value: '1', label: 'Simple effet (k = 1)' },
                    { value: '2', label: 'Double effet (k = 2)' },
                    { value: '3', label: 'Triple effet / triplex (k = 3)' },
                  ]}
                />
                <CalculatorNumberUnitRow
                  id="calc-piston-d"
                  label={"Diamètre du piston ($d$)"}
                  value={state.pistonDiam}
                  onChangeValue={setters.setPistonDiam}
                  unitValue={state.pistonDiamUnit}
                  onChangeUnit={setters.setPistonDiamUnit}
                  quantity="length"
                />
                <CalculatorNumberUnitRow
                  id="calc-piston-l"
                  label={"Course du piston ($L_c$)"}
                  value={state.pistonStroke}
                  onChangeValue={setters.setPistonStroke}
                  unitValue={state.pistonStrokeUnit}
                  onChangeUnit={setters.setPistonStrokeUnit}
                  quantity="length"
                />
              </>
            )}
            <CalculatorNumberRow
              id="calc-pump-rpm"
              label={state.volMode === 'rotary' ? 'Vitesse de rotation ($N$)' : 'Cadence des cycles ($N$)'}
              unitHint="tr/min"
              value={state.pumpRpm}
              onChangeValue={setters.setPumpRpm}
            />
            <CalculatorNumberRow
              id="calc-eta-vol"
              label={"Rendement volumétrique ($\\eta_v$)"}
              unitHint="%"
              value={state.etaVol}
              onChangeValue={setters.setEtaVol}
            />
            <CalculatorNumberUnitRow
              id="calc-pump-dp"
              label={"Différence de pression ($\\Delta P$)"}
              value={state.pumpDp}
              onChangeValue={setters.setPumpDp}
              unitValue={state.pumpDpUnit}
              onChangeUnit={setters.setPumpDpUnit}
              quantity="pressure"
            />
            <CalculatorSelectRow
              id="vol-out-unit"
              label="Unité de débit affichée"
              value={state.flowRateUnit}
              onChange={setters.setFlowRateUnit}
              options={getUnitsForQuantity('flowRate').map((u) => ({
                value: u.id,
                label: `${u.label} (${u.symbol})`,
              }))}
            />
          </div>

          <div className="space-y-1.5">
            <div className="px-1 text-[13px] font-medium text-[var(--label-2)]">
              <MathText text={"Chaîne de rendement (Saker Ouargli · $\\eta_{\\text{global}} = \\eta_m \\cdot \\eta_p \\cdot \\eta_t$)"} />
            </div>
            <div className="group-list">
              <CalculatorNumberRow
                id="calc-eta-pump"
                label={"Rendement pompe ($\\eta_{\\text{pompe}}$)"}
                unitHint="%"
                value={state.etaPump}
                onChangeValue={setters.setEtaPump}
              />
              <CalculatorNumberRow
                id="calc-eta-trans"
                label={"Rendement transmission ($\\eta_{\\text{trans}}$)"}
                unitHint="%"
                value={state.etaTrans}
                onChangeValue={setters.setEtaTrans}
              />
              <CalculatorNumberRow
                id="calc-eta-motor"
                label={"Rendement moteur ($\\eta_{\\text{moteur}}$)"}
                unitHint="%"
                value={state.etaMotor}
                onChangeValue={setters.setEtaMotor}
                enterKeyHint="done"
              />
            </div>
          </div>
        </div>
      )}

      {activeTool === 'stokes_poiseuille' && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-[var(--surface-2)] border border-[var(--separator)]">
            {[
              { id: 'poiseuille' as const, label: 'Poiseuille (§ 17)' },
              { id: 'stokes' as const, label: 'Stokes sphère (§ 20)' },
            ].map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setters.setSpMode(m.id)}
                className={`press min-h-[44px] px-2 text-[14px] font-medium rounded-lg transition-colors cursor-pointer ${
                  state.spMode === m.id
                    ? 'bg-[var(--surface)] text-[var(--tint)] border border-[var(--separator)]'
                    : 'text-[var(--label-2)]'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>

          <div className="group-list">
            <CalculatorNumberUnitRow
              id="calc-rho-sp"
              label={"Masse volumique fluide ($\\rho$)"}
              value={state.density}
              onChangeValue={setters.setDensity}
              unitValue={state.densityUnit}
              onChangeUnit={setters.setDensityUnit}
              quantity="density"
            />
            <CalculatorNumberUnitRow
              id="calc-mu-sp"
              label={"Viscosité dynamique ($\\mu$)"}
              value={state.viscosity}
              onChangeValue={setters.setViscosity}
              unitValue={state.viscosityUnit}
              onChangeUnit={setters.setViscosityUnit}
              quantity="dynamicViscosity"
            />
            {state.spMode === 'poiseuille' ? (
              <>
                <CalculatorNumberUnitRow
                  id="calc-d-sp"
                  label={"Diamètre du tube ($D$)"}
                  value={state.diameter}
                  onChangeValue={setters.setDiameter}
                  unitValue={state.diameterUnit}
                  onChangeUnit={setters.setDiameterUnit}
                  quantity="length"
                />
                <CalculatorNumberUnitRow
                  id="calc-l-sp"
                  label={"Longueur du tube ($L$)"}
                  value={state.pipeLength}
                  onChangeValue={setters.setPipeLength}
                  unitValue={state.pipeLengthUnit}
                  onChangeUnit={setters.setPipeLengthUnit}
                  quantity="length"
                />
                <CalculatorNumberUnitRow
                  id="calc-dp-sp"
                  label={"Chute de pression ($\\Delta p$)"}
                  value={state.venturiDp}
                  onChangeValue={setters.setVenturiDp}
                  unitValue={state.venturiDpUnit}
                  onChangeUnit={setters.setVenturiDpUnit}
                  quantity="pressure"
                  enterKeyHint="done"
                />
                <CalculatorSelectRow
                  id="sp-flow-out"
                  label="Unité de débit affichée"
                  value={state.flowRateUnit}
                  onChange={setters.setFlowRateUnit}
                  options={getUnitsForQuantity('flowRate').map((u) => ({
                    value: u.id,
                    label: `${u.label} (${u.symbol})`,
                  }))}
                />
              </>
            ) : (
              <>
                <CalculatorNumberUnitRow
                  id="calc-r-stokes"
                  label={"Rayon de la sphère ($R$)"}
                  value={state.particleRadius}
                  onChangeValue={setters.setParticleRadius}
                  unitValue={state.particleRadiusUnit}
                  onChangeUnit={setters.setParticleRadiusUnit}
                  quantity="length"
                />
                <CalculatorNumberUnitRow
                  id="calc-rhos-stokes"
                  label={"Masse vol. sphère ($\\rho_s$)"}
                  value={state.particleDensity}
                  onChangeValue={setters.setParticleDensity}
                  unitValue={state.particleDensityUnit}
                  onChangeUnit={setters.setParticleDensityUnit}
                  quantity="density"
                  enterKeyHint="done"
                />
                <CalculatorSelectRow
                  id="sp-vel-out"
                  label="Unité de vitesse affichée"
                  value={state.velocityUnit}
                  onChange={setters.setVelocityUnit}
                  options={getUnitsForQuantity('velocity').map((u) => ({
                    value: u.id,
                    label: `${u.label} (${u.symbol})`,
                  }))}
                />
              </>
            )}
          </div>
        </div>
      )}

      {activeTool === 'compressible' && (
        <div className="space-y-4">
          <div className="group-list">
            <CalculatorNumberRow
              id="calc-comp-t"
              label={"Température statique ($T$)"}
              unitHint="°C"
              value={state.compTempC}
              onChangeValue={setters.setCompTempC}
            />
            <CalculatorNumberUnitRow
              id="calc-comp-p"
              label={"Pression statique ($p$)"}
              value={state.p0}
              onChangeValue={setters.setP0}
              unitValue={state.p0Unit}
              onChangeUnit={setters.setP0Unit}
              quantity="pressure"
            />
            <CalculatorNumberUnitRow
              id="calc-comp-v"
              label={"Vitesse d’écoulement ($v$)"}
              value={state.velocity}
              onChangeValue={setters.setVelocity}
              unitValue={state.velocityUnit}
              onChangeUnit={setters.setVelocityUnit}
              quantity="velocity"
            />
          </div>

          <div className="space-y-1.5">
            <div className="px-1 text-[13px] font-medium text-[var(--label-2)]">
              Paramètres gaz parfait (défaut : air sec)
            </div>
            <div className="group-list">
              <CalculatorNumberRow
                id="calc-comp-gamma"
                label={"Exposant isentropique ($\\gamma$)"}
                unitHint="-"
                value={state.compGamma}
                onChangeValue={setters.setCompGamma}
              />
              <CalculatorNumberRow
                id="calc-comp-rs"
                label={"Constante spécifique ($R_s$)"}
                unitHint="J/(kg·K)"
                value={state.compRs}
                onChangeValue={setters.setCompRs}
                enterKeyHint="done"
              />
            </div>
          </div>
        </div>
      )}

      {errors.length > 0 && (
        <div
          role="alert"
          className="p-4 rounded-[14px] border border-[var(--warn)]/40 bg-[var(--warn)]/8 text-[14px] text-[var(--warn)] space-y-1"
        >
          <div className="font-semibold">Erreurs de validation</div>
          <ul className="list-disc pl-5 space-y-0.5">
            {errors.map((err, i) => (
              <li key={`${err.field}-${i}`}>{err.message}</li>
            ))}
          </ul>
        </div>
      )}

      <div className="flex items-center justify-between gap-3 px-1">
        <label htmlFor="live-auto-calc" className="text-[13px] font-medium text-[var(--label-2)] cursor-pointer select-none">
          Recalcul temps réel (SI, Re, f, ΔH, ΔP)
        </label>
        <input
          id="live-auto-calc"
          type="checkbox"
          checked={state.liveAutoCalc}
          onChange={(e) => setters.setLiveAutoCalc(e.target.checked)}
          className="w-5 h-5 accent-[var(--tint)] cursor-pointer"
        />
      </div>

      <button
        type="submit"
        className="press w-full min-h-[48px] px-4 rounded-[14px] bg-[var(--tint)] text-white dark:text-slate-950 text-[17px] font-semibold cursor-pointer"
      >
        Calculer avec le moteur SI
      </button>
    </form>
  );
}
