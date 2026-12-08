import writeXlsxFile from 'write-excel-file/browser';
import { MachineDefinition, MachinePartGroup } from '../../physics/types';
import { TpMachineBomRow } from '../storage/localStore';

export const MACHINE_PART_GROUP_LABELS_FR: Record<MachinePartGroup, string> = {
  rotor: 'Rotor / Mobile',
  stator: 'Stator / Distributeur',
  seal: 'Étanchéité',
  bearing: 'Paliers & Roulements',
  casing: 'Corps & Brides',
  fastener: 'Assemblage',
  auxiliary: 'Auxiliaires',
};

/**
 * Construit la nomenclature ordonnée (BOM) d'une machine en alignant strictement
 * les repères 1..H sur `definition.hotspots` puis en listant les pièces complémentaires
 * selon leur `explodeOrder`.
 */
export function buildMachineBomRows(definition: MachineDefinition): TpMachineBomRow[] {
  const hotspotRank = new Map<string, number>();
  definition.hotspots.forEach((h, idx) => {
    if (!hotspotRank.has(h.partId)) {
      hotspotRank.set(h.partId, idx + 1);
    }
  });

  const sortedParts = [...definition.parts].sort((a, b) => {
    const ra = hotspotRank.get(a.id);
    const rb = hotspotRank.get(b.id);
    if (ra !== undefined && rb !== undefined) return ra - rb;
    if (ra !== undefined) return -1;
    if (rb !== undefined) return 1;
    if (a.explodeOrder !== b.explodeOrder) return a.explodeOrder - b.explodeOrder;
    return a.id.localeCompare(b.id);
  });

  return sortedParts.map((part, idx) => ({
    index: hotspotRank.get(part.id) ?? idx + 1,
    partId: part.id,
    meshName: part.meshName || `PART_${part.id}`,
    labelFr: part.labelFr,
    group: MACHINE_PART_GROUP_LABELS_FR[part.group] ?? part.group,
    role: part.role,
    material: part.material || 'Matériau standard industriel',
    physicsLinks: part.physicsLinks ? [...part.physicsLinks] : [],
  }));
}

export function sanitizeBomCsvCell(value: string | number): string {
  const str = String(value);
  const safe = /^[=+\-@\t\r]/.test(str) && typeof value === 'string' ? `'${str}` : str;
  return `"${safe.replace(/"/g, '""')}"`;
}

function sanitizeSafeBomFilename(name: string): string {
  return (
    name
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9_-]/gi, '_')
      .slice(0, 50)
      .toLowerCase() || 'nomenclature_machine'
  );
}

export function buildBomCsvContent(machineLabel: string, bomRows: TpMachineBomRow[]): string {
  const headers = [
    'Repère',
    'Identifiant noeud 3D',
    'Désignation pièce',
    'Sous-ensemble',
    'Rôle fonctionnel',
    'Matériau',
    'Formules associées',
  ];

  const headerLine = headers.map((h) => sanitizeBomCsvCell(h)).join(';');
  const metaLine = [
    sanitizeBomCsvCell('Machine'),
    sanitizeBomCsvCell(machineLabel),
    '',
    '',
    '',
    '',
    '',
  ].join(';');

  const dataLines = bomRows.map((row) =>
    [
      row.index,
      sanitizeBomCsvCell(row.meshName),
      sanitizeBomCsvCell(row.labelFr),
      sanitizeBomCsvCell(row.group),
      sanitizeBomCsvCell(row.role),
      sanitizeBomCsvCell(row.material),
      sanitizeBomCsvCell(row.physicsLinks.join(', ')),
    ].join(';')
  );

  return `\uFEFF${[metaLine, headerLine, ...dataLines].join('\n')}`;
}

export function exportBomToCsv(machineLabel: string, bomRows: TpMachineBomRow[]): string {
  const csvContent = buildBomCsvContent(machineLabel, bomRows);
  const fileName = `nomenclature_${sanitizeSafeBomFilename(machineLabel)}.csv`;
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  link.click();
  URL.revokeObjectURL(url);
  return fileName;
}

export function sanitizeBomXlsxText(value: string): string {
  return /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
}

export async function exportBomToXlsx(
  machineLabel: string,
  bomRows: TpMachineBomRow[]
): Promise<string> {
  const fileName = `nomenclature_${sanitizeSafeBomFilename(machineLabel)}.xlsx`;

  const sheetData = [
    [
      { value: 'Machine :', fontWeight: 'bold' as const },
      { value: sanitizeBomXlsxText(machineLabel), type: String },
    ],
    [
      { value: 'Repère', fontWeight: 'bold' as const },
      { value: 'ID noeud 3D', fontWeight: 'bold' as const },
      { value: 'Désignation pièce', fontWeight: 'bold' as const },
      { value: 'Sous-ensemble', fontWeight: 'bold' as const },
      { value: 'Rôle fonctionnel', fontWeight: 'bold' as const },
      { value: 'Matériau', fontWeight: 'bold' as const },
      { value: 'Formules associées', fontWeight: 'bold' as const },
    ],
    ...bomRows.map((row) => [
      { value: row.index, type: Number },
      { value: sanitizeBomXlsxText(row.meshName), type: String },
      { value: sanitizeBomXlsxText(row.labelFr), type: String },
      { value: sanitizeBomXlsxText(row.group), type: String },
      { value: sanitizeBomXlsxText(row.role), type: String },
      { value: sanitizeBomXlsxText(row.material), type: String },
      { value: sanitizeBomXlsxText(row.physicsLinks.join(', ')), type: String },
    ]),
  ];

  await writeXlsxFile(sheetData, {
    sheet: 'Nomenclature_BOM',
  }).toFile(fileName);

  return fileName;
}
