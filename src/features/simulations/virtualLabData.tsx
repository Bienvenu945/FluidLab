import { MathText, stripMathDelimiters } from '../../components/scientific/MathFormula';
import { RangeWithSteppers } from '../../components/ui/RangeWithSteppers';

export type LabExperimentId = 'pipe_flow' | 'bernoulli' | 'venturi' | 'hydrostatics';
export type LabThemeFilter = 'all' | 'conduit_energy' | 'measurement_pressure';

export interface LabExperimentMeta {
  id: LabExperimentId;
  label: string;
  theme: Exclude<LabThemeFilter, 'all'>;
  shortNote: string;
  equationLatex: string;
}

export const EXPERIMENTS: LabExperimentMeta[] = [
  {
    id: 'pipe_flow',
    label: 'Écoulement en conduite',
    theme: 'conduit_energy',
    shortNote: 'Pertes de charge, profils de vitesse et diagramme de Moody.',
    equationLatex: '\\Delta H = \\left(f\\,\\frac{L}{D} + \\sum K\\right)\\frac{v^{2}}{2g}',
  },
  {
    id: 'bernoulli',
    label: 'Théorème de Bernoulli',
    theme: 'conduit_energy',
    shortNote: 'Conversion pression / vitesse / altitude entre deux sections.',
    equationLatex: '\\frac{p_1}{\\rho g} + \\frac{v_1^{2}}{2g} + z_1 = \\frac{p_2}{\\rho g} + \\frac{v_2^{2}}{2g} + z_2 + \\Delta H',
  },
  {
    id: 'venturi',
    label: 'Venturimètre',
    theme: 'measurement_pressure',
    shortNote: 'Mesure de débit par dépression au col convergent (ISO 5167-4).',
    equationLatex: 'Q = C_d\\,A_2\\sqrt{\\frac{2\\,\\Delta p}{\\rho\\,(1 - \\beta^{4})}}, \\quad \\beta = \\frac{D_2}{D_1}',
  },
  {
    id: 'hydrostatics',
    label: 'Hydrostatique',
    theme: 'measurement_pressure',
    shortNote: 'Distribution linéaire de la pression $p(h)$ en fluide au repos.',
    equationLatex: 'p(h) = p_0 + \\rho\\,g\\,h',
  },
];

export const LAB_FAQ_BY_EXP: Record<LabExperimentId, Array<{ q: string; a: string }>> = {
  pipe_flow: [
    {
      q: 'Pourquoi le profil de vitesse change-t-il entre $Re < 2\\,300$ et $Re > 4\\,000$ ?',
      a: 'En régime laminaire, la viscosité domine et impose un profil parabolique (loi de Poiseuille, $v_{\\max} = 2\\bar{v}$). En régime turbulent, le brassage transversal homogénéise le cœur de l’écoulement selon un profil plus aplati (loi en puissance $1/7$).',
    },
    {
      q: 'Comment interpréter la position du point sur le diagramme de Moody ?',
      a: 'À faible Reynolds, $f = 64/Re$ est indépendant de la rugosité relative $\\varepsilon/D$. À fort Reynolds turbulent, la courbe rejoint le régime pleinement rugueux où $f$ ne dépend plus que de $\\varepsilon/D$ (résolu par Colebrook–White).',
    },
    {
      q: 'Que couvre le banc 1D par rapport à une simulation CFD ?',
      a: 'Ce module évalue les grandeurs moyennes débitantes stationnaires sur conduite circulaire. Les écoulements transitoires (coup de bélier) et les tourbillons 3D locaux nécessitent un solveur Navier–Stokes dédié.',
    },
  ],
  bernoulli: [
    {
      q: 'Pourquoi la pression chute-t-elle lorsque le diamètre diminue ?',
      a: 'Par conservation du débit $Q = A\\cdot v$, un rétrécissement accélère le fluide ($v_2 > v_1$). La hauteur cinétique $v^2/(2g)$ augmente donc aux dépens de la hauteur piézométrique $p/(\\rho g)$.',
    },
    {
      q: 'Quel est l’impact du terme de perte de charge $\\Delta H$ ?',
      a: 'Pour un fluide réel visqueux, la charge totale diminue le long de l’écoulement ($H_2 = H_1 - \\Delta H$). Mettre $\\Delta H = 0\\text{ m}$ permet de retrouver le cas idéal du fluide parfait.',
    },
  ],
  venturi: [
    {
      q: 'Comment choisir le rapport des diamètres $\\beta = D_2/D_1$ ?',
      a: 'En pratique ISO 5167-4, $\\beta$ est compris entre $0{,}3$ et $0{,}75$ : un col trop étroit augmente la dépression mesurable $\\Delta p$ mais accroît aussi le risque de cavitation si la pression locale approche $p_v$.',
    },
    {
      q: 'À quoi sert le coefficient de décharge $C_d$ ?',
      a: '$C_d$ (typiquement $0{,}95$ à $0{,}995$ pour un Venturi usiné) corrige l’équation idéale de Bernoulli pour tenir compte du frottement visqueux dans le convergent.',
    },
  ],
  hydrostatics: [
    {
      q: 'La forme du réservoir modifie-t-elle la pression au fond $p(h)$ ?',
      a: 'Non (paradoxe hydrostatique) : pour un fluide homogène incompressible au repos, la pression ne dépend que de la pression en surface $p_0$, de la masse volumique $\\rho$, de $g$ et de la profondeur verticale $h$.',
    },
    {
      q: 'Quelle est la différence entre pression absolue et pression relative ?',
      a: 'La pression relative $\\Delta p = \\rho g h$ mesure uniquement l’excédent dû à la colonne de fluide, tandis que la pression absolue $p = p_0 + \\rho g h$ inclut la pression exercée en surface libre.',
    },
  ],
};

export function SliderControl({
  label,
  value,
  unit,
  min,
  max,
  step,
  onChange,
  fmt,
}: {
  label: string;
  value: number;
  unit: string;
  min: number;
  max: number;
  step: number;
  onChange: (val: number) => void;
  fmt: (v: number) => string;
}) {
  const plainLabel = stripMathDelimiters(label);
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-2 text-xs">
        <span className="font-medium text-slate-700 dark:text-slate-300">
          <MathText text={label} />
        </span>
        <div className="flex items-center gap-1.5 shrink-0">
          <input
            type="number"
            aria-label={plainLabel}
            min={min}
            max={max}
            step={step}
            value={Number.isFinite(value) ? value : min}
            onChange={(e) => {
              const raw = Number(e.target.value);
              if (Number.isFinite(raw)) {
                onChange(Math.max(min, Math.min(max, raw)));
              }
            }}
            title={`Valeur : ${fmt(value)} ${unit !== '-' ? unit : ''}`}
            className="w-20 min-h-[30px] px-1.5 py-0.5 text-right text-xs font-mono tabular-nums font-semibold rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-[#0066CC] dark:text-sky-400"
          />
          {unit !== '-' && (
            <span className="font-mono text-xs text-slate-500 dark:text-slate-400">
              {unit}
            </span>
          )}
        </div>
      </div>
      <RangeWithSteppers
        ariaLabel={plainLabel}
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={onChange}
        accentClassName="accent-[#0066CC]"
      />
    </div>
  );
}

export function ReadoutCell({ label, value }: { label: string; value: string }) {
  return (
    <div className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950">
      <div className="text-xs font-sans text-slate-600 dark:text-slate-300">
        <MathText text={label} />
      </div>
      <div className="mt-0.5 text-sm font-semibold text-slate-900 dark:text-white">{value}</div>
    </div>
  );
}
