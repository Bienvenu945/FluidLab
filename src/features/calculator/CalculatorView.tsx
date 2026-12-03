import { useEffect, useState } from 'react';
import { AlertTriangle, BookmarkCheck, Check, Copy, MessageSquareText, RotateCcw, Sparkles } from 'lucide-react';
import {
  calculateBernoulli,
  calculateCircularArea,
  calculateDensity,
  calculateFlowAndVelocity,
  calculateHeadLoss,
  calculateHydrostaticPressure,
  calculateReynolds,
  calculateVenturi,
  solveFrictionFactor,
} from '../../physics/calculations/engine';
import {
  calculateNpshaTool,
  calculateOrificeFlow,
  calculateParallelPipes,
  calculatePitotVelocity,
} from '../../physics/calculations/instruments_networks';
import { FLUID_PRESETS, ROUGHNESS_PRESETS } from '../../physics/fluids/fluids';
import { CalculationOutput, CalculatorToolId, ValidationIssue } from '../../physics/types';
import { formatScientific, getUnitsForQuantity } from '../../physics/units/units';
import { FluidLabSettings } from '../../services/storage/localStore';
import { MathFormula } from '../../components/scientific/MathFormula';
import { FluidTemperaturePicker } from '../../components/scientific/FluidTemperaturePicker';
import {
  HydrostaticsSchematic,
  PipeFlowSchematic,
  VenturiSchematic,
} from '../../components/scientific/HydraulicSchematics';
import { MoodyDiagram } from '../../components/scientific/MoodyDiagram';
import { TutorContext } from '../../services/ai/tutorClient';

interface CalculatorViewProps {
  activeTool: CalculatorToolId;
  onSelectTool: (tool: CalculatorToolId) => void;
  reloadedCalculation: CalculationOutput | null;
  onClearReloaded: () => void;
  settings: FluidLabSettings;
  onSaveCalculation: (calc: CalculationOutput) => void;
  onAskTutor: (ctx: TutorContext) => void;
}

const TOOLS: Array<{ id: CalculatorToolId; label: string }> = [
  { id: 'section', label: 'Section circulaire' },
  { id: 'flow', label: 'Débit & Vitesse' },
  { id: 'density', label: 'Masse volumique' },
  { id: 'hydrostatics', label: 'Hydrostatique' },
  { id: 'reynolds', label: 'Reynolds' },
  { id: 'bernoulli', label: 'Bernoulli' },
  { id: 'head_loss', label: 'Pertes de charge' },
  { id: 'venturi', label: 'Venturimètre' },
  { id: 'pitot', label: 'Tube de Pitot' },
  { id: 'orifice', label: 'Diaphragme ISO 5167' },
  { id: 'parallel_pipes', label: 'Conduites parallèles' },
  { id: 'npsha', label: 'NPSHa / Cavitation' },
];

export function CalculatorView({
  activeTool,
  onSelectTool,
  reloadedCalculation,
  onClearReloaded,
  settings,
  onSaveCalculation,
  onAskTutor,
}: CalculatorViewProps) {
  const [result, setResult] = useState<CalculationOutput | null>(null);
  const [errors, setErrors] = useState<ValidationIssue[]>([]);
  const [copied, setCopied] = useState(false);
  const [showFluidTemp, setShowFluidTemp] = useState(false);

  // Form states across tools
  const [diameter, setDiameter] = useState('100');
  const [diameterUnit, setDiameterUnit] = useState('mm');
  const [areaOutUnit, setAreaOutUnit] = useState('cm2');

  const [flowMode, setFlowMode] = useState<'find_velocity' | 'find_flow' | 'volume_time'>('find_velocity');
  const [flowRate, setFlowRate] = useState('15');
  const [flowRateUnit, setFlowRateUnit] = useState('L/s');
  const [velocity, setVelocity] = useState('1.91');
  const [velocityUnit, setVelocityUnit] = useState('m/s');
  const [volumeVal, setVolumeVal] = useState('45');
  const [volumeUnit, setVolumeUnit] = useState('L');
  const [timeVal, setTimeVal] = useState('15');
  const [timeUnit, setTimeUnit] = useState('s');

  const [massVal, setMassVal] = useState('12.5');
  const [massUnit, setMassUnit] = useState('kg');

  const [density, setDensity] = useState('998.2');
  const [densityUnit, setDensityUnit] = useState('kg/m3');
  const [viscosity, setViscosity] = useState('1.002');
  const [viscosityUnit, setViscosityUnit] = useState('mPa.s');

  const [p0, setP0] = useState('101.325');
  const [p0Unit, setP0Unit] = useState('kPa');
  const [depth, setDepth] = useState('8');
  const [depthUnit, setDepthUnit] = useState('m');
  const [pressureOutUnit, setPressureOutUnit] = useState('kPa');

  // Bernoulli
  const [d1, setD1] = useState('120');
  const [d1Unit, setD1Unit] = useState('mm');
  const [d2, setD2] = useState('60');
  const [d2Unit, setD2Unit] = useState('mm');
  const [z1, setZ1] = useState('0');
  const [z2, setZ2] = useState('2.5');
  const [p1, setP1] = useState('250');
  const [p1Unit, setP1Unit] = useState('kPa');
  const [bernLoss, setBernLoss] = useState('0.2');

  // Head loss
  const [pipeLength, setPipeLength] = useState('50');
  const [pipeLengthUnit, setPipeLengthUnit] = useState('m');
  const [roughness, setRoughness] = useState('0.045');
  const [roughnessUnit, setRoughnessUnit] = useState('mm_r');
  const [kSingular, setKSingular] = useState('2.5');

  // Venturi
  const [venturiDp, setVenturiDp] = useState('12');
  const [venturiDpUnit, setVenturiDpUnit] = useState('kPa');
  const [venturiCd, setVenturiCd] = useState('0.98');

  // Pitot
  const [pitotDp, setPitotDp] = useState('450');
  const [pitotDpUnit, setPitotDpUnit] = useState('Pa');
  const [pitotCp, setPitotCp] = useState('0.99');

  // Orifice ISO 5167
  const [orificeD, setOrificeD] = useState('100');
  const [orificeDUnit, setOrificeDUnit] = useState('mm');
  const [orificeSmallD, setOrificeSmallD] = useState('55');
  const [orificeSmallDUnit, setOrificeSmallDUnit] = useState('mm');
  const [orificeCd, setOrificeCd] = useState('0.61');

  // Parallel pipes (branch 2; branch 1 uses d1 / l1 / eps1 / k1 or dedicated fields)
  const [parL1, setParL1] = useState('80');
  const [parL1Unit, setParL1Unit] = useState('m');
  const [parEps1, setParEps1] = useState('0.045');
  const [parEps1Unit, setParEps1Unit] = useState('mm_r');
  const [parK1, setParK1] = useState('2');
  const [parL2, setParL2] = useState('120');
  const [parL2Unit, setParL2Unit] = useState('m');
  const [parEps2, setParEps2] = useState('0.15');
  const [parEps2Unit, setParEps2Unit] = useState('mm_r');
  const [parK2, setParK2] = useState('4');

  // NPSHa
  const [pAtm, setPAtm] = useState('101.325');
  const [pAtmUnit, setPAtmUnit] = useState('kPa');
  const [pTankRel, setPTankRel] = useState('0');
  const [pTankRelUnit, setPTankRelUnit] = useState('kPa');
  const [pVapor, setPVapor] = useState('2.339');
  const [pVaporUnit, setPVaporUnit] = useState('kPa');
  const [zSuction, setZSuction] = useState('-1.5');
  const [zSuctionUnit, setZSuctionUnit] = useState('m');
  const [hfSuction, setHfSuction] = useState('0.8');
  const [hfSuctionUnit, setHfSuctionUnit] = useState('m');
  const [npshrVal, setNpshrVal] = useState('3.2');

  // Hydrate form when reloading a calculation from HistoryView
  useEffect(() => {
    if (!reloadedCalculation) return;
    const inputsMap = new Map(reloadedCalculation.inputs.map((i) => [i.id, i]));
    const getVal = (id: string) => inputsMap.get(id);

    const dInp = getVal('diameter');
    if (dInp) {
      setDiameter(String(dInp.value));
      setDiameterUnit(dInp.unit);
    }
    const qInp = getVal('flowRate');
    if (qInp) {
      setFlowRate(String(qInp.value));
      setFlowRateUnit(qInp.unit);
    }
    const vInp = getVal('velocity');
    if (vInp) {
      setVelocity(String(vInp.value));
      setVelocityUnit(vInp.unit);
    }
    const volInp = getVal('volume');
    if (volInp) {
      setVolumeVal(String(volInp.value));
      setVolumeUnit(volInp.unit);
    }
    const tInp = getVal('time');
    if (tInp) {
      setTimeVal(String(tInp.value));
      setTimeUnit(tInp.unit);
    }
    const mInp = getVal('mass');
    if (mInp) {
      setMassVal(String(mInp.value));
      setMassUnit(mInp.unit);
    }
    const rhoInp = getVal('density');
    if (rhoInp) {
      setDensity(String(rhoInp.value));
      setDensityUnit(rhoInp.unit);
    }
    const muInp = getVal('viscosity');
    if (muInp) {
      setViscosity(String(muInp.value));
      setViscosityUnit(muInp.unit);
    }
    const p0Inp = getVal('p0');
    if (p0Inp) {
      setP0(String(p0Inp.value));
      setP0Unit(p0Inp.unit);
    }
    const hInp = getVal('depth');
    if (hInp) {
      setDepth(String(hInp.value));
      setDepthUnit(hInp.unit);
    }
    const d1Inp = getVal('d1');
    if (d1Inp) {
      setD1(String(d1Inp.value));
      setD1Unit(d1Inp.unit);
    }
    const d2Inp = getVal('d2');
    if (d2Inp) {
      setD2(String(d2Inp.value));
      setD2Unit(d2Inp.unit);
    }
    const p1Inp = getVal('p1');
    if (p1Inp) {
      setP1(String(p1Inp.value));
      setP1Unit(p1Inp.unit);
    }
    const z1Inp = getVal('z1');
    if (z1Inp) setZ1(String(z1Inp.value));
    const z2Inp = getVal('z2');
    if (z2Inp) setZ2(String(z2Inp.value));
    const dhInp = getVal('headLoss');
    if (dhInp) setBernLoss(String(dhInp.value));
    const lInp = getVal('length');
    if (lInp) {
      setPipeLength(String(lInp.value));
      setPipeLengthUnit(lInp.unit);
    }
    const rInp = getVal('roughness');
    if (rInp) {
      setRoughness(String(rInp.value));
      setRoughnessUnit(rInp.unit);
    }
    const kInp = getVal('kSingular');
    if (kInp) setKSingular(String(kInp.value));
    const dpInp = getVal('deltaP');
    if (dpInp) {
      setVenturiDp(String(dpInp.value));
      setVenturiDpUnit(dpInp.unit);
      setPitotDp(String(dpInp.value));
      setPitotDpUnit(dpInp.unit);
    }
    const cdInp = getVal('cd');
    if (cdInp) {
      setVenturiCd(String(cdInp.value));
      setOrificeCd(String(cdInp.value));
    }
    const cpInp = getVal('cp');
    if (cpInp) setPitotCp(String(cpInp.value));
    const pipeDInp = getVal('pipeDiameter');
    if (pipeDInp) {
      setOrificeD(String(pipeDInp.value));
      setOrificeDUnit(pipeDInp.unit);
    }
    const orifDInp = getVal('orificeDiameter');
    if (orifDInp) {
      setOrificeSmallD(String(orifDInp.value));
      setOrificeSmallDUnit(orifDInp.unit);
    }
    const qTotInp = getVal('totalFlow');
    if (qTotInp) {
      setFlowRate(String(qTotInp.value));
      setFlowRateUnit(qTotInp.unit);
    }
    const l1Inp = getVal('l1');
    if (l1Inp) {
      setParL1(String(l1Inp.value));
      setParL1Unit(l1Inp.unit);
    }
    const l2Inp = getVal('l2');
    if (l2Inp) {
      setParL2(String(l2Inp.value));
      setParL2Unit(l2Inp.unit);
    }
    const pAtmInp = getVal('pAtm');
    if (pAtmInp) {
      setPAtm(String(pAtmInp.value));
      setPAtmUnit(pAtmInp.unit);
    }
    const pTankInp = getVal('pTankRel');
    if (pTankInp) {
      setPTankRel(String(pTankInp.value));
      setPTankRelUnit(pTankInp.unit);
    }
    const pvInp = getVal('pVapor');
    if (pvInp) {
      setPVapor(String(pvInp.value));
      setPVaporUnit(pvInp.unit);
    }
    const zSucInp = getVal('zSuction');
    if (zSucInp) {
      setZSuction(String(zSucInp.value));
      setZSuctionUnit(zSucInp.unit);
    }
    const hfSucInp = getVal('hfSuction');
    if (hfSucInp) {
      setHfSuction(String(hfSucInp.value));
      setHfSuctionUnit(hfSucInp.unit);
    }

    setResult(reloadedCalculation);
    setErrors([]);
    onClearReloaded();
  }, [reloadedCalculation, onClearReloaded]);

  const applyFluidPreset = (fluidId: string) => {
    const preset = FLUID_PRESETS.find((f) => f.id === fluidId);
    if (!preset) return;
    setDensity(String(preset.density));
    setDensityUnit('kg/m3');
    setViscosity(String(Number((preset.dynamicViscosity * 1000).toPrecision(4))));
    setViscosityUnit('mPa.s');
  };

  const applyRoughnessPreset = (roughnessId: string) => {
    const preset = ROUGHNESS_PRESETS.find((r) => r.id === roughnessId);
    if (!preset) return;
    setRoughness(String(Number((preset.roughnessMeters * 1000).toPrecision(4))));
    setRoughnessUnit('mm_r');
  };

  const loadEngineeringPreset = () => {
    setErrors([]);
    if (activeTool === 'reynolds') {
      setDensity('891');
      setDensityUnit('kg/m3');
      setVelocity('0.65');
      setVelocityUnit('m/s');
      setDiameter('40');
      setDiameterUnit('mm');
      setViscosity('290');
      setViscosityUnit('mPa.s');
    } else if (activeTool === 'head_loss') {
      setDensity('998.2');
      setDensityUnit('kg/m3');
      setViscosity('1.002');
      setViscosityUnit('mPa.s');
      setDiameter('100');
      setDiameterUnit('mm');
      setPipeLength('120');
      setPipeLengthUnit('m');
      setRoughness('0.15');
      setRoughnessUnit('mm_r');
      setFlowRate('18');
      setFlowRateUnit('L/s');
      setKSingular('4.2');
    } else if (activeTool === 'bernoulli') {
      setDensity('998.2');
      setDensityUnit('kg/m3');
      setFlowRate('12');
      setFlowRateUnit('L/s');
      setD1('150');
      setD1Unit('mm');
      setD2('75');
      setD2Unit('mm');
      setP1('300');
      setP1Unit('kPa');
      setZ1('0');
      setZ2('3.5');
      setBernLoss('0.45');
    } else if (activeTool === 'venturi') {
      setD1('125');
      setD1Unit('mm');
      setD2('60');
      setD2Unit('mm');
      setVenturiDp('18');
      setVenturiDpUnit('kPa');
      setDensity('998.2');
      setDensityUnit('kg/m3');
      setVenturiCd('0.985');
    } else if (activeTool === 'hydrostatics') {
      setP0('101.325');
      setP0Unit('kPa');
      setDensity('1025');
      setDensityUnit('kg/m3');
      setDepth('15');
      setDepthUnit('m');
    } else if (activeTool === 'pitot') {
      setPitotDp('320');
      setPitotDpUnit('Pa');
      setDensity('1.204');
      setDensityUnit('kg/m3');
      setPitotCp('0.99');
    } else if (activeTool === 'orifice') {
      setOrificeD('150');
      setOrificeDUnit('mm');
      setOrificeSmallD('85');
      setOrificeSmallDUnit('mm');
      setVenturiDp('24');
      setVenturiDpUnit('kPa');
      setDensity('998.2');
      setDensityUnit('kg/m3');
      setOrificeCd('0.61');
    } else if (activeTool === 'parallel_pipes') {
      setFlowRate('32');
      setFlowRateUnit('L/s');
      setDensity('998.2');
      setDensityUnit('kg/m3');
      setViscosity('1.002');
      setViscosityUnit('mPa.s');
      setD1('100');
      setD1Unit('mm');
      setParL1('80');
      setParEps1('0.045');
      setParK1('2');
      setD2('80');
      setD2Unit('mm');
      setParL2('100');
      setParEps2('0.15');
      setParK2('4');
    } else if (activeTool === 'npsha') {
      setPAtm('101.325');
      setPAtmUnit('kPa');
      setPTankRel('0');
      setPVapor('2.339');
      setDensity('998.2');
      setZSuction('-2.2');
      setHfSuction('0.85');
      setNpshrVal('3.5');
    }
  };

  const handleCompute = (e: React.FormEvent) => {
    e.preventDefault();
    let res;
    switch (activeTool) {
      case 'section':
        res = calculateCircularArea({ diameter, diameterUnit, outputUnit: areaOutUnit });
        break;
      case 'flow':
        res = calculateFlowAndVelocity({
          mode: flowMode,
          diameter,
          diameterUnit,
          flowRate,
          flowRateUnit,
          velocity,
          velocityUnit,
          volume: volumeVal,
          volumeUnit,
          time: timeVal,
          timeUnit,
          densityKgM3: Number(density) || 998.2,
          outputUnit: flowMode === 'find_velocity' ? velocityUnit : flowRateUnit,
        });
        break;
      case 'density':
        res = calculateDensity({
          mass: massVal,
          massUnit,
          volume: volumeVal,
          volumeUnit,
          gravity: settings.gravity,
          outputUnit: densityUnit,
        });
        break;
      case 'hydrostatics':
        res = calculateHydrostaticPressure({
          p0,
          p0Unit,
          density,
          densityUnit,
          depth,
          depthUnit,
          gravity: settings.gravity,
          outputUnit: pressureOutUnit,
        });
        break;
      case 'reynolds':
        res = calculateReynolds({
          density,
          densityUnit,
          velocity,
          velocityUnit,
          diameter,
          diameterUnit,
          viscosity,
          viscosityUnit,
        });
        break;
      case 'bernoulli':
        res = calculateBernoulli({
          density,
          densityUnit,
          flowRate,
          flowRateUnit,
          d1,
          d1Unit,
          z1,
          z1Unit: 'm',
          p1,
          p1Unit,
          d2,
          d2Unit,
          z2,
          z2Unit: 'm',
          headLoss: bernLoss,
          headLossUnit: 'm',
          gravity: settings.gravity,
          outputUnit: pressureOutUnit,
        });
        break;
      case 'head_loss':
        res = calculateHeadLoss({
          density,
          densityUnit,
          viscosity,
          viscosityUnit,
          diameter,
          diameterUnit,
          length: pipeLength,
          lengthUnit: pipeLengthUnit,
          roughness,
          roughnessUnit,
          flowRate,
          flowRateUnit,
          kSingular,
          gravity: settings.gravity,
        });
        break;
      case 'venturi':
        res = calculateVenturi({
          d1,
          d1Unit,
          d2,
          d2Unit,
          deltaP: venturiDp,
          deltaPUnit: venturiDpUnit,
          density,
          densityUnit,
          cd: venturiCd,
          outputUnit: flowRateUnit,
        });
        break;
      case 'pitot':
        res = calculatePitotVelocity({
          deltaP: pitotDp,
          deltaPUnit: pitotDpUnit,
          density,
          densityUnit,
          cp: pitotCp,
          outputUnit: velocityUnit,
        });
        break;
      case 'orifice':
        res = calculateOrificeFlow({
          pipeDiameter: orificeD,
          pipeDiameterUnit: orificeDUnit,
          orificeDiameter: orificeSmallD,
          orificeDiameterUnit: orificeSmallDUnit,
          deltaP: venturiDp,
          deltaPUnit: venturiDpUnit,
          density,
          densityUnit,
          cd: orificeCd,
          outputUnit: flowRateUnit,
        });
        break;
      case 'parallel_pipes':
        res = calculateParallelPipes({
          totalFlow: flowRate,
          totalFlowUnit: flowRateUnit,
          density,
          densityUnit,
          viscosity,
          viscosityUnit,
          d1,
          d1Unit,
          l1: parL1,
          l1Unit: parL1Unit,
          eps1: parEps1,
          eps1Unit: parEps1Unit,
          k1: parK1,
          d2,
          d2Unit,
          l2: parL2,
          l2Unit: parL2Unit,
          eps2: parEps2,
          eps2Unit: parEps2Unit,
          k2: parK2,
          gravity: settings.gravity,
        });
        break;
      case 'npsha':
        res = calculateNpshaTool({
          pAtm,
          pAtmUnit,
          pTankRel,
          pTankRelUnit,
          pVapor,
          pVaporUnit,
          density,
          densityUnit,
          zSuction,
          zSuctionUnit,
          hfSuction,
          hfSuctionUnit,
          npshr: npshrVal,
          gravity: settings.gravity,
        });
        break;
    }

    if (res.ok) {
      setErrors([]);
      setResult(res.data);
      setCopied(false);
    } else {
      setErrors(res.errors);
      setResult(null);
    }
  };

  const fmt = (val: number) =>
    formatScientific(val, settings.decimals, settings.useFrenchComma);

  const handleCopySummary = async () => {
    if (!result) return;
    const summary = [
      `FLUIDLAB — ${result.toolTitle} (${result.model.name})`,
      `Entrées : ${result.inputs.map((i) => `${i.label} = ${fmt(i.value)} ${i.unit} (${fmt(i.siValue)} ${i.siUnit})`).join(' | ')}`,
      `Résultat : ${result.primaryResult.label} = ${fmt(result.primaryResult.value)} ${result.primaryResult.unit}`,
      `Interprétation : ${result.interpretation}`,
    ].join('\n');
    try {
      await navigator.clipboard.writeText(summary);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard fallback ignored if blocked by browser policy
    }
  };

  const renderNumberWithUnit = (
    id: string,
    label: string,
    value: string,
    onChangeValue: (v: string) => void,
    unitValue: string,
    onChangeUnit: (u: string) => void,
    quantity: Parameters<typeof getUnitsForQuantity>[0]
  ) => {
    const units = getUnitsForQuantity(quantity);
    return (
      <div>
        <label htmlFor={id} className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
          {label}
        </label>
        <div className="flex rounded-lg border border-slate-200 dark:border-slate-700 overflow-hidden bg-white dark:bg-slate-950 focus-within:ring-2 focus-within:ring-sky-600">
          <input
            id={id}
            type="text"
            inputMode="decimal"
            value={value}
            onChange={(e) => onChangeValue(e.target.value)}
            className="flex-1 min-w-0 px-3 py-2 text-sm font-mono tabular-nums bg-transparent text-slate-900 dark:text-slate-100 focus:outline-none"
          />
          <select
            aria-label={`Unité pour ${label}`}
            value={unitValue}
            onChange={(e) => onChangeUnit(e.target.value)}
            className="px-2.5 py-2 text-xs font-mono bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-l border-slate-200 dark:border-slate-700 focus:outline-none"
          >
            {units.map((u) => (
              <option key={u.id} value={u.id}>
                {u.symbol}
              </option>
            ))}
          </select>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            Calculateur scientifique
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Calculs déterministes normalisés en unités SI, avec étapes intermédiaires et hypothèses vérifiables.
          </p>
        </div>
        <div className="text-xs font-mono text-slate-500 dark:text-slate-400">
          g = {fmt(settings.gravity)} m/s²
        </div>
      </div>

      {/* Tool Selector Tabs */}
      <div className="flex flex-wrap gap-1.5 p-1.5 bg-slate-200/70 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
        {TOOLS.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => {
              onSelectTool(t.id);
              setErrors([]);
              setResult(null);
            }}
            className={`px-3 py-2 text-xs sm:text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTool === t.id
                ? 'bg-white dark:bg-slate-800 text-sky-700 dark:text-sky-300 shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Split Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <form
          onSubmit={handleCompute}
          className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5"
        >
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Paramètres d’entrée
            </h2>
            <div className="flex items-center gap-3">
              {['hydrostatics', 'reynolds', 'bernoulli', 'head_loss', 'venturi', 'pitot', 'orifice', 'parallel_pipes', 'npsha'].includes(activeTool) && (
                <button
                  type="button"
                  onClick={loadEngineeringPreset}
                  className="inline-flex items-center gap-1 text-xs font-medium text-sky-700 dark:text-sky-400 hover:underline cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Exemple type</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setErrors([]);
                  setResult(null);
                }}
                className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Effacer</span>
              </button>
            </div>
          </div>

          {['hydrostatics', 'reynolds', 'bernoulli', 'head_loss', 'venturi', 'pitot', 'orifice', 'parallel_pipes', 'npsha'].includes(activeTool) && (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="fluid-preset"
                  className="text-xs font-medium text-slate-700 dark:text-slate-300"
                >
                  Fluide de référence
                </label>
                <button
                  type="button"
                  onClick={() => setShowFluidTemp((v) => !v)}
                  className="text-xs font-medium text-sky-700 dark:text-sky-400 hover:underline cursor-pointer"
                >
                  {showFluidTemp ? 'Masquer f(T)' : 'Calculer selon T (°C)'}
                </button>
              </div>
              <select
                id="fluid-preset"
                defaultValue=""
                onChange={(e) => applyFluidPreset(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
              >
                <option value="" disabled>
                  Choisir un fluide standard...
                </option>
                {FLUID_PRESETS.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.name} (ρ = {f.density} kg/m³)
                  </option>
                ))}
              </select>

              {showFluidTemp && (
                <FluidTemperaturePicker
                  compact
                  onApplyFluid={(f) => {
                    setDensity(String(f.densityKgM3));
                    setDensityUnit('kg/m3');
                    setViscosity(String(Number((f.dynamicViscosityPaS * 1000).toPrecision(4))));
                    setViscosityUnit('mPa.s');
                    setPVapor(String(f.vaporPressureKpa));
                    setPVaporUnit('kPa');
                  }}
                />
              )}
            </div>
          )}

          {activeTool === 'section' && (
            <div className="space-y-4">
              {renderNumberWithUnit('calc-d', 'Diamètre intérieur (D)', diameter, setDiameter, diameterUnit, setDiameterUnit, 'length')}
              <div>
                <label htmlFor="area-out-unit" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Unité du résultat
                </label>
                <select
                  id="area-out-unit"
                  value={areaOutUnit}
                  onChange={(e) => setAreaOutUnit(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                >
                  {getUnitsForQuantity('area').map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.label} ({u.symbol})
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}

          {activeTool === 'flow' && (
            <div className="space-y-4">
              <div>
                <div className="text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  Grandeur recherchée
                </div>
                <div className="grid grid-cols-3 gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800">
                  {[
                    { id: 'find_velocity' as const, label: 'Vitesse v' },
                    { id: 'find_flow' as const, label: 'Débit Q = A·v' },
                    { id: 'volume_time' as const, label: 'Débit Q = V/t' },
                  ].map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setFlowMode(m.id)}
                      className={`py-1.5 px-2 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                        flowMode === m.id
                          ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                          : 'text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
              </div>

              {flowMode === 'volume_time' ? (
                <>
                  {renderNumberWithUnit('calc-vol', 'Volume recueilli (V)', volumeVal, setVolumeVal, volumeUnit, setVolumeUnit, 'volume')}
                  {renderNumberWithUnit('calc-t', 'Durée mesurée (t)', timeVal, setTimeVal, timeUnit, setTimeUnit, 'time')}
                  <div>
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                      Unité de débit souhaitée
                    </label>
                    <select
                      value={flowRateUnit}
                      onChange={(e) => setFlowRateUnit(e.target.value)}
                      className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                    >
                      {getUnitsForQuantity('flowRate').map((u) => (
                        <option key={u.id} value={u.id}>{u.label} ({u.symbol})</option>
                      ))}
                    </select>
                  </div>
                </>
              ) : (
                <>
                  {renderNumberWithUnit('calc-d-flow', 'Diamètre intérieur (D)', diameter, setDiameter, diameterUnit, setDiameterUnit, 'length')}
                  {flowMode === 'find_velocity'
                    ? renderNumberWithUnit('calc-q-flow', 'Débit volumique (Q)', flowRate, setFlowRate, flowRateUnit, setFlowRateUnit, 'flowRate')
                    : renderNumberWithUnit('calc-v-flow', 'Vitesse moyenne (v)', velocity, setVelocity, velocityUnit, setVelocityUnit, 'velocity')}
                </>
              )}
            </div>
          )}

          {activeTool === 'density' && (
            <div className="space-y-4">
              {renderNumberWithUnit('calc-m', 'Masse (m)', massVal, setMassVal, massUnit, setMassUnit, 'mass')}
              {renderNumberWithUnit('calc-v-den', 'Volume (V)', volumeVal, setVolumeVal, volumeUnit, setVolumeUnit, 'volume')}
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Unité de sortie
                </label>
                <select
                  value={densityUnit}
                  onChange={(e) => setDensityUnit(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                >
                  {getUnitsForQuantity('density').map((u) => (
                    <option key={u.id} value={u.id}>{u.label} ({u.symbol})</option>
                  ))}
                </select>
              </div>
            </div>
          )}

          {activeTool === 'hydrostatics' && (
            <div className="space-y-4">
              {renderNumberWithUnit('calc-p0', 'Pression en surface (p₀)', p0, setP0, p0Unit, setP0Unit, 'pressure')}
              {renderNumberWithUnit('calc-rho-h', 'Masse volumique (ρ)', density, setDensity, densityUnit, setDensityUnit, 'density')}
              {renderNumberWithUnit('calc-h', 'Profondeur (h)', depth, setDepth, depthUnit, setDepthUnit, 'length')}
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Unité de pression souhaitée
                </label>
                <select
                  value={pressureOutUnit}
                  onChange={(e) => setPressureOutUnit(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                >
                  {getUnitsForQuantity('pressure').map((u) => (
                    <option key={u.id} value={u.id}>{u.label} ({u.symbol})</option>
                  ))}
                </select>
              </div>
            </div>
          )}

          {activeTool === 'reynolds' && (
            <div className="space-y-4">
              {renderNumberWithUnit('calc-rho-re', 'Masse volumique (ρ)', density, setDensity, densityUnit, setDensityUnit, 'density')}
              {renderNumberWithUnit('calc-v-re', 'Vitesse moyenne (v)', velocity, setVelocity, velocityUnit, setVelocityUnit, 'velocity')}
              {renderNumberWithUnit('calc-d-re', 'Diamètre intérieur (D)', diameter, setDiameter, diameterUnit, setDiameterUnit, 'length')}
              {renderNumberWithUnit('calc-mu-re', 'Viscosité dynamique (μ)', viscosity, setViscosity, viscosityUnit, setViscosityUnit, 'dynamicViscosity')}
            </div>
          )}

          {activeTool === 'bernoulli' && (
            <div className="space-y-4">
              {renderNumberWithUnit('calc-rho-b', 'Masse volumique (ρ)', density, setDensity, densityUnit, setDensityUnit, 'density')}
              {renderNumberWithUnit('calc-q-b', 'Débit volumique (Q)', flowRate, setFlowRate, flowRateUnit, setFlowRateUnit, 'flowRate')}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {renderNumberWithUnit('calc-d1-b', 'Diamètre 1 (D₁)', d1, setD1, d1Unit, setD1Unit, 'length')}
                {renderNumberWithUnit('calc-d2-b', 'Diamètre 2 (D₂)', d2, setD2, d2Unit, setD2Unit, 'length')}
              </div>
              {renderNumberWithUnit('calc-p1-b', 'Pression section 1 (p₁)', p1, setP1, p1Unit, setP1Unit, 'pressure')}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="calc-z1" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Altitude z₁ (m)
                  </label>
                  <input
                    id="calc-z1"
                    type="text"
                    value={z1}
                    onChange={(e) => setZ1(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>
                <div>
                  <label htmlFor="calc-z2" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Altitude z₂ (m)
                  </label>
                  <input
                    id="calc-z2"
                    type="text"
                    value={z2}
                    onChange={(e) => setZ2(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>
              </div>
              <div>
                <label htmlFor="calc-dh" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Perte de charge ΔH entre (1) et (2) (m)
                </label>
                <input
                  id="calc-dh"
                  type="text"
                  value={bernLoss}
                  onChange={(e) => setBernLoss(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </div>
            </div>
          )}

          {activeTool === 'head_loss' && (
            <div className="space-y-4">
              <div>
                <label htmlFor="roughness-preset" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Matériau de conduite (rugosité ε)
                </label>
                <select
                  id="roughness-preset"
                  defaultValue=""
                  onChange={(e) => applyRoughnessPreset(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
                >
                  <option value="" disabled>Choisir un matériau...</option>
                  {ROUGHNESS_PRESETS.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.material} (ε = {r.roughnessMeters * 1000} mm)
                    </option>
                  ))}
                </select>
              </div>
              {renderNumberWithUnit('calc-rho-hl', 'Masse volumique (ρ)', density, setDensity, densityUnit, setDensityUnit, 'density')}
              {renderNumberWithUnit('calc-mu-hl', 'Viscosité dynamique (μ)', viscosity, setViscosity, viscosityUnit, setViscosityUnit, 'dynamicViscosity')}
              {renderNumberWithUnit('calc-d-hl', 'Diamètre intérieur (D)', diameter, setDiameter, diameterUnit, setDiameterUnit, 'length')}
              {renderNumberWithUnit('calc-l-hl', 'Longueur droite (L)', pipeLength, setPipeLength, pipeLengthUnit, setPipeLengthUnit, 'length')}
              {renderNumberWithUnit('calc-eps-hl', 'Rugosité absolue (ε)', roughness, setRoughness, roughnessUnit, setRoughnessUnit, 'roughness')}
              {renderNumberWithUnit('calc-q-hl', 'Débit volumique (Q)', flowRate, setFlowRate, flowRateUnit, setFlowRateUnit, 'flowRate')}
              <div>
                <label htmlFor="calc-k-hl" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Somme des coefficients de pertes singulières (ΣK)
                </label>
                <input
                  id="calc-k-hl"
                  type="text"
                  value={kSingular}
                  onChange={(e) => setKSingular(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </div>
            </div>
          )}

          {activeTool === 'venturi' && (
            <div className="space-y-4">
              {renderNumberWithUnit('calc-d1-v', 'Diamètre amont (D₁)', d1, setD1, d1Unit, setD1Unit, 'length')}
              {renderNumberWithUnit('calc-d2-v', 'Diamètre au col (D₂)', d2, setD2, d2Unit, setD2Unit, 'length')}
              {renderNumberWithUnit('calc-dp-v', 'Pression différentielle (Δp = p₁ - p₂)', venturiDp, setVenturiDp, venturiDpUnit, setVenturiDpUnit, 'pressure')}
              {renderNumberWithUnit('calc-rho-v', 'Masse volumique (ρ)', density, setDensity, densityUnit, setDensityUnit, 'density')}
              <div>
                <label htmlFor="calc-cd-v" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Coefficient de décharge (Cd, entre 0 et 1)
                </label>
                <input
                  id="calc-cd-v"
                  type="text"
                  value={venturiCd}
                  onChange={(e) => setVenturiCd(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </div>
            </div>
          )}

          {activeTool === 'pitot' && (
            <div className="space-y-4">
              {renderNumberWithUnit('calc-dp-pitot', 'Pression dynamique (Δp = p_arrêt - p_stat)', pitotDp, setPitotDp, pitotDpUnit, setPitotDpUnit, 'pressure')}
              {renderNumberWithUnit('calc-rho-pitot', 'Masse volumique (ρ)', density, setDensity, densityUnit, setDensityUnit, 'density')}
              <div>
                <label htmlFor="calc-cp-pitot" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Coefficient de sonde (Cp, ≈ 0,98–1,00 pour Prandtl)
                </label>
                <input
                  id="calc-cp-pitot"
                  type="text"
                  value={pitotCp}
                  onChange={(e) => setPitotCp(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </div>
            </div>
          )}

          {activeTool === 'orifice' && (
            <div className="space-y-4">
              {renderNumberWithUnit('calc-d-orif', 'Diamètre de conduite (D)', orificeD, setOrificeD, orificeDUnit, setOrificeDUnit, 'length')}
              {renderNumberWithUnit('calc-smalld-orif', 'Diamètre d’orifice (d)', orificeSmallD, setOrificeSmallD, orificeSmallDUnit, setOrificeSmallDUnit, 'length')}
              {renderNumberWithUnit('calc-dp-orif', 'Pression différentielle (Δp)', venturiDp, setVenturiDp, venturiDpUnit, setVenturiDpUnit, 'pressure')}
              {renderNumberWithUnit('calc-rho-orif', 'Masse volumique (ρ)', density, setDensity, densityUnit, setDensityUnit, 'density')}
              <div>
                <label htmlFor="calc-cd-orif" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Coefficient de décharge Cd (≈ 0,60–0,62 ISO 5167-2)
                </label>
                <input
                  id="calc-cd-orif"
                  type="text"
                  value={orificeCd}
                  onChange={(e) => setOrificeCd(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </div>
            </div>
          )}

          {activeTool === 'parallel_pipes' && (
            <div className="space-y-4">
              {renderNumberWithUnit('calc-qtot-par', 'Débit total entrant (Q_tot)', flowRate, setFlowRate, flowRateUnit, setFlowRateUnit, 'flowRate')}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {renderNumberWithUnit('calc-rho-par', 'Masse volumique (ρ)', density, setDensity, densityUnit, setDensityUnit, 'density')}
                {renderNumberWithUnit('calc-mu-par', 'Viscosité dynamique (μ)', viscosity, setViscosity, viscosityUnit, setViscosityUnit, 'dynamicViscosity')}
              </div>
              <div className="p-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-950/60 space-y-3">
                <div className="text-xs font-semibold text-slate-800 dark:text-slate-200">Branche 1</div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {renderNumberWithUnit('calc-d1-par', 'Diamètre D₁', d1, setD1, d1Unit, setD1Unit, 'length')}
                  {renderNumberWithUnit('calc-l1-par', 'Longueur L₁', parL1, setParL1, parL1Unit, setParL1Unit, 'length')}
                  {renderNumberWithUnit('calc-eps1-par', 'Rugosité ε₁', parEps1, setParEps1, parEps1Unit, setParEps1Unit, 'roughness')}
                  <div>
                    <label htmlFor="calc-k1-par" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                      Singularités ΣK₁
                    </label>
                    <input
                      id="calc-k1-par"
                      type="text"
                      value={parK1}
                      onChange={(e) => setParK1(e.target.value)}
                      className="w-full px-3 py-2 text-sm font-mono tabular-nums rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                    />
                  </div>
                </div>
              </div>
              <div className="p-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-950/60 space-y-3">
                <div className="text-xs font-semibold text-slate-800 dark:text-slate-200">Branche 2</div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {renderNumberWithUnit('calc-d2-par', 'Diamètre D₂', d2, setD2, d2Unit, setD2Unit, 'length')}
                  {renderNumberWithUnit('calc-l2-par', 'Longueur L₂', parL2, setParL2, parL2Unit, setParL2Unit, 'length')}
                  {renderNumberWithUnit('calc-eps2-par', 'Rugosité ε₂', parEps2, setParEps2, parEps2Unit, setParEps2Unit, 'roughness')}
                  <div>
                    <label htmlFor="calc-k2-par" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                      Singularités ΣK₂
                    </label>
                    <input
                      id="calc-k2-par"
                      type="text"
                      value={parK2}
                      onChange={(e) => setParK2(e.target.value)}
                      className="w-full px-3 py-2 text-sm font-mono tabular-nums rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTool === 'npsha' && (
            <div className="space-y-4">
              {renderNumberWithUnit('calc-patm-n', 'Pression atmosphérique (p_atm)', pAtm, setPAtm, pAtmUnit, setPAtmUnit, 'pressure')}
              {renderNumberWithUnit('calc-prel-n', 'Pression relative réservoir (p_rel)', pTankRel, setPTankRel, pTankRelUnit, setPTankRelUnit, 'pressure')}
              {renderNumberWithUnit('calc-pv-n', 'Pression de vapeur saturante p_v(T)', pVapor, setPVapor, pVaporUnit, setPVaporUnit, 'pressure')}
              {renderNumberWithUnit('calc-rho-n', 'Masse volumique (ρ)', density, setDensity, densityUnit, setDensityUnit, 'density')}
              {renderNumberWithUnit('calc-z-n', 'Cote aspiration z_asp (> 0 en charge, < 0 en aspiration)', zSuction, setZSuction, zSuctionUnit, setZSuctionUnit, 'length')}
              {renderNumberWithUnit('calc-hf-n', 'Pertes de charge aspiration (h_f,asp)', hfSuction, setHfSuction, hfSuctionUnit, setHfSuctionUnit, 'length')}
              <div>
                <label htmlFor="calc-npshr-n" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  NPSHr constructeur à comparer (optionnel, en m)
                </label>
                <input
                  id="calc-npshr-n"
                  type="text"
                  value={npshrVal}
                  onChange={(e) => setNpshrVal(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </div>
            </div>
          )}

          {errors.length > 0 && (
            <div
              role="alert"
              className="p-3.5 rounded-lg border border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 text-xs text-rose-800 dark:text-rose-200 space-y-1"
            >
              <div className="font-semibold">Erreurs de validation</div>
              <ul className="list-disc pl-4 space-y-0.5">
                {errors.map((err, i) => (
                  <li key={`${err.field}-${i}`}>{err.message}</li>
                ))}
              </ul>
            </div>
          )}

          <button
            type="submit"
            className="w-full py-2.5 px-4 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-sm font-medium transition-colors cursor-pointer"
          >
            Calculer avec le moteur SI
          </button>
        </form>

        {/* Right Result Column */}
        <div className="lg:col-span-7 space-y-6">
          {!result ? (
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-8 text-center">
              <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
                Renseignez les grandeurs physiques à gauche puis cliquez sur « Calculer avec le moteur SI ».
              </p>
              <p className="mt-2 text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
                Chaque calcul affiche les conversions normalisées, les hypothèses du modèle, la formule littérale, le détail des étapes, le résultat final et son interprétation physique.
              </p>
            </div>
          ) : (
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
                <div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    {result.model.name} · v{result.model.version}
                  </div>
                  <h3 className="text-lg font-bold text-slate-900 dark:text-white mt-0.5">
                    {result.primaryResult.label}
                  </h3>
                  <div className="mt-2 flex items-baseline gap-2">
                    <span className="text-3xl font-bold font-mono tabular-nums text-sky-700 dark:text-sky-400">
                      {fmt(result.primaryResult.value)}
                    </span>
                    <span className="text-sm font-mono text-slate-500 dark:text-slate-400">
                      {result.primaryResult.unit}
                    </span>
                  </div>
                  {result.primaryResult.categoryLabel && (
                    <div className="mt-1.5 text-xs font-medium text-slate-700 dark:text-slate-300">
                      ● {result.primaryResult.categoryLabel}
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => void handleCopySummary()}
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 whitespace-nowrap cursor-pointer"
                  >
                    {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copied ? 'Copié' : 'Copier'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onSaveCalculation(result)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 whitespace-nowrap cursor-pointer"
                  >
                    <BookmarkCheck className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Enregistrer</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onAskTutor({
                        source: 'calculator',
                        toolTitle: result.toolTitle,
                        formulaLatex: result.model.formulaLatex,
                        assumptions: result.model.assumptions,
                        inputs: result.inputs,
                        result: result.primaryResult,
                        warnings: result.warnings,
                      })
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 hover:bg-slate-800 dark:hover:bg-white whitespace-nowrap cursor-pointer"
                  >
                    <MessageSquareText className="w-3.5 h-3.5" />
                    <span>Expliquer</span>
                  </button>
                </div>
              </div>

              {result.warnings.length > 0 && (
                <div className="p-3.5 rounded-lg border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 text-xs text-amber-900 dark:text-amber-200 space-y-1">
                  <div className="font-semibold flex items-center gap-1.5">
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    <span>Limites et avertissements</span>
                  </div>
                  <ul className="list-disc pl-5 space-y-0.5">
                    {result.warnings.map((w, idx) => (
                      <li key={idx}>{w}</li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <h4 className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2">
                    Formule du modèle
                  </h4>
                  <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                    <MathFormula
                      latex={result.model.formulaLatex}
                      block
                      caption="Relation théorique de référence"
                      copyable
                    />
                  </div>
                </div>
                <div>
                  <h4 className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2">
                    Hypothèses & domaine de validité
                  </h4>
                  <ul className="text-xs text-slate-600 dark:text-slate-300 space-y-1 list-disc pl-4">
                    {result.model.assumptions.map((a, idx) => (
                      <li key={idx}>{a}</li>
                    ))}
                    <li className="text-slate-500 dark:text-slate-400">
                      Validité : {result.model.validityDomain}
                    </li>
                  </ul>
                </div>
              </div>

              <div>
                <h4 className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2">
                  Données d’entrée et normalisation SI
                </h4>
                <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-lg">
                  <table className="w-full text-xs text-left">
                    <thead className="bg-slate-50 dark:bg-slate-950 text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
                      <tr>
                        <th className="py-2 px-3 font-medium">Grandeur</th>
                        <th className="py-2 px-3 font-medium">Saisie utilisateur</th>
                        <th className="py-2 px-3 font-medium">Valeur normalisée (SI)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 dark:divide-slate-800 font-mono tabular-nums">
                      {result.inputs.map((inp) => (
                        <tr key={inp.id}>
                          <td className="py-2 px-3 font-sans text-slate-700 dark:text-slate-300">
                            {inp.label}
                          </td>
                          <td className="py-2 px-3 text-slate-900 dark:text-white">
                            {fmt(inp.value)} {inp.unit}
                          </td>
                          <td className="py-2 px-3 text-slate-600 dark:text-slate-400">
                            {fmt(inp.siValue)} {inp.siUnit}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div>
                <h4 className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2">
                  Étapes de résolution
                </h4>
                <ol className="space-y-3">
                  {result.steps.map((step, i) => (
                    <li
                      key={i}
                      className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/50 space-y-2"
                    >
                      <div className="flex items-center gap-2">
                        <span className="inline-flex items-center justify-center w-5 h-5 rounded-md bg-sky-100 dark:bg-sky-950 text-sky-700 dark:text-sky-300 font-mono text-[11px] font-bold shrink-0">
                          {i + 1}
                        </span>
                        <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                          {step.title}
                        </span>
                      </div>
                      {step.formulaLatex && (
                        <div className="px-3 py-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-x-auto text-xs">
                          <MathFormula latex={step.formulaLatex} />
                        </div>
                      )}
                      {step.substitution && (
                        <div className="px-3 py-1.5 rounded-lg bg-slate-100/70 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800 overflow-x-auto text-xs text-slate-700 dark:text-slate-300">
                          <MathFormula latex={step.substitution} />
                        </div>
                      )}
                      <div className="text-xs font-mono font-medium text-sky-700 dark:text-sky-400">
                        {step.resultText}
                      </div>
                    </li>
                  ))}
                </ol>
              </div>

              {result.secondaryResults.length > 0 && (
                <div>
                  <h4 className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2">
                    Grandeurs dérivées
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {result.secondaryResults.map((sec, idx) => (
                      <div
                        key={idx}
                        className="p-3 rounded-lg border border-slate-200 dark:border-slate-800"
                      >
                        <div className="text-xs text-slate-500 dark:text-slate-400">
                          {sec.label}
                        </div>
                        <div className="mt-1 text-base font-mono font-semibold tabular-nums text-slate-900 dark:text-white">
                          {fmt(sec.value)} <span className="text-xs font-normal text-slate-500">{sec.unit}</span>
                        </div>
                        {sec.note && (
                          <div className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                            {sec.note}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="pt-4 border-t border-slate-200 dark:border-slate-800">
                <h4 className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">
                  Interprétation physique
                </h4>
                <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                  {result.interpretation}
                </p>
                <p className="mt-2 text-[11px] text-slate-400">
                  Références : {result.model.references.join(' · ')}
                </p>
              </div>
            </div>
          )}

          {/* Contextual Animated Schematics & Interactive Moody Diagram */}
          {result && result.toolId === 'head_loss' && (() => {
            const getIn = (id: string) => result.inputs.find((i) => i.id === id)?.siValue ?? 0;
            const dM = getIn('diameter');
            const lM = getIn('length');
            const epsM = getIn('roughness');
            const qM3S = getIn('flowRate');
            const vMs = dM > 0 ? qM3S / ((Math.PI * dM * dM) / 4) : 0;
            const reVal = result.secondaryResults.find((s) => s.symbol === 'Re')?.value ?? 0;
            const fVal = result.secondaryResults.find((s) => s.symbol === 'f')?.value ?? 0;
            const relRough = dM > 0 ? epsM / dM : 0.0005;
            return (
              <>
                <PipeFlowSchematic
                  diameterMm={dM * 1000}
                  lengthM={lM}
                  velocityMs={vMs}
                  reynolds={reVal}
                  headLossM={result.primaryResult.value}
                  useFrenchComma={settings.useFrenchComma}
                />
                <MoodyDiagram
                  currentReynolds={reVal}
                  currentFrictionFactor={fVal}
                  relativeRoughness={relRough}
                  useFrenchComma={settings.useFrenchComma}
                />
              </>
            );
          })()}

          {result && result.toolId === 'reynolds' && (() => {
            const getIn = (id: string) => result.inputs.find((i) => i.id === id)?.siValue ?? 0;
            const dM = getIn('diameter');
            const reVal = result.primaryResult.value;
            const relRough = dM > 0 ? 0.000045 / dM : 0.0005;
            const fApprox = solveFrictionFactor(Math.max(100, reVal), relRough).f;
            return (
              <MoodyDiagram
                currentReynolds={reVal}
                currentFrictionFactor={fApprox}
                relativeRoughness={relRough}
                useFrenchComma={settings.useFrenchComma}
              />
            );
          })()}

          {result && result.toolId === 'venturi' && (() => {
            const getIn = (id: string) => result.inputs.find((i) => i.id === id)?.siValue ?? 0;
            const d1Mm = getIn('d1') * 1000;
            const d2Mm = getIn('d2') * 1000;
            const dpKpa = getIn('deltaP') / 1000;
            const rho = getIn('density') || 998.2;
            const qM3S = result.secondaryResults.find((s) => s.symbol === 'Q_{SI}')?.value ?? 0;
            const v1 = d1Mm > 0 ? qM3S / ((Math.PI * Math.pow(d1Mm / 1000, 2)) / 4) : 0;
            const v2 = d2Mm > 0 ? qM3S / ((Math.PI * Math.pow(d2Mm / 1000, 2)) / 4) : 0;
            return (
              <VenturiSchematic
                d1Mm={d1Mm}
                d2Mm={d2Mm}
                v1Ms={v1}
                v2Ms={v2}
                dpKpa={dpKpa}
                dhWaterM={(dpKpa * 1000) / (rho * settings.gravity)}
                useFrenchComma={settings.useFrenchComma}
              />
            );
          })()}

          {result && result.toolId === 'hydrostatics' && (() => {
            const getIn = (id: string) => result.inputs.find((i) => i.id === id)?.siValue ?? 0;
            const hM = getIn('depth');
            const p0Kpa = getIn('p0') / 1000;
            const rho = getIn('density') || 998.2;
            const pBottomKpa = p0Kpa + (rho * settings.gravity * hM) / 1000;
            return (
              <HydrostaticsSchematic
                depthM={hM}
                p0Kpa={p0Kpa}
                pBottomKpa={pBottomKpa}
                densityKgM3={rho}
                useFrenchComma={settings.useFrenchComma}
              />
            );
          })()}
        </div>
      </div>
    </div>
  );
}
