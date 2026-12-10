import { CalculationOutput, QuantityType } from '../physics/types';

export type DataProvenance =
  | 'user_import'
  | 'manual_entry'
  | 'reference_source'
  | 'calculated';

export const PROVENANCE_LABELS: Record<DataProvenance, string> = {
  user_import: 'Import fichier utilisateur',
  manual_entry: 'Saisie manuelle utilisateur',
  reference_source: 'Source documentaire vérifiable',
  calculated: 'Calculé par moteur déterministe',
};

export interface DatasetColumn {
  id: string;
  key: string;
  label: string;
  symbol?: string;
  quantity?: QuantityType;
  unit: string;
  dataType: 'number' | 'text';
}

export interface DatasetQualityIssue {
  rowIndex: number; // 0-based index in rows
  columnKey: string;
  severity: 'error' | 'warning';
  code: 'missing' | 'non_numeric' | 'duplicate' | 'physical_range';
  message: string;
}

export interface DatasetQualityReport {
  totalRows: number;
  validRows: number;
  missingCount: number;
  nonNumericCount: number;
  duplicateRowIndices: number[];
  issues: DatasetQualityIssue[];
}

export interface MeasurementDataset {
  id: string;
  name: string;
  description: string;
  provenance: DataProvenance;
  sourceDetail: string;
  fileName?: string;
  sheetName?: string;
  importedAt: string;
  columns: DatasetColumn[];
  rows: Array<Record<string, number | string | null>>;
  quality: DatasetQualityReport;
}

export interface PumpCurvePoint {
  id: string;
  q: number | null;
  h: number | null;
  pAbs: number | null;
  etaPercent: number | null;
  npshr: number | null;
  provenance: DataProvenance;
  note?: string;
}

export type NetworkCurveMode = 'physical_pipe' | 'quadratic_k' | 'tabulated';

export interface NetworkSystemSpec {
  mode: NetworkCurveMode;
  staticHeadM: number; // H_geo = z2 - z1
  deltaPressureKpa: number; // (p2 - p1)
  pipeDiameterMm: number;
  pipeLengthM: number;
  roughnessMm: number;
  kSingular: number;
  quadCoeffK: number; // H_res = H_geo + k * Q^2 (with Q in m3/h)
  customPoints: Array<{ id: string; q: number; h: number }>;
}

export interface SuctionConditionSpec {
  pAtmKpa: number;
  pTankRelKpa: number;
  zSuctionM: number; // > 0 flooded suction, < 0 suction lift
  hfSuctionM: number;
  vaporPressureKpa: number;
  useDynamicSuctionLoss?: boolean;
  suctionPipeDiameterMm?: number;
  suctionPipeLengthM?: number;
  suctionRoughnessMm?: number;
  suctionKSingular?: number;
}

export interface PumpFaultSpec {
  wearRingWearPercent: number; // 0 = état neuf, 100 = usure sévère des bagues
  airIngressPercent: number; // 0 = amorcée, 100 = désamorçage complet
}

export interface PumpStudyRecord {
  id: string;
  name: string;
  manufacturer: string;
  modelRef: string;
  provenance: DataProvenance;
  sourceNote: string;
  qUnit: 'm3/h' | 'L/s' | 'L/min' | 'm3/s';
  hUnit: 'm';
  pUnit: 'kW' | 'W';
  ratedSpeedRpm: number | null;
  impellerDiameterMm: number | null;
  liveSpeedRpm?: number | null;
  liveImpellerDiameterMm?: number | null;
  faults?: PumpFaultSpec;
  fluidName: string;
  fluidDensityKgM3: number;
  fluidViscosityPaS: number;
  motorEfficiencyPercent?: number | null;
  transmissionEfficiencyPercent?: number | null;
  points: PumpCurvePoint[];
  network: NetworkSystemSpec;
  suction: SuctionConditionSpec;
  updatedAt: string;
}

export type ReferenceClassification =
  | 'textbook'
  | 'standard'
  | 'manufacturer_manual'
  | 'paper'
  | 'institutional';

export interface BibliographicSource {
  id: string;
  title: string;
  authorsOrBody: string;
  editionOrYear: string;
  sectionOrPage: string;
  identifierOrUrl: string;
  classification: ReferenceClassification;
  verificationNote: string;
}

export interface SavedNetworkStudy {
  id: string;
  name: string;
  updatedAt: string;
  spec: import('../physics/calculations/hardyCross').MeshedNetworkSpec;
}

export interface PdfBrandingSettings {
  organizationName: string;
  subtitle: string;
  confidentialVisa?: string;
  logoDataUrl: string | null;
  logoPosition: 'left' | 'right';
}

export interface EngineeringProject {
  id: string;
  name: string;
  author: string;
  affiliation: string;
  description: string;
  createdAt: string;
  updatedAt: string;
  datasets: MeasurementDataset[];
  pumpStudies: PumpStudyRecord[];
  calculations: CalculationOutput[];
  networkStudies?: SavedNetworkStudy[];
}
