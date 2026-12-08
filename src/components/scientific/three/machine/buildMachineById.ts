import {
  buildCentrifugalCompressorRig,
  buildPistonCompressorRig,
  buildScrewCompressorRig,
} from './compressorProceduralBuilders';
import type { MachineViewerCameraPose } from './MachineViewer';
import type { ProceduralBuildOutput } from './loadMachineModel';
import {
  buildAxialPumpRig,
  buildGearPumpRig,
  buildPistonPumpRig,
} from './pumpFamiliesBuilders';
import { buildPumpProceduralRig } from './pumpProceduralBuilder';
import {
  buildFrancisTurbineRig,
  buildKaplanTurbineRig,
  buildPeltonTurbineRig,
} from './turbineProceduralBuilders';
import { detectSoftwareGl } from '../threeUtils';

export function getDefaultCameraPoseForMachine(machineId: string): MachineViewerCameraPose {
  switch (machineId) {
    case 'gear-pump-external':
      return { position: [2.2, 1.4, 3.2], target: [0, 0, 0] };
    case 'piston-pump-reciprocating':
      return { position: [2.6, 1.3, 3.8], target: [0, 0.25, 0] };
    case 'axial-propeller-pump':
      return { position: [2.8, 1.35, 3.3], target: [0, 0.1, 0] };
    case 'pelton-turbine-impulse':
      return { position: [2.4, 1.3, 3.6], target: [-0.2, -0.25, 0] };
    case 'francis-turbine-reaction':
    case 'kaplan-turbine-double-reg':
      return { position: [2.9, 1.75, 3.4], target: [0.1, 0, 0] };
    case 'piston_compressor':
      return { position: [2.75, 1.1, 3.3], target: [0, 0.1, 0] };
    case 'screw_compressor':
      return { position: [2.5, 1.35, 3.1], target: [0, 0, 0] };
    case 'centrifugal_compressor':
      return { position: [2.75, 1.4, 3.2], target: [0.1, 0, 0] };
    case 'centrifugal-pump-iso':
    default:
      return { position: [3.4, 2.2, 4.1], target: [0, 0.25, 0] };
  }
}

export function buildMachineProceduralRigById(
  machineId: string,
  isDark: boolean,
  animated = false
): ProceduralBuildOutput {
  const isSoftwareGl = detectSoftwareGl();
  const speedScale = animated ? 1 : 0;

  switch (machineId) {
    case 'gear-pump-external':
      return buildGearPumpRig({
        isDark,
        liveParamsRef: {
          current: { speedRpm: 1450 * speedScale, etaVolPct: 92, deltaPBar: 80 },
        },
      });
    case 'piston-pump-reciprocating':
      return buildPistonPumpRig({
        isDark,
        liveParamsRef: {
          current: {
            speedRpm: 300 * speedScale,
            strokeMm: 70,
            actingMode: 'double',
            headM: 45,
          },
        },
      });
    case 'axial-propeller-pump':
      return buildAxialPumpRig({
        isDark,
        liveParamsRef: {
          current: {
            speedRpm: 980 * speedScale,
            bladePitchDeg: 22,
            qM3h: 450,
            bepQM3h: 450,
          },
        },
      });
    case 'pelton-turbine-impulse':
      return buildPeltonTurbineRig({
        isDark,
        liveParamsRef: {
          current: {
            speedRpm: 500 * speedScale,
            openingPercent: 80,
            headNetM: 340,
            bladePitchDeg: 22,
            deflectorCutPercent: 0,
            cavitationRisk: false,
            u1Ms: 36,
            c1Ms: 80,
          },
        },
      });
    case 'francis-turbine-reaction':
      return buildFrancisTurbineRig({
        isDark,
        liveParamsRef: {
          current: {
            speedRpm: 375 * speedScale,
            openingPercent: 82,
            headNetM: 85,
            bladePitchDeg: 22,
            deflectorCutPercent: 0,
            cavitationRisk: false,
            u1Ms: 28,
            c1Ms: 36,
          },
        },
      });
    case 'kaplan-turbine-double-reg':
      return buildKaplanTurbineRig({
        isDark,
        liveParamsRef: {
          current: {
            speedRpm: 187.5 * speedScale,
            openingPercent: 78,
            headNetM: 16,
            bladePitchDeg: 24,
            deflectorCutPercent: 0,
            cavitationRisk: false,
            u1Ms: 22,
            c1Ms: 14,
          },
        },
      });
    case 'piston_compressor':
      return buildPistonCompressorRig({
        isDark,
        liveParamsRef: {
          current: {
            speedRpm: 950 * speedScale,
            pressureRatio: 6,
            ringLeakFault: false,
            valveLeakFault: false,
            isPaused: !animated,
            manualThetaDeg: 210,
          },
        },
      });
    case 'screw_compressor':
      return buildScrewCompressorRig({
        isDark,
        liveParamsRef: {
          current: {
            speedRpm: 3000 * speedScale,
            slideValveLoadPercent: 100,
            pressureRatio: 7.5,
            rotorClearanceFault: false,
          },
        },
      });
    case 'centrifugal_compressor':
      return buildCentrifugalCompressorRig({
        isDark,
        liveParamsRef: {
          current: {
            speedRpm: 14500 * speedScale,
            igvAngleDeg: 0,
            pressureRatio: 2.8,
            isSurging: false,
          },
        },
      });
    case 'centrifugal-pump-iso':
    default:
      return buildPumpProceduralRig({
        mode: 'cutaway',
        combineMode: 'parallel',
        isDark,
        isSoftwareGl,
        liveParamsRef: {
          current: {
            activeMode: 'cutaway',
            ratedRpm: 1450 * speedScale,
            qDisplay: 45,
            npshaM: 6,
            npshrM: 2.5,
            combineMode: 'parallel',
            diameterRatio: 1,
            wearRingWearPercent: 0,
            airIngressPercent: 0,
          },
        },
      });
  }
}
