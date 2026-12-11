import {
  AxialPumpEvaluation,
  GearPumpEvaluation,
  GearPumpSpec,
  PistonPumpEvaluation,
  PistonPumpSpec,
} from '../../physics/machines/pumps';
import { ScientificChart } from '../../components/scientific/ScientificChart';
import type { PumpFamilyType } from '../../components/scientific/three/LazyThreeViewers';

interface PumpFamiliesChartsProps {
  family: PumpFamilyType;
  gearSpec: GearPumpSpec;
  gearEval: GearPumpEvaluation | null;
  pistonSpec: PistonPumpSpec;
  pistonEval: PistonPumpEvaluation | null;
  axialEval: AxialPumpEvaluation | null;
  loading?: boolean;
  error?: string | null;
  onRetry?: () => void;
  useFrenchComma: boolean;
  fmt: (val: number, d?: number) => string;
}

export function PumpFamiliesCharts({
  family,
  gearSpec,
  gearEval,
  pistonSpec,
  pistonEval,
  axialEval,
  loading = false,
  error = null,
  onRetry,
  useFrenchComma,
  fmt,
}: PumpFamiliesChartsProps) {
  if (family === 'gear') {
    return (
      <ScientificChart
        title="Débit net Q(ΔP) et glissement interne d’une pompe à engrenages"
        xLabel="Pression différentielle ΔP"
        xUnit="bar"
        yLabel="Débit net Q"
        yUnit="L/min"
        loading={loading}
        error={error}
        onRetry={onRetry}
        series={
          gearEval
            ? [
                {
                  id: 'gear_q',
                  name: 'Débit net réel Q(ΔP)',
                  points: gearEval.pressureSweepCurve.map((p) => ({
                    x: p.deltaPBar,
                    y: p.qNetLMin,
                  })),
                  color: '#0284c7',
                  mode: 'line',
                },
                {
                  id: 'gear_q_th',
                  name: 'Débit théorique Cyl·N',
                  points: gearEval.pressureSweepCurve.map((p) => ({
                    x: p.deltaPBar,
                    y: (gearEval.qTheoreticalM3h * 1000) / 60,
                  })),
                  color: '#64748b',
                  mode: 'line',
                  dashed: true,
                },
              ]
            : []
        }
        markers={
          gearEval
            ? [
                {
                  x: gearSpec.deltaPressureBar,
                  y: gearEval.qNetLMin,
                  label: `${fmt(gearEval.qNetLMin, 1)} L/min (${fmt(gearEval.volumetricEfficiencyPercent, 1)} %)`,
                  color: '#059669',
                },
              ]
            : []
        }
        allowRegression={false}
        useFrenchComma={useFrenchComma}
        exportFilePrefix="pompe_engrenages_Q_dP"
      />
    );
  }

  if (family === 'piston') {
    return (
      <ScientificChart
        title="Pulsation instantanée de débit Q(θ) sur un tour de manivelle (0° → 360°)"
        xLabel="Angle de manivelle θ"
        xUnit="°"
        yLabel="Débit instantané Q(θ)"
        yUnit="L/min"
        loading={loading}
        error={error}
        onRetry={onRetry}
        series={
          pistonEval
            ? [
                {
                  id: 'piston_inst',
                  name: `Débit instantané (${pistonSpec.cylinderCount} cyl.)`,
                  points: pistonEval.kinematicWaveform.map((p) => ({
                    x: p.angleDeg,
                    y: p.qInstantLMin,
                  })),
                  color: '#0284c7',
                  mode: 'line',
                },
                {
                  id: 'piston_mean',
                  name: 'Débit moyen Q_moy',
                  points: pistonEval.kinematicWaveform.map((p) => ({
                    x: p.angleDeg,
                    y: p.qMeanLMin,
                  })),
                  color: '#059669',
                  mode: 'line',
                  dashed: true,
                },
              ]
            : []
        }
        allowRegression={false}
        useFrenchComma={useFrenchComma}
        exportFilePrefix="pompe_piston_pulsation"
      />
    );
  }

  return (
    <ScientificChart
      title="Courbes caractéristiques d’une pompe axiale H(Q) et puissance à vanne fermée P_abs(Q)"
      xLabel="Débit Q"
      xUnit="m³/h"
      yLabel="Hauteur H (m) / Puissance P_abs (×0,1 kW)"
      yUnit="m"
      loading={loading}
      error={error}
      onRetry={onRetry}
      series={
        axialEval
          ? [
              {
                id: 'ax_h',
                name: 'Hauteur pompe H(Q) [m]',
                points: axialEval.curvePoints.map((p) => ({ x: p.qM3h, y: p.headM })),
                color: '#0284c7',
                mode: 'line',
              },
              {
                id: 'ax_net',
                name: 'Réseau H_res(Q) [m]',
                points: axialEval.curvePoints.map((p) => ({ x: p.qM3h, y: p.netHeadM })),
                color: '#dc2626',
                mode: 'line',
                dashed: true,
              },
              {
                id: 'ax_p',
                name: 'Puissance arbre P_abs (÷ 10 kW)',
                points: axialEval.curvePoints.map((p) => ({ x: p.qM3h, y: p.shaftPowerKw / 10 })),
                color: '#d97706',
                mode: 'line',
              },
            ]
          : []
      }
      markers={
        axialEval?.operatingPoint.found
          ? [
              {
                x: axialEval.operatingPoint.qM3h,
                y: axialEval.operatingPoint.headM,
                label: `Pt fonct. (${fmt(axialEval.operatingPoint.qM3h, 0)} m³/h)`,
                color: '#059669',
              },
            ]
          : []
      }
      allowRegression={false}
      useFrenchComma={useFrenchComma}
      exportFilePrefix="pompe_axiale_H_P"
    />
  );
}
