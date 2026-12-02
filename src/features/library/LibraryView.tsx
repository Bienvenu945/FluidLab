import React, { useMemo, useState } from 'react';
import {
  Activity,
  BookCheck,
  BookMarked,
  Calculator,
  Check,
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
import { MathFormula } from '../../components/scientific/MathFormula';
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
  'NPSHa cavitation pompe ISO 9906',
  'Lois affinité rognage 15%',
  'Venturi ISO 5167 diaphragme',
  'Pitot ISO 3966 vitesse locale',
  'Eau 80 °C pression vapeur',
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
  const [chapterFilter, setChapterFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [ragQuery, setRagQuery] = useState('Colebrook-White rugosité');
  const [includeProjectInRag, setIncludeProjectInRag] = useState(true);

  // Custom source form
  const [showAddSource, setShowAddSource] = useState(false);
  const [srcTitle, setSrcTitle] = useState('');
  const [srcAuthors, setSrcAuthors] = useState('');
  const [srcYear, setSrcYear] = useState('');
  const [srcSection, setSrcSection] = useState('');
  const [srcUrl, setSrcUrl] = useState('');
  const [srcClass, setSrcClass] = useState<ReferenceClassification>('manufacturer_manual');
  const [srcNote, setSrcNote] = useState('');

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
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            Base documentaire & Bibliothèque scientifique
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Modèles normalisés, hypothèses de validité et registre bibliographique vérifiable (sans copie d’ouvrages protégés).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex p-1 rounded-xl bg-slate-200/70 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={() => setViewMode('sheets')}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg cursor-pointer ${
                viewMode === 'sheets'
                  ? 'bg-white dark:bg-slate-800 text-sky-700 dark:text-sky-300 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              Fiches modèles ({LIBRARY_ENTRIES.length})
            </button>
            <button
              type="button"
              onClick={() => setViewMode('rag')}
              className={`inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium rounded-lg cursor-pointer ${
                viewMode === 'rag'
                  ? 'bg-white dark:bg-slate-800 text-sky-700 dark:text-sky-300 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Recherche RAG locale</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('registry')}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg cursor-pointer ${
                viewMode === 'registry'
                  ? 'bg-white dark:bg-slate-800 text-sky-700 dark:text-sky-300 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              Registre des sources ({BIBLIOGRAPHIC_REGISTRY.length + customSources.length})
            </button>
          </div>
          <div className="text-xs font-mono text-slate-500 dark:text-slate-400">
            {readLibraryIds.length}/{LIBRARY_ENTRIES.length} lues
          </div>
        </div>
      </div>

      {/* Epistemological / Provenance Banner */}
      <div className="px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs text-slate-600 dark:text-slate-300 flex flex-wrap items-center gap-4">
        <span className="font-semibold text-slate-800 dark:text-slate-200">
          Traçabilité FLUIDLAB :
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-emerald-600" />
          {PROVENANCE_LABELS.reference_source}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-sky-600" />
          {PROVENANCE_LABELS.calculated}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-amber-600" />
          {PROVENANCE_LABELS.manual_entry}
        </span>
      </div>

      {viewMode === 'rag' ? (
        <div className="space-y-5">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                  Moteur de recherche documentaire RAG locale (100 % hors ligne · 0 quota)
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Indexe les fiches modèles, les normes (ISO 5167, 3966, 9906), les fluides SI, la rugosité des parois, vos sources ajoutées et le projet actif.
                </p>
              </div>
              {activeProject && (
                <label className="inline-flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer shrink-0">
                  <input
                    type="checkbox"
                    checked={includeProjectInRag}
                    onChange={(e) => setIncludeProjectInRag(e.target.checked)}
                    className="accent-sky-600"
                  />
                  <span>Inclure le projet actif ({activeProject.name})</span>
                </label>
              )}
            </div>

            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={ragQuery}
                onChange={(e) => setRagQuery(e.target.value)}
                placeholder="Rechercher un modèle, une norme, un fluide ou un résultat (ex: NPSHa, Colebrook, acier, Venturi)..."
                className="w-full pl-10 pr-4 py-2.5 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 focus:outline-none focus:ring-2 focus:ring-sky-600"
              />
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] text-slate-500 mr-1">Requêtes rapides :</span>
              {RAG_QUICK_QUERIES.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => setRagQuery(q)}
                  className="px-2.5 py-1 text-[11px] rounded-md border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 hover:border-sky-400 text-slate-700 dark:text-slate-300 cursor-pointer"
                >
                  {q}
                </button>
              ))}
            </div>
          </div>

          {!ragQuery.trim() ? (
            <div className="p-8 text-center bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-sm text-slate-500">
              Saisissez des mots-clés techniques pour interroger instantanément la base documentaire locale sans connexion Internet.
            </div>
          ) : ragHits.length === 0 ? (
            <div className="p-8 text-center bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-sm text-slate-500">
              Aucun passage local ne correspond à « {ragQuery} ». Essayez un terme normalisé (Colebrook, NPSH, Venturi, Reynolds, Pitot, Eau).
            </div>
          ) : (
            <div className="space-y-3">
              {ragHits.map((hit) => (
                <div
                  key={hit.id}
                  className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                        <span className="font-mono px-2 py-0.5 rounded bg-sky-50 dark:bg-sky-950/50 text-sky-700 dark:text-sky-300 border border-sky-200 dark:border-sky-800">
                          Pertinence {hit.score} %
                        </span>
                        <span>{hit.subtitle}</span>
                        <span>·</span>
                        <span>{hit.provenanceLabel}</span>
                      </div>
                      <h3 className="text-base font-bold text-slate-900 dark:text-white mt-1">
                        {hit.title}
                      </h3>
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      {hit.entryId && (
                        <button
                          type="button"
                          onClick={() => {
                            onSelectEntryId(hit.entryId!);
                            setViewMode('sheets');
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                        >
                          <span>Ouvrir la fiche</span>
                        </button>
                      )}
                      {hit.kind === 'bibliography' && (
                        <button
                          type="button"
                          onClick={() => setViewMode('registry')}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                        >
                          <Database className="w-3.5 h-3.5" />
                          <span>Registre</span>
                        </button>
                      )}
                      {hit.opensPumpModule && (
                        <button
                          type="button"
                          onClick={onOpenPumpsModule}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 cursor-pointer"
                        >
                          <Gauge className="w-3.5 h-3.5" />
                          <span>Pompes</span>
                        </button>
                      )}
                      {hit.calculatorTool && (
                        <button
                          type="button"
                          onClick={() => onOpenCalculatorTool(hit.calculatorTool!)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-lg bg-sky-600 hover:bg-sky-700 text-white cursor-pointer"
                        >
                          <Calculator className="w-3.5 h-3.5" />
                          <span>Calculer</span>
                        </button>
                      )}
                    </div>
                  </div>

                  <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                    {hit.excerpt}
                  </p>

                  {hit.formulaLatex && (
                    <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                      <MathFormula
                        latex={hit.formulaLatex}
                        block
                        caption="Formule associée"
                        copyable
                      />
                    </div>
                  )}

                  {hit.validityDomain && (
                    <div className="text-xs text-slate-600 dark:text-slate-400">
                      <strong className="text-slate-800 dark:text-slate-200">Domaine de validité :</strong>{' '}
                      {hit.validityDomain}
                    </div>
                  )}

                  <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
                    <span className="font-semibold text-slate-700 dark:text-slate-300">Sources :</span>
                    {hit.citations.map((c, idx) => (
                      <span
                        key={idx}
                        className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300"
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
            <p className="text-xs text-slate-600 dark:text-slate-400 max-w-3xl">
              Chaque source ci-dessous conserve l’auteur ou l’organisme, l’édition ou l’année, la section concernée et son identifiant ou lien. Les textes normatifs ISO et manuels protégés ne sont jamais recopiés ; seules les relations physiques publiques et vérifiables sont implémentées.
            </p>
            <button
              type="button"
              onClick={() => setShowAddSource((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg bg-sky-600 hover:bg-sky-700 text-white cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Ajouter une source utilisateur</span>
            </button>
          </div>

          {showAddSource && (
            <form
              onSubmit={handleCreateSource}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4"
            >
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                Enregistrer une référence documentaire personnelle (Notice constructeur, article, cours)
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                <div>
                  <label className="block text-slate-600 dark:text-slate-400 mb-1">Titre *</label>
                  <input
                    type="text"
                    required
                    value={srcTitle}
                    onChange={(e) => setSrcTitle(e.target.value)}
                    placeholder="Ex. Catalogue pompe KSB Etanorm"
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
                  />
                </div>
                <div>
                  <label className="block text-slate-600 dark:text-slate-400 mb-1">Auteur / Organisme *</label>
                  <input
                    type="text"
                    required
                    value={srcAuthors}
                    onChange={(e) => setSrcAuthors(e.target.value)}
                    placeholder="Ex. KSB SE & Co. KGaA"
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
                  />
                </div>
                <div>
                  <label className="block text-slate-600 dark:text-slate-400 mb-1">Type de source</label>
                  <select
                    value={srcClass}
                    onChange={(e) => setSrcClass(e.target.value as ReferenceClassification)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
                  >
                    {Object.entries(CLASSIFICATION_LABELS).map(([k, label]) => (
                      <option key={k} value={k}>
                        {label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-slate-600 dark:text-slate-400 mb-1">Édition / Date</label>
                  <input
                    type="text"
                    value={srcYear}
                    onChange={(e) => setSrcYear(e.target.value)}
                    placeholder="Ex. Rév. 2024"
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
                  />
                </div>
                <div>
                  <label className="block text-slate-600 dark:text-slate-400 mb-1">Section / Page</label>
                  <input
                    type="text"
                    value={srcSection}
                    onChange={(e) => setSrcSection(e.target.value)}
                    placeholder="Ex. Courbe 80-250, p. 14"
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
                  />
                </div>
                <div>
                  <label className="block text-slate-600 dark:text-slate-400 mb-1">DOI / ISBN / URL</label>
                  <input
                    type="text"
                    value={srcUrl}
                    onChange={(e) => setSrcUrl(e.target.value)}
                    placeholder="https://... ou ISBN/réf"
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddSource(false)}
                  className="px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 cursor-pointer"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="px-3 py-1.5 text-xs font-medium rounded-lg bg-sky-600 text-white hover:bg-sky-700 cursor-pointer"
                >
                  Enregistrer la référence
                </button>
              </div>
            </form>
          )}

          {customSources.length > 0 && (
            <div className="space-y-3">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                Sources ajoutées par l’utilisateur ({customSources.length})
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {customSources.map((src) => (
                  <div
                    key={src.id}
                    className="bg-white dark:bg-slate-900 border border-amber-200 dark:border-amber-800 rounded-xl p-4 space-y-1.5 text-xs"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="font-semibold text-amber-700 dark:text-amber-400">
                        Saisie utilisateur · {CLASSIFICATION_LABELS[src.classification]}
                      </span>
                      <button
                        type="button"
                        onClick={() => onDeleteCustomSource(src.id)}
                        className="text-slate-400 hover:text-rose-600 cursor-pointer"
                        aria-label="Supprimer cette source"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <div className="text-sm font-bold text-slate-900 dark:text-white">{src.title}</div>
                    <div className="text-slate-600 dark:text-slate-300">
                      {src.authorsOrBody} · {src.editionOrYear}
                    </div>
                    <div className="text-slate-500">Section/Page : {src.sectionOrPage}</div>
                    <div className="font-mono text-sky-700 dark:text-sky-400 break-all">
                      {isSafeExternalUrl(src.identifierOrUrl) ? (
                        <a
                          href={src.identifierOrUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 hover:underline"
                        >
                          <span>{src.identifierOrUrl}</span>
                          <ExternalLink className="w-3 h-3" />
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

          <div className="space-y-3">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
              Sources scientifiques et normatives vérifiables du logiciel ({BIBLIOGRAPHIC_REGISTRY.length})
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {BIBLIOGRAPHIC_REGISTRY.map((src) => (
                <div
                  key={src.id}
                  className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-1.5 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1 font-semibold text-emerald-700 dark:text-emerald-400">
                      <BookMarked className="w-3.5 h-3.5" />
                      {CLASSIFICATION_LABELS[src.classification]}
                    </span>
                    <span className="font-mono text-slate-400">{src.id}</span>
                  </div>
                  <div className="text-sm font-bold text-slate-900 dark:text-white">{src.title}</div>
                  <div className="text-slate-700 dark:text-slate-300">
                    {src.authorsOrBody} — {src.editionOrYear}
                  </div>
                  <div className="text-slate-500 dark:text-slate-400">
                    <strong>Portée :</strong> {src.sectionOrPage}
                  </div>
                  <div className="text-slate-600 dark:text-slate-400">{src.verificationNote}</div>
                  <div className="pt-1 font-mono text-sky-700 dark:text-sky-400 break-all">
                    {isSafeExternalUrl(src.identifierOrUrl) ? (
                      <a
                        href={src.identifierOrUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 hover:underline"
                      >
                        <span>{src.identifierOrUrl}</span>
                        <ExternalLink className="w-3 h-3" />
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
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex flex-wrap gap-1.5">
              {LIBRARY_CHAPTERS.map((chap) => (
                <button
                  key={chap.id}
                  type="button"
                  onClick={() => setChapterFilter(chap.id)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap cursor-pointer ${
                    chapterFilter === chap.id
                      ? 'bg-sky-600 border-sky-600 text-white'
                      : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-sky-300'
                  }`}
                >
                  {chap.label}
                </button>
              ))}
            </div>

            <div className="relative w-full md:w-72">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Filtrer les fiches..."
                className="w-full pl-9 pr-3 py-2 text-xs sm:text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-4 space-y-2.5">
              {filteredEntries.length === 0 ? (
                <div className="p-6 text-center bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-sm text-slate-500">
                  Aucune fiche ne correspond à votre filtre.
                </div>
              ) : (
                filteredEntries.map((entry) => {
                  const selected = entry.id === activeEntry.id;
                  const entryRead = readLibraryIds.includes(entry.id);
                  return (
                    <button
                      key={entry.id}
                      type="button"
                      onClick={() => onSelectEntryId(entry.id)}
                      className={`w-full text-left p-4 rounded-xl border transition-colors cursor-pointer ${
                        selected
                          ? 'bg-sky-50/70 dark:bg-sky-950/30 border-sky-400 dark:border-sky-700'
                          : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                        <span>{entry.chapterTitle}</span>
                        {entryRead && (
                          <span className="text-emerald-600 dark:text-emerald-400 font-medium">
                            ✓ Consultée
                          </span>
                        )}
                      </div>
                      <div className="mt-1 text-sm font-semibold text-slate-900 dark:text-white">
                        {entry.title}
                      </div>
                      <p className="mt-1 text-xs text-slate-600 dark:text-slate-400 line-clamp-2">
                        {entry.summary}
                      </p>
                    </button>
                  );
                })
              )}
            </div>

            <article className="lg:col-span-8 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 sm:p-8 space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-5 border-b border-slate-200 dark:border-slate-800">
                <div>
                  <div className="text-xs font-medium text-sky-700 dark:text-sky-400">
                    Domaine · {activeEntry.chapterTitle}
                  </div>
                  <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white mt-1">
                    {activeEntry.title}
                  </h2>
                </div>

                <button
                  type="button"
                  onClick={() => onToggleRead(activeEntry.id)}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border whitespace-nowrap shrink-0 cursor-pointer ${
                    isRead
                      ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300'
                      : 'border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200'
                  }`}
                >
                  {isRead ? <Check className="w-3.5 h-3.5" /> : <BookCheck className="w-3.5 h-3.5" />}
                  <span>{isRead ? 'Fiche marquée lue' : 'Marquer comme lue'}</span>
                </button>
              </div>

              <section className="space-y-2">
                <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  Définition et sens physique
                </h3>
                <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                  {activeEntry.definition}
                </p>
              </section>

              <section className="space-y-2">
                <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  Relation mathématique de référence
                </h3>
                <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                  <MathFormula
                    latex={activeEntry.formulaLatex}
                    block
                    caption="Équation de référence"
                    copyable
                  />
                </div>
              </section>

              <section className="space-y-2">
                <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  Symboles et unités SI
                </h3>
                <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-lg">
                  <table className="w-full text-xs text-left">
                    <thead className="bg-slate-50 dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800 text-slate-500">
                      <tr>
                        <th className="py-2 px-3 font-medium">Symbole</th>
                        <th className="py-2 px-3 font-medium">Signification</th>
                        <th className="py-2 px-3 font-medium">Unité SI</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                      {activeEntry.symbols.map((sym, idx) => (
                        <tr key={idx}>
                          <td className="py-2 px-3 font-mono">
                            <MathFormula latex={sym.symbol} />
                          </td>
                          <td className="py-2 px-3 text-slate-700 dark:text-slate-300">{sym.meaning}</td>
                          <td className="py-2 px-3 font-mono text-slate-600 dark:text-slate-400">{sym.unit}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <section className="space-y-2">
                  <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                    Hypothèses d’application
                  </h3>
                  <ul className="text-xs text-slate-700 dark:text-slate-300 space-y-1.5 list-disc pl-4">
                    {activeEntry.assumptions.map((a, i) => (
                      <li key={i}>{a}</li>
                    ))}
                  </ul>
                </section>
                <section className="space-y-2 text-xs text-slate-700 dark:text-slate-300">
                  <h3 className="font-semibold text-slate-500 dark:text-slate-400">
                    Domaine de validité et conventions de signe
                  </h3>
                  <p>
                    <strong>Domaine :</strong> {activeEntry.validityDomain}
                  </p>
                  <p>
                    <strong>Conventions :</strong> {activeEntry.signConvention}
                  </p>
                </section>
              </div>

              <section className="space-y-2">
                <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  Démonstration synthétique
                </h3>
                <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                  {activeEntry.derivation}
                </p>
              </section>

              <section className="p-4 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 space-y-2">
                <h3 className="text-xs font-semibold text-sky-700 dark:text-sky-400">
                  Exemple d’application calculé
                </h3>
                <p className="text-xs sm:text-sm text-slate-800 dark:text-slate-200 font-medium">
                  {activeEntry.solvedExample.statement}
                </p>
                <ol className="text-xs text-slate-600 dark:text-slate-300 list-decimal pl-4 space-y-1">
                  {activeEntry.solvedExample.solutionSteps.map((s, idx) => (
                    <li key={idx}>{s}</li>
                  ))}
                </ol>
                <div className="pt-1 text-xs font-mono font-semibold text-emerald-700 dark:text-emerald-400">
                  Résultat : {activeEntry.solvedExample.finalAnswer}
                </div>
              </section>

              {/* Verifiable Bibliographic Sources for this sheet */}
              <section className="space-y-2">
                <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  Sources documentaires vérifiables associées
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {activeEntry.structuredSources.map((src) => (
                    <div
                      key={src.id}
                      className="p-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 text-xs space-y-0.5"
                    >
                      <div className="font-semibold text-slate-900 dark:text-white">{src.title}</div>
                      <div className="text-slate-600 dark:text-slate-400">
                        {src.authorsOrBody} · {src.editionOrYear}
                      </div>
                      <div className="text-slate-500">{src.sectionOrPage}</div>
                      <div className="font-mono text-[11px] text-sky-700 dark:text-sky-400">
                        {src.identifierOrUrl}
                      </div>
                    </div>
                  ))}
                </div>
              </section>

              <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-4">
                <button
                  type="button"
                  onClick={() => setViewMode('registry')}
                  className="text-xs font-medium text-sky-700 dark:text-sky-400 hover:underline cursor-pointer"
                >
                  Ouvrir le registre complet des sources →
                </button>
                <div className="flex flex-wrap gap-2">
                  {activeEntry.opensPumpModule && (
                    <button
                      type="button"
                      onClick={onOpenPumpsModule}
                      className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 cursor-pointer"
                    >
                      <Gauge className="w-3.5 h-3.5" />
                      <span>Ouvrir le module Pompes</span>
                    </button>
                  )}
                  {activeEntry.calculatorTool && (
                    <button
                      type="button"
                      onClick={() => onOpenCalculatorTool(activeEntry.calculatorTool!)}
                      className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg bg-sky-600 hover:bg-sky-700 text-white cursor-pointer"
                    >
                      <Calculator className="w-3.5 h-3.5" />
                      <span>Tester dans le calculateur</span>
                    </button>
                  )}
                  {activeEntry.labExperiment && (
                    <button
                      type="button"
                      onClick={() => onOpenLabExperiment(activeEntry.labExperiment!)}
                      className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      <Activity className="w-3.5 h-3.5" />
                      <span>Expérimenter au laboratoire</span>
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
