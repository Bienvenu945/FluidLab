import { QuantityType, UnitDefinition, ValidationIssue } from '../types';

export const SI_UNITS: Record<QuantityType, string> = {
  length: 'm',
  mass: 'kg',
  time: 's',
  area: 'm²',
  volume: 'm³',
  flowRate: 'm³/s',
  massFlow: 'kg/s',
  velocity: 'm/s',
  acceleration: 'm/s²',
  density: 'kg/m³',
  pressure: 'Pa',
  dynamicViscosity: 'Pa·s',
  kinematicViscosity: 'm²/s',
  roughness: 'm',
  dimensionless: '-',
  power: 'W',
  rotationalSpeed: 'rad/s',
  torque: 'N·m',
};

export const UNIT_CATALOG: UnitDefinition[] = [
  // Length
  { id: 'm', symbol: 'm', label: 'mètre', quantity: 'length', toSI: 1 },
  { id: 'cm', symbol: 'cm', label: 'centimètre', quantity: 'length', toSI: 1e-2 },
  { id: 'mm', symbol: 'mm', label: 'millimètre', quantity: 'length', toSI: 1e-3 },
  { id: 'km', symbol: 'km', label: 'kilomètre', quantity: 'length', toSI: 1e3 },

  // Roughness
  { id: 'm_r', symbol: 'm', label: 'mètre', quantity: 'roughness', toSI: 1 },
  { id: 'mm_r', symbol: 'mm', label: 'millimètre', quantity: 'roughness', toSI: 1e-3 },
  { id: 'um_r', symbol: 'µm', label: 'micromètre', quantity: 'roughness', toSI: 1e-6 },

  // Mass
  { id: 'kg', symbol: 'kg', label: 'kilogramme', quantity: 'mass', toSI: 1 },
  { id: 'g', symbol: 'g', label: 'gramme', quantity: 'mass', toSI: 1e-3 },
  { id: 't', symbol: 't', label: 'tonne', quantity: 'mass', toSI: 1e3 },

  // Time
  { id: 's', symbol: 's', label: 'seconde', quantity: 'time', toSI: 1 },
  { id: 'min', symbol: 'min', label: 'minute', quantity: 'time', toSI: 60 },
  { id: 'h', symbol: 'h', label: 'heure', quantity: 'time', toSI: 3600 },

  // Area
  { id: 'm2', symbol: 'm²', label: 'mètre carré', quantity: 'area', toSI: 1 },
  { id: 'cm2', symbol: 'cm²', label: 'centimètre carré', quantity: 'area', toSI: 1e-4 },
  { id: 'mm2', symbol: 'mm²', label: 'millimètre carré', quantity: 'area', toSI: 1e-6 },

  // Volume
  { id: 'm3', symbol: 'm³', label: 'mètre cube', quantity: 'volume', toSI: 1 },
  { id: 'L', symbol: 'L', label: 'litre', quantity: 'volume', toSI: 1e-3 },
  { id: 'cm3', symbol: 'cm³', label: 'centimètre cube', quantity: 'volume', toSI: 1e-6 },

  // Flow rate
  { id: 'm3/s', symbol: 'm³/s', label: 'mètre cube par seconde', quantity: 'flowRate', toSI: 1 },
  { id: 'm3/h', symbol: 'm³/h', label: 'mètre cube par heure', quantity: 'flowRate', toSI: 1 / 3600 },
  { id: 'L/s', symbol: 'L/s', label: 'litre par seconde', quantity: 'flowRate', toSI: 1e-3 },
  { id: 'L/min', symbol: 'L/min', label: 'litre par minute', quantity: 'flowRate', toSI: 1e-3 / 60 },

  // Mass flow
  { id: 'kg/s', symbol: 'kg/s', label: 'kilogramme par seconde', quantity: 'massFlow', toSI: 1 },
  { id: 'kg/h', symbol: 'kg/h', label: 'kilogramme par heure', quantity: 'massFlow', toSI: 1 / 3600 },
  { id: 't/h', symbol: 't/h', label: 'tonne par heure', quantity: 'massFlow', toSI: 1000 / 3600 },

  // Velocity
  { id: 'm/s', symbol: 'm/s', label: 'mètre par seconde', quantity: 'velocity', toSI: 1 },
  { id: 'cm/s', symbol: 'cm/s', label: 'centimètre par seconde', quantity: 'velocity', toSI: 1e-2 },
  { id: 'km/h', symbol: 'km/h', label: 'kilomètre par heure', quantity: 'velocity', toSI: 1 / 3.6 },

  // Acceleration
  { id: 'm/s2', symbol: 'm/s²', label: 'mètre par seconde carrée', quantity: 'acceleration', toSI: 1 },

  // Density
  { id: 'kg/m3', symbol: 'kg/m³', label: 'kilogramme par mètre cube', quantity: 'density', toSI: 1 },
  { id: 'g/cm3', symbol: 'g/cm³', label: 'gramme par centimètre cube', quantity: 'density', toSI: 1000 },
  { id: 'kg/L', symbol: 'kg/L', label: 'kilogramme par litre', quantity: 'density', toSI: 1000 },

  // Pressure
  { id: 'Pa', symbol: 'Pa', label: 'pascal', quantity: 'pressure', toSI: 1 },
  { id: 'kPa', symbol: 'kPa', label: 'kilopascal', quantity: 'pressure', toSI: 1e3 },
  { id: 'MPa', symbol: 'MPa', label: 'mégapascal', quantity: 'pressure', toSI: 1e6 },
  { id: 'bar', symbol: 'bar', label: 'bar', quantity: 'pressure', toSI: 1e5 },
  { id: 'mbar', symbol: 'mbar', label: 'millibar', quantity: 'pressure', toSI: 1e2 },
  { id: 'atm', symbol: 'atm', label: 'atmosphère standard', quantity: 'pressure', toSI: 101325 },
  { id: 'mmHg', symbol: 'mmHg', label: 'millimètre de mercure', quantity: 'pressure', toSI: 133.322387415 },
  { id: 'mCE', symbol: 'mCE', label: 'mètre de colonne d’eau (à 4 °C)', quantity: 'pressure', toSI: 9806.65 },

  // Dynamic Viscosity
  { id: 'Pa.s', symbol: 'Pa·s', label: 'pascal-seconde', quantity: 'dynamicViscosity', toSI: 1 },
  { id: 'mPa.s', symbol: 'mPa·s', label: 'millipascal-seconde (cP)', quantity: 'dynamicViscosity', toSI: 1e-3 },

  // Kinematic Viscosity
  { id: 'm2/s', symbol: 'm²/s', label: 'mètre carré par seconde', quantity: 'kinematicViscosity', toSI: 1 },
  { id: 'mm2/s', symbol: 'mm²/s', label: 'millimètre carré par seconde (cSt)', quantity: 'kinematicViscosity', toSI: 1e-6 },

  // Power
  { id: 'W', symbol: 'W', label: 'watt', quantity: 'power', toSI: 1 },
  { id: 'kW', symbol: 'kW', label: 'kilowatt', quantity: 'power', toSI: 1e3 },
  { id: 'MW', symbol: 'MW', label: 'mégawatt', quantity: 'power', toSI: 1e6 },
  { id: 'ch', symbol: 'ch', label: 'cheval-vapeur métrique', quantity: 'power', toSI: 735.49875 },

  // Rotational Speed
  { id: 'rpm', symbol: 'tr/min', label: 'tours par minute', quantity: 'rotationalSpeed', toSI: (2 * Math.PI) / 60 },
  { id: 'rad/s', symbol: 'rad/s', label: 'radian par seconde', quantity: 'rotationalSpeed', toSI: 1 },
  { id: 'Hz', symbol: 'Hz', label: 'tour par seconde (Hz)', quantity: 'rotationalSpeed', toSI: 2 * Math.PI },

  // Torque
  { id: 'N.m', symbol: 'N·m', label: 'newton-mètre', quantity: 'torque', toSI: 1 },

  // Dimensionless
  { id: '-', symbol: '-', label: 'sans dimension', quantity: 'dimensionless', toSI: 1 },
  { id: '%', symbol: '%', label: 'pourcentage', quantity: 'dimensionless', toSI: 0.01 },
];

export function getUnitsForQuantity(quantity: QuantityType): UnitDefinition[] {
  return UNIT_CATALOG.filter((u) => u.quantity === quantity);
}

export function findUnit(unitId: string, quantity?: QuantityType): UnitDefinition | undefined {
  return UNIT_CATALOG.find(
    (u) => u.id === unitId && (quantity === undefined || u.quantity === quantity)
  );
}

export function normalizeUnitToken(rawToken: string): string | null {
  const cleaned = rawToken.trim().replace(/\s+/g, '').replace('·', '.').replace('²', '2').replace('³', '3');
  const map: Record<string, string> = {
    m: 'm',
    cm: 'cm',
    mm: 'mm',
    km: 'km',
    um: 'um_r',
    'µm': 'um_r',
    kg: 'kg',
    g: 'g',
    t: 't',
    s: 's',
    min: 'min',
    h: 'h',
    m2: 'm2',
    cm2: 'cm2',
    mm2: 'mm2',
    m3: 'm3',
    l: 'L',
    L: 'L',
    cm3: 'cm3',
    'm3/s': 'm3/s',
    'm3/h': 'm3/h',
    'l/s': 'L/s',
    'L/s': 'L/s',
    'l/min': 'L/min',
    'L/min': 'L/min',
    'kg/s': 'kg/s',
    'kg/h': 'kg/h',
    't/h': 't/h',
    'm/s': 'm/s',
    'cm/s': 'cm/s',
    'km/h': 'km/h',
    'kg/m3': 'kg/m3',
    'g/cm3': 'g/cm3',
    'kg/l': 'kg/L',
    'kg/L': 'kg/L',
    pa: 'Pa',
    Pa: 'Pa',
    kpa: 'kPa',
    kPa: 'kPa',
    MPa: 'MPa',
    bar: 'bar',
    mbar: 'mbar',
    atm: 'atm',
    mmhg: 'mmHg',
    mmHg: 'mmHg',
    mce: 'mCE',
    mCE: 'mCE',
    'pa.s': 'Pa.s',
    'Pa.s': 'Pa.s',
    'mpa.s': 'mPa.s',
    'mPa.s': 'mPa.s',
    cp: 'mPa.s',
    cP: 'mPa.s',
    'm2/s': 'm2/s',
    'mm2/s': 'mm2/s',
    cst: 'mm2/s',
    cSt: 'mm2/s',
    w: 'W',
    W: 'W',
    kw: 'kW',
    kW: 'kW',
    mw: 'MW',
    MW: 'MW',
    ch: 'ch',
    rpm: 'rpm',
    'tr/min': 'rpm',
    'rad/s': 'rad/s',
    hz: 'Hz',
    Hz: 'Hz',
    '%': '%',
    '-': '-',
  };
  if (cleaned === 'mPa') return null;
  return map[cleaned] ?? map[cleaned.toLowerCase()] ?? null;
}

export function toSI(value: number, unitId: string, quantity: QuantityType): number {
  const unit = findUnit(unitId, quantity);
  if (!unit) {
    throw new Error(`Unité incompatible ou inconnue « ${unitId} » pour la grandeur « ${quantity} ».`);
  }
  const result = value * unit.toSI;
  if (!Number.isFinite(result)) {
    throw new Error(`La conversion en unité SI de ${value} ${unit.symbol} produit une valeur non finie.`);
  }
  return result;
}

export function fromSI(siValue: number, targetUnitId: string, quantity: QuantityType): number {
  const unit = findUnit(targetUnitId, quantity);
  if (!unit) {
    throw new Error(`Unité cible incompatible ou inconnue « ${targetUnitId} » pour « ${quantity} ».`);
  }
  const result = siValue / unit.toSI;
  if (!Number.isFinite(result)) {
    throw new Error(`La conversion vers ${unit.symbol} produit une valeur non finie.`);
  }
  return result;
}

export function formatScientific(
  value: number,
  decimals = 3,
  useFrenchComma = true
): string {
  if (!Number.isFinite(value)) return 'Non défini';
  if (value === 0) return '0';

  const abs = Math.abs(value);
  let formatted: string;

  if (abs >= 1e6 || (abs > 0 && abs < 1e-3)) {
    formatted = value.toExponential(Math.max(1, decimals));
  } else {
    formatted = Number(value.toPrecision(Math.max(2, decimals + 2))).toString();
    if (formatted.includes('.') && !formatted.includes('e')) {
      const [intPart, decPart] = formatted.split('.');
      if (decPart.length > decimals + 1 && abs >= 1) {
        formatted = value.toFixed(decimals);
        formatted = formatted.replace(/\.?0+$/, '');
      } else if (intPart === '0' && decPart.length > decimals + 3) {
        formatted = value.toPrecision(decimals + 1);
      }
    }
  }

  return useFrenchComma ? formatted.replace('.', ',') : formatted;
}

export function validateNumericInput(
  field: string,
  label: string,
  rawValue: number | string,
  options: {
    strictlyPositive?: boolean;
    nonNegative?: boolean;
    min?: number;
    max?: number;
  } = {}
): { value?: number; error?: ValidationIssue } {
  if (
    rawValue === null ||
    rawValue === undefined ||
    (typeof rawValue === 'string' && rawValue.trim() === '')
  ) {
    return {
      error: {
        field,
        message: `Le champ « ${label} » est obligatoire. Veuillez saisir une valeur numérique.`,
      },
    };
  }

  const normalized =
    typeof rawValue === 'string' ? Number(rawValue.trim().replace(',', '.')) : rawValue;

  if (!Number.isFinite(normalized) || Number.isNaN(normalized)) {
    return {
      error: {
        field,
        message: `La valeur saisie pour « ${label} » n'est pas un nombre valide et fini.`,
      },
    };
  }

  if (options.strictlyPositive && normalized <= 0) {
    return {
      error: {
        field,
        message: `« ${label} » doit être strictement supérieur à 0 (valeur saisie : ${normalized}).`,
      },
    };
  }

  if (options.nonNegative && normalized < 0) {
    return {
      error: {
        field,
        message: `« ${label} » ne peut pas être négatif (valeur saisie : ${normalized}).`,
      },
    };
  }

  if (options.min !== undefined && normalized < options.min) {
    return {
      error: {
        field,
        message: `« ${label} » doit être supérieur ou égal à ${options.min}.`,
      },
    };
  }

  if (options.max !== undefined && normalized > options.max) {
    return {
      error: {
        field,
        message: `« ${label} » doit être inférieur ou égal à ${options.max}.`,
      },
    };
  }

  return { value: normalized };
}
