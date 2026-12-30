import { useMemo, useState } from 'react';
import { Gauge } from 'lucide-react';
import {
  BankiAdmissionMode,
  BankiDrumLengthClass,
  evaluateMicroHydroTurbine,
  MicroHydroType,
} from '../../physics/machines/turbines';
import { FluidLabSettings } from '../../services/storage/localStore';
import { formatScientific } from '../../physics/units/units';
import { MathFormula, MathText } from '../../components/scientific/MathFormula';
import { ValidatedNumberInput } from '../../components/ui/ValidatedNumberInput';

interface MicroHydroPanelProps {
  settings: FluidLabSettings;
}

export function MicroHydroPanel({ settings }: MicroHydroPanelProps) {
  const [microType, setMicroType] = useState<MicroHydroType>('turgo');
  const [headNetM, setHeadNetM] = useState<number>(65);
  const [flowRateM3s, setFlowRateM3s] = useState<number>(0.25);
  const [wheelDiameterMm, setWheelDiameterMm] = useState<number>(450);
  const [speedRpm, setSpeedRpm] = useState<number>(750);
  const [turgoJets, setTurgoJets] = useState<number>(1);
  const [bankiAdmission, setBankiAdmission] = useState<BankiAdmissionMode>('3/3');
  const [bankiDrumClass, setBankiDrumClass] = useState<BankiDrumLengthClass>('moyen');

  const fmt = (val: number, d: number = settings.decimals) =>
    formatScientific(val, d, settings.useFrenchComma);

  const res = useMemo(
    () =>
      evaluateMicroHydroTurbine(
        {
          type: microType,
          headNetM,
          flowRateM3s,
          wheelDiameterMm,
          speedRpm,
          turgoJets,
          bankiAdmission,
          bankiDrumClass,
        },
        settings.gravity
      ),
    [
      microType,
      headNetM,
      flowRateM3s,
      wheelDiameterMm,
      speedRpm,
      turgoJets,
      bankiAdmission,
      bankiDrumClass,
      settings.gravity,
    ]
  );

  return (
    <section
      aria-labelledby="micro-hydro-title"
      className="bg-[var(--surface)] border border-[var(--separator)] rounded-[14px] p-4 sm:p-5 space-y-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3
            id="micro-hydro-title"
            className="text-base font-semibold text-[var(--label)] flex items-center gap-2"
          >
            <Gauge className="w-4 h-4 text-[var(--tint)] shrink-0" />
            <span>Micro-centrales hydro-électriques (Grévesse, pp. 184–189)</span>
          </h3>
          <p className="text-xs text-[var(--label-2)] mt-0.5">
            <MathText text={'De quelques dizaines à $1\\,000\\text{–}2\\,000\\text{ kW}$ : turbine Turgo ($D/d \\ge 4$) et turbine radiale Michell–Banki (Crossflow).'} />
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setMicroType('turgo');
              setHeadNetM(65);
              setFlowRateM3s(0.25);
              setWheelDiameterMm(450);
              setSpeedRpm(750);
            }}
            className={`press px-3 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer ${
              microType === 'turgo'
                ? 'border-[var(--tint)] text-[var(--tint)] bg-[var(--surface-2)]'
                : 'border-[var(--separator)] text-[var(--label-2)]'
            }`}
          >
            Turgo (jet oblique)
          </button>
          <button
            type="button"
            onClick={() => {
              setMicroType('banki');
              setHeadNetM(28);
              setFlowRateM3s(0.8);
              setWheelDiameterMm(400);
              setSpeedRpm(500);
            }}
            className={`press px-3 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer ${
              microType === 'banki'
                ? 'border-[var(--tint)] text-[var(--tint)] bg-[var(--surface-2)]'
                : 'border-[var(--separator)] text-[var(--label-2)]'
            }`}
          >
            Michell–Banki (Crossflow)
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        <div className="lg:col-span-5 group-list">
          <div className="group-row">
            <label htmlFor="mh-head" className="text-[13px] font-medium text-[var(--label)]">
              <MathText text="Chute nette $H_n$ (m)" />
            </label>
            <ValidatedNumberInput
              id="mh-head"
              label="Chute nette"
              unit="m"
              min={1}
              max={400}
              step={1}
              value={headNetM}
              onValidChange={setHeadNetM}
              className="w-24 min-h-[38px] px-2 text-right font-mono rounded-lg border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)]"
            />
          </div>
          <div className="group-row">
            <label htmlFor="mh-flow" className="text-[13px] font-medium text-[var(--label)]">
              <MathText text="Débit $Q_v$ (m³/s)" />
            </label>
            <ValidatedNumberInput
              id="mh-flow"
              label="Débit"
              unit="m³/s"
              min={0.01}
              max={7}
              step={0.05}
              value={flowRateM3s}
              onValidChange={setFlowRateM3s}
              className="w-24 min-h-[38px] px-2 text-right font-mono rounded-lg border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)]"
            />
          </div>
          <div className="group-row">
            <label htmlFor="mh-diam" className="text-[13px] font-medium text-[var(--label)]">
              <MathText text="Diamètre roue $D$ (mm)" />
            </label>
            <ValidatedNumberInput
              id="mh-diam"
              label="Diamètre roue"
              unit="mm"
              min={100}
              max={1500}
              step={20}
              value={wheelDiameterMm}
              onValidChange={setWheelDiameterMm}
              className="w-24 min-h-[38px] px-2 text-right font-mono rounded-lg border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)]"
            />
          </div>
          <div className="group-row">
            <label htmlFor="mh-rpm" className="text-[13px] font-medium text-[var(--label)]">
              <MathText text="Vitesse $n$ (tr/min)" />
            </label>
            <ValidatedNumberInput
              id="mh-rpm"
              label="Vitesse"
              unit="tr/min"
              min={50}
              max={2000}
              step={25}
              value={speedRpm}
              onValidChange={setSpeedRpm}
              className="w-24 min-h-[38px] px-2 text-right font-mono rounded-lg border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)]"
            />
          </div>

          {microType === 'turgo' ? (
            <div className="group-row">
              <label htmlFor="mh-jets" className="text-[13px] font-medium text-[var(--label)]">
                Nombre de jets obliques
              </label>
              <select
                id="mh-jets"
                value={turgoJets}
                onChange={(e) => setTurgoJets(Number(e.target.value))}
                className="min-h-[38px] px-2 text-xs rounded-lg border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)]"
              >
                <option value={1}>1 jet latéral</option>
                <option value={2}>2 jets latéraux</option>
              </select>
            </div>
          ) : (
            <>
              <div className="group-row">
                <label htmlFor="mh-adm" className="text-[13px] font-medium text-[var(--label)]">
                  Distributeur compartimenté
                </label>
                <select
                  id="mh-adm"
                  value={bankiAdmission}
                  onChange={(e) => setBankiAdmission(e.target.value as BankiAdmissionMode)}
                  className="min-h-[38px] px-2 text-xs rounded-lg border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)]"
                >
                  <option value="1/3">1/3 (petit compartiment)</option>
                  <option value="2/3">2/3 (grand compartiment)</option>
                  <option value="3/3">3/3 (pleine admission)</option>
                </select>
              </div>
              <div className="group-row">
                <label htmlFor="mh-drum" className="text-[13px] font-medium text-[var(--label)]">
                  Tambour cylindrique
                </label>
                <select
                  id="mh-drum"
                  value={bankiDrumClass}
                  onChange={(e) => setBankiDrumClass(e.target.value as BankiDrumLengthClass)}
                  className="min-h-[38px] px-2 text-xs rounded-lg border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)]"
                >
                  <option value="court">Court (η ≈ 80 %)</option>
                  <option value="moyen">Moyen (η ≈ 85 %)</option>
                  <option value="long">Long (η ≈ 88 %)</option>
                </select>
              </div>
            </>
          )}
        </div>

        <div className="lg:col-span-7 space-y-3">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <div className="p-3 rounded-xl bg-[var(--surface-2)] border border-[var(--separator)]">
              <div className="text-xs text-[var(--label-2)]">
                <MathText text="Puissance utile $P_u$" />
              </div>
              <div className="text-sm font-mono font-bold text-emerald-700 dark:text-emerald-300 mt-0.5">
                {fmt(res.shaftPowerKw, 1)} kW
              </div>
            </div>
            <div className="p-3 rounded-xl bg-[var(--surface-2)] border border-[var(--separator)]">
              <div className="text-xs text-[var(--label-2)]">
                <MathText text="Rendement $\eta_g$" />
              </div>
              <div className="text-sm font-mono font-bold text-[var(--label)] mt-0.5">
                {fmt(res.efficiencyPercent, 1)} %
              </div>
            </div>
            <div className="p-3 rounded-xl bg-[var(--surface-2)] border border-[var(--separator)]">
              <div className="text-xs text-[var(--label-2)]">
                <MathText text={microType === 'turgo' ? 'Rapport $D/d$ ($\\ge 4$)' : '1re / 2e impulsion'} />
              </div>
              <div className="text-sm font-mono font-bold text-[var(--tint)] mt-0.5">
                {microType === 'turgo'
                  ? fmt(res.wheelToJetRatio ?? 0, 2)
                  : `${fmt(res.firstImpulsePowerKw ?? 0, 0)} / ${fmt(res.secondImpulsePowerKw ?? 0, 0)} kW`}
              </div>
            </div>
            <div className="p-3 rounded-xl bg-[var(--surface-2)] border border-[var(--separator)]">
              <div className="text-xs text-[var(--label-2)]">
                <MathText text={microType === 'turgo' ? 'Gain vitesse vs Pelton' : 'Débit admis $Q_{\\text{eff}}$'} />
              </div>
              <div className="text-sm font-mono font-bold text-[var(--label)] mt-0.5">
                {microType === 'turgo'
                  ? `×${fmt(res.peltonSpeedAdvantageRatio ?? 1, 2)}`
                  : `${fmt(res.qEffectiveM3s, 3)} m³/s`}
              </div>
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-[var(--surface-2)] border border-[var(--separator)] space-y-2 text-xs text-[var(--label)]">
            {microType === 'turgo' ? (
              <p>
                <strong>Turgo (Grévesse pp. 185–186) :</strong>{' '}
                <MathText text="le jet oblique attaque simultanément plusieurs augets. La limite $D/d \ge 4$ (contre $9$ pour une Pelton) permet de diviser le diamètre par deux et de doubler la vitesse de rotation à chute égale." />
              </p>
            ) : (
              <p>
                <strong>Michell–Banki (Grévesse pp. 186–189) :</strong> jet rectangulaire traversant deux fois le tambour cylindrique (double impulsion auto-nettoyante), distributeur compartimenté <strong>1/3 + 2/3</strong> et soupape d’aération anti-dénoyage sur le diffuseur.
              </p>
            )}
            <MathFormula
              latex={
                microType === 'turgo'
                  ? '\\left(\\frac{D}{d_{\\text{jet}}}\\right)_{\\text{Turgo}} \\ge 4, \\quad U_{\\text{opt}} = \\frac{v_3}{2}, \\quad n_s = \\frac{n\\sqrt{P_{\\text{kW}}}}{H_n^{5/4}}'
                  : 'Q \\in [20 ; 7000]\\text{ L/s}, \\quad H_n \\in [1 ; 200]\\text{ m}, \\quad P \\le 1000\\text{ kW}, \\quad \\eta \\in [80 ; 88]\\,\\%'
              }
              block={false}
              align="left"
            />
          </div>

          {res.warnings.length > 0 && (
            <div className="space-y-1.5">
              {res.warnings.map((w, i) => (
                <div
                  key={i}
                  className="p-2.5 rounded-lg border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/35 text-xs text-amber-950 dark:text-amber-200"
                >
                  <MathText text={w} />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
