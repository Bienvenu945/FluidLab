import { FormEvent, useCallback, useEffect, useMemo, useState } from 'react';
import {
  calculateBernoulli,
  calculateCircularArea,
  calculateDensity,
  calculateFlowAndVelocity,
  calculateHeadLoss,
  calculateHydrostaticPressure,
  calculateReynolds,
  calculateVenturi,
} from '../../physics/calculations/engine';
import {
  calculateNpshaTool,
  calculateOrificeFlow,
  calculateParallelPipes,
  calculatePitotVelocity,
} from '../../physics/calculations/instruments_networks';
import {
  calculateCompressibleFlow,
  calculateStokesPoiseuille,
  calculateVolumetricPump,
} from '../../physics/calculations/books_models';
import { FLUID_PRESETS, ROUGHNESS_PRESETS } from '../../physics/fluids/fluids';
import {
  coupleViscosityAndDensity,
  FluidSourceMode,
  validateCustomFluidBounds,
} from '../../physics/fluids/customFluid';
import { CalculationOutput, CalculatorToolId, ValidationIssue } from '../../physics/types';
import { formatScientific, fromSI, toSI } from '../../physics/units/units';
import { FluidLabSettings } from '../../services/storage/localStore';
import { stripMathDelimiters } from '../../components/scientific/MathFormula';
import { CalculatorFormSetters, CalculatorFormState } from './calculatorFormTypes';
import { applyEngineeringPresetForTool, hydrateCalculatorFromRecord } from './calculatorPresets';

const parseNum = (raw: string) => {
  const n = Number(raw.trim().replace(',', '.'));
  return raw.trim() !== '' && Number.isFinite(n) ? n : NaN;
};

interface UseCalculatorStateParams {
  activeTool: CalculatorToolId;
  reloadedCalculation: CalculationOutput | null;
  onClearReloaded: () => void;
  settings: FluidLabSettings;
}

export function useCalculatorState({
  activeTool,
  reloadedCalculation,
  onClearReloaded,
  settings,
}: UseCalculatorStateParams) {
  const [result, setResult] = useState<CalculationOutput | null>(null);
  const [errors, setErrors] = useState<ValidationIssue[]>([]);
  const [copied, setCopied] = useState(false);
  const [showFluidTemp, setShowFluidTemp] = useState(false);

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
  const [fluidSourceMode, setFluidSourceMode] = useState<FluidSourceMode>('preset');
  const [fluidNameCustom, setFluidNameCustom] = useState('Fluide personnalisé');
  const [kinematicViscosity, setKinematicViscosity] = useState('1.004');
  const [kinematicViscosityUnit, setKinematicViscosityUnit] = useState('mm2/s');
  const [fluidTempC, setFluidTempC] = useState('20');
  const [fluidPressure, setFluidPressure] = useState('101.325');
  const [fluidPressureUnit, setFluidPressureUnit] = useState('kPa');
  const [liveAutoCalc, setLiveAutoCalc] = useState(true);

  const [p0, setP0] = useState('101.325');
  const [p0Unit, setP0Unit] = useState('kPa');
  const [depth, setDepth] = useState('8');
  const [depthUnit, setDepthUnit] = useState('m');
  const [pressureOutUnit, setPressureOutUnit] = useState('kPa');

  const [d1, setD1] = useState('120');
  const [d1Unit, setD1Unit] = useState('mm');
  const [d2, setD2] = useState('60');
  const [d2Unit, setD2Unit] = useState('mm');
  const [z1, setZ1] = useState('0');
  const [z2, setZ2] = useState('2.5');
  const [p1, setP1] = useState('250');
  const [p1Unit, setP1Unit] = useState('kPa');
  const [bernLoss, setBernLoss] = useState('0.2');

  const [pipeLength, setPipeLength] = useState('50');
  const [pipeLengthUnit, setPipeLengthUnit] = useState('m');
  const [roughness, setRoughness] = useState('0.045');
  const [roughnessUnit, setRoughnessUnit] = useState('mm_r');
  const [kSingular, setKSingular] = useState('2.5');

  const [venturiDp, setVenturiDp] = useState('12');
  const [venturiDpUnit, setVenturiDpUnit] = useState('kPa');
  const [venturiCd, setVenturiCd] = useState('0.98');

  const [pitotDp, setPitotDp] = useState('450');
  const [pitotDpUnit, setPitotDpUnit] = useState('Pa');
  const [pitotCp, setPitotCp] = useState('0.99');

  const [orificeD, setOrificeD] = useState('100');
  const [orificeDUnit, setOrificeDUnit] = useState('mm');
  const [orificeSmallD, setOrificeSmallD] = useState('55');
  const [orificeSmallDUnit, setOrificeSmallDUnit] = useState('mm');
  const [orificeCd, setOrificeCd] = useState('0.61');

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

  const [volMode, setVolMode] = useState<'rotary' | 'piston'>('rotary');
  const [volDisp, setVolDisp] = useState('75');
  const [volDispUnit, setVolDispUnit] = useState('cm3');
  const [pistonAction, setPistonAction] = useState('1');
  const [pistonDiam, setPistonDiam] = useState('60');
  const [pistonDiamUnit, setPistonDiamUnit] = useState('mm');
  const [pistonStroke, setPistonStroke] = useState('80');
  const [pistonStrokeUnit, setPistonStrokeUnit] = useState('mm');
  const [pumpRpm, setPumpRpm] = useState('1500');
  const [etaVol, setEtaVol] = useState('100');
  const [pumpDp, setPumpDp] = useState('6');
  const [pumpDpUnit, setPumpDpUnit] = useState('bar');
  const [etaPump, setEtaPump] = useState('85');
  const [etaTrans, setEtaTrans] = useState('98');
  const [etaMotor, setEtaMotor] = useState('92');

  const [spMode, setSpMode] = useState<'poiseuille' | 'stokes'>('poiseuille');
  const [particleRadius, setParticleRadius] = useState('0.2');
  const [particleRadiusUnit, setParticleRadiusUnit] = useState('mm');
  const [particleDensity, setParticleDensity] = useState('2500');
  const [particleDensityUnit, setParticleDensityUnit] = useState('kg/m3');

  const [compTempC, setCompTempC] = useState('20');
  const [compGamma, setCompGamma] = useState('1.4');
  const [compRs, setCompRs] = useState('287.058');

  const handleChangeDensityWithCoupling = useCallback(
    (nextVal: string, nextUnit: string = densityUnit) => {
      setDensity(nextVal);
      setDensityUnit(nextUnit);
      const rhoNum = parseNum(nextVal);
      const muNum = parseNum(viscosity);
      if (Number.isFinite(rhoNum) && rhoNum > 0 && Number.isFinite(muNum) && muNum > 0) {
        const rhoSi = toSI(rhoNum, nextUnit, 'density');
        const muSi = toSI(muNum, viscosityUnit, 'dynamicViscosity');
        const coupled = coupleViscosityAndDensity({
          driver: 'mu',
          densityKgM3: rhoSi,
          dynamicViscosityPaS: muSi,
          kinematicViscosityM2S: muSi / rhoSi,
        });
        if (coupled.valid) {
          const nuOut = fromSI(coupled.kinematicViscosityM2S, kinematicViscosityUnit, 'kinematicViscosity');
          setKinematicViscosity(String(Number(nuOut.toPrecision(4))));
        }
      }
    },
    [densityUnit, viscosity, viscosityUnit, kinematicViscosityUnit]
  );

  const handleChangeMuWithCoupling = useCallback(
    (nextVal: string, nextUnit: string = viscosityUnit) => {
      setViscosity(nextVal);
      setViscosityUnit(nextUnit);
      const rhoNum = parseNum(density);
      const muNum = parseNum(nextVal);
      if (Number.isFinite(rhoNum) && rhoNum > 0 && Number.isFinite(muNum) && muNum > 0) {
        const rhoSi = toSI(rhoNum, densityUnit, 'density');
        const muSi = toSI(muNum, nextUnit, 'dynamicViscosity');
        const coupled = coupleViscosityAndDensity({
          driver: 'mu',
          densityKgM3: rhoSi,
          dynamicViscosityPaS: muSi,
          kinematicViscosityM2S: 0,
        });
        if (coupled.valid) {
          const nuOut = fromSI(coupled.kinematicViscosityM2S, kinematicViscosityUnit, 'kinematicViscosity');
          setKinematicViscosity(String(Number(nuOut.toPrecision(4))));
        }
      }
    },
    [density, densityUnit, viscosityUnit, kinematicViscosityUnit]
  );

  const handleChangeNuWithCoupling = useCallback(
    (nextVal: string, nextUnit: string = kinematicViscosityUnit) => {
      setKinematicViscosity(nextVal);
      setKinematicViscosityUnit(nextUnit);
      const rhoNum = parseNum(density);
      const nuNum = parseNum(nextVal);
      if (Number.isFinite(rhoNum) && rhoNum > 0 && Number.isFinite(nuNum) && nuNum > 0) {
        const rhoSi = toSI(rhoNum, densityUnit, 'density');
        const nuSi = toSI(nuNum, nextUnit, 'kinematicViscosity');
        const coupled = coupleViscosityAndDensity({
          driver: 'nu',
          densityKgM3: rhoSi,
          dynamicViscosityPaS: 0,
          kinematicViscosityM2S: nuSi,
        });
        if (coupled.valid) {
          const muOut = fromSI(coupled.dynamicViscosityPaS, viscosityUnit, 'dynamicViscosity');
          setViscosity(String(Number(muOut.toPrecision(4))));
        }
      }
    },
    [density, densityUnit, viscosityUnit, kinematicViscosityUnit]
  );

  const fluidBounds = useMemo(() => {
    if (fluidSourceMode !== 'custom') {
      return { valid: true, errors: [] as string[], warnings: [] as string[] };
    }
    const rhoNum = parseNum(density);
    const muNum = parseNum(viscosity);
    const tNum = parseNum(fluidTempC);
    const pNum = parseNum(fluidPressure);
    const pvNum = parseNum(pVapor);
    const rhoSi = Number.isFinite(rhoNum) ? toSI(rhoNum, densityUnit, 'density') : NaN;
    const muSi = Number.isFinite(muNum) ? toSI(muNum, viscosityUnit, 'dynamicViscosity') : NaN;
    const pKpa = Number.isFinite(pNum) ? toSI(pNum, fluidPressureUnit, 'pressure') / 1000 : NaN;
    const pvKpa = Number.isFinite(pvNum) ? toSI(pvNum, pVaporUnit, 'pressure') / 1000 : 0;
    return validateCustomFluidBounds({
      name: fluidNameCustom || 'Fluide personnalisé',
      category: Number.isFinite(rhoSi) && rhoSi < 20 ? 'gaz' : 'liquide',
      densityKgM3: rhoSi,
      dynamicViscosityPaS: muSi,
      kinematicViscosityM2S: Number.isFinite(rhoSi) && rhoSi > 0 && Number.isFinite(muSi) ? muSi / rhoSi : NaN,
      temperatureC: tNum,
      pressureKpa: pKpa,
      vaporPressureKpa: pvKpa,
      colorHex: '#0ea5e9',
      opacity: 0.78,
    });
  }, [
    fluidSourceMode, fluidNameCustom, density, densityUnit, viscosity, viscosityUnit,
    fluidTempC, fluidPressure, fluidPressureUnit, pVapor, pVaporUnit,
  ]);

  const formSetters: CalculatorFormSetters = useMemo(
    () => ({
      setDiameter, setDiameterUnit, setAreaOutUnit, setFlowMode, setFlowRate, setFlowRateUnit,
      setVelocity, setVelocityUnit, setVolumeVal, setVolumeUnit, setTimeVal, setTimeUnit,
      setMassVal, setMassUnit, setDensity, setDensityUnit, setViscosity, setViscosityUnit,
      setFluidSourceMode, setFluidNameCustom,
      onChangeDensityWithCoupling: handleChangeDensityWithCoupling,
      onChangeMuWithCoupling: handleChangeMuWithCoupling,
      onChangeNuWithCoupling: handleChangeNuWithCoupling,
      setFluidTempC, setFluidPressure, setFluidPressureUnit, setLiveAutoCalc,
      setP0, setP0Unit, setDepth, setDepthUnit, setPressureOutUnit,
      setD1, setD1Unit, setD2, setD2Unit, setZ1, setZ2, setP1, setP1Unit, setBernLoss,
      setPipeLength, setPipeLengthUnit, setRoughness, setRoughnessUnit, setKSingular,
      setVenturiDp, setVenturiDpUnit, setVenturiCd, setPitotDp, setPitotDpUnit, setPitotCp,
      setOrificeD, setOrificeDUnit, setOrificeSmallD, setOrificeSmallDUnit, setOrificeCd,
      setParL1, setParL1Unit, setParEps1, setParEps1Unit, setParK1,
      setParL2, setParL2Unit, setParEps2, setParEps2Unit, setParK2,
      setPAtm, setPAtmUnit, setPTankRel, setPTankRelUnit, setPVapor, setPVaporUnit,
      setZSuction, setZSuctionUnit, setHfSuction, setHfSuctionUnit, setNpshrVal,
      setVolMode, setVolDisp, setVolDispUnit, setPistonAction, setPistonDiam, setPistonDiamUnit,
      setPistonStroke, setPistonStrokeUnit, setPumpRpm, setEtaVol, setPumpDp, setPumpDpUnit,
      setEtaPump, setEtaTrans, setEtaMotor, setSpMode, setParticleRadius, setParticleRadiusUnit,
      setParticleDensity, setParticleDensityUnit, setCompTempC, setCompGamma, setCompRs,
    }),
    [handleChangeDensityWithCoupling, handleChangeMuWithCoupling, handleChangeNuWithCoupling]
  );

  useEffect(() => {
    if (!reloadedCalculation) return;
    hydrateCalculatorFromRecord(reloadedCalculation, formSetters);
    setResult(reloadedCalculation);
    setErrors([]);
    onClearReloaded();
  }, [reloadedCalculation, onClearReloaded, formSetters]);

  const applyFluidPreset = (fluidId: string) => {
    const preset = FLUID_PRESETS.find((f) => f.id === fluidId);
    if (!preset) return;
    handleChangeDensityWithCoupling(String(preset.density), 'kg/m3');
    setViscosityUnit('mPa.s');
    setViscosity(String(Number((preset.dynamicViscosity * 1000).toPrecision(4))));
    const nuMm2s = (preset.dynamicViscosity / preset.density) * 1e6;
    setKinematicViscosity(String(Number(nuMm2s.toPrecision(4))));
    setKinematicViscosityUnit('mm2/s');
  };

  const applyRoughnessPreset = (roughnessId: string) => {
    const preset = ROUGHNESS_PRESETS.find((r) => r.id === roughnessId);
    if (!preset) return;
    setRoughness(String(Number((preset.roughnessMeters * 1000).toPrecision(4))));
    setRoughnessUnit('mm_r');
  };

  const loadEngineeringPreset = () => {
    setErrors([]);
    applyEngineeringPresetForTool(activeTool, spMode, formSetters);
  };

  const runActiveTool = useCallback(() => {
    let res;
    switch (activeTool) {
      case 'section':
        res = calculateCircularArea({ diameter, diameterUnit, outputUnit: areaOutUnit });
        break;
      case 'flow': {
        const parsedDensity = parseNum(density);
        const densityKgM3 = Number.isFinite(parsedDensity)
          ? toSI(parsedDensity, densityUnit, 'density')
          : density;
        res = calculateFlowAndVelocity({
          mode: flowMode, diameter, diameterUnit, flowRate, flowRateUnit, velocity, velocityUnit,
          volume: volumeVal, volumeUnit, time: timeVal, timeUnit,
          densityKgM3,
          outputUnit: flowMode === 'find_velocity' ? velocityUnit : flowRateUnit,
        });
        break;
      }
      case 'density':
        res = calculateDensity({
          mass: massVal, massUnit, volume: volumeVal, volumeUnit, gravity: settings.gravity, outputUnit: densityUnit,
        });
        break;
      case 'hydrostatics':
        res = calculateHydrostaticPressure({
          p0, p0Unit, density, densityUnit, depth, depthUnit, gravity: settings.gravity, outputUnit: pressureOutUnit,
        });
        break;
      case 'reynolds':
        res = calculateReynolds({
          density, densityUnit, velocity, velocityUnit, diameter, diameterUnit, viscosity, viscosityUnit,
        });
        break;
      case 'bernoulli':
        res = calculateBernoulli({
          density, densityUnit, flowRate, flowRateUnit, d1, d1Unit, z1, z1Unit: 'm', p1, p1Unit,
          d2, d2Unit, z2, z2Unit: 'm', headLoss: bernLoss, headLossUnit: 'm', gravity: settings.gravity, outputUnit: pressureOutUnit,
        });
        break;
      case 'head_loss':
        res = calculateHeadLoss({
          density, densityUnit, viscosity, viscosityUnit, diameter, diameterUnit,
          length: pipeLength, lengthUnit: pipeLengthUnit, roughness, roughnessUnit,
          flowRate, flowRateUnit, kSingular, gravity: settings.gravity,
        });
        break;
      case 'venturi':
        res = calculateVenturi({
          d1, d1Unit, d2, d2Unit, deltaP: venturiDp, deltaPUnit: venturiDpUnit,
          density, densityUnit, cd: venturiCd, outputUnit: flowRateUnit,
        });
        break;
      case 'pitot':
        res = calculatePitotVelocity({
          deltaP: pitotDp, deltaPUnit: pitotDpUnit, density, densityUnit, cp: pitotCp, outputUnit: velocityUnit,
        });
        break;
      case 'orifice':
        res = calculateOrificeFlow({
          pipeDiameter: orificeD, pipeDiameterUnit: orificeDUnit,
          orificeDiameter: orificeSmallD, orificeDiameterUnit: orificeSmallDUnit,
          deltaP: venturiDp, deltaPUnit: venturiDpUnit, density, densityUnit, cd: orificeCd, outputUnit: flowRateUnit,
        });
        break;
      case 'parallel_pipes':
        res = calculateParallelPipes({
          totalFlow: flowRate, totalFlowUnit: flowRateUnit, density, densityUnit, viscosity, viscosityUnit,
          d1, d1Unit, l1: parL1, l1Unit: parL1Unit, eps1: parEps1, eps1Unit: parEps1Unit, k1: parK1,
          d2, d2Unit, l2: parL2, l2Unit: parL2Unit, eps2: parEps2, eps2Unit: parEps2Unit, k2: parK2, gravity: settings.gravity,
        });
        break;
      case 'npsha':
        res = calculateNpshaTool({
          pAtm, pAtmUnit, pTankRel, pTankRelUnit, pVapor, pVaporUnit, density, densityUnit,
          zSuction, zSuctionUnit, hfSuction, hfSuctionUnit, npshr: npshrVal, gravity: settings.gravity,
        });
        break;
      case 'volumetric_pump':
        res = calculateVolumetricPump({
          mode: volMode, displacement: volDisp, displacementUnit: volDispUnit, pistonAction,
          pistonDiameter: pistonDiam, pistonDiameterUnit: pistonDiamUnit, pistonStroke, pistonStrokeUnit,
          speedRpm: pumpRpm, volumetricEfficiency: etaVol, deltaP: pumpDp, deltaPUnit: pumpDpUnit,
          pumpEfficiency: etaPump, transmissionEfficiency: etaTrans, motorEfficiency: etaMotor, outputUnit: flowRateUnit,
        });
        break;
      case 'stokes_poiseuille':
        res = calculateStokesPoiseuille({
          mode: spMode, diameter, diameterUnit, length: pipeLength, lengthUnit: pipeLengthUnit,
          deltaP: venturiDp, deltaPUnit: venturiDpUnit, particleRadius, particleRadiusUnit,
          particleDensity, particleDensityUnit, density, densityUnit, viscosity, viscosityUnit,
          gravity: settings.gravity, outputUnit: spMode === 'poiseuille' ? flowRateUnit : velocityUnit,
        });
        break;
      case 'compressible':
        res = calculateCompressibleFlow({
          temperatureC: compTempC, staticPressure: p0, staticPressureUnit: p0Unit,
          velocity, velocityUnit, gamma: compGamma, specificGasConstant: compRs,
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
  }, [
    activeTool, diameter, diameterUnit, areaOutUnit, flowMode, flowRate, flowRateUnit,
    velocity, velocityUnit, volumeVal, volumeUnit, timeVal, timeUnit, density, densityUnit,
    massVal, massUnit, settings.gravity, p0, p0Unit, depth, depthUnit, pressureOutUnit,
    viscosity, viscosityUnit, d1, d1Unit, z1, p1, p1Unit, d2, d2Unit, z2, bernLoss,
    pipeLength, pipeLengthUnit, roughness, roughnessUnit, kSingular, venturiDp, venturiDpUnit,
    venturiCd, pitotDp, pitotDpUnit, pitotCp, orificeD, orificeDUnit, orificeSmallD,
    orificeSmallDUnit, orificeCd, parL1, parL1Unit, parEps1, parEps1Unit, parK1,
    parL2, parL2Unit, parEps2, parEps2Unit, parK2, pAtm, pAtmUnit, pTankRel, pTankRelUnit,
    pVapor, pVaporUnit, zSuction, zSuctionUnit, hfSuction, hfSuctionUnit, npshrVal,
    volMode, volDisp, volDispUnit, pistonAction, pistonDiam, pistonDiamUnit,
    pistonStroke, pistonStrokeUnit, pumpRpm, etaVol, pumpDp, pumpDpUnit,
    etaPump, etaTrans, etaMotor, spMode, particleRadius, particleRadiusUnit,
    particleDensity, particleDensityUnit, compTempC, compGamma, compRs,
  ]);

  useEffect(() => {
    if (!liveAutoCalc) return;
    const t = window.setTimeout(() => runActiveTool(), 80);
    return () => window.clearTimeout(t);
  }, [liveAutoCalc, runActiveTool]);

  const handleCompute = (e: FormEvent) => {
    e.preventDefault();
    runActiveTool();
  };

  const fmt = (val: number) =>
    formatScientific(val, settings.decimals, settings.useFrenchComma);

  const handleCopySummary = async () => {
    if (!result) return;
    const summary = [
      `FLUIDLAB — ${result.toolTitle} (${result.model.name})`,
      `Entrées : ${result.inputs.map((i) => `${stripMathDelimiters(i.label)} = ${fmt(i.value)} ${i.unit} (${fmt(i.siValue)} ${i.siUnit})`).join(' | ')}`,
      `Résultat : ${stripMathDelimiters(result.primaryResult.label)} = ${fmt(result.primaryResult.value)} ${result.primaryResult.unit}`,
      `Interprétation : ${stripMathDelimiters(result.interpretation)}`,
    ].join('\n');
    try {
      await navigator.clipboard.writeText(summary);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard fallback ignored if blocked by browser policy
    }
  };

  const formState: CalculatorFormState = {
    diameter, diameterUnit, areaOutUnit, flowMode, flowRate, flowRateUnit, velocity, velocityUnit,
    volumeVal, volumeUnit, timeVal, timeUnit, massVal, massUnit, density, densityUnit,
    viscosity, viscosityUnit, fluidSourceMode, fluidNameCustom, kinematicViscosity,
    kinematicViscosityUnit, fluidTempC, fluidPressure, fluidPressureUnit, liveAutoCalc,
    fluidBoundErrors: fluidBounds.errors, fluidBoundWarnings: fluidBounds.warnings,
    p0, p0Unit, depth, depthUnit, pressureOutUnit, d1, d1Unit, d2, d2Unit, z1, z2, p1, p1Unit,
    bernLoss, pipeLength, pipeLengthUnit, roughness, roughnessUnit, kSingular,
    venturiDp, venturiDpUnit, venturiCd, pitotDp, pitotDpUnit, pitotCp,
    orificeD, orificeDUnit, orificeSmallD, orificeSmallDUnit, orificeCd,
    parL1, parL1Unit, parEps1, parEps1Unit, parK1, parL2, parL2Unit, parEps2, parEps2Unit, parK2,
    pAtm, pAtmUnit, pTankRel, pTankRelUnit, pVapor, pVaporUnit,
    zSuction, zSuctionUnit, hfSuction, hfSuctionUnit, npshrVal,
    volMode, volDisp, volDispUnit, pistonAction, pistonDiam, pistonDiamUnit,
    pistonStroke, pistonStrokeUnit, pumpRpm, etaVol, pumpDp, pumpDpUnit,
    etaPump, etaTrans, etaMotor, spMode, particleRadius, particleRadiusUnit,
    particleDensity, particleDensityUnit, compTempC, compGamma, compRs,
  };

  const pInletKpa = Number.isFinite(parseNum(fluidPressure))
    ? toSI(parseNum(fluidPressure), fluidPressureUnit, 'pressure') / 1000
    : 200;

  return {
    result,
    errors,
    copied,
    showFluidTemp,
    setShowFluidTemp,
    formState,
    formSetters,
    pInletKpa,
    applyFluidPreset,
    applyRoughnessPreset,
    loadEngineeringPreset,
    handleCompute,
    handleCopySummary,
    fmt,
    clearResultFeedback: () => {
      setErrors([]);
      setResult(null);
    },
  };
}
