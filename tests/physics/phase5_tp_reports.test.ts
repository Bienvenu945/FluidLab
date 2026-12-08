import { describe, expect, it } from 'vitest';
import { buildMachineProceduralRigById } from '../../src/components/scientific/three/machine/buildMachineById';
import { PartRegistry } from '../../src/components/scientific/three/machine/PartRegistry';
import {
  buildMachinePartQuizQuestions,
  evaluatePartQuizAnswer,
  getDisassemblySequence,
} from '../../src/data/exercises/machineQuizData';
import {
  buildTpReportFromScenario,
  GUIDED_TP_SCENARIOS,
} from '../../src/data/exercises/tpScenariosData';
import { LIBRARY_ENTRIES } from '../../src/data/formulas/libraryData';
import {
  CENTRIFUGAL_COMPRESSOR_DEFINITION,
  FRANCIS_TURBINE_DEFINITION,
  MACHINE_CATALOG,
} from '../../src/data/machines/catalog';
import {
  buildCompressorTechnicalReport,
  buildTurbineTechnicalReport,
} from '../../src/features/laboratory/tpReportHelpers';
import { NETWORK_PRESETS, solveHardyCrossNetwork } from '../../src/physics/calculations/hardyCross';
import { evaluatePistonCompressor } from '../../src/physics/machines/compressors';
import { evaluateFrancisTurbine } from '../../src/physics/machines/turbines';
import {
  buildBomCsvContent,
  buildMachineBomRows,
  sanitizeBomXlsxText,
} from '../../src/services/export/bomExport';
import {
  buildNetworkPdfDocument,
  buildReportPdfDocument,
  toPdfSafeText,
} from '../../src/services/export/pdfReport';
import { DEFAULT_SETTINGS, FluidLabSettings } from '../../src/services/storage/localStore';

// Valid minimal 1x1 PNG data URL for offline jsPDF image embedding tests in Node
const TINY_PNG_DATA_URL =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';

const SETTINGS_WITH_BRANDING: FluidLabSettings = {
  ...DEFAULT_SETTINGS,
  userName: 'Claire Moreau',
  userRole: 'Enseignant',
  pdfBranding: {
    organizationName: 'Laboratoire d’Hydraulique Appliquée',
    subtitle: 'Département Génie des Procédés & Turbomachines',
    logoDataUrl: TINY_PNG_DATA_URL,
    logoPosition: 'left',
  },
};

function decodePdfBytes(doc: ReturnType<typeof buildReportPdfDocument>): string {
  const buf = doc.output('arraybuffer');
  return Buffer.from(buf).toString('latin1');
}

describe('Phase 5 — Pédagogie, TP guidés, Démontage 3D, Nomenclature & Rapports PDF Courier', () => {
  it('Catalogue complet (10 machines) : BOM alignée sur les repères 1..H et géométrie PartRegistry valide', () => {
    expect(MACHINE_CATALOG.length).toBe(10);

    for (const def of MACHINE_CATALOG) {
      const bom = buildMachineBomRows(def);
      expect(bom.length).toBe(def.parts.length);

      // Verify hotspot numbering 1..H matches top BOM rows
      def.hotspots.forEach((hs, idx) => {
        const match = bom.find((r) => r.partId === hs.partId);
        expect(match).toBeDefined();
        expect(match!.index).toBe(idx + 1);
      });

      // Verify every row carries meshName, role & material
      for (const row of bom) {
        expect(row.meshName.startsWith('PART_')).toBe(true);
        expect(row.role.length).toBeGreaterThan(3);
        expect(row.material.length).toBeGreaterThan(2);
      }

      // Verify 3D procedural builder & PartRegistry match cleanly
      const rig = buildMachineProceduralRigById(def.id, false, false);
      const registry = new PartRegistry();
      registry.registerFromRoot(rig.root, def.parts);
      for (const part of def.parts) {
        expect(registry.get(part.id)).toBeDefined();
      }
    }
  });

  it('Exports BOM CSV & XLSX : neutralisation de l’injection de formules et encodage UTF-8 BOM', () => {
    const bom = buildMachineBomRows(CENTRIFUGAL_COMPRESSOR_DEFINITION);
    const tampered = [
      ...bom,
      {
        index: 99,
        partId: 'evil_part',
        meshName: 'PART_evil',
        labelFr: '=CMD|" /C calc"!A0',
        group: 'Auxiliaires',
        role: '+SUM(1,2)',
        material: '@Acier',
        physicsLinks: [],
      },
    ];

    const csv = buildBomCsvContent('Compresseur =Test', tampered);
    expect(csv.startsWith('\uFEFF')).toBe(true);
    expect(csv).toContain('Identifiant noeud 3D');
    expect(csv).toContain("\"'=CMD|");
    expect(csv).toContain("\"'+SUM(1,2)\"");
    expect(csv).toContain("\"'@Acier\"");

    expect(sanitizeBomXlsxText('=HYPERLINK("http://x")')).toBe('\'=HYPERLINK("http://x")');
    expect(sanitizeBomXlsxText('-1+2')).toBe('\'-1+2');
    expect(sanitizeBomXlsxText('Acier forgé 42CrMo4')).toBe('Acier forgé 42CrMo4');
  });

  it('Scénarios de TP guidés (Observer -> Manipuler -> Mesurer -> Conclure) liés à la bibliothèque & génération de brouillons hors ligne', () => {
    expect(GUIDED_TP_SCENARIOS.length).toBe(4);
    const validLibraryIds = new Set(LIBRARY_ENTRIES.map((e) => e.id));

    for (const sc of GUIDED_TP_SCENARIOS) {
      expect(validLibraryIds.has(sc.libraryEntryId)).toBe(true);
      expect(sc.stages.map((s) => s.id)).toEqual([
        'observer',
        'manipuler',
        'mesurer',
        'conclure',
      ]);
      expect(sc.expectedTakeaway.length).toBeGreaterThan(30);
    }

    const pumpTp = buildTpReportFromScenario('tp_pump_characteristic', SETTINGS_WITH_BRANDING);
    expect(pumpTp.reportKind).toBe('guided_tp');
    expect(pumpTp.pumpSnapshot?.curveRows.length).toBeGreaterThan(5);
    expect(pumpTp.machineSnapshot?.bomRows.length).toBe(21);

    const turbineTp = buildTpReportFromScenario('tp_turbine_euler_thoma', SETTINGS_WITH_BRANDING);
    expect(turbineTp.experimentType).toBe('turbine');
    expect(turbineTp.machineSnapshot?.machineId).toBe(FRANCIS_TURBINE_DEFINITION.id);
    expect(turbineTp.machineSnapshot?.bomRows.length).toBe(10);

    const compTp = buildTpReportFromScenario('tp_compressor_pv_clearance', SETTINGS_WITH_BRANDING);
    expect(compTp.experimentType).toBe('compressor');
    expect(compTp.machineSnapshot?.bomRows.length).toBe(10);
  });

  it('Mode démontage pas à pas & Quiz de reconnaissance 3D sur l’ensemble des machines', () => {
    for (const def of MACHINE_CATALOG) {
      const seq = getDisassemblySequence(def);
      expect(seq.length).toBe(def.parts.length);
      for (let i = 1; i < seq.length; i++) {
        expect(seq[i].explodeOrder).toBeGreaterThanOrEqual(seq[i - 1].explodeOrder);
      }

      const questions = buildMachinePartQuizQuestions(def);
      expect(questions.length).toBeGreaterThan(0);
      for (const q of questions) {
        expect(q.options.length).toBe(4);
        expect(q.options.some((o) => o.partId === q.targetPart.id)).toBe(true);

        const ok = evaluatePartQuizAnswer(q, q.targetPart.id);
        expect(ok.isCorrect).toBe(true);

        const wrongOption = q.options.find((o) => o.partId !== q.targetPart.id)!;
        const ko = evaluatePartQuizAnswer(q, wrongOption.partId);
        expect(ko.isCorrect).toBe(false);
        expect(evaluatePartQuizAnswer(q, null).isCorrect).toBe(false);
      }
    }
  });

  it('Rapports PDF techniques en police Courier : cartouche, captures 3D assemblée/éclatée, courbe et nomenclature BOM', () => {
    const pumpTp = buildTpReportFromScenario('tp_pump_characteristic', SETTINGS_WITH_BRANDING);
    pumpTp.machineSnapshot = {
      ...pumpTp.machineSnapshot!,
      assembledImageDataUrl: TINY_PNG_DATA_URL,
      explodedImageDataUrl: TINY_PNG_DATA_URL,
    };

    const pdfPump = buildReportPdfDocument(pumpTp, SETTINGS_WITH_BRANDING, TINY_PNG_DATA_URL);
    const pumpBytes = decodePdfBytes(pdfPump);
    expect(pumpBytes.startsWith('%PDF-')).toBe(true);
    expect(pumpBytes).toContain('/BaseFont /Courier');
    expect(pumpBytes).toContain('/BaseFont /Courier-Bold');
    expect(pumpBytes).toContain('/Subtype /Image');
    expect(pumpBytes).toContain('FLD-PMP-');
    expect(pumpBytes).toContain('PAGE 1 /');

    // Turbine PDF
    const turbineMetrics = evaluateFrancisTurbine({
      headNetM: 85,
      conduitLossM: 7,
      runnerInletDiameterMm: 1450,
      runnerOutletRatio: 0.78,
      distributorHeightRatio: 0.25,
      guideVaneOpeningPercent: 85,
      speedRpm: 375,
      mechanicalEfficiencyPercent: 98,
      suctionHeightM: 2.5,
      draftTubeAreaRatio: 1.5,
      fluidDensityKgM3: 998.2,
      pAtmKpa: 101.325,
      vaporPressureKpa: 2.34,
    });
    const turbineReport = buildTurbineTechnicalReport(
      'francis',
      turbineMetrics,
      SETTINGS_WITH_BRANDING,
      { assembled: TINY_PNG_DATA_URL, exploded: TINY_PNG_DATA_URL }
    );
    const pdfTurbine = buildReportPdfDocument(turbineReport, SETTINGS_WITH_BRANDING, TINY_PNG_DATA_URL);
    const turbineBytes = decodePdfBytes(pdfTurbine);
    expect(turbineBytes).toContain('/BaseFont /Courier');
    expect(turbineBytes).toContain('FLD-TRB-');

    // Compressor PDF
    const compMetrics = evaluatePistonCompressor({
      gasId: 'air',
      p1Bar: 1.0,
      p2Bar: 6.0,
      t1Celsius: 20,
      polytropicExponentN: 1.32,
      stagesCount: 2,
      intercoolerEffectiveness: 0.9,
      mechanicalEfficiencyPercent: 93,
      boreMm: 110,
      strokeMm: 95,
      cylindersCount: 2,
      clearanceRatio: 0.06,
      speedRpm: 950,
      ringLeakFault: false,
      valveLeakFault: false,
    });
    const compReport = buildCompressorTechnicalReport(
      'piston',
      compMetrics,
      SETTINGS_WITH_BRANDING,
      { assembled: TINY_PNG_DATA_URL, exploded: TINY_PNG_DATA_URL }
    );
    const pdfComp = buildReportPdfDocument(compReport, SETTINGS_WITH_BRANDING, TINY_PNG_DATA_URL);
    const compBytes = decodePdfBytes(pdfComp);
    expect(compBytes).toContain('/BaseFont /Courier');
    expect(compBytes).toContain('FLD-CMP-');

    // Hardy-Cross Network PDF in Courier
    const demoNet = NETWORK_PRESETS[0];
    const solvedNet = solveHardyCrossNetwork(demoNet);
    const pdfNet = buildNetworkPdfDocument(demoNet, solvedNet, SETTINGS_WITH_BRANDING);
    const netBytes = decodePdfBytes(pdfNet);
    expect(netBytes.startsWith('%PDF-')).toBe(true);
    expect(netBytes).toContain('/BaseFont /Courier');
    expect(netBytes).toContain('FLD-NET-');
    expect(netBytes).toContain('PAGE 1 /');

    // Safe Unicode normalization for Courier PDF text
    expect(toPdfSafeText('η_v = 82,6 % · ṁ = 0,25 kg/s · ΔḢ ≥ 0 · γ = 1,4')).toBe(
      'eta_v = 82,6 % . m_dot = 0,25 kg/s . Delta H_dot >= 0 . gamma = 1,4'
    );
  });
});
