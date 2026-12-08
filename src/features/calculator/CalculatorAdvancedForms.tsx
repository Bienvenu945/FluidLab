import { CalculatorToolId } from '../../physics/types';
import { getUnitsForQuantity } from '../../physics/units/units';
import { MathText } from '../../components/scientific/MathFormula';
import {
  CalculatorNumberRow,
  CalculatorNumberUnitRow,
  CalculatorSelectRow,
} from './CalculatorFieldRow';
import { CalculatorFormSetters, CalculatorFormState } from './calculatorFormTypes';

interface CalculatorAdvancedFormsProps {
  activeTool: CalculatorToolId;
  state: CalculatorFormState;
  setters: CalculatorFormSetters;
}

export function CalculatorAdvancedForms({
  activeTool,
  state,
  setters,
}: CalculatorAdvancedFormsProps) {
  return (
    <>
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
                label={'Cylindrée par tour ($\\mathrm{Cyl}$)'}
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
                  label={'Action du piston ($k$)'}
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
                  label={'Diamètre du piston ($d$)'}
                  value={state.pistonDiam}
                  onChangeValue={setters.setPistonDiam}
                  unitValue={state.pistonDiamUnit}
                  onChangeUnit={setters.setPistonDiamUnit}
                  quantity="length"
                />
                <CalculatorNumberUnitRow
                  id="calc-piston-l"
                  label={'Course du piston ($L_c$)'}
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
              label={
                state.volMode === 'rotary'
                  ? 'Vitesse de rotation ($N$)'
                  : 'Cadence des cycles ($N$)'
              }
              unitHint="tr/min"
              value={state.pumpRpm}
              onChangeValue={setters.setPumpRpm}
            />
            <CalculatorNumberRow
              id="calc-eta-vol"
              label={'Rendement volumétrique ($\\eta_v$)'}
              unitHint="%"
              value={state.etaVol}
              onChangeValue={setters.setEtaVol}
            />
            <CalculatorNumberUnitRow
              id="calc-pump-dp"
              label={'Différence de pression ($\\Delta P$)'}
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
              <MathText
                text={
                  'Chaîne de rendement (Saker Ouargli · $\\eta_{\\text{global}} = \\eta_m \\cdot \\eta_p \\cdot \\eta_t$)'
                }
              />
            </div>
            <div className="group-list">
              <CalculatorNumberRow
                id="calc-eta-pump"
                label={'Rendement pompe ($\\eta_{\\text{pompe}}$)'}
                unitHint="%"
                value={state.etaPump}
                onChangeValue={setters.setEtaPump}
              />
              <CalculatorNumberRow
                id="calc-eta-trans"
                label={'Rendement transmission ($\\eta_{\\text{trans}}$)'}
                unitHint="%"
                value={state.etaTrans}
                onChangeValue={setters.setEtaTrans}
              />
              <CalculatorNumberRow
                id="calc-eta-motor"
                label={'Rendement moteur ($\\eta_{\\text{moteur}}$)'}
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
              label={'Masse volumique fluide ($\\rho$)'}
              value={state.density}
              onChangeValue={setters.setDensity}
              unitValue={state.densityUnit}
              onChangeUnit={setters.setDensityUnit}
              quantity="density"
            />
            <CalculatorNumberUnitRow
              id="calc-mu-sp"
              label={'Viscosité dynamique ($\\mu$)'}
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
                  label={'Diamètre du tube ($D$)'}
                  value={state.diameter}
                  onChangeValue={setters.setDiameter}
                  unitValue={state.diameterUnit}
                  onChangeUnit={setters.setDiameterUnit}
                  quantity="length"
                />
                <CalculatorNumberUnitRow
                  id="calc-l-sp"
                  label={'Longueur du tube ($L$)'}
                  value={state.pipeLength}
                  onChangeValue={setters.setPipeLength}
                  unitValue={state.pipeLengthUnit}
                  onChangeUnit={setters.setPipeLengthUnit}
                  quantity="length"
                />
                <CalculatorNumberUnitRow
                  id="calc-dp-sp"
                  label={'Chute de pression ($\\Delta p$)'}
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
                  label={'Rayon de la sphère ($R$)'}
                  value={state.particleRadius}
                  onChangeValue={setters.setParticleRadius}
                  unitValue={state.particleRadiusUnit}
                  onChangeUnit={setters.setParticleRadiusUnit}
                  quantity="length"
                />
                <CalculatorNumberUnitRow
                  id="calc-rhos-stokes"
                  label={'Masse vol. sphère ($\\rho_s$)'}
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
              label={'Température statique ($T$)'}
              unitHint="°C"
              value={state.compTempC}
              onChangeValue={setters.setCompTempC}
            />
            <CalculatorNumberUnitRow
              id="calc-comp-p"
              label={'Pression statique ($p$)'}
              value={state.p0}
              onChangeValue={setters.setP0}
              unitValue={state.p0Unit}
              onChangeUnit={setters.setP0Unit}
              quantity="pressure"
            />
            <CalculatorNumberUnitRow
              id="calc-comp-v"
              label={'Vitesse d’écoulement ($v$)'}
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
                label={'Exposant isentropique ($\\gamma$)'}
                unitHint="-"
                value={state.compGamma}
                onChangeValue={setters.setCompGamma}
              />
              <CalculatorNumberRow
                id="calc-comp-rs"
                label={'Constante spécifique ($R_s$)'}
                unitHint="J/(kg·K)"
                value={state.compRs}
                onChangeValue={setters.setCompRs}
                enterKeyHint="done"
              />
            </div>
          </div>
        </div>
      )}
    </>
  );
}
