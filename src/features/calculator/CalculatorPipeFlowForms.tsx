import { ROUGHNESS_PRESETS } from '../../physics/fluids/fluids';
import { CalculatorToolId } from '../../physics/types';
import { getUnitsForQuantity } from '../../physics/units/units';
import { MathText } from '../../components/scientific/MathFormula';
import {
  CalculatorNumberRow,
  CalculatorNumberUnitRow,
  CalculatorSelectRow,
} from './CalculatorFieldRow';
import { CalculatorFormSetters, CalculatorFormState } from './calculatorFormTypes';

interface CalculatorPipeFlowFormsProps {
  activeTool: CalculatorToolId;
  state: CalculatorFormState;
  setters: CalculatorFormSetters;
  onApplyRoughnessPreset: (roughnessId: string) => void;
}

export function CalculatorPipeFlowForms({
  activeTool,
  state,
  setters,
  onApplyRoughnessPreset,
}: CalculatorPipeFlowFormsProps) {
  return (
    <>
      {activeTool === 'section' && (
        <div className="group-list">
          <CalculatorNumberUnitRow
            id="calc-d"
            label={'Diamètre intérieur ($D$)'}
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
                  label={'Volume recueilli ($V$)'}
                  value={state.volumeVal}
                  onChangeValue={setters.setVolumeVal}
                  unitValue={state.volumeUnit}
                  onChangeUnit={setters.setVolumeUnit}
                  quantity="volume"
                />
                <CalculatorNumberUnitRow
                  id="calc-t"
                  label={'Durée mesurée ($t$)'}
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
                  label={'Diamètre intérieur ($D$)'}
                  value={state.diameter}
                  onChangeValue={setters.setDiameter}
                  unitValue={state.diameterUnit}
                  onChangeUnit={setters.setDiameterUnit}
                  quantity="length"
                />
                {state.flowMode === 'find_velocity' ? (
                  <CalculatorNumberUnitRow
                    id="calc-q-flow"
                    label={'Débit volumique ($Q$)'}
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
                    label={'Vitesse moyenne ($v$)'}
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
            label={'Masse ($m$)'}
            value={state.massVal}
            onChangeValue={setters.setMassVal}
            unitValue={state.massUnit}
            onChangeUnit={setters.setMassUnit}
            quantity="mass"
          />
          <CalculatorNumberUnitRow
            id="calc-v-den"
            label={'Volume ($V$)'}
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
            label={'Pression en surface ($p_0$)'}
            value={state.p0}
            onChangeValue={setters.setP0}
            unitValue={state.p0Unit}
            onChangeUnit={setters.setP0Unit}
            quantity="pressure"
          />
          <CalculatorNumberUnitRow
            id="calc-rho-h"
            label={'Masse volumique ($\\rho$)'}
            value={state.density}
            onChangeValue={setters.setDensity}
            unitValue={state.densityUnit}
            onChangeUnit={setters.setDensityUnit}
            quantity="density"
          />
          <CalculatorNumberUnitRow
            id="calc-h"
            label={'Profondeur ($h$)'}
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
            label={'Masse volumique ($\\rho$)'}
            value={state.density}
            onChangeValue={setters.setDensity}
            unitValue={state.densityUnit}
            onChangeUnit={setters.setDensityUnit}
            quantity="density"
          />
          <CalculatorNumberUnitRow
            id="calc-v-re"
            label={'Vitesse moyenne ($v$)'}
            value={state.velocity}
            onChangeValue={setters.setVelocity}
            unitValue={state.velocityUnit}
            onChangeUnit={setters.setVelocityUnit}
            quantity="velocity"
          />
          <CalculatorNumberUnitRow
            id="calc-d-re"
            label={'Diamètre intérieur ($D$)'}
            value={state.diameter}
            onChangeValue={setters.setDiameter}
            unitValue={state.diameterUnit}
            onChangeUnit={setters.setDiameterUnit}
            quantity="length"
          />
          <CalculatorNumberUnitRow
            id="calc-mu-re"
            label={'Viscosité dynamique ($\\mu$)'}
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
              label={'Masse volumique ($\\rho$)'}
              value={state.density}
              onChangeValue={setters.setDensity}
              unitValue={state.densityUnit}
              onChangeUnit={setters.setDensityUnit}
              quantity="density"
            />
            <CalculatorNumberUnitRow
              id="calc-q-b"
              label={'Débit volumique ($Q$)'}
              value={state.flowRate}
              onChangeValue={setters.setFlowRate}
              unitValue={state.flowRateUnit}
              onChangeUnit={setters.setFlowRateUnit}
              quantity="flowRate"
            />
            <CalculatorNumberUnitRow
              id="calc-d1-b"
              label={'Diamètre section 1 ($D_1$)'}
              value={state.d1}
              onChangeValue={setters.setD1}
              unitValue={state.d1Unit}
              onChangeUnit={setters.setD1Unit}
              quantity="length"
            />
            <CalculatorNumberUnitRow
              id="calc-d2-b"
              label={'Diamètre section 2 ($D_2$)'}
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
                label={'Pression section 1 ($p_1$)'}
                value={state.p1}
                onChangeValue={setters.setP1}
                unitValue={state.p1Unit}
                onChangeUnit={setters.setP1Unit}
                quantity="pressure"
              />
              <CalculatorNumberRow
                id="calc-z1"
                label={'Altitude $z_1$'}
                unitHint="m"
                value={state.z1}
                onChangeValue={setters.setZ1}
              />
              <CalculatorNumberRow
                id="calc-z2"
                label={'Altitude $z_2$'}
                unitHint="m"
                value={state.z2}
                onChangeValue={setters.setZ2}
              />
              <CalculatorNumberRow
                id="calc-dh"
                label={'Perte de charge $\\Delta H$ ($1 \\to 2$)'}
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
              label={'Matériau (rugosité $\\varepsilon$)'}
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
              label={'Masse volumique ($\\rho$)'}
              value={state.density}
              onChangeValue={setters.setDensity}
              unitValue={state.densityUnit}
              onChangeUnit={setters.setDensityUnit}
              quantity="density"
            />
            <CalculatorNumberUnitRow
              id="calc-mu-hl"
              label={'Viscosité dynamique ($\\mu$)'}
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
                label={'Diamètre intérieur ($D$)'}
                value={state.diameter}
                onChangeValue={setters.setDiameter}
                unitValue={state.diameterUnit}
                onChangeUnit={setters.setDiameterUnit}
                quantity="length"
              />
              <CalculatorNumberUnitRow
                id="calc-l-hl"
                label={'Longueur droite ($L$)'}
                value={state.pipeLength}
                onChangeValue={setters.setPipeLength}
                unitValue={state.pipeLengthUnit}
                onChangeUnit={setters.setPipeLengthUnit}
                quantity="length"
              />
              <CalculatorNumberUnitRow
                id="calc-eps-hl"
                label={'Rugosité absolue ($\\varepsilon$)'}
                value={state.roughness}
                onChangeValue={setters.setRoughness}
                unitValue={state.roughnessUnit}
                onChangeUnit={setters.setRoughnessUnit}
                quantity="roughness"
              />
              <CalculatorNumberUnitRow
                id="calc-q-hl"
                label={'Débit volumique ($Q$)'}
                value={state.flowRate}
                onChangeValue={setters.setFlowRate}
                unitValue={state.flowRateUnit}
                onChangeUnit={setters.setFlowRateUnit}
                quantity="flowRate"
              />
              <CalculatorNumberRow
                id="calc-k-hl"
                label={'Pertes singulières ($\\sum K$)'}
                value={state.kSingular}
                onChangeValue={setters.setKSingular}
                enterKeyHint="done"
              />
            </div>
          </div>
        </div>
      )}
    </>
  );
}
