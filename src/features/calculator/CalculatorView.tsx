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
import { MathFormula, stripMathDelimiters } from '../../components/scientific/MathFormula';
import { CALCULATOR_TOOLS } from './calculatorToolsMeta';
import { CalculatorInputsForm } from './CalculatorInputsForm';
import { CalculatorResultPanel } from './CalculatorResultPanel';

interface CalculatorViewProps {
  activeTool: CalculatorToolId;
  onSelectTool: (tool: CalculatorToolId) => void;
  reloadedCalculation: CalculationOutput | null;
  onClearReloaded: () => void;
  settings: FluidLabSettings;
  onSaveCalculation: (calc: CalculationOutput) => void;
  onOpenHelp: () => void;
}

export function CalculatorView({
  activeTool,
  onSelectTool,
  reloadedCalculation,
  onClearReloaded,
  settings,
  onSaveCalculation,
  onOpenHelp,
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

  // Parallel pipes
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

  // Volumetric pump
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

  // Poiseuille & Stokes
  const [spMode, setSpMode] = useState<'poiseuille' | 'stokes'>('poiseuille');
  const [particleRadius, setParticleRadius] = useState('0.2');
  const [particleRadiusUnit, setParticleRadiusUnit] = useState('mm');
  const [particleDensity, setParticleDensity] = useState('2500');
  const [particleDensityUnit, setParticleDensityUnit] = useState('kg/m3');

  // Compressible
  const [compTempC, setCompTempC] = useState('20');
  const [compGamma, setCompGamma] = useState('1.4');
  const [compRs, setCompRs] = useState('287.058');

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

    // Hydrate volumetric pump inputs
    const dispInp = getVal('displacement');
    if (dispInp) {
      setVolMode('rotary');
      setVolDisp(String(dispInp.value));
      setVolDispUnit(dispInp.unit.replace('cm³', 'cm3').replace('m³', 'm3').replace('/tr', ''));
    }
    const pActInp = getVal('pistonAction');
    if (pActInp) {
      setVolMode('piston');
      setPistonAction(String(pActInp.value));
    }
    const pDiamInp = getVal('pistonDiameter');
    if (pDiamInp) {
      setPistonDiam(String(pDiamInp.value));
      setPistonDiamUnit(pDiamInp.unit);
    }
    const pStrInp = getVal('pistonStroke');
    if (pStrInp) {
      setPistonStroke(String(pStrInp.value));
      setPistonStrokeUnit(pStrInp.unit);
    }
    const rpmInp = getVal('speedRpm');
    if (rpmInp) setPumpRpm(String(rpmInp.value));
    const etaVInp = getVal('volumetricEfficiency');
    if (etaVInp) setEtaVol(String(etaVInp.value));
    const etaPInp = getVal('pumpEfficiency');
    if (etaPInp) setEtaPump(String(etaPInp.value));
    const etaTInp = getVal('transmissionEfficiency');
    if (etaTInp) setEtaTrans(String(etaTInp.value));
    const etaMInp = getVal('motorEfficiency');
    if (etaMInp) setEtaMotor(String(etaMInp.value));

    // Hydrate Stokes/Poiseuille
    const radInp = getVal('particleRadius');
    if (radInp) {
      setSpMode('stokes');
      setParticleRadius(String(radInp.value));
      setParticleRadiusUnit(radInp.unit);
    } else if (reloadedCalculation.toolId === 'stokes_poiseuille') {
      setSpMode('poiseuille');
    }
    const rhosInp = getVal('particleDensity');
    if (rhosInp) {
      setParticleDensity(String(rhosInp.value));
      setParticleDensityUnit(rhosInp.unit);
    }

    // Hydrate Compressible
    const tempCInp = getVal('temperatureC');
    if (tempCInp) setCompTempC(String(tempCInp.value));
    const statPInp = getVal('staticPressure');
    if (statPInp) {
      setP0(String(statPInp.value));
      setP0Unit(statPInp.unit);
    }
    const gammaInp = getVal('gamma');
    if (gammaInp) setCompGamma(String(gammaInp.value));
    const rsInp = getVal('specificGasConstant');
    if (rsInp) setCompRs(String(rsInp.value));

    setResult(reloadedCalculation);
    setErrors([]);
    onClearReloaded();
  }, [reloadedCalculation, onClearReloaded]);

  const parseNum = (raw: string) => {
    const n = Number(raw.trim().replace(',', '.'));
    return raw.trim() !== '' && Number.isFinite(n) ? n : NaN;
  };

  const handleChangeDensityWithCoupling = (nextVal: string, nextUnit: string = densityUnit) => {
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
  };

  const handleChangeMuWithCoupling = (nextVal: string, nextUnit: string = viscosityUnit) => {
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
  };

  const handleChangeNuWithCoupling = (
    nextVal: string,
    nextUnit: string = kinematicViscosityUnit
  ) => {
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
  };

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
    fluidSourceMode,
    fluidNameCustom,
    density,
    densityUnit,
    viscosity,
    viscosityUnit,
    fluidTempC,
    fluidPressure,
    fluidPressureUnit,
    pVapor,
    pVaporUnit,
  ]);

  const applyFluidPreset = (fluidId: string) => {
    const preset = FLUID_PRESETS.find((f) => f.id === fluidId);
    if (!preset) return;
    handleChangeDensityWithCoupling(String(preset.density), 'kg/m3');
    setViscosityUnit('mPa.s');
    const muStr = String(Number((preset.dynamicViscosity * 1000).toPrecision(4)));
    setViscosity(muStr);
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
      setPVapor('1.7');
      setPVaporUnit('kPa');
      setDensity('1000');
      setDensityUnit('kg/m3');
      setZSuction('-6');
      setZSuctionUnit('m');
      setHfSuction('0.5');
      setHfSuctionUnit('m');
      setNpshrVal('3.0');
    } else if (activeTool === 'volumetric_pump') {
      setVolMode('rotary');
      setVolDisp('75');
      setVolDispUnit('cm3');
      setPumpRpm('1500');
      setEtaVol('100');
      setPumpDp('6');
      setPumpDpUnit('bar');
      setEtaPump('85');
      setEtaTrans('98');
      setEtaMotor('92');
      setFlowRateUnit('L/min');
    } else if (activeTool === 'stokes_poiseuille') {
      if (spMode === 'poiseuille') {
        setDensity('1261');
        setDensityUnit('kg/m3');
        setViscosity('1410');
        setViscosityUnit('mPa.s');
        setDiameter('20');
        setDiameterUnit('mm');
        setPipeLength('12');
        setPipeLengthUnit('m');
        setVenturiDp('50');
        setVenturiDpUnit('kPa');
        setFlowRateUnit('L/s');
      } else {
        setDensity('998.2');
        setDensityUnit('kg/m3');
        setViscosity('1.002');
        setViscosityUnit('mPa.s');
        setParticleRadius('0.05');
        setParticleRadiusUnit('mm');
        setParticleDensity('2500');
        setParticleDensityUnit('kg/m3');
        setVelocityUnit('m/s');
      }
    } else if (activeTool === 'compressible') {
      setCompTempC('20');
      setP0('101.325');
      setP0Unit('kPa');
      setVelocity('240');
      setVelocityUnit('m/s');
      setCompGamma('1.4');
      setCompRs('287.058');
    }
  };

  const runActiveTool = useCallback(() => {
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
      case 'volumetric_pump':
        res = calculateVolumetricPump({
          mode: volMode,
          displacement: volDisp,
          displacementUnit: volDispUnit,
          pistonAction,
          pistonDiameter: pistonDiam,
          pistonDiameterUnit: pistonDiamUnit,
          pistonStroke: pistonStroke,
          pistonStrokeUnit: pistonStrokeUnit,
          speedRpm: pumpRpm,
          volumetricEfficiency: etaVol,
          deltaP: pumpDp,
          deltaPUnit: pumpDpUnit,
          pumpEfficiency: etaPump,
          transmissionEfficiency: etaTrans,
          motorEfficiency: etaMotor,
          outputUnit: flowRateUnit,
        });
        break;
      case 'stokes_poiseuille':
        res = calculateStokesPoiseuille({
          mode: spMode,
          diameter,
          diameterUnit,
          length: pipeLength,
          lengthUnit: pipeLengthUnit,
          deltaP: venturiDp,
          deltaPUnit: venturiDpUnit,
          particleRadius,
          particleRadiusUnit,
          particleDensity,
          particleDensityUnit,
          density,
          densityUnit,
          viscosity,
          viscosityUnit,
          gravity: settings.gravity,
          outputUnit: spMode === 'poiseuille' ? flowRateUnit : velocityUnit,
        });
        break;
      case 'compressible':
        res = calculateCompressibleFlow({
          temperatureC: compTempC,
          staticPressure: p0,
          staticPressureUnit: p0Unit,
          velocity,
          velocityUnit,
          gamma: compGamma,
          specificGasConstant: compRs,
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

  // Debounced live SI recalculation when inputs change
  useEffect(() => {
    if (!liveAutoCalc) return;
    const t = window.setTimeout(() => {
      runActiveTool();
    }, 80);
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

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-[28px] sm:text-[32px] font-bold tracking-tight text-[var(--label)]">
            Calculateur scientifique
          </h1>
          <p className="text-[15px] text-[var(--label-2)] mt-1">
            Calculs déterministes normalisés en unités SI, avec étapes intermédiaires et hypothèses vérifiables.
          </p>
        </div>
        <div className="text-[14px] font-mono tabular-nums text-[var(--label-2)] shrink-0">
          <MathFormula latex="g" /> = {fmt(settings.gravity)} m/s²
        </div>
      </div>

      {/* Tool Selector Strip */}
      <nav
        aria-label="Modules de calcul"
        className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible"
      >
        {CALCULATOR_TOOLS.map((t) => {
          const isActive = activeTool === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                onSelectTool(t.id);
                setErrors([]);
                setResult(null);
              }}
              className={`press min-h-[44px] px-3.5 rounded-xl border text-[14px] font-medium whitespace-nowrap shrink-0 inline-flex items-center gap-2 transition-colors cursor-pointer ${
                isActive
                  ? 'bg-[var(--surface)] border-[var(--tint)] text-[var(--tint)]'
                  : 'bg-[var(--surface)] border-[var(--separator)] text-[var(--label-2)] hover:text-[var(--label)]'
              }`}
            >
              <span className="text-[13px] opacity-85 whitespace-nowrap">
                <MathFormula latex={t.symbol} />
              </span>
              <span>{t.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Split Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <CalculatorInputsForm
          activeTool={activeTool}
          state={{
            diameter,
            diameterUnit,
            areaOutUnit,
            flowMode,
            flowRate,
            flowRateUnit,
            velocity,
            velocityUnit,
            volumeVal,
            volumeUnit,
            timeVal,
            timeUnit,
            massVal,
            massUnit,
            density,
            densityUnit,
            viscosity,
            viscosityUnit,
            fluidSourceMode,
            fluidNameCustom,
            kinematicViscosity,
            kinematicViscosityUnit,
            fluidTempC,
            fluidPressure,
            fluidPressureUnit,
            liveAutoCalc,
            fluidBoundErrors: fluidBounds.errors,
            fluidBoundWarnings: fluidBounds.warnings,
            p0,
            p0Unit,
            depth,
            depthUnit,
            pressureOutUnit,
            d1,
            d1Unit,
            d2,
            d2Unit,
            z1,
            z2,
            p1,
            p1Unit,
            bernLoss,
            pipeLength,
            pipeLengthUnit,
            roughness,
            roughnessUnit,
            kSingular,
            venturiDp,
            venturiDpUnit,
            venturiCd,
            pitotDp,
            pitotDpUnit,
            pitotCp,
            orificeD,
            orificeDUnit,
            orificeSmallD,
            orificeSmallDUnit,
            orificeCd,
            parL1,
            parL1Unit,
            parEps1,
            parEps1Unit,
            parK1,
            parL2,
            parL2Unit,
            parEps2,
            parEps2Unit,
            parK2,
            pAtm,
            pAtmUnit,
            pTankRel,
            pTankRelUnit,
            pVapor,
            pVaporUnit,
            zSuction,
            zSuctionUnit,
            hfSuction,
            hfSuctionUnit,
            npshrVal,
            volMode,
            volDisp,
            volDispUnit,
            pistonAction,
            pistonDiam,
            pistonDiamUnit,
            pistonStroke,
            pistonStrokeUnit,
            pumpRpm,
            etaVol,
            pumpDp,
            pumpDpUnit,
            etaPump,
            etaTrans,
            etaMotor,
            spMode,
            particleRadius,
            particleRadiusUnit,
            particleDensity,
            particleDensityUnit,
            compTempC,
            compGamma,
            compRs,
          }}
          setters={{
            setDiameter,
            setDiameterUnit,
            setAreaOutUnit,
            setFlowMode,
            setFlowRate,
            setFlowRateUnit,
            setVelocity,
            setVelocityUnit,
            setVolumeVal,
            setVolumeUnit,
            setTimeVal,
            setTimeUnit,
            setMassVal,
            setMassUnit,
            setDensity,
            setDensityUnit,
            setViscosity,
            setViscosityUnit,
            setFluidSourceMode,
            setFluidNameCustom,
            onChangeDensityWithCoupling: handleChangeDensityWithCoupling,
            onChangeMuWithCoupling: handleChangeMuWithCoupling,
            onChangeNuWithCoupling: handleChangeNuWithCoupling,
            setFluidTempC,
            setFluidPressure,
            setFluidPressureUnit,
            setLiveAutoCalc,
            setP0,
            setP0Unit,
            setDepth,
            setDepthUnit,
            setPressureOutUnit,
            setD1,
            setD1Unit,
            setD2,
            setD2Unit,
            setZ1,
            setZ2,
            setP1,
            setP1Unit,
            setBernLoss,
            setPipeLength,
            setPipeLengthUnit,
            setRoughness,
            setRoughnessUnit,
            setKSingular,
            setVenturiDp,
            setVenturiDpUnit,
            setVenturiCd,
            setPitotDp,
            setPitotDpUnit,
            setPitotCp,
            setOrificeD,
            setOrificeDUnit,
            setOrificeSmallD,
            setOrificeSmallDUnit,
            setOrificeCd,
            setParL1,
            setParL1Unit,
            setParEps1,
            setParEps1Unit,
            setParK1,
            setParL2,
            setParL2Unit,
            setParEps2,
            setParEps2Unit,
            setParK2,
            setPAtm,
            setPAtmUnit,
            setPTankRel,
            setPTankRelUnit,
            setPVapor,
            setPVaporUnit,
            setZSuction,
            setZSuctionUnit,
            setHfSuction,
            setHfSuctionUnit,
            setNpshrVal,
            setVolMode,
            setVolDisp,
            setVolDispUnit,
            setPistonAction,
            setPistonDiam,
            setPistonDiamUnit,
            setPistonStroke,
            setPistonStrokeUnit,
            setPumpRpm,
            setEtaVol,
            setPumpDp,
            setPumpDpUnit,
            setEtaPump,
            setEtaTrans,
            setEtaMotor,
            setSpMode,
            setParticleRadius,
            setParticleRadiusUnit,
            setParticleDensity,
            setParticleDensityUnit,
            setCompTempC,
            setCompGamma,
            setCompRs,
          }}
          showFluidTemp={showFluidTemp}
          onToggleFluidTemp={() => setShowFluidTemp((v) => !v)}
          onApplyFluidPreset={applyFluidPreset}
          onApplyRoughnessPreset={applyRoughnessPreset}
          onLoadEngineeringPreset={loadEngineeringPreset}
          onResetFeedback={() => {
            setErrors([]);
            setResult(null);
          }}
          onSubmit={handleCompute}
          errors={errors}
        />

        <CalculatorResultPanel
          result={result}
          settings={settings}
          copied={copied}
          pInletKpa={
            Number.isFinite(parseNum(fluidPressure))
              ? toSI(parseNum(fluidPressure), fluidPressureUnit, 'pressure') / 1000
              : 200
          }
          onCopySummary={() => void handleCopySummary()}
          onSaveCalculation={onSaveCalculation}
          onOpenHelp={onOpenHelp}
        />
      </div>
    </div>
  );
}
