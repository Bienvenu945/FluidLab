import { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  BookCheck,
  BookOpen,
  Calculator,
  Camera,
  Check,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Cpu,
  Gauge,
  PenLine,
  Search,
  Table2,
} from 'lucide-react';
import type { NavSectionId } from '../../components/layout/AppShell';
import {
  BibliographicSource,
  EngineeringProject,
  PROVENANCE_LABELS,
} from '../../core/models';
import { REAL_EQUIPMENT_GALLERY } from '../../data/gallery/realEquipmentGallery';
import { GUIDED_TP_SCENARIOS } from '../../data/exercises/tpScenariosData';
import { ENGINEERING_TABLES_CATALOG } from '../../data/formulas/engineeringTablesData';
import {
  BIBLIOGRAPHIC_REGISTRY,
  LIBRARY_CHAPTERS,
  LIBRARY_ENTRIES,
} from '../../data/formulas/libraryData';
import { CalculatorToolId } from '../../physics/types';
import { searchLocalFluidKnowledge } from '../../services/rag/localRag';
import { MathFormula, MathText } from '../../components/scientific/MathFormula';
import { RealEquipmentGallerySection } from '../dashboard/RealEquipmentGallerySection';
import type { HelpTopicId } from '../help/HelpTutorialView';
import { LabExperimentId } from '../simulations/VirtualLabView';
import { LibraryRagPanel } from './LibraryRagPanel';
import { LibraryRegistryPanel } from './LibraryRegistryPanel';
import { LibraryTablesPanel } from './LibraryTablesPanel';

export type LibraryViewMode = 'sheets' | 'tables' | 'rag' | 'registry' | 'gallery';

interface LibraryViewProps {
  selectedEntryId: string;
  onSelectEntryId: (id: string) => void;
  readLibraryIds: string[];
  onToggleRead: (id: string) => void;
  customSources: BibliographicSource[];
  activeProject?: EngineeringProject;
  requestedViewMode?: LibraryViewMode | null;
  onClearRequestedViewMode?: () => void;
  onAddCustomSource: (src: BibliographicSource) => void;
  onDeleteCustomSource: (id: string) => void;
  onOpenCalculatorTool: (toolId: CalculatorToolId) => void;
  onOpenLabExperiment: (expId: LabExperimentId) => void;
  onOpenPumpsModule: () => void;
  onOpenGuidedTp?: () => void;
  onNavigate?: (section: NavSectionId) => void;
  onOpenHelpTopic?: (topic: HelpTopicId) => void;
}

export function LibraryView({
  selectedEntryId,
  onSelectEntryId,
  readLibraryIds,
  onToggleRead,
  customSources,
  activeProject,
  requestedViewMode,
  onClearRequestedViewMode,
  onAddCustomSource,
  onDeleteCustomSource,
  onOpenCalculatorTool,
  onOpenLabExperiment,
  onOpenPumpsModule,
  onOpenGuidedTp,
  onNavigate,
  onOpenHelpTopic,
}: LibraryViewProps) {
  const [viewMode, setViewMode] = useState<LibraryViewMode>('sheets');
  const [mobileShowDetail, setMobileShowDetail] = useState(false);
  const [chapterFilter, setChapterFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [ragQuery, setRagQuery] = useState('Colebrook-White rugosité');
  const [includeProjectInRag, setIncludeProjectInRag] = useState(true);

  useEffect(() => {
    if (requestedViewMode) {
      setViewMode(requestedViewMode);
      onClearRequestedViewMode?.();
    }
  }, [requestedViewMode, onClearRequestedViewMode]);

  // Open detail automatically on mobile if selectedEntryId changes from external navigation
  useEffect(() => {
    if (selectedEntryId !== LIBRARY_ENTRIES[0].id) {
      setMobileShowDetail(true);
    }
  }, [selectedEntryId]);

  const filteredEntries = useMemo(() => {
    const q = search.trim().toLowerCase();
    return LIBRARY_ENTRIES.filter((entry) => {
      const matchesChap = chapterFilter === 'all' || entry.chapterId === chapterFilter;
      const matchesQ =
        !q ||
        entry.title.toLowerCase().includes(q) ||
        entry.summary.toLowerCase().includes(q) ||
        entry.chapterTitle.toLowerCase().includes(q);
      return matchesChap && matchesQ;
    });
  }, [chapterFilter, search]);

  const ragHits = useMemo(
    () =>
      searchLocalFluidKnowledge(ragQuery, {
        customSources,
        project: includeProjectInRag ? activeProject : null,
        limit: 8,
      }),
    [ragQuery, customSources, includeProjectInRag, activeProject]
  );

  const activeEntry =
    filteredEntries.find((e) => e.id === selectedEntryId) ||
    LIBRARY_ENTRIES.find((e) => e.id === selectedEntryId) ||
    filteredEntries[0] ||
    LIBRARY_ENTRIES[0];

  const isRead = readLibraryIds.includes(activeEntry.id);

  return (
    <div className="space-y-6">
      {/* Header & View Mode Switcher */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <h1 className="text-[28px] sm:text-[32px] font-bold tracking-tight text-[var(--label)]">
            Bibliothèque scientifique
          </h1>
          <p className="text-[15px] text-[var(--label-2)] mt-1">
            Modèles normalisés, domaines de validité et registre bibliographique vérifiable.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex flex-wrap p-1 gap-0.5 rounded-xl bg-[var(--surface-2)] border border-[var(--separator)]">
            <button
              type="button"
              onClick={() => setViewMode('sheets')}
              className={`press min-h-[44px] px-3.5 text-[14px] font-medium rounded-lg cursor-pointer ${
                viewMode === 'sheets'
                  ? 'bg-[var(--surface)] text-[var(--tint)] border border-[var(--separator)]'
                  : 'text-[var(--label-2)]'
              }`}
            >
              Fiches ({LIBRARY_ENTRIES.length})
            </button>
            <button
              type="button"
              onClick={() => setViewMode('tables')}
              className={`press inline-flex items-center gap-1.5 min-h-[44px] px-3.5 text-[14px] font-medium rounded-lg cursor-pointer ${
                viewMode === 'tables'
                  ? 'bg-[var(--surface)] text-[var(--tint)] border border-[var(--separator)]'
                  : 'text-[var(--label-2)]'
              }`}
            >
              <Table2 className="w-4 h-4" />
              <span>Tables SI ({ENGINEERING_TABLES_CATALOG.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('rag')}
              className={`press inline-flex items-center gap-1.5 min-h-[44px] px-3.5 text-[14px] font-medium rounded-lg cursor-pointer ${
                viewMode === 'rag'
                  ? 'bg-[var(--surface)] text-[var(--tint)] border border-[var(--separator)]'
                  : 'text-[var(--label-2)]'
              }`}
            >
              <Search className="w-4 h-4" />
              <span>RAG locale</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('registry')}
              className={`press min-h-[44px] px-3.5 text-[14px] font-medium rounded-lg cursor-pointer ${
                viewMode === 'registry'
                  ? 'bg-[var(--surface)] text-[var(--tint)] border border-[var(--separator)]'
                  : 'text-[var(--label-2)]'
              }`}
            >
              Sources ({BIBLIOGRAPHIC_REGISTRY.length + customSources.length})
            </button>
            <button
              type="button"
              onClick={() => setViewMode('gallery')}
              className={`press inline-flex items-center gap-1.5 min-h-[44px] px-3.5 text-[14px] font-medium rounded-lg cursor-pointer ${
                viewMode === 'gallery'
                  ? 'bg-[var(--surface)] text-[var(--tint)] border border-[var(--separator)]'
                  : 'text-[var(--label-2)]'
              }`}
            >
              <Camera className="w-4 h-4" />
              <span>Galerie ({REAL_EQUIPMENT_GALLERY.length})</span>
            </button>
          </div>
          <div className="text-[14px] font-mono tabular-nums text-[var(--label-2)]">
            {readLibraryIds.length}/{LIBRARY_ENTRIES.length} lues
          </div>
        </div>
      </div>

      {/* Epistemological / Provenance Strip */}
      <div className="px-4 py-3 rounded-[14px] border border-[var(--separator)] bg-[var(--surface)] text-[13px] text-[var(--label-2)] flex flex-wrap items-center gap-4">
        <span className="font-semibold text-[var(--label)]">Traçabilité :</span>
        <span className="inline-flex items-center gap-1.5">
          <BookOpen className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
          {PROVENANCE_LABELS.reference_source}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <Cpu className="w-3.5 h-3.5 text-[var(--water)]" aria-hidden="true" />
          {PROVENANCE_LABELS.calculated}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <PenLine className="w-3.5 h-3.5 text-[var(--warn)]" aria-hidden="true" />
          {PROVENANCE_LABELS.manual_entry}
        </span>
      </div>

      {viewMode === 'gallery' ? (
        <RealEquipmentGallerySection
          onNavigate={onNavigate ?? (() => undefined)}
          onOpenCalculatorTool={onOpenCalculatorTool}
          onOpenHelpTopic={onOpenHelpTopic}
        />
      ) : viewMode === 'tables' ? (
        <LibraryTablesPanel onOpenRegistry={() => setViewMode('registry')} />
      ) : viewMode === 'rag' ? (
        <LibraryRagPanel
          ragQuery={ragQuery}
          onChangeRagQuery={setRagQuery}
          includeProjectInRag={includeProjectInRag}
          onChangeIncludeProjectInRag={setIncludeProjectInRag}
          activeProject={activeProject}
          ragHits={ragHits}
          onOpenEntry={(entryId) => {
            onSelectEntryId(entryId);
            setViewMode('sheets');
            setMobileShowDetail(true);
          }}
          onOpenTables={() => setViewMode('tables')}
          onOpenRegistry={() => setViewMode('registry')}
          onOpenPumpsModule={onOpenPumpsModule}
          onOpenCalculatorTool={onOpenCalculatorTool}
        />
      ) : viewMode === 'registry' ? (
        <LibraryRegistryPanel
          customSources={customSources}
          onAddCustomSource={onAddCustomSource}
          onDeleteCustomSource={onDeleteCustomSource}
        />
      ) : (
        <>
          {/* Filters & Search */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:flex-wrap md:overflow-visible">
              {LIBRARY_CHAPTERS.map((chap) => (
                <button
                  key={chap.id}
                  type="button"
                  onClick={() => {
                    setChapterFilter(chap.id);
                    setMobileShowDetail(false);
                  }}
                  className={`press min-h-[44px] px-3.5 text-[14px] font-medium rounded-xl border whitespace-nowrap shrink-0 cursor-pointer ${
                    chapterFilter === chap.id
                      ? 'bg-[var(--surface)] border-[var(--tint)] text-[var(--tint)]'
                      : 'bg-[var(--surface)] border-[var(--separator)] text-[var(--label-2)]'
                  }`}
                >
                  {chap.label}
                </button>
              ))}
            </div>

            <div className="relative w-full md:w-72 shrink-0">
              <Search className="w-4 h-4 text-[var(--label-2)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                inputMode="search"
                enterKeyHint="search"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setMobileShowDetail(false);
                }}
                placeholder="Filtrer les fiches..."
                className="w-full min-h-[44px] pl-10 pr-3 text-[17px] sm:text-[15px] rounded-xl border border-[var(--separator)] bg-[var(--surface)] text-[var(--label)] focus:outline-none focus:border-[var(--tint)]"
              />
            </div>
          </div>

          {/* True Master-Detail Split (iOS push on mobile, 2-column split on lg+) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Master Column */}
            <aside
              aria-label="Liste des fiches"
              className={`lg:col-span-4 lg:sticky lg:top-20 lg:max-h-[calc(100dvh-11rem)] lg:overflow-y-auto ${
                mobileShowDetail ? 'hidden lg:block' : 'block'
              }`}
            >
              {filteredEntries.length === 0 ? (
                <div className="p-6 text-center bg-[var(--surface)] border border-[var(--separator)] rounded-[14px] text-[15px] text-[var(--label-2)]">
                  Aucune fiche ne correspond à votre filtre.
                </div>
              ) : (
                <div className="group-list">
                  {filteredEntries.map((entry) => {
                    const selected = entry.id === activeEntry.id;
                    const entryRead = readLibraryIds.includes(entry.id);
                    return (
                      <button
                        key={entry.id}
                        type="button"
                        onClick={() => {
                          onSelectEntryId(entry.id);
                          setMobileShowDetail(true);
                        }}
                        className={`group-row press w-full text-left items-center cursor-pointer transition-colors ${
                          selected ? 'bg-[var(--surface-2)]' : ''
                        }`}
                      >
                        <div className="min-w-0 flex-1 pr-2 space-y-0.5">
                          <div className="flex items-center gap-2 text-[12px] text-[var(--label-2)]">
                            <span className="truncate">{entry.chapterTitle}</span>
                            {entryRead && (
                              <span className="text-[var(--water)] font-semibold shrink-0">
                                | Lue
                              </span>
                            )}
                          </div>
                          <div
                            className={`text-[15px] font-semibold ${
                              selected ? 'text-[var(--tint)]' : 'text-[var(--label)]'
                            }`}
                          >
                            <MathText text={entry.title} />
                          </div>
                          <p className="text-[13px] text-[var(--label-2)] line-clamp-1">
                            <MathText text={entry.summary} />
                          </p>
                        </div>
                        <ChevronRight
                          className={`w-4 h-4 shrink-0 ${
                            selected ? 'text-[var(--tint)]' : 'text-[var(--label-2)]'
                          }`}
                        />
                      </button>
                    );
                  })}
                </div>
              )}
            </aside>

            {/* Detail Column */}
            <article
              className={`lg:col-span-8 bg-[var(--surface)] border border-[var(--separator)] rounded-[16px] p-5 sm:p-7 space-y-6 ${
                mobileShowDetail ? 'block' : 'hidden lg:block'
              }`}
            >
              {/* Mobile Master-Detail Back Navigation */}
              <div className="lg:hidden -mt-1 pb-3 border-b border-[var(--separator)]">
                <button
                  type="button"
                  onClick={() => setMobileShowDetail(false)}
                  className="press inline-flex items-center gap-1 min-h-[44px] px-2 -ml-2 text-[15px] font-medium text-[var(--tint)] cursor-pointer"
                >
                  <ChevronLeft className="w-5 h-5" />
                  <span>Toutes les fiches</span>
                </button>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-5 border-b border-[var(--separator)]">
                <div>
                  <div className="text-[13px] font-medium text-[var(--tint)]">
                    Domaine : {activeEntry.chapterTitle}
                  </div>
                  <h2 className="text-[22px] sm:text-[26px] font-bold tracking-tight text-[var(--label)] mt-1">
                    <MathText text={activeEntry.title} />
                  </h2>
                </div>

                <button
                  type="button"
                  onClick={() => onToggleRead(activeEntry.id)}
                  className={`press inline-flex items-center gap-1.5 min-h-[44px] px-4 text-[14px] font-medium rounded-xl border whitespace-nowrap shrink-0 cursor-pointer ${
                    isRead
                      ? 'bg-[var(--surface-2)] border-[var(--water)] text-[var(--water)]'
                      : 'border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)]'
                  }`}
                >
                  {isRead ? <Check className="w-4 h-4" /> : <BookCheck className="w-4 h-4" />}
                  <span>{isRead ? 'Fiche marquée lue' : 'Marquer comme lue'}</span>
                </button>
              </div>

              <section className="space-y-2">
                <h3 className="text-[13px] font-medium text-[var(--label-2)]">
                  Définition et sens physique
                </h3>
                <p className="text-[16px] text-[var(--label)] leading-relaxed">
                  <MathText text={activeEntry.definition} />
                </p>
              </section>

              <section className="space-y-2">
                <h3 className="text-[13px] font-medium text-[var(--label-2)]">
                  Relation mathématique de référence
                </h3>
                <div className="p-4 rounded-[14px] bg-[var(--surface-2)] border border-[var(--separator)]">
                  <MathFormula
                    latex={activeEntry.formulaLatex}
                    block
                    caption="Équation de référence"
                    copyable
                  />
                </div>
              </section>

              <section className="space-y-2">
                <h3 className="text-[13px] font-medium text-[var(--label-2)]">
                  Symboles et unités SI
                </h3>
                <div className="group-list">
                  {activeEntry.symbols.map((sym, idx) => (
                    <div key={idx} className="group-row flex-wrap sm:flex-nowrap">
                      <div className="flex items-center gap-3 min-w-0 flex-1 pr-2">
                        <span className="font-mono min-w-[44px] text-[var(--label)]">
                          <MathFormula latex={sym.symbol} />
                        </span>
                        <span className="text-[15px] text-[var(--label)]">
                          <MathText text={sym.meaning} />
                        </span>
                      </div>
                      <span className="font-mono tabular-nums text-[14px] text-[var(--label-2)] shrink-0 ml-auto">
                        {sym.unit}
                      </span>
                    </div>
                  ))}
                </div>
              </section>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <section className="space-y-2">
                  <h3 className="text-[13px] font-medium text-[var(--label-2)]">
                    Hypothèses d’application
                  </h3>
                  <ul className="text-[14px] text-[var(--label)] space-y-1.5 list-none pl-0">
                    {activeEntry.assumptions.map((a, i) => (
                      <li key={i}>
                        <MathText text={a} />
                      </li>
                    ))}
                  </ul>
                </section>
                <section className="space-y-2 text-[14px] text-[var(--label)]">
                  <h3 className="text-[13px] font-medium text-[var(--label-2)]">
                    Domaine de validité et conventions de signe
                  </h3>
                  <p>
                    <strong>Domaine :</strong> <MathText text={activeEntry.validityDomain} />
                  </p>
                  <p>
                    <strong>Conventions :</strong> <MathText text={activeEntry.signConvention} />
                  </p>
                </section>
              </div>

              <section className="space-y-2">
                <h3 className="text-[13px] font-medium text-[var(--label-2)]">
                  Démonstration synthétique
                </h3>
                <p className="text-[15px] text-[var(--label)] leading-relaxed">
                  <MathText text={activeEntry.derivation} />
                </p>
              </section>

              <section className="p-4 sm:p-5 rounded-[14px] border border-[var(--separator)] bg-[var(--surface-2)] space-y-2.5">
                <h3 className="text-[13px] font-semibold text-[var(--tint)]">
                  Exemple d’application calculé
                </h3>
                <p className="text-[15px] text-[var(--label)] font-medium">
                  <MathText text={activeEntry.solvedExample.statement} />
                </p>
                <ol className="text-[14px] text-[var(--label-2)] list-decimal pl-5 space-y-1">
                  {activeEntry.solvedExample.solutionSteps.map((s, idx) => (
                    <li key={idx}>
                      <MathText text={s} />
                    </li>
                  ))}
                </ol>
                <div className="pt-1 text-[16px] font-mono tabular-nums font-bold text-[var(--water)]">
                  Résultat : <MathText text={activeEntry.solvedExample.finalAnswer} />
                </div>
              </section>

              <section className="space-y-2">
                <h3 className="text-[13px] font-medium text-[var(--label-2)]">
                  Sources documentaires associées
                </h3>
                <div className="group-list">
                  {activeEntry.structuredSources.map((src) => (
                    <div key={src.id} className="p-4 space-y-0.5">
                      <div className="text-[15px] font-semibold text-[var(--label)]">{src.title}</div>
                      <div className="text-[14px] text-[var(--label-2)]">
                        {src.authorsOrBody} — {src.editionOrYear} — {src.sectionOrPage}
                      </div>
                      <div className="font-mono text-[13px] text-[var(--tint)]">
                        {src.identifierOrUrl}
                      </div>
                    </div>
                  ))}
                </div>
              </section>

              <div className="pt-4 border-t border-[var(--separator)] flex flex-wrap items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => setViewMode('registry')}
                  className="press min-h-[44px] px-2 -ml-2 text-[14px] font-medium text-[var(--tint)] cursor-pointer"
                >
                  Ouvrir le registre complet des sources →
                </button>
                <div className="flex flex-wrap gap-2">
                  {activeEntry.opensPumpModule && (
                    <button
                      type="button"
                      onClick={onOpenPumpsModule}
                      className="press inline-flex items-center gap-1.5 min-h-[44px] px-3.5 text-[14px] font-medium rounded-xl border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)] cursor-pointer"
                    >
                      <Gauge className="w-4 h-4 text-[var(--tint)]" />
                      <span>Ouvrir Pompes</span>
                    </button>
                  )}
                  {activeEntry.calculatorTool && (
                    <button
                      type="button"
                      onClick={() => onOpenCalculatorTool(activeEntry.calculatorTool!)}
                      className="press inline-flex items-center gap-1.5 min-h-[44px] px-4 text-[14px] font-semibold rounded-xl bg-[var(--tint)] text-white dark:text-slate-950 cursor-pointer"
                    >
                      <Calculator className="w-4 h-4" />
                      <span>Tester dans le calculateur</span>
                    </button>
                  )}
                  {activeEntry.labExperiment && (
                    <button
                      type="button"
                      onClick={() => onOpenLabExperiment(activeEntry.labExperiment!)}
                      className="press inline-flex items-center gap-1.5 min-h-[44px] px-3.5 text-[14px] font-medium rounded-xl border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)] cursor-pointer"
                    >
                      <Activity className="w-4 h-4 text-[var(--tint)]" />
                      <span>Banc 1D</span>
                    </button>
                  )}
                  {onOpenGuidedTp &&
                    GUIDED_TP_SCENARIOS.some((s) => s.libraryEntryId === activeEntry.id) && (
                      <button
                        type="button"
                        onClick={onOpenGuidedTp}
                        className="press inline-flex items-center gap-1.5 min-h-[44px] px-3.5 text-[14px] font-medium rounded-xl border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)] cursor-pointer"
                      >
                        <ClipboardList className="w-4 h-4 text-[var(--tint)]" />
                        <span>TP Guidé</span>
                      </button>
                    )}
                </div>
              </div>
            </article>
          </div>
        </>
      )}
    </div>
  );
}
