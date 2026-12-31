export type FluidLabLocale = 'fr' | 'en';

export interface FluidLabMessages {
  locale: FluidLabLocale;
  navGroups: {
    engineering: string;
    reference: string;
    helpSpace: string;
  };
  dropdownGroups: {
    machines: string;
    calculation: string;
    labReports: string;
    resources: string;
  };
  sections: {
    dashboard: string;
    datasets: string;
    pumps: string;
    turbines: string;
    compressors: string;
    models: string;
    networks: string;
    calculator: string;
    lab: string;
    library: string;
    tp: string;
    history: string;
    exercises: string;
    help: string;
    settings: string;
  };
  sectionHints: {
    pumps: string;
    turbines: string;
    compressors: string;
    models: string;
    calculator: string;
    networks: string;
    datasets: string;
    lab: string;
    tp: string;
    history: string;
    library: string;
    exercises: string;
    help: string;
    settings: string;
  };
  shell: {
    searchButton: string;
    helpButton: string;
    workspaceCta: string;
    activeProject: string;
    offlineReady: string;
    offlineActive: string;
    offlineSubtitle: string;
    offlineBanner: string;
    installOffline: string;
    installIos: string;
    footerSummary: string;
    projectLead: string;
  };
  settings: {
    languageTitle: string;
    languageDescription: string;
    languageLabel: string;
    frenchOption: string;
    englishOption: string;
  };
  models: {
    pageTitle: string;
    pageSubtitle: string;
    dropzoneTitle: string;
    dropzoneHint: string;
    pickFileBtn: string;
    generateSampleBtn: string;
    explodeModeLabel: string;
    recomputeExplodeBtn: string;
    exportJsonBtn: string;
    importJsonBtn: string;
    sendToReportBtn: string;
    emptyCatalog: string;
    partsEditorTitle: string;
  };
}

export const TRANSLATIONS: Record<FluidLabLocale, FluidLabMessages> = {
  fr: {
    locale: 'fr',
    navGroups: {
      engineering: 'Ingénierie & Données',
      reference: 'Référence & Apprentissage',
      helpSpace: 'Aide & Espace',
    },
    dropdownGroups: {
      machines: 'Machines 3D',
      calculation: 'Calculs & Réseaux',
      labReports: 'Labo & Rapports',
      resources: 'Ressources',
    },
    sections: {
      dashboard: 'Accueil',
      datasets: 'Données CSV/XLSX',
      pumps: 'Pompes & Machines',
      turbines: 'Turbines hydrauliques',
      compressors: 'Compresseurs & Gaz',
      models: 'Modèles 3D personnalisés',
      networks: 'Réseaux de conduites',
      calculator: 'Calculs SI',
      lab: 'Laboratoire 3D & Moody',
      library: 'Bibliothèque',
      tp: 'Rapports techniques',
      history: 'Projets & Historique',
      exercises: 'Exercices',
      help: 'Aide & Tutoriel',
      settings: 'Paramètres',
    },
    sectionHints: {
      pumps: 'Courbes H(Q), NPSHa, affinité & couplage 3D',
      turbines: 'Pelton, Francis, Kaplan, Euler & triangles U/c',
      compressors: 'Piston, vis, centrifuge & diagrammes P–V / T–s',
      models: 'Import .glb hors ligne & éclatement auto radial/axial',
      calculator: '12 solveurs SI déterministes, ISO 5167 & Colebrook',
      networks: 'Équilibrage Hardy–Cross multi-mailles Darcy–Weisbach',
      datasets: 'Import mesures CSV/XLSX, unités & contrôle qualité',
      lab: 'Expériences virtuelles 1D, Venturi, Hydrostatique & Moody',
      tp: 'Rapports scientifiques structurés & export PDF Courier',
      history: 'Projets locaux, instantanés et exports JSON complets',
      library: 'Formulaire commenté, normes ISO & sources vérifiées',
      exercises: 'Problèmes corrigés & scénarios de TP guidés',
      help: 'Prise en main rapide et méthodologie FLUIDLAB',
      settings: 'Unités SI/Imperial, thème, logo PDF & langue FR/EN',
    },
    shell: {
      searchButton: 'Rechercher',
      helpButton: 'Aide',
      workspaceCta: 'Calculs SI',
      activeProject: 'Projet actif',
      offlineReady: 'Calculs hors connexion prêts',
      offlineActive: 'Mode hors ligne actif',
      offlineSubtitle: 'Calculs, machines 3D, courbes et PDF disponibles sans réseau.',
      offlineBanner: 'Hors ligne — Calculateurs et données locales opérationnels',
      installOffline: 'Installer hors ligne',
      installIos: 'Installer sur iOS',
      footerSummary: 'Logiciel scientifique de mécanique des fluides et machines hydrauliques',
      projectLead: 'Équipe de développement : FACTO ENGINEERING',
    },
    settings: {
      languageTitle: 'Langue de l’interface (i18n)',
      languageDescription:
        'Français défini par défaut pour tous les modules scientifiques. Bascule possible vers l’anglais technique.',
      languageLabel: 'Langue active',
      frenchOption: 'Français (par défaut)',
      englishOption: 'English (Technical)',
    },
    models: {
      pageTitle: 'Modèles 3D utilisateur (.glb) & Éclatement automatique',
      pageSubtitle:
        'Importez vos propres assemblages glTF binaire (.glb), stockez-les hors ligne dans IndexedDB et configurez l’éclatement automatique radial ou axial.',
      dropzoneTitle: 'Glisser-déposer un fichier .glb ici',
      dropzoneHint:
        'Formats acceptés : glTF binaire (.glb) — Recommandé ≤ 5 Mo et ≤ 150 000 triangles (plafond 15 Mo / 250 000 triangles).',
      pickFileBtn: 'Choisir un fichier .glb',
      generateSampleBtn: 'Générer une pompe .glb de test',
      explodeModeLabel: 'Direction d’éclatement automatique',
      recomputeExplodeBtn: 'Recalculer vecteurs auto',
      exportJsonBtn: 'Exporter config JSON',
      importJsonBtn: 'Importer config JSON',
      sendToReportBtn: 'Rapport PDF & BOM',
      emptyCatalog: 'Aucun modèle .glb utilisateur importé pour l’instant.',
      partsEditorTitle: 'Éditeur de pièces, rôles et vecteurs d’éclatement',
    },
  },
  en: {
    locale: 'en',
    navGroups: {
      engineering: 'Engineering & Data',
      reference: 'Reference & Learning',
      helpSpace: 'Help & Workspace',
    },
    dropdownGroups: {
      machines: '3D Machines',
      calculation: 'Solvers & Networks',
      labReports: 'Lab & Reports',
      resources: 'Resources',
    },
    sections: {
      dashboard: 'Welcome',
      datasets: 'CSV / XLSX Datasets',
      pumps: 'Pumps & Machines',
      turbines: 'Hydraulic Turbines',
      compressors: 'Compressors & Gas',
      models: 'Custom 3D Models',
      networks: 'Pipe Networks',
      calculator: 'SI Calculators',
      lab: '3D Lab & Moody',
      library: 'Formula Library',
      tp: 'Technical Reports',
      history: 'Projects & History',
      exercises: 'Exercises & Labs',
      help: 'Help & Tutorial',
      settings: 'Settings',
    },
    sectionHints: {
      pumps: 'H(Q) curves, NPSHa, affinity laws & 3D assembly',
      turbines: 'Pelton, Francis, Kaplan, Euler & velocity triangles',
      compressors: 'Piston, screw, centrifugal & P–V / T–s diagrams',
      models: 'Offline .glb import & radial/axial auto-explode',
      calculator: '12 deterministic SI solvers, ISO 5167 & Colebrook',
      networks: 'Multi-loop Hardy–Cross solver with Darcy–Weisbach',
      datasets: 'CSV/XLSX ingestion, unit parsing & quality checks',
      lab: 'Virtual 1D experiments, Venturi, Hydrostatics & Moody',
      tp: 'Structured engineering reports & Courier PDF exports',
      history: 'Local workspaces, snapshots & full JSON backup',
      library: 'Annotated equations, ISO standards & cited manuals',
      exercises: 'Worked fluid mechanics problems & guided labs',
      help: 'Quickstart walkthrough and solver methodology',
      settings: 'SI/Imperial units, theme, PDF logo & FR/EN switch',
    },
    shell: {
      searchButton: 'Search',
      helpButton: 'Help',
      workspaceCta: 'SI Solvers',
      activeProject: 'Active project',
      offlineReady: 'Offline calculations ready',
      offlineActive: 'Offline mode active',
      offlineSubtitle: 'Calculators, 3D machines, plots and PDF exports work offline.',
      offlineBanner: 'Offline — Calculators and local IndexedDB storage active',
      installOffline: 'Install offline',
      installIos: 'Install on iOS',
      footerSummary: 'Scientific fluid mechanics and turbomachinery engineering workbench',
      projectLead: 'Development team: FACTO ENGINEERING',
    },
    settings: {
      languageTitle: 'Interface language (i18n)',
      languageDescription:
        'French is the default engineering language. Switch cleanly between French and technical English.',
      languageLabel: 'Active language',
      frenchOption: 'Français (default)',
      englishOption: 'English (Technical)',
    },
    models: {
      pageTitle: 'Custom User 3D Models (.glb) & Auto-Explode',
      pageSubtitle:
        'Drop your own binary glTF (.glb) assemblies, persist them offline in IndexedDB, and tune automatic radial or axial exploded vectors.',
      dropzoneTitle: 'Drag and drop a .glb file here',
      dropzoneHint:
        'Binary glTF (.glb) — Recommended ≤ 5 MB and ≤ 150,000 triangles (hard cap 15 MB / 250,000 triangles).',
      pickFileBtn: 'Select .glb file',
      generateSampleBtn: 'Generate sample pump .glb',
      explodeModeLabel: 'Auto-explode direction',
      recomputeExplodeBtn: 'Recompute auto vectors',
      exportJsonBtn: 'Export JSON config',
      importJsonBtn: 'Import JSON config',
      sendToReportBtn: 'PDF Report & BOM',
      emptyCatalog: 'No custom .glb model imported yet.',
      partsEditorTitle: 'Parts, roles & explode vector editor',
    },
  },
};

export function getMessages(locale?: FluidLabLocale): FluidLabMessages {
  return locale === 'en' ? TRANSLATIONS.en : TRANSLATIONS.fr;
}
