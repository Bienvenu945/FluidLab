import { CalculationOutput, CalculatorToolId } from '../../physics/types';
import { CalculatorFormSetters } from './calculatorFormTypes';

export function hydrateCalculatorFromRecord(
  reloadedCalculation: CalculationOutput,
  setters: CalculatorFormSetters
): void {
  const inputsMap = new Map(reloadedCalculation.inputs.map((i) => [i.id, i]));
  const getVal = (id: string) => inputsMap.get(id);

  const dInp = getVal('diameter');
  if (dInp) {
    setters.setDiameter(String(dInp.value));
    setters.setDiameterUnit(dInp.unit);
  }
  const qInp = getVal('flowRate');
  if (qInp) {
    setters.setFlowRate(String(qInp.value));
    setters.setFlowRateUnit(qInp.unit);
  }
  const vInp = getVal('velocity');
  if (vInp) {
    setters.setVelocity(String(vInp.value));
    setters.setVelocityUnit(vInp.unit);
  }
  const volInp = getVal('volume');
  if (volInp) {
    setters.setVolumeVal(String(volInp.value));
    setters.setVolumeUnit(volInp.unit);
  }
  const tInp = getVal('time');
  if (tInp) {
    setters.setTimeVal(String(tInp.value));
    setters.setTimeUnit(tInp.unit);
  }
  const mInp = getVal('mass');
  if (mInp) {
    setters.setMassVal(String(mInp.value));
    setters.setMassUnit(mInp.unit);
  }
  const rhoInp = getVal('density');
  if (rhoInp) {
    setters.setDensity(String(rhoInp.value));
    setters.setDensityUnit(rhoInp.unit);
  }
  const muInp = getVal('viscosity');
  if (muInp) {
    setters.setViscosity(String(muInp.value));
    setters.setViscosityUnit(muInp.unit);
  }
  const p0Inp = getVal('p0');
  if (p0Inp) {
    setters.setP0(String(p0Inp.value));
    setters.setP0Unit(p0Inp.unit);
  }
  const hInp = getVal('depth');
  if (hInp) {
    setters.setDepth(String(hInp.value));
    setters.setDepthUnit(hInp.unit);
  }
  const d1Inp = getVal('d1');
  if (d1Inp) {
    setters.setD1(String(d1Inp.value));
    setters.setD1Unit(d1Inp.unit);
  }
  const d2Inp = getVal('d2');
  if (d2Inp) {
    setters.setD2(String(d2Inp.value));
    setters.setD2Unit(d2Inp.unit);
  }
  const p1Inp = getVal('p1');
  if (p1Inp) {
    setters.setP1(String(p1Inp.value));
    setters.setP1Unit(p1Inp.unit);
  }
  const z1Inp = getVal('z1');
  if (z1Inp) setters.setZ1(String(z1Inp.value));
  const z2Inp = getVal('z2');
  if (z2Inp) setters.setZ2(String(z2Inp.value));
  const dhInp = getVal('headLoss');
  if (dhInp) setters.setBernLoss(String(dhInp.value));
  const lInp = getVal('length');
  if (lInp) {
    setters.setPipeLength(String(lInp.value));
    setters.setPipeLengthUnit(lInp.unit);
  }
  const rInp = getVal('roughness');
  if (rInp) {
    setters.setRoughness(String(rInp.value));
    setters.setRoughnessUnit(rInp.unit);
  }
  const kInp = getVal('kSingular');
  if (kInp) setters.setKSingular(String(kInp.value));
  const dpInp = getVal('deltaP');
  if (dpInp) {
    setters.setVenturiDp(String(dpInp.value));
    setters.setVenturiDpUnit(dpInp.unit);
    setters.setPitotDp(String(dpInp.value));
    setters.setPitotDpUnit(dpInp.unit);
  }
  const cdInp = getVal('cd');
  if (cdInp) {
    setters.setVenturiCd(String(cdInp.value));
    setters.setOrificeCd(String(cdInp.value));
  }
  const cpInp = getVal('cp');
  if (cpInp) setters.setPitotCp(String(cpInp.value));
  const pipeDInp = getVal('pipeDiameter');
  if (pipeDInp) {
    setters.setOrificeD(String(pipeDInp.value));
    setters.setOrificeDUnit(pipeDInp.unit);
  }
  const orifDInp = getVal('orificeDiameter');
  if (orifDInp) {
    setters.setOrificeSmallD(String(orifDInp.value));
    setters.setOrificeSmallDUnit(orifDInp.unit);
  }
  const qTotInp = getVal('totalFlow');
  if (qTotInp) {
    setters.setFlowRate(String(qTotInp.value));
    setters.setFlowRateUnit(qTotInp.unit);
  }
  const l1Inp = getVal('l1');
  if (l1Inp) {
    setters.setParL1(String(l1Inp.value));
    setters.setParL1Unit(l1Inp.unit);
  }
  const l2Inp = getVal('l2');
  if (l2Inp) {
    setters.setParL2(String(l2Inp.value));
    setters.setParL2Unit(l2Inp.unit);
  }
  const pAtmInp = getVal('pAtm');
  if (pAtmInp) {
    setters.setPAtm(String(pAtmInp.value));
    setters.setPAtmUnit(pAtmInp.unit);
  }
  const pTankInp = getVal('pTankRel');
  if (pTankInp) {
    setters.setPTankRel(String(pTankInp.value));
    setters.setPTankRelUnit(pTankInp.unit);
  }
  const pvInp = getVal('pVapor');
  if (pvInp) {
    setters.setPVapor(String(pvInp.value));
    setters.setPVaporUnit(pvInp.unit);
  }
  const zSucInp = getVal('zSuction');
  if (zSucInp) {
    setters.setZSuction(String(zSucInp.value));
    setters.setZSuctionUnit(zSucInp.unit);
  }
  const hfSucInp = getVal('hfSuction');
  if (hfSucInp) {
    setters.setHfSuction(String(hfSucInp.value));
    setters.setHfSuctionUnit(hfSucInp.unit);
  }

  // Volumetric pump inputs
  const dispInp = getVal('displacement');
  if (dispInp) {
    setters.setVolMode('rotary');
    setters.setVolDisp(String(dispInp.value));
    setters.setVolDispUnit(
      dispInp.unit.replace('cm³', 'cm3').replace('m³', 'm3').replace('/tr', '')
    );
  }
  const pActInp = getVal('pistonAction');
  if (pActInp) {
    setters.setVolMode('piston');
    setters.setPistonAction(String(pActInp.value));
  }
  const pDiamInp = getVal('pistonDiameter');
  if (pDiamInp) {
    setters.setPistonDiam(String(pDiamInp.value));
    setters.setPistonDiamUnit(pDiamInp.unit);
  }
  const pStrInp = getVal('pistonStroke');
  if (pStrInp) {
    setters.setPistonStroke(String(pStrInp.value));
    setters.setPistonStrokeUnit(pStrInp.unit);
  }
  const rpmInp = getVal('speedRpm');
  if (rpmInp) setters.setPumpRpm(String(rpmInp.value));
  const etaVInp = getVal('volumetricEfficiency');
  if (etaVInp) setters.setEtaVol(String(etaVInp.value));
  const etaPInp = getVal('pumpEfficiency');
  if (etaPInp) setters.setEtaPump(String(etaPInp.value));
  const etaTInp = getVal('transmissionEfficiency');
  if (etaTInp) setters.setEtaTrans(String(etaTInp.value));
  const etaMInp = getVal('motorEfficiency');
  if (etaMInp) setters.setEtaMotor(String(etaMInp.value));

  // Stokes/Poiseuille
  const radInp = getVal('particleRadius');
  if (radInp) {
    setters.setSpMode('stokes');
    setters.setParticleRadius(String(radInp.value));
    setters.setParticleRadiusUnit(radInp.unit);
  } else if (reloadedCalculation.toolId === 'stokes_poiseuille') {
    setters.setSpMode('poiseuille');
  }
  const rhosInp = getVal('particleDensity');
  if (rhosInp) {
    setters.setParticleDensity(String(rhosInp.value));
    setters.setParticleDensityUnit(rhosInp.unit);
  }

  // Compressible
  const tempCInp = getVal('temperatureC');
  if (tempCInp) setters.setCompTempC(String(tempCInp.value));
  const statPInp = getVal('staticPressure');
  if (statPInp) {
    setters.setP0(String(statPInp.value));
    setters.setP0Unit(statPInp.unit);
  }
  const gammaInp = getVal('gamma');
  if (gammaInp) setters.setCompGamma(String(gammaInp.value));
  const rsInp = getVal('specificGasConstant');
  if (rsInp) setters.setCompRs(String(rsInp.value));
}

export function applyEngineeringPresetForTool(
  activeTool: CalculatorToolId,
  spMode: 'poiseuille' | 'stokes',
  setters: CalculatorFormSetters
): void {
  if (activeTool === 'reynolds') {
    setters.setDensity('891');
    setters.setDensityUnit('kg/m3');
    setters.setVelocity('0.65');
    setters.setVelocityUnit('m/s');
    setters.setDiameter('40');
    setters.setDiameterUnit('mm');
    setters.setViscosity('290');
    setters.setViscosityUnit('mPa.s');
  } else if (activeTool === 'head_loss') {
    setters.setDensity('998.2');
    setters.setDensityUnit('kg/m3');
    setters.setViscosity('1.002');
    setters.setViscosityUnit('mPa.s');
    setters.setDiameter('100');
    setters.setDiameterUnit('mm');
    setters.setPipeLength('120');
    setters.setPipeLengthUnit('m');
    setters.setRoughness('0.15');
    setters.setRoughnessUnit('mm_r');
    setters.setFlowRate('18');
    setters.setFlowRateUnit('L/s');
    setters.setKSingular('4.2');
  } else if (activeTool === 'bernoulli') {
    setters.setDensity('998.2');
    setters.setDensityUnit('kg/m3');
    setters.setFlowRate('12');
    setters.setFlowRateUnit('L/s');
    setters.setD1('150');
    setters.setD1Unit('mm');
    setters.setD2('75');
    setters.setD2Unit('mm');
    setters.setP1('300');
    setters.setP1Unit('kPa');
    setters.setZ1('0');
    setters.setZ2('3.5');
    setters.setBernLoss('0.45');
  } else if (activeTool === 'venturi') {
    setters.setD1('125');
    setters.setD1Unit('mm');
    setters.setD2('60');
    setters.setD2Unit('mm');
    setters.setVenturiDp('18');
    setters.setVenturiDpUnit('kPa');
    setters.setDensity('998.2');
    setters.setDensityUnit('kg/m3');
    setters.setVenturiCd('0.985');
  } else if (activeTool === 'hydrostatics') {
    setters.setP0('101.325');
    setters.setP0Unit('kPa');
    setters.setDensity('1025');
    setters.setDensityUnit('kg/m3');
    setters.setDepth('15');
    setters.setDepthUnit('m');
  } else if (activeTool === 'pitot') {
    setters.setPitotDp('320');
    setters.setPitotDpUnit('Pa');
    setters.setDensity('1.204');
    setters.setDensityUnit('kg/m3');
    setters.setPitotCp('0.99');
  } else if (activeTool === 'orifice') {
    setters.setOrificeD('150');
    setters.setOrificeDUnit('mm');
    setters.setOrificeSmallD('85');
    setters.setOrificeSmallDUnit('mm');
    setters.setVenturiDp('24');
    setters.setVenturiDpUnit('kPa');
    setters.setDensity('998.2');
    setters.setDensityUnit('kg/m3');
    setters.setOrificeCd('0.61');
  } else if (activeTool === 'parallel_pipes') {
    setters.setFlowRate('32');
    setters.setFlowRateUnit('L/s');
    setters.setDensity('998.2');
    setters.setDensityUnit('kg/m3');
    setters.setViscosity('1.002');
    setters.setViscosityUnit('mPa.s');
    setters.setD1('100');
    setters.setD1Unit('mm');
    setters.setParL1('80');
    setters.setParEps1('0.045');
    setters.setParK1('2');
    setters.setD2('80');
    setters.setD2Unit('mm');
    setters.setParL2('100');
    setters.setParEps2('0.15');
    setters.setParK2('4');
  } else if (activeTool === 'npsha') {
    setters.setPAtm('101.325');
    setters.setPAtmUnit('kPa');
    setters.setPTankRel('0');
    setters.setPVapor('1.7');
    setters.setPVaporUnit('kPa');
    setters.setDensity('1000');
    setters.setDensityUnit('kg/m3');
    setters.setZSuction('-6');
    setters.setZSuctionUnit('m');
    setters.setHfSuction('0.5');
    setters.setHfSuctionUnit('m');
    setters.setNpshrVal('3.0');
  } else if (activeTool === 'volumetric_pump') {
    setters.setVolMode('rotary');
    setters.setVolDisp('75');
    setters.setVolDispUnit('cm3');
    setters.setPumpRpm('1500');
    setters.setEtaVol('100');
    setters.setPumpDp('6');
    setters.setPumpDpUnit('bar');
    setters.setEtaPump('85');
    setters.setEtaTrans('98');
    setters.setEtaMotor('92');
    setters.setFlowRateUnit('L/min');
  } else if (activeTool === 'stokes_poiseuille') {
    if (spMode === 'poiseuille') {
      setters.setDensity('1261');
      setters.setDensityUnit('kg/m3');
      setters.setViscosity('1410');
      setters.setViscosityUnit('mPa.s');
      setters.setDiameter('20');
      setters.setDiameterUnit('mm');
      setters.setPipeLength('12');
      setters.setPipeLengthUnit('m');
      setters.setVenturiDp('50');
      setters.setVenturiDpUnit('kPa');
      setters.setFlowRateUnit('L/s');
    } else {
      setters.setDensity('998.2');
      setters.setDensityUnit('kg/m3');
      setters.setViscosity('1.002');
      setters.setViscosityUnit('mPa.s');
      setters.setParticleRadius('0.05');
      setters.setParticleRadiusUnit('mm');
      setters.setParticleDensity('2500');
      setters.setParticleDensityUnit('kg/m3');
      setters.setVelocityUnit('m/s');
    }
  } else if (activeTool === 'compressible') {
    setters.setCompTempC('20');
    setters.setP0('101.325');
    setters.setP0Unit('kPa');
    setters.setVelocity('240');
    setters.setVelocityUnit('m/s');
    setters.setCompGamma('1.4');
    setters.setCompRs('287.058');
  }
}
