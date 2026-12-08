import { Dispatch, SetStateAction } from 'react';
import { FluidTemperaturePicker } from '../../components/scientific/FluidTemperaturePicker';
import { MathText } from '../../components/scientific/MathFormula';
import { FLUID_PRESETS } from '../../physics/fluids/fluids';
import {
  coupleViscosityAndDensity,
  CustomFluidSpec,
  FluidSourceMode,
} from '../../physics/fluids/customFluid';

interface VirtualLabFluidPanelProps {
  fluidMode: FluidSourceMode;
  onChangeFluidMode: (mode: FluidSourceMode) => void;
  fluidId: string;
  onChangeFluidId: (id: string) => void;
  onApplyTempFluid: (res: {
    name: string;
    density: number;
    dynamicViscosity: number;
    category: 'liquide' | 'gaz';
  }) => void;
  customFluid: CustomFluidSpec;
  onChangeCustomFluid: Dispatch<SetStateAction<CustomFluidSpec>>;
  customDensityUnit: 'kg/m3' | 'g/cm3';
  onChangeCustomDensityUnit: (u: 'kg/m3' | 'g/cm3') => void;
  customViscUnit: 'mPa.s' | 'Pa.s';
  onChangeCustomViscUnit: (u: 'mPa.s' | 'Pa.s') => void;
  customNuUnit: 'mm2/s' | 'm2/s';
  onChangeCustomNuUnit: (u: 'mm2/s' | 'm2/s') => void;
  fluidValidation: { errors: string[]; warnings: string[] };
}

export function VirtualLabFluidPanel({
  fluidMode,
  onChangeFluidMode,
  fluidId,
  onChangeFluidId,
  onApplyTempFluid,
  customFluid,
  onChangeCustomFluid,
  customDensityUnit,
  onChangeCustomDensityUnit,
  customViscUnit,
  onChangeCustomViscUnit,
  customNuUnit,
  onChangeCustomNuUnit,
  fluidValidation,
}: VirtualLabFluidPanelProps) {
  return (
    <div className="space-y-2.5 pt-2 border-t border-slate-200 dark:border-slate-800">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label htmlFor="lab-fluid" className="text-xs font-medium text-slate-700 dark:text-slate-300">
          Fluide d’essai
        </label>
        <div className="flex gap-1 p-0.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-[11px]">
          <button
            type="button"
            onClick={() => onChangeFluidMode('preset')}
            className={`px-2 py-1 rounded cursor-pointer ${
              fluidMode === 'preset' ? 'bg-white dark:bg-slate-900 font-medium shadow-xs' : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            Catalogue
          </button>
          <button
            type="button"
            onClick={() => onChangeFluidMode('temp')}
            className={`px-2 py-1 rounded cursor-pointer ${
              fluidMode === 'temp' ? 'bg-white dark:bg-slate-900 font-medium shadow-xs text-[#0066CC] dark:text-sky-400' : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            <MathText text={"$f(T)$"} />
          </button>
          <button
            type="button"
            onClick={() => onChangeFluidMode('custom')}
            className={`px-2 py-1 rounded cursor-pointer ${
              fluidMode === 'custom' ? 'bg-white dark:bg-slate-900 font-medium shadow-xs text-[#0066CC] dark:text-sky-400' : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            Personnalisé
          </button>
        </div>
      </div>

      {fluidMode === 'preset' && (
        <select
          id="lab-fluid"
          value={fluidId}
          onChange={(e) => onChangeFluidId(e.target.value)}
          className="w-full min-h-[42px] px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
        >
          {FLUID_PRESETS.map((f) => (
            <option key={f.id} value={f.id}>
              {f.name} (ρ={f.density} kg/m³)
            </option>
          ))}
        </select>
      )}

      {fluidMode === 'temp' && (
        <FluidTemperaturePicker
          compact
          onApplyFluid={(res) =>
            onApplyTempFluid({
              name: res.name,
              density: res.densityKgM3,
              dynamicViscosity: res.dynamicViscosityPaS,
              category: res.name.toLowerCase().includes('air') ? 'gaz' : 'liquide',
            })
          }
        />
      )}

      {fluidMode === 'custom' && (
        <div className="p-3 rounded-xl border border-sky-200 dark:border-sky-800/70 bg-sky-50/40 dark:bg-sky-950/20 space-y-2.5 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <div>
              <label className="block text-[11px] text-slate-600 dark:text-slate-300 mb-0.5">
                Nom / État fluide
              </label>
              <input
                type="text"
                value={customFluid.name}
                onChange={(e) => onChangeCustomFluid((c) => ({ ...c, name: e.target.value }))}
                className="w-full min-h-[36px] px-2 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
              />
            </div>
            <div>
              <label className="block text-[11px] text-slate-600 dark:text-slate-300 mb-0.5">
                Phase &amp; Teinte 3D
              </label>
              <div className="flex items-center gap-1.5">
                <select
                  value={customFluid.category}
                  onChange={(e) =>
                    onChangeCustomFluid((c) => ({
                      ...c,
                      category: e.target.value as 'liquide' | 'gaz',
                      opacity: e.target.value === 'gaz' ? 0.52 : 0.78,
                    }))
                  }
                  className="flex-1 min-h-[36px] px-2 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                >
                  <option value="liquide">Liquide</option>
                  <option value="gaz">Gaz</option>
                </select>
                <input
                  type="color"
                  aria-label="Couleur du fluide 3D"
                  value={customFluid.colorHex}
                  onChange={(e) => onChangeCustomFluid((c) => ({ ...c, colorHex: e.target.value }))}
                  className="w-9 h-9 rounded border border-slate-200 dark:border-slate-700 cursor-pointer"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <div>
              <label className="block text-[11px] text-slate-600 dark:text-slate-300 mb-0.5">
                <MathText text={"Masse volumique $\\rho$"} />
              </label>
              <div className="flex gap-1">
                <input
                  type="number"
                  step="any"
                  value={
                    customDensityUnit === 'g/cm3'
                      ? Number((customFluid.densityKgM3 / 1000).toFixed(4))
                      : Number(customFluid.densityKgM3.toFixed(2))
                  }
                  onChange={(e) => {
                    const raw = Number(e.target.value);
                    if (!Number.isFinite(raw)) return;
                    const rhoSi = customDensityUnit === 'g/cm3' ? raw * 1000 : raw;
                    const coupled = coupleViscosityAndDensity({
                      driver: 'mu',
                      densityKgM3: rhoSi,
                      dynamicViscosityPaS: customFluid.dynamicViscosityPaS,
                      kinematicViscosityM2S: customFluid.kinematicViscosityM2S,
                    });
                    onChangeCustomFluid((c) => ({
                      ...c,
                      densityKgM3: rhoSi,
                      kinematicViscosityM2S: coupled.valid ? coupled.kinematicViscosityM2S : c.kinematicViscosityM2S,
                    }));
                  }}
                  className="w-full min-h-[36px] px-2 font-mono rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                />
                <select
                  value={customDensityUnit}
                  onChange={(e) => onChangeCustomDensityUnit(e.target.value as 'kg/m3' | 'g/cm3')}
                  className="min-h-[36px] px-1.5 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
                >
                  <option value="kg/m3">kg/m³</option>
                  <option value="g/cm3">g/cm³</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-[11px] text-slate-600 dark:text-slate-300 mb-0.5">
                <MathText text={"Température $T$ / Pression $P$"} />
              </label>
              <div className="flex gap-1">
                <input
                  type="number"
                  step="1"
                  title="Température (°C)"
                  value={customFluid.temperatureC}
                  onChange={(e) =>
                    onChangeCustomFluid((c) => ({ ...c, temperatureC: Number(e.target.value) || 0 }))
                  }
                  className="w-1/2 min-h-[36px] px-2 font-mono rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                />
                <input
                  type="number"
                  step="1"
                  title="Pression d'entrée P (kPa)"
                  value={customFluid.pressureKpa}
                  onChange={(e) =>
                    onChangeCustomFluid((c) => ({ ...c, pressureKpa: Math.max(1, Number(e.target.value) || 101.3) }))
                  }
                  className="w-1/2 min-h-[36px] px-2 font-mono rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] text-slate-600 dark:text-slate-300 mb-0.5">
                <MathText text={"Viscosité dynamique $\\mu$"} />
              </label>
              <div className="flex gap-1">
                <input
                  type="number"
                  step="any"
                  value={
                    customViscUnit === 'mPa.s'
                      ? Number((customFluid.dynamicViscosityPaS * 1000).toFixed(4))
                      : Number(customFluid.dynamicViscosityPaS.toPrecision(4))
                  }
                  onChange={(e) => {
                    const raw = Number(e.target.value);
                    if (!Number.isFinite(raw)) return;
                    const muSi = customViscUnit === 'mPa.s' ? raw / 1000 : raw;
                    const coupled = coupleViscosityAndDensity({
                      driver: 'mu',
                      densityKgM3: customFluid.densityKgM3,
                      dynamicViscosityPaS: muSi,
                      kinematicViscosityM2S: customFluid.kinematicViscosityM2S,
                    });
                    onChangeCustomFluid((c) => ({
                      ...c,
                      dynamicViscosityPaS: muSi,
                      kinematicViscosityM2S: coupled.valid ? coupled.kinematicViscosityM2S : c.kinematicViscosityM2S,
                    }));
                  }}
                  className="w-full min-h-[36px] px-2 font-mono rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                />
                <select
                  value={customViscUnit}
                  onChange={(e) => onChangeCustomViscUnit(e.target.value as 'mPa.s' | 'Pa.s')}
                  className="min-h-[36px] px-1.5 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
                >
                  <option value="mPa.s">mPa·s</option>
                  <option value="Pa.s">Pa·s</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-[11px] text-slate-600 dark:text-slate-300 mb-0.5">
                <MathText text={"Viscosité cinématique $\\nu$"} />
              </label>
              <div className="flex gap-1">
                <input
                  type="number"
                  step="any"
                  value={
                    customNuUnit === 'mm2/s'
                      ? Number((customFluid.kinematicViscosityM2S * 1e6).toFixed(4))
                      : Number(customFluid.kinematicViscosityM2S.toPrecision(4))
                  }
                  onChange={(e) => {
                    const raw = Number(e.target.value);
                    if (!Number.isFinite(raw)) return;
                    const nuSi = customNuUnit === 'mm2/s' ? raw * 1e-6 : raw;
                    const coupled = coupleViscosityAndDensity({
                      driver: 'nu',
                      densityKgM3: customFluid.densityKgM3,
                      dynamicViscosityPaS: customFluid.dynamicViscosityPaS,
                      kinematicViscosityM2S: nuSi,
                    });
                    onChangeCustomFluid((c) => ({
                      ...c,
                      kinematicViscosityM2S: nuSi,
                      dynamicViscosityPaS: coupled.valid ? coupled.dynamicViscosityPaS : c.dynamicViscosityPaS,
                    }));
                  }}
                  className="w-full min-h-[36px] px-2 font-mono rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                />
                <select
                  value={customNuUnit}
                  onChange={(e) => onChangeCustomNuUnit(e.target.value as 'mm2/s' | 'm2/s')}
                  className="min-h-[36px] px-1.5 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
                >
                  <option value="mm2/s">mm²/s</option>
                  <option value="m2/s">m²/s</option>
                </select>
              </div>
            </div>
          </div>

          {(fluidValidation.errors.length > 0 || fluidValidation.warnings.length > 0) && (
            <div className="space-y-1 text-[11px]">
              {fluidValidation.errors.map((err) => (
                <div key={err} className="text-rose-600 dark:text-rose-400 font-medium">{err}</div>
              ))}
              {fluidValidation.warnings.map((w) => (
                <div key={w} className="text-amber-600 dark:text-amber-400">{w}</div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
