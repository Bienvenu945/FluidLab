import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  BookOpen,
  Box,
  Calculator,
  Camera,
  CornerDownLeft,
  Database,
  Fan,
  FileSpreadsheet,
  Gauge,
  HelpCircle,
  Moon,
  Network,
  Search,
  Settings,
  Sun,
  Wind,
  X,
} from 'lucide-react';
import { EngineeringProject } from '../../core/models';
import { LIBRARY_ENTRIES } from '../../data/formulas/libraryData';
import { MACHINE_CATALOG } from '../../data/machines/catalog';
import { FLUID_PRESETS } from '../../physics/fluids/fluids';
import { CalculatorToolId, MachineDefinition } from '../../physics/types';
import { normalizeRagText } from '../../services/rag/localRag';
import {
  CustomGlbModelRecord,
  listCustomGlbModels,
  subscribeCustomGlbUpdates,
} from '../../services/storage/customGlbStore';
import { NavSectionId } from './AppShell';
import { LabExperimentId } from '../../features/simulations/VirtualLabView';

interface CommandItem {
  id: string;
  category: string;
  title: string;
  subtitle: string;
  keywords: string;
  icon: React.ComponentType<{ className?: string }>;
  onRun: () => void;
}

interface CommandPaletteProps {
  isOpen: boolean;
  onClose: () => void;
  activeProject: EngineeringProject;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onNavigate: (section: NavSectionId) => void;
  onOpenCalculator: (toolId: CalculatorToolId) => void;
  onOpenLabExperiment: (expId: LabExperimentId) => void;
  onOpenLibraryEntry: (entryId: string) => void;
  onOpenGallery?: () => void;
  onOpenCatalogMachine?: (machine: MachineDefinition) => void;
  onOpenCustomModel?: (modelId: string) => void;
}

const CALCULATOR_ACTIONS: Array<{ id: CalculatorToolId; title: string; subtitle: string; keywords: string }> = [
  { id: 'head_loss', title: 'Pertes de charge (Darcy–Weisbach & Moody)', subtitle: 'Calculateur SI', keywords: 'colebrook friction darcy mood perte charge' },
  { id: 'reynolds', title: 'Nombre de Reynolds & Régime', subtitle: 'Calculateur SI', keywords: 'reynolds laminaire turbulent viscosite' },
  { id: 'bernoulli', title: 'Théorème de Bernoulli', subtitle: 'Calculateur SI', keywords: 'bernoulli charge pression energie' },
  { id: 'parallel_pipes', title: 'Conduites en parallèle', subtitle: 'Calculateur SI', keywords: 'parallele branches debit repartition' },
  { id: 'npsha', title: 'NPSHa & Marge de cavitation', subtitle: 'Calculateur SI', keywords: 'cavitation npsh pompe aspiration vapeur' },
  { id: 'volumetric_pump', title: 'Pompe volumétrique & chaîne de rendement', subtitle: 'Calculateur SI', keywords: 'pompe volumetrique cylindree piston rendement moteur transmission saker' },
  { id: 'stokes_poiseuille', title: 'Poiseuille (§ 17) & Loi de Stokes (§ 20)', subtitle: 'Calculateur SI', keywords: 'poiseuille stokes sedimentation traine laminaire landau lifchitz' },
  { id: 'compressible', title: 'Écoulement compressible, Mach & Saint-Venant', subtitle: 'Calculateur SI', keywords: 'compressible mach vitesse son isentropique saint venant landau' },
  { id: 'venturi', title: 'Tube de Venturi', subtitle: 'Calculateur SI', keywords: 'venturi col debitmetre depression' },
  { id: 'pitot', title: 'Tube de Pitot / Prandtl (ISO 3966)', subtitle: 'Calculateur SI', keywords: 'pitot vitesse dynamique sonde' },
  { id: 'orifice', title: 'Diaphragme ISO 5167-2', subtitle: 'Calculateur SI', keywords: 'diaphragme orifice iso 5167' },
  { id: 'hydrostatics', title: 'Hydrostatique & Pression', subtitle: 'Calculateur SI', keywords: 'hydrostatique profondeur pascal p0' },
  { id: 'flow', title: 'Débit & Vitesse d’écoulement', subtitle: 'Calculateur SI', keywords: 'debit vitesse q v section' },
  { id: 'section', title: 'Section circulaire & Rayon hydraulique', subtitle: 'Calculateur SI', keywords: 'diametre section aire perimetre' },
  { id: 'density', title: 'Masse volumique & Densité', subtitle: 'Calculateur SI', keywords: 'masse volumique densite rho' },
];

export function CommandPalette({
  isOpen,
  onClose,
  activeProject,
  theme,
  onToggleTheme,
  onNavigate,
  onOpenCalculator,
  onOpenLabExperiment,
  onOpenLibraryEntry,
  onOpenGallery,
  onOpenCatalogMachine,
  onOpenCustomModel,
}: CommandPaletteProps) {
  const [query, setQuery] = useState('');
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [customModels, setCustomModels] = useState<CustomGlbModelRecord[]>([]);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    let active = true;
    const load = () => {
      void listCustomGlbModels().then((rows) => {
        if (active) setCustomModels(rows);
      });
    };
    load();
    const unsub = subscribeCustomGlbUpdates(load);
    return () => {
      active = false;
      unsub();
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    setQuery('');
    setSelectedIdx(0);
    const id = window.setTimeout(() => inputRef.current?.focus(), 20);
    return () => window.clearTimeout(id);
  }, [isOpen]);

  const items = useMemo<CommandItem[]>(() => {
    const list: CommandItem[] = [
      {
        id: 'nav_networks',
        category: 'Navigation',
        title: 'Solveur de réseaux maillés (Hardy–Cross)',
        subtitle: 'Module réseaux hydrauliques & pressions nodales',
        keywords: 'hardy cross reseau maille boucle noeuds kirchhoff',
        icon: Network,
        onRun: () => onNavigate('networks'),
      },
      {
        id: 'nav_pumps',
        category: 'Navigation',
        title: 'Pompes & Machines hydrauliques',
        subtitle: 'Courbes H(Q), point de fonctionnement, affinité, série/parallèle',
        keywords: 'pompe courbe hmt rendement npsh affinite',
        icon: Gauge,
        onRun: () => onNavigate('pumps'),
      },
      {
        id: 'nav_turbines',
        category: 'Navigation',
        title: 'Turbines hydrauliques 3D (Pelton, Francis, Kaplan)',
        subtitle: 'Triangles des vitesses, Euler, cavitation Thoma et assistant H/Q/ns',
        keywords: 'turbine pelton francis kaplan euler cavitation thoma triangle vitesses',
        icon: Fan,
        onRun: () => onNavigate('turbines'),
      },
      {
        id: 'nav_compressors',
        category: 'Navigation',
        title: 'Compresseurs 3D (Piston, Vis, Centrifuge)',
        subtitle: 'Cycles P–V / T–s, espace mort, étagement & ligne de pompage (surge)',
        keywords: 'compresseur piston vis centrifuge isentropique polytropique pv ts pompage surge choke',
        icon: Wind,
        onRun: () => onNavigate('compressors'),
      },
      {
        id: 'nav_models',
        category: 'Navigation',
        title: 'Modèles 3D utilisateur (.glb) & Éclatement automatique',
        subtitle: 'Glisser-déposer SolidWorks / Fusion .glb, IndexedDB et éditeur de vecteurs',
        keywords: 'glb gltf solidworks fusion modele 3d custom eclatement automatique import indexeddb',
        icon: Box,
        onRun: () => onNavigate('models'),
      },
      {
        id: 'nav_datasets',
        category: 'Navigation',
        title: 'Données expérimentales (CSV / XLSX)',
        subtitle: 'Import, contrôle qualité et tracé ECharts',
        keywords: 'csv xlsx excel tableau mesures import',
        icon: Database,
        onRun: () => onNavigate('datasets'),
      },
      {
        id: 'nav_tp',
        category: 'Navigation',
        title: 'Rapports techniques & Export PDF',
        subtitle: 'Éditeur hors ligne avec graphiques et logo personnalisé',
        keywords: 'rapport pdf tp export logo',
        icon: FileSpreadsheet,
        onRun: () => onNavigate('tp'),
      },
      {
        id: 'nav_gallery',
        category: 'Navigation',
        title: 'Photothèque Réelle : Fluides, Machines & Écoulements (32 photos)',
        subtitle: 'Comportement des fluides, cavitation, tourbillons & turbomachines',
        keywords: 'photo photos galerie fluides machines reels cavitation tourbillons laminar turbulent',
        icon: Camera,
        onRun: () => (onOpenGallery ? onOpenGallery() : onNavigate('library')),
      },
      {
        id: 'nav_help',
        category: 'Navigation',
        title: 'Aide & Tutoriel FLUIDLAB',
        subtitle: 'Démarrage rapide, méthodes SI, graphiques et FAQ',
        keywords: 'aide tutoriel guide faq demarrage comment',
        icon: HelpCircle,
        onRun: () => onNavigate('help'),
      },
      {
        id: 'act_theme',
        category: 'Actions rapides',
        title: theme === 'dark' ? 'Passer en thème clair laboratoire' : 'Passer en thème sombre contrasté',
        subtitle: 'Apparence de l’espace de travail',
        keywords: 'theme clair sombre dark light',
        icon: theme === 'dark' ? Sun : Moon,
        onRun: onToggleTheme,
      },
      {
        id: 'act_settings',
        category: 'Actions rapides',
        title: 'Paramètres & Logo des rapports PDF',
        subtitle: 'Précision, gravité g, organisation et logo PDF',
        keywords: 'parametres logo pdf organisation gravite',
        icon: Settings,
        onRun: () => onNavigate('settings'),
      },
      ...CALCULATOR_ACTIONS.map((c) => ({
        id: `calc_${c.id}`,
        category: 'Calculateurs SI',
        title: c.title,
        subtitle: c.subtitle,
        keywords: c.keywords,
        icon: Calculator,
        onRun: () => onOpenCalculator(c.id),
      })),
      {
        id: 'lab_pipe',
        category: 'Banc 1D animé',
        title: 'Banc 1D : Écoulement en conduite & Moody',
        subtitle: 'Schéma animé LCT/LP et point sur diagramme de Moody',
        keywords: 'banc conduite lct piezometrique moody',
        icon: Activity,
        onRun: () => onOpenLabExperiment('pipe_flow'),
      },
      {
        id: 'lab_bern',
        category: 'Banc 1D animé',
        title: 'Banc 1D : Théorème de Bernoulli',
        subtitle: 'Convergent/divergent animé et bilan de charge',
        keywords: 'banc bernoulli convergent vitesse',
        icon: Activity,
        onRun: () => onOpenLabExperiment('bernoulli'),
      },
      {
        id: 'lab_vent',
        category: 'Banc 1D animé',
        title: 'Banc 1D : Venturimètre différentiel',
        subtitle: 'Manomètre en U animé et alerte cavitation',
        keywords: 'banc venturi manometre depression',
        icon: Activity,
        onRun: () => onOpenLabExperiment('venturi'),
      },
      {
        id: 'lab_hydro',
        category: 'Banc 1D animé',
        title: 'Banc 1D : Hydrostatique & Cuve graduée',
        subtitle: 'Répartition linéaire de pression sur paroi',
        keywords: 'banc hydrostatique cuve pression',
        icon: Activity,
        onRun: () => onOpenLabExperiment('hydrostatics'),
      },
      ...activeProject.pumpStudies.map((p) => ({
        id: `proj_pump_${p.id}`,
        category: `Projet : ${activeProject.name}`,
        title: p.name,
        subtitle: `Étude pompe · ${p.fluidName}`,
        keywords: `${p.name} ${p.manufacturer} ${p.fluidName}`,
        icon: Gauge,
        onRun: () => onNavigate('pumps'),
      })),
      ...activeProject.datasets.map((d) => ({
        id: `proj_ds_${d.id}`,
        category: `Projet : ${activeProject.name}`,
        title: d.name,
        subtitle: `Jeu de données · ${d.rows.length} lignes`,
        keywords: `${d.name} ${d.fileName || ''}`,
        icon: Database,
        onRun: () => onNavigate('datasets'),
      })),
      ...LIBRARY_ENTRIES.map((entry) => ({
        id: `lib_${entry.id}`,
        category: 'Bibliothèque',
        title: entry.title,
        subtitle: entry.chapterTitle,
        keywords: `${entry.summary} ${entry.chapterTitle}`,
        icon: BookOpen,
        onRun: () => onOpenLibraryEntry(entry.id),
      })),
      ...FLUID_PRESETS.map((fl) => ({
        id: `fluid_${fl.id}`,
        category: 'Fluide SI',
        title: fl.name,
        subtitle: `ρ = ${fl.density} kg/m³ · μ = ${fl.dynamicViscosity.toExponential(2)} Pa·s`,
        keywords: `${fl.name} ${fl.category} ${fl.notes}`,
        icon: Calculator,
        onRun: () => onOpenCalculator('reynolds'),
      })),
      ...MACHINE_CATALOG.map((machine) => {
        const familyIcon =
          machine.family === 'turbine' ? Fan : machine.family === 'compressor' ? Wind : Gauge;
        const familyLabel =
          machine.family === 'turbine'
            ? 'Turbine 3D'
            : machine.family === 'compressor'
              ? 'Compresseur 3D'
              : 'Pompe 3D';
        return {
          id: `catalog_${machine.id}`,
          category: 'Catalogue machines 3D',
          title: machine.labelFr,
          subtitle: `${familyLabel} · ${machine.parts.length} pièces éclatées`,
          keywords: `${machine.id} ${machine.family} ${machine.type} ${machine.parts
            .map((p) => `${p.labelFr} ${p.meshName}`)
            .join(' ')}`,
          icon: familyIcon,
          onRun: () => {
            if (onOpenCatalogMachine) {
              onOpenCatalogMachine(machine);
            } else {
              onNavigate(
                machine.family === 'turbine'
                  ? 'turbines'
                  : machine.family === 'compressor'
                    ? 'compressors'
                    : 'pumps'
              );
            }
          },
        };
      }),
      ...customModels.map((model) => ({
        id: `custom_glb_${model.id}`,
        category: 'Modèles 3D utilisateur (.glb)',
        title: model.name,
        subtitle: `${model.fileName} · ${model.definition.parts.length} pièces · ${model.triangleCount.toLocaleString('fr-FR')} triangles`,
        keywords: `${model.name} ${model.fileName} ${model.family} ${model.explodeStrategy} ${model.definition.parts
          .map((p) => p.labelFr)
          .join(' ')}`,
        icon: Box,
        onRun: () => {
          if (onOpenCustomModel) {
            onOpenCustomModel(model.id);
          } else {
            onNavigate('models');
          }
        },
      })),
    ];
    return list;
  }, [
    activeProject,
    customModels,
    theme,
    onToggleTheme,
    onNavigate,
    onOpenCalculator,
    onOpenLabExperiment,
    onOpenLibraryEntry,
    onOpenCatalogMachine,
    onOpenCustomModel,
  ]);

  const filtered = useMemo(() => {
    const q = normalizeRagText(query);
    if (!q) return items.slice(0, 10);
    const tokens = q.split(/\s+/).filter(Boolean);
    return items
      .filter((it) => {
        const hay = normalizeRagText(`${it.title} ${it.subtitle} ${it.category} ${it.keywords}`);
        return tokens.every((tk) => hay.includes(tk));
      })
      .slice(0, 12);
  }, [items, query]);

  useEffect(() => {
    setSelectedIdx(0);
  }, [query]);

  if (!isOpen) return null;

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIdx((i) => (filtered.length > 0 ? (i + 1) % filtered.length : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIdx((i) => (filtered.length > 0 ? (i - 1 + filtered.length) % filtered.length : 0));
    } else if (e.key === 'Enter' && filtered[selectedIdx]) {
      e.preventDefault();
      filtered[selectedIdx].onRun();
      onClose();
    }
  };

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-start justify-center bg-slate-950/55 pt-16 sm:pt-24 p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Palette de commandes FLUIDLAB"
    >
      <div
        className="w-full max-w-2xl rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={handleKeyDown}
      >
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-slate-200 dark:border-slate-800">
          <Search className="w-4 h-4 text-sky-600 shrink-0" />
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Aller à une machine 3D, calculateur, .glb, fluide, rapport PDF…"
            className="flex-1 bg-transparent text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer la palette"
            className="p-1 rounded-md text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="max-h-80 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800/70">
          {filtered.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500">
              Aucune commande ou ressource ne correspond à « {query} ».
            </div>
          ) : (
            filtered.map((item, idx) => {
              const Icon = item.icon;
              const active = idx === selectedIdx;
              return (
                <button
                  key={item.id}
                  type="button"
                  onMouseEnter={() => setSelectedIdx(idx)}
                  onClick={() => {
                    item.onRun();
                    onClose();
                  }}
                  className={`w-full flex items-center justify-between gap-4 px-4 py-3 text-left transition-colors cursor-pointer ${
                    active
                      ? 'bg-sky-50 dark:bg-sky-950/50'
                      : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <Icon
                      className={`w-4 h-4 shrink-0 ${
                        active ? 'text-sky-600 dark:text-sky-400' : 'text-slate-400'
                      }`}
                    />
                    <div className="min-w-0">
                      <div className="text-sm font-medium text-slate-900 dark:text-white truncate">
                        {item.title}
                      </div>
                      <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 truncate">
                        <span className="font-medium shrink-0">{item.category}</span>
                        <span aria-hidden="true">·</span>
                        <span className="truncate">{item.subtitle}</span>
                      </div>
                    </div>
                  </div>
                  {active && (
                    <span className="hidden sm:inline-flex items-center gap-1 text-xs font-mono text-sky-700 dark:text-sky-300 shrink-0">
                      <CornerDownLeft className="w-3 h-3" />
                      Ouvrir
                    </span>
                  )}
                </button>
              );
            })
          )}
        </div>

        <div className="px-4 py-2 bg-slate-50 dark:bg-slate-950 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500">
          <span className="flex flex-wrap gap-x-3 gap-y-0.5">
            <span>↑↓ naviguer</span>
            <span>Entrée exécuter</span>
            <span>Échap fermer</span>
          </span>
          <span className="font-mono">Ctrl / ⌘ + K</span>
        </div>
      </div>
    </div>
  );
}
