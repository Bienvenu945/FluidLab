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
import type { CompressorMetrics } from '../../src/physics/machines/compressors';
import type { TurbineCommonMetrics } from '../../src/physics/machines/turbines';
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

    // Turbine PDF (fixture métrique issue du contrat Python)
    const turbineMetrics: TurbineCommonMetrics = {
      type: 'francis',
      qM3s: 12.45,
      qMaxM3s: 15.2,
      headNetM: 85,
      conduitLossM: 7,
      grossHeadM: 92,
      usefulHeadM: 78.2,
      speedRpm: 375,
      runawaySpeedRpm: 675,
      hydraulicPowerGrossKw: 11220,
      hydraulicPowerKw: 10360,
      eulerPowerKw: 9540,
      hydraulicLossesKw: 820,
      mechanicalLossesKw: 190,
      totalLossesKw: 1010,
      shaftPowerKw: 9350,
      hydraulicEfficiencyPercent: 92.1,
      mechanicalEfficiencyPercent: 98,
      efficiencyPercent: 90.2,
      installEfficiencyPercent: 83.3,
      torqueNm: 238100,
      nqMetric: 47.3,
      nsKwMetric: 140.4,
      thomaSigmaPlant: 0.089,
      thomaSigmaCritical: 0.065,
      cavitationSafe: true,
      eulerHeadM: 78.2,
      triangle: {
        u1Ms: 28.47,
        c1Ms: 36.2,
        w1Ms: 12.4,
        cu1Ms: 26.8,
        cm1Ms: 9.8,
        alpha1Deg: 20.1,
        u2Ms: 22.21,
        c2Ms: 8.9,
        w2Ms: 23.4,
        cu2Ms: 0.4,
        cm2Ms: 8.89,
        beta2Deg: 22.3,
      },
      efficiencyCurve: [],
      hillGrid: { xValues: [], yValues: [], zGrid: [] },
      warnings: [],
    };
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

    // Compressor PDF (fixture métrique issue du contrat Python)
    const compMetrics: CompressorMetrics = {
      type: 'piston',
      labelFr: 'Compresseur à pistons',
      gas: {
        gas: {
          id: 'air',
          labelFr: 'Air sec standard',
          formula: 'Air',
          molarMassKgMol: 0.02897,
          gamma: 1.4,
        },
        rSpecificJKgK: 287.058,
        cpJKgK: 1004.7,
        cvJKgK: 717.6,
        gamma: 1.4,
        rho1KgM3: 1.188,
      },
      pressureRatioTotal: 6,
      pressureRatioPerStage: 2.449,
      p1Bar: 1,
      p2Bar: 6,
      t1K: 293.15,
      t2IsentropicStageK: 378.6,
      t2ActualStageK: 391.4,
      t2SingleStageIsentropicK: 489.1,
      specificWorkIsentropicJKg: 171500,
      specificWorkSingleStageIsentropicJKg: 196900,
      specificWorkPolytropicJKg: 184200,
      specificWorkActualGasJKg: 192400,
      intercoolingSavingPercent: 12.9,
      volumetricEfficiencyPct: 89.4,
      isentropicEfficiencyPct: 82.8,
      polytropicEfficiencyPct: 86.4,
      suctionFlowM3h: 91.9,
      sweptFlowM3h: 102.8,
      massFlowKgS: 0.0303,
      shaftTorqueNm: 63.1,
      speedRpm: 950,
      machTip: 0.02,
      energyBalance: {
        isentropicPowerKw: 5.2,
        singleStageIsentropicPowerKw: 5.97,
        gasIndicatedPowerKw: 5.83,
        enthalpyRiseKw: 3.12,
        heatRejectedKw: 2.71,
        mechanicalLossesKw: 0.44,
        shaftPowerKw: 6.27,
        energyBalanceResidualKw: 0,
      },
      diagrams: {
        pvCurve: [],
        pvIsentropicRef: [],
        tsIsentropic: [],
        tsReal: [],
      },
      warnings: [],
    };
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
