import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  BookCheck,
  BookMarked,
  Calculator,
  Check,
  ChevronLeft,
  ChevronRight,
  Database,
  ExternalLink,
  Gauge,
  Plus,
  Search,
  Sparkles,
  Trash2,
} from 'lucide-react';
import {
  BibliographicSource,
  EngineeringProject,
  PROVENANCE_LABELS,
  ReferenceClassification,
} from '../../core/models';
import {
  BIBLIOGRAPHIC_REGISTRY,
  LIBRARY_CHAPTERS,
  LIBRARY_ENTRIES,
} from '../../data/formulas/libraryData';
import { CalculatorToolId } from '../../physics/types';
import { searchLocalFluidKnowledge } from '../../services/rag/localRag';
import { MathFormula, MathText } from '../../components/scientific/MathFormula';
import { LabExperimentId } from '../simulations/VirtualLabView';

interface LibraryViewProps {
  selectedEntryId: string;
  onSelectEntryId: (id: string) => void;
  readLibraryIds: string[];
  onToggleRead: (id: string) => void;
  customSources: BibliographicSource[];
  activeProject?: EngineeringProject;
  onAddCustomSource: (src: BibliographicSource) => void;
  onDeleteCustomSource: (id: string) => void;
  onOpenCalculatorTool: (toolId: CalculatorToolId) => void;
  onOpenLabExperiment: (expId: LabExperimentId) => void;
  onOpenPumpsModule: () => void;
}

const CLASSIFICATION_LABELS: Record<ReferenceClassification, string> = {
  textbook: 'Ouvrage universitaire',
  standard: 'Norme technique',
  manufacturer_manual: 'Manuel technique / constructeur',
  paper: 'Publication scientifique',
  institutional: 'Ressource institutionnelle',
};

const RAG_QUICK_QUERIES = [
  'Colebrook-White rugosité acier',
  'NPSHa cavitation pompe Saker',
  'Pompe volumétrique cylindrée rendement',
  'Poiseuille Stokes sédimentation Landau',
  'Compressible Mach Saint-Venant',
  'Lois affinité rognage 15%',
  'Venturi ISO 5167 diaphragme',
];

export function LibraryView({
  selectedEntryId,
  onSelectEntryId,
  readLibraryIds,
  onToggleRead,
  customSources,
  activeProject,
  onAddCustomSource,
  onDeleteCustomSource,
  onOpenCalculatorTool,
  onOpenLabExperiment,
  onOpenPumpsModule,
}: LibraryViewProps) {
  const [viewMode, setViewMode] = useState<'sheets' | 'rag' | 'registry'>('sheets');
  const [mobileShowDetail, setMobileShowDetail] = useState(false);
  const [chapterFilter, setChapterFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [ragQuery, setRagQuery] = useState('Colebrook-White rugosité');
  const [includeProjectInRag, setIncludeProjectInRag] = useState(true);

  const [showAddSource, setShowAddSource] = useState(false);
  const [srcTitle, setSrcTitle] = useState('');
  const [srcAuthors, setSrcAuthors] = useState('');
  const [srcYear, setSrcYear] = useState('');
  const [srcSection, setSrcSection] = useState('');
  const [srcUrl, setSrcUrl] = useState('');
  const [srcClass, setSrcClass] = useState<ReferenceClassification>('manufacturer_manual');
  const [srcNote, setSrcNote] = useState('');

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

  const handleCreateSource = (e: React.FormEvent) => {
    e.preventDefault();
    if (!srcTitle.trim() || !srcAuthors.trim()) return;
    onAddCustomSource({
      id: `user_src_${Date.now()}`,
      title: srcTitle.trim(),
      authorsOrBody: srcAuthors.trim(),
      editionOrYear: srcYear.trim() || 'Non précisée',
      sectionOrPage: srcSection.trim() || 'Non précisée',
      identifierOrUrl: srcUrl.trim() || 'Document interne utilisateur',
      classification: srcClass,
      verificationNote:
        srcNote.trim() || 'Référence ajoutée manuellement par l’utilisateur.',
    });
    setSrcTitle('');
    setSrcAuthors('');
    setSrcYear('');
    setSrcSection('');
    setSrcUrl('');
    setSrcNote('');
    setShowAddSource(false);
  };

  const isSafeExternalUrl = (val: string) => /^https?:\/\//i.test(val);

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
          <div className="inline-flex p-1 rounded-xl bg-[var(--surface-2)] border border-[var(--separator)]">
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
              onClick={() => setViewMode('rag')}
              className={`press inline-flex items-center gap-1.5 min-h-[44px] px-3.5 text-[14px] font-medium rounded-lg cursor-pointer ${
                viewMode === 'rag'
                  ? 'bg-[var(--surface)] text-[var(--tint)] border border-[var(--separator)]'
                  : 'text-[var(--label-2)]'
              }`}
            >
              <Sparkles className="w-4 h-4" />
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
          <span className="w-2 h-2 rounded-full bg-emerald-600" aria-hidden="true" />
          {PROVENANCE_LABELS.reference_source}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-[var(--water)]" aria-hidden="true" />
          {PROVENANCE_LABELS.calculated}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-[var(--warn)]" aria-hidden="true" />
          {PROVENANCE_LABELS.manual_entry}
        </span>
      </div>

      {viewMode === 'rag' ? (
        <div className="space-y-5">
          <div className="bg-[var(--surface)] border border-[var(--separator)] rounded-[14px] p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h2 className="text-[17px] font-semibold text-[var(--label)]">
                  Recherche documentaire RAG locale (hors ligne)
                </h2>
                <p className="text-[14px] text-[var(--label-2)]">
                  Indexe fiches modèles, normes ISO (5167, 3966, 9906), fluides SI, rugosités, vos sources et le projet actif.
                </p>
              </div>
              {activeProject && (
                <label className="inline-flex items-center gap-2 min-h-[44px] text-[14px] text-[var(--label)] cursor-pointer shrink-0">
                  <input
                    type="checkbox"
                    checked={includeProjectInRag}
                    onChange={(e) => setIncludeProjectInRag(e.target.checked)}
                    className="w-4 h-4 accent-[var(--tint)]"
                  />
                  <span>Inclure « {activeProject.name} »</span>
                </label>
              )}
            </div>

            <div className="relative">
              <Search className="w-4 h-4 text-[var(--label-2)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                inputMode="search"
                enterKeyHint="search"
                value={ragQuery}
                onChange={(e) => setRagQuery(e.target.value)}
                placeholder="Rechercher un modèle, une norme, un fluide (ex. NPSHa, Colebrook, Venturi)..."
                className="w-full min-h-[44px] pl-10 pr-4 text-[17px] sm:text-[15px] rounded-xl border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)] focus:outline-none focus:border-[var(--tint)]"
              />
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible">
              {RAG_QUICK_QUERIES.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => setRagQuery(q)}
                  className="press min-h-[44px] px-3 text-[13px] rounded-xl border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)] whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {q}
                </button>
              ))}
            </div>
          </div>

          {!ragQuery.trim() ? (
            <div className="p-8 text-center bg-[var(--surface)] border border-[var(--separator)] rounded-[14px] text-[15px] text-[var(--label-2)]">
              Saisissez des mots-clés techniques pour interroger la base documentaire locale.
            </div>
          ) : ragHits.length === 0 ? (
            <div className="p-8 text-center bg-[var(--surface)] border border-[var(--separator)] rounded-[14px] text-[15px] text-[var(--label-2)]">
              Aucun passage local ne correspond à « {ragQuery} ».
            </div>
          ) : (
            <div className="space-y-3">
              {ragHits.map((hit) => (
                <div
                  key={hit.id}
                  className="bg-[var(--surface)] border border-[var(--separator)] rounded-[14px] p-5 space-y-3"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2 text-[13px] text-[var(--label-2)]">
                        <span className="font-mono tabular-nums font-semibold text-[var(--water)]">
                          {hit.score} %
                        </span>
                        <span>·</span>
                        <span>{hit.subtitle}</span>
                        <span>·</span>
                        <span>{hit.provenanceLabel}</span>
                      </div>
                      <h3 className="text-[17px] font-bold text-[var(--label)] mt-1">
                        {hit.title}
                      </h3>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      {hit.entryId && (
                        <button
                          type="button"
                          onClick={() => {
                            onSelectEntryId(hit.entryId!);
                            setViewMode('sheets');
                            setMobileShowDetail(true);
                          }}
                          className="press inline-flex items-center gap-1 min-h-[44px] px-3 text-[14px] font-medium rounded-xl border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)] cursor-pointer"
                        >
                          <span>Ouvrir la fiche</span>
                        </button>
                      )}
                      {hit.kind === 'bibliography' && (
                        <button
                          type="button"
                          onClick={() => setViewMode('registry')}
                          className="press inline-flex items-center gap-1.5 min-h-[44px] px-3 text-[14px] font-medium rounded-xl border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)] cursor-pointer"
                        >
                          <Database className="w-4 h-4" />
                          <span>Registre</span>
                        </button>
                      )}
                      {hit.opensPumpModule && (
                        <button
                          type="button"
                          onClick={onOpenPumpsModule}
                          className="press inline-flex items-center gap-1.5 min-h-[44px] px-3 text-[14px] font-medium rounded-xl bg-[var(--surface-2)] border border-[var(--separator)] text-[var(--tint)] cursor-pointer"
                        >
                          <Gauge className="w-4 h-4" />
                          <span>Pompes</span>
                        </button>
                      )}
                      {hit.calculatorTool && (
                        <button
                          type="button"
                          onClick={() => onOpenCalculatorTool(hit.calculatorTool!)}
                          className="press inline-flex items-center gap-1.5 min-h-[44px] px-3.5 text-[14px] font-semibold rounded-xl bg-[var(--tint)] text-white dark:text-slate-950 cursor-pointer"
                        >
                          <Calculator className="w-4 h-4" />
                          <span>Calculer</span>
                        </button>
                      )}
                    </div>
                  </div>

                  <p className="text-[15px] text-[var(--label)] leading-relaxed">
                    <MathText text={hit.excerpt} />
                  </p>

                  {hit.formulaLatex && (
                    <div className="p-4 rounded-[12px] bg-[var(--surface-2)] border border-[var(--separator)]">
                      <MathFormula
                        latex={hit.formulaLatex}
                        block
                        caption="Formule associée"
                        copyable
                      />
                    </div>
                  )}

                  {hit.validityDomain && (
                    <div className="text-[14px] text-[var(--label-2)]">
                      <strong className="text-[var(--label)]">Domaine de validité :</strong>{' '}
                      <MathText text={hit.validityDomain} />
                    </div>
                  )}

                  <div className="pt-2 border-t border-[var(--separator)] flex flex-wrap items-center gap-2 text-[13px] text-[var(--label-2)]">
                    <span className="font-semibold text-[var(--label)]">Sources :</span>
                    {hit.citations.map((c, idx) => (
                      <span
                        key={idx}
                        className="px-2 py-0.5 rounded-md bg-[var(--surface-2)] border border-[var(--separator)] text-[var(--label)]"
                      >
                        {c}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : viewMode === 'registry' ? (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-[14px] text-[var(--label-2)] max-w-3xl">
              Chaque source conserve l’auteur ou l’organisme, l’édition ou l’année, la section concernée et son identifiant. Seules les relations physiques publiques et vérifiables sont implémentées.
            </p>
            <button
              type="button"
              onClick={() => setShowAddSource((v) => !v)}
              className="press inline-flex items-center gap-1.5 min-h-[44px] px-4 text-[14px] font-semibold rounded-xl bg-[var(--tint)] text-white dark:text-slate-950 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Ajouter une source</span>
            </button>
          </div>

          {showAddSource && (
            <form onSubmit={handleCreateSource} className="space-y-4">
              <div className="group-list">
                <div className="group-row flex-col items-stretch sm:flex-row sm:items-center gap-2 py-2">
                  <label htmlFor="src-title" className="text-[15px] font-medium text-[var(--label)] shrink-0">
                    Titre *
                  </label>
                  <input
                    id="src-title"
                    type="text"
                    required
                    value={srcTitle}
                    onChange={(e) => setSrcTitle(e.target.value)}
                    placeholder="Ex. Catalogue pompe KSB Etanorm"
                    className="w-full sm:max-w-[320px] sm:ml-auto min-h-[44px] px-3 text-[17px] sm:text-[15px] rounded-lg border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)]"
                  />
                </div>
                <div className="group-row flex-col items-stretch sm:flex-row sm:items-center gap-2 py-2">
                  <label htmlFor="src-authors" className="text-[15px] font-medium text-[var(--label)] shrink-0">
                    Auteur / Organisme *
                  </label>
                  <input
                    id="src-authors"
                    type="text"
                    required
                    value={srcAuthors}
                    onChange={(e) => setSrcAuthors(e.target.value)}
                    placeholder="Ex. KSB SE & Co. KGaA"
                    className="w-full sm:max-w-[320px] sm:ml-auto min-h-[44px] px-3 text-[17px] sm:text-[15px] rounded-lg border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)]"
                  />
                </div>
                <div className="group-row flex-col items-stretch sm:flex-row sm:items-center gap-2 py-2">
                  <label htmlFor="src-class" className="text-[15px] font-medium text-[var(--label)] shrink-0">
                    Type de source
                  </label>
                  <select
                    id="src-class"
                    value={srcClass}
                    onChange={(e) => setSrcClass(e.target.value as ReferenceClassification)}
                    className="w-full sm:max-w-[320px] sm:ml-auto min-h-[44px] px-3 text-[17px] sm:text-[15px] rounded-lg border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)]"
                  >
                    {Object.entries(CLASSIFICATION_LABELS).map(([k, label]) => (
                      <option key={k} value={k}>
                        {label}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="group-row flex-col items-stretch sm:flex-row sm:items-center gap-2 py-2">
                  <label htmlFor="src-year" className="text-[15px] font-medium text-[var(--label)] shrink-0">
                    Édition / Date
                  </label>
                  <input
                    id="src-year"
                    type="text"
                    value={srcYear}
                    onChange={(e) => setSrcYear(e.target.value)}
                    placeholder="Ex. Rév. 2024"
                    className="w-full sm:max-w-[320px] sm:ml-auto min-h-[44px] px-3 text-[17px] sm:text-[15px] rounded-lg border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)]"
                  />
                </div>
                <div className="group-row flex-col items-stretch sm:flex-row sm:items-center gap-2 py-2">
                  <label htmlFor="src-section" className="text-[15px] font-medium text-[var(--label)] shrink-0">
                    Section / Page
                  </label>
                  <input
                    id="src-section"
                    type="text"
                    value={srcSection}
                    onChange={(e) => setSrcSection(e.target.value)}
                    placeholder="Ex. Courbe 80-250, p. 14"
                    className="w-full sm:max-w-[320px] sm:ml-auto min-h-[44px] px-3 text-[17px] sm:text-[15px] rounded-lg border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)]"
                  />
                </div>
                <div className="group-row flex-col items-stretch sm:flex-row sm:items-center gap-2 py-2">
                  <label htmlFor="src-url" className="text-[15px] font-medium text-[var(--label)] shrink-0">
                    DOI / ISBN / URL
                  </label>
                  <input
                    id="src-url"
                    type="text"
                    value={srcUrl}
                    onChange={(e) => setSrcUrl(e.target.value)}
                    placeholder="https://... ou ISBN/réf"
                    className="w-full sm:max-w-[320px] sm:ml-auto min-h-[44px] px-3 text-[17px] sm:text-[15px] rounded-lg border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)]"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddSource(false)}
                  className="press min-h-[44px] px-4 text-[14px] font-medium rounded-xl border border-[var(--separator)] bg-[var(--surface)] text-[var(--label)] cursor-pointer"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="press min-h-[44px] px-4 text-[14px] font-semibold rounded-xl bg-[var(--tint)] text-white dark:text-slate-950 cursor-pointer"
                >
                  Enregistrer
                </button>
              </div>
            </form>
          )}

          {customSources.length > 0 && (
            <div className="space-y-2">
              <h2 className="px-1 text-[13px] font-medium text-[var(--label-2)]">
                Sources ajoutées ({customSources.length})
              </h2>
              <div className="group-list">
                {customSources.map((src) => (
                  <div key={src.id} className="p-4 space-y-1.5">
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-[13px] font-semibold text-[var(--warn)]">
                        Saisie utilisateur · {CLASSIFICATION_LABELS[src.classification]}
                      </span>
                      <button
                        type="button"
                        onClick={() => onDeleteCustomSource(src.id)}
                        className="press min-w-[44px] min-h-[44px] -my-2 inline-flex items-center justify-center text-[var(--label-2)] hover:text-[var(--warn)] cursor-pointer"
                        aria-label="Supprimer cette source"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    <div className="text-[16px] font-bold text-[var(--label)]">{src.title}</div>
                    <div className="text-[14px] text-[var(--label-2)]">
                      {src.authorsOrBody} · {src.editionOrYear} · {src.sectionOrPage}
                    </div>
                    <div className="font-mono text-[13px] text-[var(--tint)] break-all">
                      {isSafeExternalUrl(src.identifierOrUrl) ? (
                        <a
                          href={src.identifierOrUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 hover:underline"
                        >
                          <span>{src.identifierOrUrl}</span>
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      ) : (
                        src.identifierOrUrl
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="space-y-2">
            <h2 className="px-1 text-[13px] font-medium text-[var(--label-2)]">
              Sources scientifiques et normatives ({BIBLIOGRAPHIC_REGISTRY.length})
            </h2>
            <div className="group-list">
              {BIBLIOGRAPHIC_REGISTRY.map((src) => (
                <div key={src.id} className="p-4 sm:p-5 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-emerald-700 dark:text-emerald-400">
                      <BookMarked className="w-4 h-4" />
                      {CLASSIFICATION_LABELS[src.classification]}
                    </span>
                    <span className="font-mono text-[12px] text-[var(--label-2)]">{src.id}</span>
                  </div>
                  <div className="text-[16px] font-bold text-[var(--label)]">{src.title}</div>
                  <div className="text-[14px] text-[var(--label)]">
                    {src.authorsOrBody} — {src.editionOrYear}
                  </div>
                  <div className="text-[14px] text-[var(--label-2)]">
                    <strong className="text-[var(--label)]">Portée :</strong> {src.sectionOrPage} · {src.verificationNote}
                  </div>
                  <div className="pt-0.5 font-mono text-[13px] text-[var(--tint)] break-all">
                    {isSafeExternalUrl(src.identifierOrUrl) ? (
                      <a
                        href={src.identifierOrUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 hover:underline"
                      >
                        <span>{src.identifierOrUrl}</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    ) : (
                      src.identifierOrUrl
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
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
                                · Lue
                              </span>
                            )}
                          </div>
                          <div
                            className={`text-[15px] font-semibold ${
                              selected ? 'text-[var(--tint)]' : 'text-[var(--label)]'
                            }`}
                          >
                            {entry.title}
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
                    Domaine · {activeEntry.chapterTitle}
                  </div>
                  <h2 className="text-[22px] sm:text-[26px] font-bold tracking-tight text-[var(--label)] mt-1">
                    {activeEntry.title}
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
                  <ul className="text-[14px] text-[var(--label)] space-y-1.5 list-disc pl-5">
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
                        {src.authorsOrBody} · {src.editionOrYear} · {src.sectionOrPage}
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
                </div>
              </div>
            </article>
          </div>
        </>
      )}
    </div>
  );
}
