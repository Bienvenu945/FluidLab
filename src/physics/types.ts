export type QuantityType =
  | 'length'
  | 'mass'
  | 'time'
  | 'area'
  | 'volume'
  | 'flowRate'
  | 'massFlow'
  | 'velocity'
  | 'acceleration'
  | 'density'
  | 'pressure'
  | 'dynamicViscosity'
  | 'kinematicViscosity'
  | 'roughness'
  | 'dimensionless'
  | 'power'
  | 'rotationalSpeed'
  | 'torque';

export interface UnitDefinition {
  id: string;
  symbol: string;
  label: string;
  quantity: QuantityType;
  toSI: number; // Multiply input value by toSI to get SI value
}

export interface ScientificInputTrace {
  id: string;
  label: string;
  symbol: string;
  value: number;
  unit: string;
  siValue: number;
  siUnit: string;
}

export interface CalculationStep {
  title: string;
  formulaLatex?: string;
  substitution?: string;
  resultText: string;
}

export interface ModelMetadata {
  id: string;
  name: string;
  version: string;
  formulaLatex: string;
  assumptions: string[];
  validityDomain: string;
  numericalMethod?: string;
  references: string[];
}

export interface SecondaryResultItem {
  label: string;
  symbol: string;
  value: number;
  unit: string;
  siValue: number;
  siUnit: string;
  note?: string;
}

export interface CalculationOutput {
  id: string;
  toolId: CalculatorToolId;
  toolTitle: string;
  model: ModelMetadata;
  inputs: ScientificInputTrace[];
  steps: CalculationStep[];
  primaryResult: {
    label: string;
    symbol: string;
    value: number;
    unit: string;
    siValue: number;
    siUnit: string;
    categoryLabel?: string;
  };
  secondaryResults: SecondaryResultItem[];
  interpretation: string;
  warnings: string[];
  timestamp: string;
}

export type CalculatorToolId =
  | 'section'
  | 'flow'
  | 'density'
  | 'hydrostatics'
  | 'reynolds'
  | 'bernoulli'
  | 'head_loss'
  | 'venturi'
  | 'pitot'
  | 'orifice'
  | 'parallel_pipes'
  | 'npsha'
  | 'volumetric_pump'
  | 'stokes_poiseuille'
  | 'compressible';

export interface ValidationIssue {
  field: string;
  message: string;
}

export type EngineResult<T> =
  | { ok: true; data: T }
  | { ok: false; errors: ValidationIssue[] };
