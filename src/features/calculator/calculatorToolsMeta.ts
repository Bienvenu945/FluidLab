import { CalculatorToolId } from '../../physics/types';

export interface CalculatorToolMeta {
  id: CalculatorToolId;
  label: string;
  symbol: string;
  formulaLatex: string;
}

export const CALCULATOR_TOOLS: CalculatorToolMeta[] = [
  { id: 'section', label: 'Section circulaire', symbol: 'A', formulaLatex: 'A = \\frac{\\pi D^2}{4}' },
  { id: 'flow', label: 'Débit & Vitesse', symbol: 'Q', formulaLatex: 'Q = A \\cdot v = \\frac{V}{t}' },
  { id: 'density', label: 'Masse volumique', symbol: '\\rho', formulaLatex: '\\rho = \\frac{m}{V}, \\quad d = \\frac{\\rho}{1000}' },
  { id: 'hydrostatics', label: 'Hydrostatique', symbol: 'p', formulaLatex: 'p(h) = p_0 + \\rho g h' },
  { id: 'reynolds', label: 'Reynolds', symbol: 'Re', formulaLatex: 'Re = \\frac{\\rho v D}{\\mu} = \\frac{v D}{\\nu}' },
  { id: 'bernoulli', label: 'Bernoulli', symbol: 'H', formulaLatex: '\\frac{p_1}{\\rho g} + \\frac{v_1^2}{2g} + z_1 = \\frac{p_2}{\\rho g} + \\frac{v_2^2}{2g} + z_2 + \\Delta H' },
  { id: 'head_loss', label: 'Pertes de charge', symbol: '\\Delta H', formulaLatex: '\\Delta H = \\left(f \\frac{L}{D} + \\sum K\\right)\\frac{v^2}{2g}' },
  { id: 'venturi', label: 'Venturimètre', symbol: '\\Delta p', formulaLatex: 'Q = C_d A_2 \\sqrt{\\frac{2\\Delta p}{\\rho\\left(1 - (D_2/D_1)^4\\right)}}' },
  { id: 'pitot', label: 'Tube de Pitot', symbol: 'v_0', formulaLatex: 'v_0 = C_p \\sqrt{\\frac{2\\Delta p}{\\rho}}' },
  { id: 'orifice', label: 'Diaphragme ISO 5167', symbol: '\\beta', formulaLatex: 'Q = C_d \\frac{\\pi d^2}{4} \\sqrt{\\frac{2\\Delta p}{\\rho(1 - \\beta^4)}}, \\; \\beta = \\frac{d}{D}' },
  { id: 'parallel_pipes', label: 'Conduites parallèles', symbol: 'Q_1/Q_2', formulaLatex: 'Q_{\\text{tot}} = Q_1 + Q_2, \\quad \\Delta H_1(Q_1) = \\Delta H_2(Q_2)' },
  { id: 'npsha', label: 'NPSHa / Cavitation', symbol: '\\mathrm{NPSH}', formulaLatex: '\\mathrm{NPSH}_a = \\frac{p_{\\text{atm}} + p_{\\text{rel}} - p_v}{\\rho g} + z_{\\text{asp}} - h_{f,\\text{asp}}' },
  { id: 'volumetric_pump', label: 'Pompe volumétrique', symbol: '\\mathrm{Cyl}\\cdot N', formulaLatex: 'Q = \\eta_v \\cdot \\mathrm{Cyl} \\cdot N, \\quad P_{\\text{élec}} = \\frac{Q \\Delta P}{\\eta_{\\text{global}}}' },
  { id: 'stokes_poiseuille', label: 'Poiseuille & Stokes', symbol: 'F_S', formulaLatex: 'Q = \\frac{\\pi R^4 \\Delta p}{8\\mu L} \\;\\Big|\\; F_S = 6\\pi \\mu R v' },
  { id: 'compressible', label: 'Compressible / Mach', symbol: 'Ma', formulaLatex: 'c = \\sqrt{\\gamma R_s T}, \\quad Ma = \\frac{v}{c}' },
];

export const TOOLS_WITH_FLUID_PRESET: ReadonlySet<CalculatorToolId> = new Set([
  'hydrostatics',
  'reynolds',
  'bernoulli',
  'head_loss',
  'venturi',
  'pitot',
  'orifice',
  'parallel_pipes',
  'npsha',
  'stokes_poiseuille',
]);

export const TOOLS_WITH_ENGINEERING_PRESET: ReadonlySet<CalculatorToolId> = new Set([
  ...TOOLS_WITH_FLUID_PRESET,
  'volumetric_pump',
  'compressible',
]);
