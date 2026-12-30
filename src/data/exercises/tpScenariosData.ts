import { stripMathDelimiters } from '../../components/scientific/MathFormula';
import type { NavSectionId } from '../../components/layout/AppShell';
import type { LabExperimentId } from '../../features/simulations/VirtualLabView';
import { createReferenceExamplePumpStudy } from '../../features/pumps/pumpPresets';
import { buildMachineBomRows } from '../../services/export/bomExport';
import {
  FluidLabSettings,
  TpReportRecord,
} from '../../services/storage/localStore';
import { findMachineDefinition } from '../machines/catalog';
import {
  buildExampleTpReport,
  buildPumpTechnicalReport,
} from '../../features/laboratory/tpReportHelpers';

export type TpStageId = 'observer' | 'manipuler' | 'mesurer' | 'conclure';

export interface TpGuidedStage {
  id: TpStageId;
  labelFr: string;
  instruction: string;
  checkpointPrompt: string;
}

export interface GuidedTpScenario {
  id: string;
  code: string;
  title: string;
  domain: string;
  durationMin: number;
  summary: string;
  libraryEntryId: string;
  libraryEntryTitle: string;
  targetSection: NavSectionId;
  targetModuleLabel: string;
  labExperimentId?: LabExperimentId;
  machineId?: string;
  stages: TpGuidedStage[];
  expectedTakeaway: string;
}

export const GUIDED_TP_SCENARIOS: GuidedTpScenario[] = [
  {
    id: 'tp_pump_characteristic',
    code: 'TP-01',
    title: 'Courbe caractéristique d’une pompe centrifuge, point de fonctionnement & NPSH',
    domain: 'Machines hydrauliques',
    durationMin: 45,
    summary:
      'Tracer $H(Q)$, $P(Q)$ et $\\eta(Q)$ à vitesse nominale, déterminer l’intersection avec le réseau Darcy–Weisbach et diagnostiquer la marge de cavitation.',
    libraryEntryId: 'lib_pumps_operating_point',
    libraryEntryTitle: 'Pompes rotodynamiques : courbes caractéristiques et point de fonctionnement',
    targetSection: 'pumps',
    targetModuleLabel: 'Ouvrir l’atelier Pompes 3D',
    machineId: 'centrifugal-pump-iso',
    stages: [
      {
        id: 'observer',
        labelFr: '1. Observer',
        instruction:
          'Dans l’atelier Pompes 3D, activez la vue écorchée et repérez la bride d’aspiration, l’œil de la roue, la volute spirale et les bagues d’usure.',
        checkpointPrompt:
          'Identifier comment l’énergie cinétique cédée par l’impulseur se transforme en pression dans la volute.',
      },
      {
        id: 'manipuler',
        labelFr: '2. Manipuler',
        instruction:
          'Chargez « Exemple pompe », faites varier la vitesse de rotation $N$ ($1\\,150 \\to 1\\,750\\text{ tr/min}$) puis augmentez la perte de charge réseau ou l’usure des bagues.',
        checkpointPrompt:
          'Vérifier que $Q \\propto N$, $H \\propto N^2$ et que l’usure des bagues accroît le débit de recirculation interne.',
      },
      {
        id: 'mesurer',
        labelFr: '3. Mesurer',
        instruction:
          'Relevez le point de fonctionnement ($Q_{\\text{op}}$, $H_{\\text{op}}$, $\\eta_{\\text{op}}$, $P_{\\text{abs}}$) et basculez dans l’onglet NPSHa & Cavitation pour contrôler la marge ($\\mathrm{NPSH}_a - \\mathrm{NPSH}_r$).',
        checkpointPrompt:
          'Confirmer que $\\mathrm{NPSH}_a - \\mathrm{NPSH}_r > 0{,}50\\text{ m}$ afin d’éviter la vaporisation à l’entrée de la roue.',
      },
      {
        id: 'conclure',
        labelFr: '4. Conclure',
        instruction:
          'Rédigez la synthèse sur le rendement au point BEP, la sécurité vis-à-vis de la cavitation et générez le rapport PDF complet avec captures 3D et nomenclature.',
        checkpointPrompt:
          'Valider la fiche d’essai et exporter le dossier technique hors ligne.',
      },
    ],
    expectedTakeaway:
      'Le point de fonctionnement résulte de l’équilibre $H_{\\text{pompe}}(Q) = H_{\\text{réseau}}(Q)$ ; le choix du diamètre de roue ou de la vitesse permet de placer ce point au voisinage du BEP tout en maintenant $\\mathrm{NPSH}_a > \\mathrm{NPSH}_r + 0{,}5\\text{ m}$.',
  },
  {
    id: 'tp_colebrook_headloss',
    code: 'TP-02',
    title: 'Écoulement en conduite circulaire & pertes de charge de Colebrook–White',
    domain: 'Hydraulique en charge',
    durationMin: 35,
    summary:
      'Comparer les mesures de pertes de charge linéaires $\\Delta H(Q)$ sur banc 1D aux prédictions de Poiseuille (laminaire) et Darcy–Weisbach / Colebrook–White (turbulent).',
    libraryEntryId: 'lib_darcy',
    libraryEntryTitle: 'Équation de Darcy-Weisbach et corrélation de Colebrook-White',
    targetSection: 'lab',
    targetModuleLabel: 'Ouvrir le Banc virtuel 1D',
    labExperimentId: 'pipe_flow',
    stages: [
      {
        id: 'observer',
        labelFr: '1. Observer',
        instruction:
          'Consultez la fiche scientifique Darcy–Weisbach & Colebrook–White puis observez le banc de conduite circulaire ($D = 25\\text{ mm}$, $L = 2\\text{ m}$).',
        checkpointPrompt:
          'Repérer le rôle du nombre de Reynolds $Re$ et de la rugosité relative $k/D$ sur le facteur de frottement $f$.',
      },
      {
        id: 'manipuler',
        labelFr: '2. Manipuler',
        instruction:
          'Faites varier le débit $Q$ de $0{,}25$ à $1{,}05\\text{ L/s}$ puis modifiez la rugosité de paroi (lisse vs acier corrodé).',
        checkpointPrompt:
          'Observer le passage du régime laminaire / transitoire au régime turbulent rugueux sur les lignes piézométriques.',
      },
      {
        id: 'mesurer',
        labelFr: '3. Mesurer',
        instruction:
          'Enregistrez $5$ paliers $(Q, \\Delta H \\pm u)$ et comparez l’écart relatif entre mesure et modèle SI dans le tableau expérimental.',
        checkpointPrompt:
          'Vérifier que la pente $\\Delta H(Q)$ croît quasi quadratiquement ($\\Delta H \\propto Q^2$) en régime turbulent.',
      },
      {
        id: 'conclure',
        labelFr: '4. Conclure',
        instruction:
          'Analysez l’origine des écarts (pertes singulières, température/viscosité, incertitude manométrique) puis exportez le compte rendu PDF.',
        checkpointPrompt:
          'Justifier physiquement l’écart relatif moyen sur l’ensemble des essais.',
      },
    ],
    expectedTakeaway:
      'En régime turbulent ($Re > 4\\,000$), la perte de charge croît approximativement comme $Q^2$ et dépend fortement de la rugosité relative $\\varepsilon/D$ via l’équation implicite de Colebrook–White.',
  },
  {
    id: 'tp_turbine_euler_thoma',
    code: 'TP-03',
    title: 'Turbines Pelton & Francis : équation d’Euler, chute nette et cavitation de Thoma',
    domain: 'Turbomachines réceptrices',
    durationMin: 40,
    summary:
      'Étudier la conversion d’énergie hydraulique selon Grévesse ($H$, $H_n$, $H_u$), les triangles des vitesses à l’entrée/sortie et l’enfoncement limite au-dessus du bief aval.',
    libraryEntryId: 'lib_turbines_hydrauliques',
    libraryEntryTitle: 'Turbines hydrauliques (Pelton, Francis, Kaplan) & Micro-centrales (Grévesse)',
    targetSection: 'turbines',
    targetModuleLabel: 'Ouvrir le module Turbines 3D',
    machineId: 'francis-turbine-reaction',
    stages: [
      {
        id: 'observer',
        labelFr: '1. Observer',
        instruction:
          'Dans Turbines 3D, inspectez successivement une turbine Pelton (jet libre, augets) et une Francis (bâche spirale, directrices mobiles, aspirateur).',
        checkpointPrompt:
          'Distinguer une turbine à action ($p_{\\text{entrée}} = p_{\\text{sortie}} = p_{\\text{atm}}$) d’une turbine à réaction sous pression.',
      },
      {
        id: 'manipuler',
        labelFr: '2. Manipuler',
        instruction:
          'Sur la Francis, faites varier l’ouverture du vannage distributeur ($40\\,\\% \\to 100\\,\\%$) ainsi que la hauteur d’aspiration $H_s$.',
        checkpointPrompt:
          'Observer l’évolution du triangle des vitesses ($U_1$, $c_1$, $w_1$) et l’apparition d’un risque de cavitation lorsque $\\sigma_{\\text{inst}} < \\sigma_{\\text{Thoma}}$.',
      },
      {
        id: 'mesurer',
        labelFr: '3. Mesurer',
        instruction:
          'Relevez $Q_v$, $P_u$, $\\eta_g$, $n_q / n_s$ et comparez la hauteur utile $H_u = (U_1 c_{u1} - U_2 c_{u2})/g$ à $H_n$.',
        checkpointPrompt:
          'Contrôler le bilan énergétique fermé : $P_{\\text{hyd}} = P_u + \\text{pertes hydrauliques} + \\text{pertes mécaniques}$.',
      },
      {
        id: 'conclure',
        labelFr: '4. Conclure',
        instruction:
          'Justifiez le choix d’une Pelton, Francis ou Kaplan selon la chute nette $H_n$ et la vitesse spécifique $n_s$ puis exportez le rapport machine.',
        checkpointPrompt:
          'Formuler une recommandation de calage altimétrique $H_s$ vis-à-vis du nombre de Thoma $\\sigma$.',
      },
    ],
    expectedTakeaway:
      'Le rendement optimal exige un rapport $U/c_1$ adapté ($\\approx 0{,}46\\text{–}0{,}48$ pour Pelton) et une composante giratoire résiduelle $c_{u2}$ quasi nulle en sortie ; les turbines à réaction imposent une limite d’aspiration donnée par le critère de Thoma $\\sigma$.',
  },
  {
    id: 'tp_compressor_pv_clearance',
    code: 'TP-04',
    title: 'Compresseur à piston : espace mort, cycle P–V et compression étagée refroidie',
    domain: 'Thermodynamique des gaz',
    durationMin: 40,
    summary:
      'Relier le mouvement bielle-manivelle 3D au diagramme $P\\text{–}V$ instantané, quantifier l’effet de l’espace mort $\\varepsilon_0$ sur $\\eta_v$ et l’économie d’énergie par étagement à $r^{1/N}$.',
    libraryEntryId: 'lib_compressors',
    libraryEntryTitle: 'Compresseurs volumétriques & centrifuges (P–V, T–s, espace mort & pompage)',
    targetSection: 'compressors',
    targetModuleLabel: 'Ouvrir le module Compresseurs 3D',
    machineId: 'piston_compressor',
    stages: [
      {
        id: 'observer',
        labelFr: '1. Observer',
        instruction:
          'Observez le compresseur à piston en mode pas-à-pas ou ralenti et synchronisez l’angle vilebrequin $\\theta$ avec le point mobile sur le cycle $P\\text{–}V$.',
        checkpointPrompt:
          'Repérer les $4$ phases : admission, compression polytropique, refoulement et ré-expansion du gaz emprisonné dans l’espace mort.',
      },
      {
        id: 'manipuler',
        labelFr: '2. Manipuler',
        instruction:
          'Augmentez le rapport de pression $p_2/p_1$ (ex. $1 \\to 8\\text{ bar}$) puis passez de $1$ à $2$ étages avec refroidissement intermédiaire.',
        checkpointPrompt:
          'Observer la chute de température $T_2$ et l’économie de travail mécanique apportée par l’étagement refroidi ($r_{\\text{ét}} = r^{1/N}$).',
      },
      {
        id: 'mesurer',
        labelFr: '3. Mesurer',
        instruction:
          'Activez un défaut (fuite de segments ou clapet défaillant) et comparez le rendement volumétrique $\\eta_v$, $\\dot{m}$ et le bilan du 1er principe.',
        checkpointPrompt:
          'Vérifier la fermeture du bilan $\\Delta \\approx 0\\text{ kW}$ : $P_{\\text{arbre}} = \\Delta \\dot{H}_{\\text{gaz}} + \\dot{Q}_{\\text{rejet}} + P_{\\text{méca}}$.',
      },
      {
        id: 'conclure',
        labelFr: '4. Conclure',
        instruction:
          'Expliquez pourquoi un compresseur mono-étagé est limité en taux de compression et archivez le rapport technique PDF avec nomenclature.',
        checkpointPrompt:
          'Synthétiser le rôle combiné de l’espace mort $\\varepsilon_0$ et de l’échangeur intermédiaire.',
      },
    ],
    expectedTakeaway:
      'La détente du gaz résiduel de l’espace mort réduit le rendement volumétrique $\\eta_v = 1 - \\varepsilon_0(r^{1/n} - 1)$ ; l’étagement avec refroidissement isobare intermédiaire à $r^{1/N}$ abaisse à la fois $T_2$ et le travail absorbé.',
  },
];

export function buildTpReportFromScenario(
  scenarioId: string,
  settings: FluidLabSettings
): TpReportRecord {
  const scenario =
    GUIDED_TP_SCENARIOS.find((s) => s.id === scenarioId) ?? GUIDED_TP_SCENARIOS[0];
  const plainSummary = stripMathDelimiters(scenario.summary);
  const plainTakeaway = stripMathDelimiters(scenario.expectedTakeaway);
  const plainProtocol = scenario.stages
    .map((s) => `${s.labelFr} : ${stripMathDelimiters(s.instruction)}`)
    .join('\n');

  if (scenario.id === 'tp_pump_characteristic') {
    const refPump = createReferenceExamplePumpStudy();
    const base = buildPumpTechnicalReport(refPump, settings);
    const pumpDef = findMachineDefinition('centrifugal-pump-iso');
    return {
      ...base,
      id: `rep_tp_${Date.now()}`,
      title: `${scenario.code} — ${scenario.title}`,
      reportKind: 'guided_tp',
      objective: `${plainSummary}\n\nAttendu pédagogique : ${plainTakeaway}`,
      protocol: plainProtocol,
      machineSnapshot: pumpDef
        ? {
            machineId: pumpDef.id,
            machineLabelFr: pumpDef.labelFr,
            family: 'pump',
            telemetrySummary: base.pumpSnapshot?.operatingPoint
              ? `Q_op = ${base.pumpSnapshot.operatingPoint.qDisplay.toFixed(2)} ${base.pumpSnapshot.qUnit} | H_op = ${base.pumpSnapshot.operatingPoint.hM.toFixed(2)} m`
              : undefined,
            bomRows: buildMachineBomRows(pumpDef),
          }
        : undefined,
      comments: plainTakeaway,
    };
  }

  if (scenario.id === 'tp_colebrook_headloss') {
    const ex = buildExampleTpReport(settings);
    return {
      ...ex,
      id: `rep_tp_${Date.now()}`,
      title: `${scenario.code} — ${scenario.title}`,
      reportKind: 'guided_tp',
      objective: `${plainSummary}\n\nAttendu pédagogique : ${plainTakeaway}`,
      protocol: plainProtocol,
      comments: `${ex.comments}\n${plainTakeaway}`,
    };
  }

  const def = scenario.machineId ? findMachineDefinition(scenario.machineId) : undefined;
  const isTurbine = scenario.id === 'tp_turbine_euler_thoma';
  return {
    id: `rep_tp_${Date.now()}`,
    title: `${scenario.code} — ${scenario.title}`,
    author: settings.userName || 'Ingénieur / Étudiant FLUIDLAB',
    date: new Date().toISOString().slice(0, 10),
    reportKind: 'guided_tp',
    experimentType: isTurbine ? 'turbine' : 'compressor',
    fluidName: isTurbine ? 'Eau pure (20 °C)' : 'Air sec (gaz parfait, γ = 1,40)',
    objective: `${scenario.summary}\n\nAttendu pédagogique : ${scenario.expectedTakeaway}`,
    protocol: scenario.stages.map((s) => `${s.labelFr} : ${s.instruction}`).join('\n'),
    hypotheses: isTurbine
      ? 'Écoulement permanent incompressible ; cascade des hauteurs H -> H_n -> H_u selon Grévesse (pp. 146–191) ; équation d’Euler des turbomachines.'
      : 'Gaz parfait à chaleur spécifique moyenne constante (γ = 1,40) ; compression polytropique d’exposant n ; bilan du 1er principe en régime périodique établi.',
    methodDescription: isTurbine
      ? 'Calcul du triangle des vitesses (U, c, w), vitesse spécifique métrique n_q / n_s et vérification du critère de cavitation de Thoma σ.'
      : 'Intégration du cycle P–V réel à espace mort ε₀ et comparaison avec le travail isentropique minimal.',
    limitsAndWarnings:
      'Les captures 3D assemblée et éclatée numérotée peuvent être jointes directement ci-dessous avant l’export PDF final.',
    bibliographyRefs: [scenario.libraryEntryTitle],
    parameterUnit: isTurbine ? 'm³/s' : 'bar',
    measuredLabel: isTurbine ? 'Puissance utile P_u' : 'Puissance arbre P_arbre',
    measuredUnit: 'kW',
    fixedParams: {
      density: isTurbine ? 998.2 : 1.204,
      viscosity: isTurbine ? 0.001002 : 0.0000182,
      diameterMm: 300,
      lengthM: 2,
      roughnessMm: 0.045,
      d2Mm: 220,
      cd: 0.98,
      p0Kpa: 101.325,
    },
    trials: [],
    machineSnapshot: def
      ? {
          machineId: def.id,
          machineLabelFr: def.labelFr,
          family: def.family,
          keyMetrics: isTurbine
            ? [
                { label: 'Chute nette H_n (point de référence)', value: '85,0 m' },
                { label: 'Rendement global η_g', value: '89,4 %' },
                { label: 'Nombre de Thoma critère', value: 'Vérifié sans cavitation' },
              ]
            : [
                { label: 'Rapport de pression r = p₂/p₁', value: '6,00' },
                { label: 'Espace mort ε₀ nominal', value: '6,0 %' },
                { label: 'Rendement volumétrique η_v', value: '82,6 %' },
              ],
          bomRows: buildMachineBomRows(def),
        }
      : undefined,
    comments: scenario.expectedTakeaway,
    updatedAt: new Date().toISOString(),
  };
}
