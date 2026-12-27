import {
  BibliographicSource,
  DatasetColumn,
  DatasetQualityIssue,
  DatasetQualityReport,
  EngineeringProject,
  MeasurementDataset,
  PdfBrandingSettings,
  PumpCurvePoint,
  PumpStudyRecord,
  SavedNetworkStudy,
} from '../../core/models';
import { CalculationOutput } from '../../physics/types';

export interface ExerciseAttemptRecord {
  id: string;
  exerciseId: string;
  chapterId: string;
  exerciseTitle: string;
  isCorrect: boolean;
  submittedAnswer: string;
  timestamp: string;
}

export interface LabSnapshotRecord {
  id: string;
  experimentId: 'hydrostatics' | 'pipe_flow' | 'bernoulli' | 'venturi';
  experimentTitle: string;
  summary: string;
  parameters: Record<string, string | number>;
  timestamp: string;
}

export interface TpTrialRow {
  id: string;
  parameterLabel: string;
  parameterValue: number;
  measuredValue: number;
  uncertaintyValue: number;
  theoreticalValue: number;
  relativeErrorPercent: number;
}

export interface TpPumpReportSnapshot {
  pumpName: string;
  manufacturer: string;
  modelRef: string;
  provenanceLabel: string;
  fluidName: string;
  fluidDensityKgM3: number;
  ratedSpeedRpm: number | null;
  impellerDiameterMm: number | null;
  qUnit: string;
  operatingPoint: {
    qDisplay: number;
    hM: number;
    etaPercent: number | null;
    pAbsKw: number | null;
    npshrM: number | null;
    npshaM: number | null;
    cavitationMarginM: number | null;
  } | null;
  warnings: string[];
  curveRows: Array<{
    q: number;
    hM: number;
    hNetM: number;
    pAbsKw: number | null;
    etaPercent: number | null;
    npshrM: number | null;
  }>;
}

export interface TpMachineBomRow {
  index: number;
  partId: string;
  meshName: string;
  labelFr: string;
  group: string;
  role: string;
  material: string;
  physicsLinks: string[];
}

export interface TpMachineReportSnapshot {
  machineId: string;
  machineLabelFr: string;
  family: 'pump' | 'turbine' | 'compressor';
  telemetrySummary?: string;
  keyMetrics?: Array<{ label: string; value: string }>;
  assembledImageDataUrl?: string | null;
  explodedImageDataUrl?: string | null;
  bomRows: TpMachineBomRow[];
}

export interface TpReportRecord {
  id: string;
  title: string;
  author: string;
  date: string;
  reportKind?:
    | 'experimental_tp'
    | 'pump_engineering'
    | 'turbine_engineering'
    | 'compressor_engineering'
    | 'guided_tp';
  experimentType: 'hydrostatics' | 'pipe_flow' | 'venturi' | 'pump' | 'turbine' | 'compressor';
  fluidName: string;
  objective: string;
  protocol: string;
  hypotheses: string;
  methodDescription?: string;
  limitsAndWarnings?: string;
  bibliographyRefs?: string[];
  parameterUnit: string;
  measuredLabel: string;
  measuredUnit: string;
  fixedParams: {
    density: number;
    viscosity: number;
    diameterMm: number;
    lengthM: number;
    roughnessMm: number;
    d2Mm: number;
    cd: number;
    p0Kpa: number;
  };
  trials: TpTrialRow[];
  pumpSnapshot?: TpPumpReportSnapshot;
  machineSnapshot?: TpMachineReportSnapshot;
  comments: string;
  updatedAt: string;
}

export interface FluidLabSettings {
  theme: 'system' | 'light' | 'dark';
  locale?: 'fr' | 'en';
  decimals: 2 | 3 | 4;
  useFrenchComma: boolean;
  gravity: 9.81 | 9.80665;
  userName: string;
  userRole: 'Étudiant' | 'Enseignant' | 'Élève ingénieur';
  pdfBranding?: PdfBrandingSettings;
}

export interface FluidLabState {
  schemaVersion?: number;
  projects: EngineeringProject[];
  activeProjectId: string;
  activePumpStudyId: string | null;
  calculations: CalculationOutput[];
  labSnapshots: LabSnapshotRecord[];
  readLibraryIds: string[];
  exerciseAttempts: ExerciseAttemptRecord[];
  tpReports: TpReportRecord[];
  customSources: BibliographicSource[];
  settings: FluidLabSettings;
}

const STORAGE_KEY = 'fluidlab_workspace_v2';
const LEGACY_STORAGE_KEY = 'fluidlab_workspace_v1';

export const DEFAULT_PDF_BRANDING: PdfBrandingSettings = {
  organizationName: '',
  subtitle: '',
  logoDataUrl: null,
  logoPosition: 'left',
};

export const DEFAULT_SETTINGS: FluidLabSettings = {
  theme: 'system',
  locale: 'fr',
  decimals: 3,
  useFrenchComma: true,
  gravity: 9.81,
  userName: '',
  userRole: 'Étudiant',
  pdfBranding: DEFAULT_PDF_BRANDING,
};

export function createDefaultProject(
  author = '',
  initialCalculations: CalculationOutput[] = []
): EngineeringProject {
  const now = new Date().toISOString();
  return {
    id: `proj_default_${Date.now()}`,
    name: 'Projet principal d’ingénierie',
    author: author || 'Ingénieur / Chercheur FLUIDLAB',
    affiliation: 'Bureau d’études / Laboratoire hydraulique',
    description:
      'Espace de travail regroupant les jeux de mesures CSV/XLSX, études de pompes, réseaux et calculs SI.',
    createdAt: now,
    updatedAt: now,
    datasets: [],
    pumpStudies: [],
    calculations: initialCalculations,
    networkStudies: [],
  };
}

export function createEmptyTpReport(settings: FluidLabSettings): TpReportRecord {
  return {
    id: `tp_${Date.now()}`,
    title: 'Rapport technique — Pertes de charge en conduite circulaire',
    author: settings.userName || 'Ingénieur / Étudiant FLUIDLAB',
    date: new Date().toISOString().slice(0, 10),
    reportKind: 'experimental_tp',
    experimentType: 'pipe_flow',
    fluidName: 'Eau pure (20 °C)',
    objective:
      'Mesurer expérimentalement la perte de charge ΔH en fonction du débit volumique Q et comparer les résultats au modèle de Darcy-Weisbach / Colebrook-White.',
    protocol:
      '1. Purger la conduite d’essai (D = 25 mm, L = 2 m).\n2. Régler progressivement la vanne pour obtenir des paliers de débit Q.\n3. Relever ΔH et estimer l’incertitude instrumentale.',
    hypotheses:
      'Fluide newtonien incompressible (ρ = 998,2 kg/m³, μ = 1,002 mPa·s), conduite horizontale en charge, écoulement stationnaire 1D.',
    methodDescription:
      'Équation de Darcy-Weisbach avec facteur de frottement f résolu par Poiseuille (Re < 2 300) ou itération de Colebrook-White (Re > 4 000).',
    limitsAndWarnings:
      'Les pertes singulières de raccordement non renseignées et les variations de viscosité liées à la température peuvent expliquer un écart systématique.',
    bibliographyRefs: [
      'Colebrook, C. F. (1939) — Turbulent flow in pipes, J. Inst. Civ. Eng.',
      'Çengel, Y. A. & Cimbala, J. M. — Mécanique des fluides, Chap. 8.',
    ],
    parameterUnit: 'L/s',
    measuredLabel: 'Perte de charge ΔH',
    measuredUnit: 'm',
    fixedParams: {
      density: 998.2,
      viscosity: 0.001002,
      diameterMm: 25,
      lengthM: 2,
      roughnessMm: 0.045,
      d2Mm: 15,
      cd: 0.98,
      p0Kpa: 101.325,
    },
    trials: [],
    comments: '',
    updatedAt: new Date().toISOString(),
  };
}

const initialProject = createDefaultProject();

export const INITIAL_EMPTY_STATE: FluidLabState = {
  projects: [initialProject],
  activeProjectId: initialProject.id,
  activePumpStudyId: null,
  calculations: [],
  labSnapshots: [],
  readLibraryIds: [],
  exerciseAttempts: [],
  tpReports: [],
  customSources: [],
  settings: DEFAULT_SETTINGS,
};

function sanitizeLogoDataUrl(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  if (raw.length > 350_000) return null;
  return /^data:image\/(png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=]+$/.test(raw) ? raw : null;
}

function sanitizePdfBranding(raw: unknown): PdfBrandingSettings {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return DEFAULT_PDF_BRANDING;
  }
  const b = raw as Record<string, unknown>;
  return {
    organizationName: typeof b.organizationName === 'string' ? b.organizationName.slice(0, 90) : '',
    subtitle: typeof b.subtitle === 'string' ? b.subtitle.slice(0, 120) : '',
    logoDataUrl: sanitizeLogoDataUrl(b.logoDataUrl),
    logoPosition: b.logoPosition === 'right' ? 'right' : 'left',
  };
}

function sanitizeSettings(raw: unknown): FluidLabSettings {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return DEFAULT_SETTINGS;
  }
  const s = raw as Record<string, unknown>;
  const theme: FluidLabSettings['theme'] =
    s.theme === 'dark' ? 'dark' : s.theme === 'light' ? 'light' : 'system';
  const locale: 'fr' | 'en' = s.locale === 'en' ? 'en' : 'fr';
  const decimals = s.decimals === 2 || s.decimals === 3 || s.decimals === 4 ? s.decimals : 3;
  const useFrenchComma = typeof s.useFrenchComma === 'boolean' ? s.useFrenchComma : true;
  const gravity = s.gravity === 9.80665 ? 9.80665 : 9.81;
  const userName = typeof s.userName === 'string' ? s.userName.slice(0, 80) : '';
  const userRole =
    s.userRole === 'Enseignant' || s.userRole === 'Élève ingénieur' || s.userRole === 'Étudiant'
      ? s.userRole
      : 'Étudiant';
  const pdfBranding = sanitizePdfBranding(s.pdfBranding);

  return { theme, locale, decimals, useFrenchComma, gravity, userName, userRole, pdfBranding };
}

function isValidCalculation(item: unknown): item is CalculationOutput {
  if (!item || typeof item !== 'object' || Array.isArray(item)) return false;
  const c = item as Record<string, unknown>;
  return (
    typeof c.id === 'string' &&
    typeof c.toolId === 'string' &&
    typeof c.toolTitle === 'string' &&
    typeof c.timestamp === 'string' &&
    Boolean(c.primaryResult && typeof c.primaryResult === 'object') &&
    Boolean(c.model && typeof c.model === 'object') &&
    Array.isArray(c.inputs) &&
    Array.isArray(c.steps)
  );
}

function isValidSnapshot(item: unknown): item is LabSnapshotRecord {
  if (!item || typeof item !== 'object' || Array.isArray(item)) return false;
  const s = item as Record<string, unknown>;
  return (
    typeof s.id === 'string' &&
    typeof s.experimentId === 'string' &&
    typeof s.experimentTitle === 'string' &&
    typeof s.summary === 'string' &&
    typeof s.timestamp === 'string'
  );
}

function isValidAttempt(item: unknown): item is ExerciseAttemptRecord {
  if (!item || typeof item !== 'object' || Array.isArray(item)) return false;
  const a = item as Record<string, unknown>;
  return (
    typeof a.id === 'string' &&
    typeof a.exerciseId === 'string' &&
    typeof a.exerciseTitle === 'string' &&
    typeof a.isCorrect === 'boolean' &&
    typeof a.timestamp === 'string'
  );
}

function isValidTpReport(item: unknown): item is TpReportRecord {
  if (!item || typeof item !== 'object' || Array.isArray(item)) return false;
  const r = item as Record<string, unknown>;
  return (
    typeof r.id === 'string' &&
    typeof r.title === 'string' &&
    typeof r.experimentType === 'string' &&
    Boolean(r.fixedParams && typeof r.fixedParams === 'object') &&
    Array.isArray(r.trials)
  );
}

function isValidDataset(item: unknown): item is MeasurementDataset {
  if (!item || typeof item !== 'object' || Array.isArray(item)) return false;
  const d = item as Record<string, unknown>;
  return (
    typeof d.id === 'string' &&
    typeof d.name === 'string' &&
    Array.isArray(d.columns) &&
    Array.isArray(d.rows) &&
    Boolean(d.quality && typeof d.quality === 'object')
  );
}

function isValidPumpStudy(item: unknown): item is PumpStudyRecord {
  if (!item || typeof item !== 'object' || Array.isArray(item)) return false;
  const p = item as Record<string, unknown>;
  return (
    typeof p.id === 'string' &&
    typeof p.name === 'string' &&
    Array.isArray(p.points) &&
    Boolean(p.network && typeof p.network === 'object') &&
    Boolean(p.suction && typeof p.suction === 'object')
  );
}

function isValidProject(item: unknown): item is EngineeringProject {
  if (!item || typeof item !== 'object' || Array.isArray(item)) return false;
  const p = item as Record<string, unknown>;
  return (
    typeof p.id === 'string' &&
    typeof p.name === 'string' &&
    Array.isArray(p.datasets) &&
    Array.isArray(p.pumpStudies) &&
    Array.isArray(p.calculations)
  );
}

function isValidNetworkStudy(item: unknown): item is SavedNetworkStudy {
  if (!item || typeof item !== 'object' || Array.isArray(item)) return false;
  const n = item as Record<string, unknown>;
  return (
    typeof n.id === 'string' &&
    typeof n.name === 'string' &&
    Boolean(n.spec && typeof n.spec === 'object')
  );
}

function sanitizeProject(raw: unknown): EngineeringProject | null {
  if (!isValidProject(raw)) return null;
  const rawRecord = raw as unknown as Record<string, unknown>;
  return {
    id: raw.id.slice(0, 80),
    name: raw.name.slice(0, 120),
    author: typeof raw.author === 'string' ? raw.author.slice(0, 100) : '',
    affiliation: typeof raw.affiliation === 'string' ? raw.affiliation.slice(0, 120) : '',
    description: typeof raw.description === 'string' ? raw.description.slice(0, 500) : '',
    createdAt: typeof raw.createdAt === 'string' ? raw.createdAt : new Date().toISOString(),
    updatedAt: typeof raw.updatedAt === 'string' ? raw.updatedAt : new Date().toISOString(),
    datasets: (raw.datasets as unknown[]).filter(isValidDataset).slice(0, 30) as MeasurementDataset[],
    pumpStudies: (raw.pumpStudies as unknown[]).filter(isValidPumpStudy).slice(0, 30) as PumpStudyRecord[],
    calculations: (raw.calculations as unknown[]).filter(isValidCalculation).slice(0, 50),
    networkStudies: Array.isArray(rawRecord.networkStudies)
      ? rawRecord.networkStudies.filter(isValidNetworkStudy).slice(0, 20)
      : [],
  };
}

function isValidBibSource(item: unknown): item is BibliographicSource {
  if (!item || typeof item !== 'object' || Array.isArray(item)) return false;
  const s = item as Record<string, unknown>;
  return typeof s.id === 'string' && typeof s.title === 'string' && typeof s.authorsOrBody === 'string';
}

export function getActiveProject(state: FluidLabState): EngineeringProject {
  return state.projects.find((p) => p.id === state.activeProjectId) || state.projects[0];
}

export function updateActiveProjectInState(
  state: FluidLabState,
  updater: (proj: EngineeringProject) => EngineeringProject
): FluidLabState {
  const active = getActiveProject(state);
  const updated = {
    ...updater(active),
    updatedAt: new Date().toISOString(),
  };
  return {
    ...state,
    projects: state.projects.map((p) => (p.id === active.id ? updated : p)),
    calculations: updated.calculations,
  };
}

export function exportProjectToJson(project: EngineeringProject): string {
  return JSON.stringify(
    {
      schemaVersion: 'fluidlab_project_v1',
      exportedAt: new Date().toISOString(),
      project,
    },
    null,
    2
  );
}

export function parseImportedProjectJson(rawText: string): EngineeringProject | null {
  try {
    if (rawText.length > 4_000_000) return null;
    const parsed = JSON.parse(rawText, (key, value) =>
      key === '__proto__' || key === 'constructor' || key === 'prototype' ? undefined : value
    ) as Record<string, unknown>;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return null;
    const candidate = parsed.schemaVersion === 'fluidlab_project_v1' ? parsed.project : parsed;
    const clean = sanitizeProject(candidate);
    if (!clean) return null;
    return {
      ...clean,
      id: `proj_imp_${Date.now()}`,
      updatedAt: new Date().toISOString(),
    };
  } catch {
    return null;
  }
}

export function sanitizeAndHydrateState(raw: unknown): FluidLabState | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return null;
  }
  const parsed = raw as Record<string, unknown>;
  const settings = sanitizeSettings(parsed.settings);
  const rawProjects = Array.isArray(parsed.projects)
    ? parsed.projects.map(sanitizeProject).filter((p): p is EngineeringProject => Boolean(p))
    : [];
  const projects = rawProjects.length > 0 ? rawProjects : [createDefaultProject(settings.userName)];
  const activeProjectId =
    typeof parsed.activeProjectId === 'string' && projects.some((p) => p.id === parsed.activeProjectId)
      ? parsed.activeProjectId
      : projects[0].id;
  const activeProj = projects.find((p) => p.id === activeProjectId) || projects[0];
  const activePumpStudyId =
    typeof parsed.activePumpStudyId === 'string' &&
    activeProj.pumpStudies.some((s) => s.id === parsed.activePumpStudyId)
      ? parsed.activePumpStudyId
      : activeProj.pumpStudies[0]?.id ?? null;

  return {
    schemaVersion: 2,
    projects,
    activeProjectId,
    activePumpStudyId,
    calculations: activeProj.calculations,
    labSnapshots: Array.isArray(parsed.labSnapshots)
      ? parsed.labSnapshots.filter(isValidSnapshot).slice(0, 50)
      : [],
    readLibraryIds: Array.isArray(parsed.readLibraryIds)
      ? parsed.readLibraryIds.filter((id): id is string => typeof id === 'string').slice(0, 100)
      : [],
    exerciseAttempts: Array.isArray(parsed.exerciseAttempts)
      ? parsed.exerciseAttempts.filter(isValidAttempt).slice(0, 100)
      : [],
    tpReports: Array.isArray(parsed.tpReports)
      ? parsed.tpReports.filter(isValidTpReport).slice(0, 30)
      : [],
    customSources: Array.isArray(parsed.customSources)
      ? parsed.customSources.filter(isValidBibSource).slice(0, 50)
      : [],
    settings,
  };
}

export function exportWorkspaceBackupJson(state: FluidLabState): string {
  return JSON.stringify(
    {
      schemaVersion: 'fluidlab_workspace_backup_v2',
      exportedAt: new Date().toISOString(),
      workspace: state,
    },
    null,
    2
  );
}

export function parseWorkspaceBackupJson(rawText: string): FluidLabState | null {
  try {
    if (rawText.length > 8_000_000) return null;
    const parsed = JSON.parse(rawText, (key, value) =>
      key === '__proto__' || key === 'constructor' || key === 'prototype' ? undefined : value
    ) as Record<string, unknown>;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return null;
    const candidate =
      parsed.schemaVersion === 'fluidlab_workspace_backup_v2' ? parsed.workspace : parsed;
    return sanitizeAndHydrateState(candidate);
  } catch {
    return null;
  }
}

export const CORRUPTED_BACKUP_KEY = 'fluidlab_workspace_corrupted_backup';

export interface WorkspaceLoadResult {
  status: 'ok' | 'empty' | 'corrupted';
  state: FluidLabState;
  rawCorrupted?: string;
  reason?: string;
}

function preserveCorruptedPayload(raw: string): void {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(CORRUPTED_BACKUP_KEY, raw);
    }
  } catch {
    // Ignore quota errors while keeping rawCorrupted in memory for download
  }
}

export function loadWorkspaceDetailed(): WorkspaceLoadResult {
  if (typeof window === 'undefined' || !window.localStorage) {
    return { status: 'empty', state: INITIAL_EMPTY_STATE };
  }

  let rawV2: string | null = null;
  try {
    rawV2 = window.localStorage.getItem(STORAGE_KEY);
    if (rawV2 !== null && rawV2.length > 0) {
      if (rawV2.length > 4_500_000) {
        preserveCorruptedPayload(rawV2);
        return {
          status: 'corrupted',
          state: INITIAL_EMPTY_STATE,
          rawCorrupted: rawV2,
          reason:
            'La sauvegarde locale dépasse 4,5 Mo et n’a pas été rechargée afin d’éviter un blocage du navigateur.',
        };
      }
      const parsed = JSON.parse(rawV2) as unknown;
      const hydrated = sanitizeAndHydrateState(parsed);
      if (hydrated) {
        return { status: 'ok', state: hydrated };
      }
      preserveCorruptedPayload(rawV2);
      return {
        status: 'corrupted',
        state: INITIAL_EMPTY_STATE,
        rawCorrupted: rawV2,
        reason: 'Structure de données locale invalide ou incompatible.',
      };
    }

    // Migrate legacy v1 state seamlessly
    const rawV1 = window.localStorage.getItem(LEGACY_STORAGE_KEY);
    if (rawV1 !== null && rawV1.length > 0) {
      if (rawV1.length > 2_000_000) {
        preserveCorruptedPayload(rawV1);
        return {
          status: 'corrupted',
          state: INITIAL_EMPTY_STATE,
          rawCorrupted: rawV1,
          reason: 'Ancienne sauvegarde v1 trop volumineuse (> 2 Mo).',
        };
      }
      const parsed = JSON.parse(rawV1) as Record<string, unknown>;
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        const settings = sanitizeSettings(parsed.settings);
        const calcs = Array.isArray(parsed.calculations)
          ? parsed.calculations.filter(isValidCalculation).slice(0, 50)
          : [];
        const migratedProj = createDefaultProject(settings.userName, calcs);
        return {
          status: 'ok',
          state: {
            projects: [migratedProj],
            activeProjectId: migratedProj.id,
            activePumpStudyId: null,
            calculations: calcs,
            labSnapshots: Array.isArray(parsed.labSnapshots)
              ? parsed.labSnapshots.filter(isValidSnapshot).slice(0, 50)
              : [],
            readLibraryIds: Array.isArray(parsed.readLibraryIds)
              ? parsed.readLibraryIds.filter((id): id is string => typeof id === 'string').slice(0, 100)
              : [],
            exerciseAttempts: Array.isArray(parsed.exerciseAttempts)
              ? parsed.exerciseAttempts.filter(isValidAttempt).slice(0, 100)
              : [],
            tpReports: Array.isArray(parsed.tpReports)
              ? parsed.tpReports.filter(isValidTpReport).slice(0, 30)
              : [],
            customSources: [],
            settings,
          },
        };
      }
      preserveCorruptedPayload(rawV1);
      return {
        status: 'corrupted',
        state: INITIAL_EMPTY_STATE,
        rawCorrupted: rawV1,
        reason: 'Ancienne sauvegarde locale v1 invalide.',
      };
    }

    return { status: 'empty', state: INITIAL_EMPTY_STATE };
  } catch {
    if (rawV2) {
      preserveCorruptedPayload(rawV2);
    } else {
      try {
        const fallbackRaw =
          window.localStorage.getItem(STORAGE_KEY) ||
          window.localStorage.getItem(LEGACY_STORAGE_KEY) ||
          '';
        if (fallbackRaw) {
          preserveCorruptedPayload(fallbackRaw);
          rawV2 = fallbackRaw;
        }
      } catch {
        // Ignore
      }
    }
    return {
      status: 'corrupted',
      state: INITIAL_EMPTY_STATE,
      rawCorrupted: rawV2 ?? undefined,
      reason: 'Le contenu JSON enregistré dans le navigateur est illisible ou tronqué.',
    };
  }
}

export function loadWorkspaceState(): FluidLabState {
  return loadWorkspaceDetailed().state;
}

export function saveWorkspaceState(state: FluidLabState): { ok: boolean; error?: string } {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...state, schemaVersion: 2 }));
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error && err.name === 'QuotaExceededError'
          ? 'Espace localStorage saturé : exportez vos projets en JSON.'
          : 'Impossible d’enregistrer dans localStorage.',
    };
  }
}

export function resetWorkspaceState(): FluidLabState {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
    window.localStorage.removeItem(LEGACY_STORAGE_KEY);
    window.localStorage.removeItem(CORRUPTED_BACKUP_KEY);
  } catch {
    // Ignore
  }
  const freshProj = createDefaultProject();
  return {
    ...INITIAL_EMPTY_STATE,
    projects: [freshProj],
    activeProjectId: freshProj.id,
  };
}

// Re-export core types for convenience
export type {
  DatasetColumn,
  DatasetQualityIssue,
  DatasetQualityReport,
  EngineeringProject,
  MeasurementDataset,
  PumpCurvePoint,
  PumpStudyRecord,
};
