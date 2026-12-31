import React, { useState } from 'react';
import { BookMarked, ExternalLink, Globe, Plus, Trash2 } from 'lucide-react';
import { BibliographicSource, ReferenceClassification } from '../../core/models';
import { BIBLIOGRAPHIC_REGISTRY } from '../../data/formulas/libraryData';
import { UNIVERSITY_DISCIPLINE_SHEETS } from '../../data/formulas/universityDisciplinesData';
import { EXTERNAL_RESOURCES_CATALOG } from '../../data/library/externalCatalogData';
import { MathFormula } from '../../components/scientific/MathFormula';

const CLASSIFICATION_LABELS: Record<ReferenceClassification, string> = {
  textbook: 'Ouvrage universitaire',
  standard: 'Norme technique',
  manufacturer_manual: 'Manuel technique / constructeur',
  paper: 'Publication scientifique',
  institutional: 'Ressource institutionnelle',
};

interface LibraryRegistryPanelProps {
  customSources: BibliographicSource[];
  onAddCustomSource: (src: BibliographicSource) => void;
  onDeleteCustomSource: (id: string) => void;
}

export function LibraryRegistryPanel({
  customSources,
  onAddCustomSource,
  onDeleteCustomSource,
}: LibraryRegistryPanelProps) {
  const [showAddSource, setShowAddSource] = useState(false);
  const [srcTitle, setSrcTitle] = useState('');
  const [srcAuthors, setSrcAuthors] = useState('');
  const [srcYear, setSrcYear] = useState('');
  const [srcSection, setSrcSection] = useState('');
  const [srcUrl, setSrcUrl] = useState('');
  const [srcClass, setSrcClass] = useState<ReferenceClassification>('manufacturer_manual');
  const [srcNote] = useState('');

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
    setShowAddSource(false);
  };

  const isSafeExternalUrl = (val: string) => /^https?:\/\//i.test(val);

  return (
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
                  <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[13px] font-semibold text-[var(--warn)]">
                    <span>Saisie utilisateur</span>
                    <span className="text-[var(--label-2)] font-normal">{CLASSIFICATION_LABELS[src.classification]}</span>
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
                  {src.authorsOrBody} — {src.editionOrYear} — {src.sectionOrPage}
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
                <strong className="text-[var(--label)]">Portée :</strong> {src.sectionOrPage} — {src.verificationNote}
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

      <div className="space-y-2">
        <div className="px-1 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-[13px] font-medium text-[var(--label-2)]">
            Fiches universitaires interdisciplinaires ({UNIVERSITY_DISCIPLINE_SHEETS.length})
          </h2>
          <span className="text-[12px] font-medium text-emerald-700 dark:text-emerald-400">
            Disponibles hors ligne
          </span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {UNIVERSITY_DISCIPLINE_SHEETS.map((sheet) => (
            <div
              key={sheet.id}
              className="rounded-2xl border border-[var(--separator)] bg-[var(--surface)] p-4 space-y-2"
            >
              <div className="flex flex-wrap items-center justify-between gap-1.5 text-[11px] font-mono">
                <span className="font-semibold text-[var(--tint)]">{sheet.discipline}</span>
                <span className="px-2 py-0.5 rounded bg-[var(--surface-2)] border border-[var(--separator)] text-[var(--label-2)]">
                  {sheet.level}
                </span>
              </div>
              <div className="text-[15px] font-bold text-[var(--label)]">{sheet.title}</div>
              <p className="text-[13px] text-[var(--label-2)] leading-snug">{sheet.description}</p>
              <div className="rounded-xl border border-[var(--separator)] bg-[var(--surface-2)] px-3 py-2 overflow-x-auto">
                <MathFormula latex={sheet.formulaLatex} block align="left" />
              </div>
              <p className="text-[12px] text-[var(--label-2)]">
                <strong className="text-[var(--label)]">Variables :</strong> {sheet.variables}
              </p>
              <p className="text-[12px] text-[var(--label-2)]">
                <strong className="text-[var(--label)]">Validité :</strong> {sheet.validityNote}
              </p>
            </div>
          ))}
        </div>
      </div>

      <div className="space-y-2">
        <div className="px-1 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-[13px] font-medium text-[var(--label-2)]">
            Catalogue externe en libre accès ({EXTERNAL_RESOURCES_CATALOG.length})
          </h2>
          <span className="inline-flex items-center gap-1.5 text-[12px] font-medium text-amber-700 dark:text-amber-300">
            <Globe className="w-3.5 h-3.5" aria-hidden="true" />
            En ligne uniquement — non inclus hors ligne
          </span>
        </div>
        <div className="group-list">
          {EXTERNAL_RESOURCES_CATALOG.map((ext) => (
            <div key={ext.id} className="p-4 sm:p-5 space-y-1.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[var(--tint)]">
                  <Globe className="w-4 h-4" aria-hidden="true" />
                  {ext.resourceType}
                </span>
                <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-mono">
                  <span className="px-2 py-0.5 rounded bg-[var(--surface-2)] border border-[var(--separator)] text-[var(--label-2)]">
                    {ext.language.toUpperCase()}
                  </span>
                  <span className="px-2 py-0.5 rounded bg-[var(--surface-2)] border border-[var(--separator)] text-[var(--label-2)]">
                    {ext.level}
                  </span>
                  <span className="px-2 py-0.5 rounded bg-amber-500/10 border border-amber-500/30 text-amber-700 dark:text-amber-300">
                    En ligne
                  </span>
                </div>
              </div>
              <div className="text-[16px] font-bold text-[var(--label)]">{ext.title}</div>
              <div className="text-[13px] text-[var(--label)]">
                {ext.authorOrOrg} — {ext.discipline}
              </div>
              <p className="text-[13px] text-[var(--label-2)] leading-relaxed">{ext.description}</p>
              <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[12px]">
                <span className="text-[var(--label-2)]">
                  <strong className="text-[var(--label)]">Licence :</strong> {ext.license}
                </span>
                {isSafeExternalUrl(ext.url) && (
                  <a
                    href={ext.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-mono text-[var(--tint)] hover:underline"
                  >
                    <span>Ouvrir la ressource</span>
                    <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                  </a>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
