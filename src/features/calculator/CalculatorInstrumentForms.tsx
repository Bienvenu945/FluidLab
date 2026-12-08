import { CalculatorToolId } from '../../physics/types';
import { CalculatorNumberRow, CalculatorNumberUnitRow } from './CalculatorFieldRow';
import { CalculatorFormSetters, CalculatorFormState } from './calculatorFormTypes';

interface CalculatorInstrumentFormsProps {
  activeTool: CalculatorToolId;
  state: CalculatorFormState;
  setters: CalculatorFormSetters;
}

export function CalculatorInstrumentForms({
  activeTool,
  state,
  setters,
}: CalculatorInstrumentFormsProps) {
  return (
    <>
      {activeTool === 'venturi' && (
        <div className="group-list">
          <CalculatorNumberUnitRow
            id="calc-d1-v"
            label={'Diamètre amont ($D_1$)'}
            value={state.d1}
            onChangeValue={setters.setD1}
            unitValue={state.d1Unit}
            onChangeUnit={setters.setD1Unit}
            quantity="length"
          />
          <CalculatorNumberUnitRow
            id="calc-d2-v"
            label={'Diamètre au col ($D_2$)'}
            value={state.d2}
            onChangeValue={setters.setD2}
            unitValue={state.d2Unit}
            onChangeUnit={setters.setD2Unit}
            quantity="length"
          />
          <CalculatorNumberUnitRow
            id="calc-dp-v"
            label={'Pression différentielle ($\\Delta p$)'}
            value={state.venturiDp}
            onChangeValue={setters.setVenturiDp}
            unitValue={state.venturiDpUnit}
            onChangeUnit={setters.setVenturiDpUnit}
            quantity="pressure"
          />
          <CalculatorNumberUnitRow
            id="calc-rho-v"
            label={'Masse volumique ($\\rho$)'}
            value={state.density}
            onChangeValue={setters.setDensity}
            unitValue={state.densityUnit}
            onChangeUnit={setters.setDensityUnit}
            quantity="density"
          />
          <CalculatorNumberRow
            id="calc-cd-v"
            label={'Coefficient de décharge ($C_d$)'}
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
            label={'Pression dynamique ($\\Delta p$)'}
            value={state.pitotDp}
            onChangeValue={setters.setPitotDp}
            unitValue={state.pitotDpUnit}
            onChangeUnit={setters.setPitotDpUnit}
            quantity="pressure"
          />
          <CalculatorNumberUnitRow
            id="calc-rho-pitot"
            label={'Masse volumique ($\\rho$)'}
            value={state.density}
            onChangeValue={setters.setDensity}
            unitValue={state.densityUnit}
            onChangeUnit={setters.setDensityUnit}
            quantity="density"
          />
          <CalculatorNumberRow
            id="calc-cp-pitot"
            label={'Coefficient de sonde ($C_p$)'}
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
            label={'Diamètre de conduite ($D$)'}
            value={state.orificeD}
            onChangeValue={setters.setOrificeD}
            unitValue={state.orificeDUnit}
            onChangeUnit={setters.setOrificeDUnit}
            quantity="length"
          />
          <CalculatorNumberUnitRow
            id="calc-smalld-orif"
            label={'Diamètre d’orifice ($d$)'}
            value={state.orificeSmallD}
            onChangeValue={setters.setOrificeSmallD}
            unitValue={state.orificeSmallDUnit}
            onChangeUnit={setters.setOrificeSmallDUnit}
            quantity="length"
          />
          <CalculatorNumberUnitRow
            id="calc-dp-orif"
            label={'Pression différentielle ($\\Delta p$)'}
            value={state.venturiDp}
            onChangeValue={setters.setVenturiDp}
            unitValue={state.venturiDpUnit}
            onChangeUnit={setters.setVenturiDpUnit}
            quantity="pressure"
          />
          <CalculatorNumberUnitRow
            id="calc-rho-orif"
            label={'Masse volumique ($\\rho$)'}
            value={state.density}
            onChangeValue={setters.setDensity}
            unitValue={state.densityUnit}
            onChangeUnit={setters.setDensityUnit}
            quantity="density"
          />
          <CalculatorNumberRow
            id="calc-cd-orif"
            label={'Coefficient de décharge ($C_d$ ISO)'}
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
              label={'Débit total entrant ($Q_{\\text{tot}}$)'}
              value={state.flowRate}
              onChangeValue={setters.setFlowRate}
              unitValue={state.flowRateUnit}
              onChangeUnit={setters.setFlowRateUnit}
              quantity="flowRate"
            />
            <CalculatorNumberUnitRow
              id="calc-rho-par"
              label={'Masse volumique ($\\rho$)'}
              value={state.density}
              onChangeValue={setters.setDensity}
              unitValue={state.densityUnit}
              onChangeUnit={setters.setDensityUnit}
              quantity="density"
            />
            <CalculatorNumberUnitRow
              id="calc-mu-par"
              label={'Viscosité dynamique ($\\mu$)'}
              value={state.viscosity}
              onChangeValue={setters.setViscosity}
              unitValue={state.viscosityUnit}
              onChangeUnit={setters.setViscosityUnit}
              quantity="dynamicViscosity"
            />
          </div>

          <div className="space-y-1.5">
            <div className="px-1 text-[13px] font-medium text-[var(--label-2)]">Branche 1</div>
            <div className="group-list">
              <CalculatorNumberUnitRow
                id="calc-d1-par"
                label={'Diamètre $D_1$'}
                value={state.d1}
                onChangeValue={setters.setD1}
                unitValue={state.d1Unit}
                onChangeUnit={setters.setD1Unit}
                quantity="length"
              />
              <CalculatorNumberUnitRow
                id="calc-l1-par"
                label={'Longueur $L_1$'}
                value={state.parL1}
                onChangeValue={setters.setParL1}
                unitValue={state.parL1Unit}
                onChangeUnit={setters.setParL1Unit}
                quantity="length"
              />
              <CalculatorNumberUnitRow
                id="calc-eps1-par"
                label={'Rugosité $\\varepsilon_1$'}
                value={state.parEps1}
                onChangeValue={setters.setParEps1}
                unitValue={state.parEps1Unit}
                onChangeUnit={setters.setParEps1Unit}
                quantity="roughness"
              />
              <CalculatorNumberRow
                id="calc-k1-par"
                label={'Singularités $\\sum K_1$'}
                value={state.parK1}
                onChangeValue={setters.setParK1}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="px-1 text-[13px] font-medium text-[var(--label-2)]">Branche 2</div>
            <div className="group-list">
              <CalculatorNumberUnitRow
                id="calc-d2-par"
                label={'Diamètre $D_2$'}
                value={state.d2}
                onChangeValue={setters.setD2}
                unitValue={state.d2Unit}
                onChangeUnit={setters.setD2Unit}
                quantity="length"
              />
              <CalculatorNumberUnitRow
                id="calc-l2-par"
                label={'Longueur $L_2$'}
                value={state.parL2}
                onChangeValue={setters.setParL2}
                unitValue={state.parL2Unit}
                onChangeUnit={setters.setParL2Unit}
                quantity="length"
              />
              <CalculatorNumberUnitRow
                id="calc-eps2-par"
                label={'Rugosité $\\varepsilon_2$'}
                value={state.parEps2}
                onChangeValue={setters.setParEps2}
                unitValue={state.parEps2Unit}
                onChangeUnit={setters.setParEps2Unit}
                quantity="roughness"
              />
              <CalculatorNumberRow
                id="calc-k2-par"
                label={'Singularités $\\sum K_2$'}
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
            label={'Pression atmosphérique ($p_{\\text{atm}}$)'}
            value={state.pAtm}
            onChangeValue={setters.setPAtm}
            unitValue={state.pAtmUnit}
            onChangeUnit={setters.setPAtmUnit}
            quantity="pressure"
          />
          <CalculatorNumberUnitRow
            id="calc-prel-n"
            label={'Pression relative réservoir ($p_{\\text{rel}}$)'}
            value={state.pTankRel}
            onChangeValue={setters.setPTankRel}
            unitValue={state.pTankRelUnit}
            onChangeUnit={setters.setPTankRelUnit}
            quantity="pressure"
          />
          <CalculatorNumberUnitRow
            id="calc-pv-n"
            label={'Pression de vapeur $p_v(T)$'}
            value={state.pVapor}
            onChangeValue={setters.setPVapor}
            unitValue={state.pVaporUnit}
            onChangeUnit={setters.setPVaporUnit}
            quantity="pressure"
          />
          <CalculatorNumberUnitRow
            id="calc-rho-n"
            label={'Masse volumique ($\\rho$)'}
            value={state.density}
            onChangeValue={setters.setDensity}
            unitValue={state.densityUnit}
            onChangeUnit={setters.setDensityUnit}
            quantity="density"
          />
          <CalculatorNumberUnitRow
            id="calc-z-n"
            label={'Cote aspiration ($z_{\\text{asp}}$)'}
            value={state.zSuction}
            onChangeValue={setters.setZSuction}
            unitValue={state.zSuctionUnit}
            onChangeUnit={setters.setZSuctionUnit}
            quantity="length"
          />
          <CalculatorNumberUnitRow
            id="calc-hf-n"
            label={'Pertes aspiration ($h_{f,\\text{asp}}$)'}
            value={state.hfSuction}
            onChangeValue={setters.setHfSuction}
            unitValue={state.hfSuctionUnit}
            onChangeUnit={setters.setHfSuctionUnit}
            quantity="length"
          />
          <CalculatorNumberRow
            id="calc-npshr-n"
            label={'$\\mathrm{NPSH}_r$ constructeur (optionnel)'}
            unitHint="m"
            value={state.npshrVal}
            onChangeValue={setters.setNpshrVal}
            enterKeyHint="done"
          />
        </div>
      )}
    </>
  );
}
