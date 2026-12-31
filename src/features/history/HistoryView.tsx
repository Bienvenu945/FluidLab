import React, { useState } from 'react';
import {
  ArrowUpRight,
  CheckCircle2,
  Cog,
  Download,
  FileText,
  FolderKanban,
  Plus,
  RotateCw,
  Trash2,
  Upload,
  XCircle,
} from 'lucide-react';
import { EngineeringProject } from '../../core/models';
import { CalculationOutput } from '../../physics/types';
import { formatScientific } from '../../physics/units/units';
import {
  exportProjectToJson,
  FluidLabState,
  getActiveProject,
  parseImportedProjectJson,
  TpReportRecord,
} from '../../services/storage/localStore';
import { MathText } from '../../components/scientific/MathFormula';

interface HistoryViewProps {
  state: FluidLabState;
  onSelectProject: (id: string) => void;
  onCreateProject: (name: string, author: string, affiliation: string, description: string) => void;
  onUpdateActiveProjectMeta: (patch: Partial<Pick<EngineeringProject, 'name' | 'author' | 'affiliation' | 'description'>>) => void;
  onImportProject: (project: EngineeringProject) => void;
  onDeleteProject: (id: string) => void;
  onReloadCalculation: (calc: CalculationOutput) => void;
  onDeleteCalculation: (id: string) => void;
  onDeleteSnapshot: (id: string) => void;
  onOpenPumpStudy?: (studyId: string) => void;
  onOpenTpReport?: (report: TpReportRecord) => void;
}

export function HistoryView({
  state,
  onSelectProject,
  onCreateProject,
  onUpdateActiveProjectMeta,
  onImportProject,
  onDeleteProject,
  onReloadCalculation,
  onDeleteCalculation,
  onDeleteSnapshot,
  onOpenPumpStudy,
  onOpenTpReport,
}: HistoryViewProps) {
  const [tab, setTab] = useState<'projects' | 'machines' | 'calculations' | 'snapshots' | 'attempts'>('projects');
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [newName, setNewName] = useState('');
  const [newAuthor, setNewAuthor] = useState(state.settings.userName || '');
  const [newAffiliation, setNewAffiliation] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [importError, setImportError] = useState<string | null>(null);

  const activeProject = getActiveProject(state);

  const fmt = (val: number) =>
    formatScientific(val, state.settings.decimals, state.settings.useFrenchComma);

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    onCreateProject(newName.trim(), newAuthor.trim(), newAffiliation.trim(), newDesc.trim());
    setNewName('');
    setNewDesc('');
    setShowCreateForm(false);
  };

  const handleExportActiveProject = () => {
    const json = exportProjectToJson(activeProject);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    const safeName = activeProject.name.replace(/[^a-z0-9_-]/gi, '_').slice(0, 50).toLowerCase() || 'projet_fluidlab';
    a.download = `${safeName}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImportError(null);
    try {
      if (file.size > 4_000_000) {
        setImportError('Fichier JSON trop volumineux (limite de sécurité : 4 Mo).');
        return;
      }
      const text = await file.text();
      const parsed = parseImportedProjectJson(text);
      if (!parsed) {
        setImportError('Fichier JSON invalide ou incompatible avec le schéma FLUIDLAB.');
        return;
      }
      onImportProject(parsed);
    } catch {
      setImportError('Impossible de lire le fichier sélectionné.');
    } finally {
      e.target.value = '';
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            Projets d’ingénierie & Historique traçable
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Organisez vos jeux de mesures, études de pompes et calculs SI par projet ; exportez ou rechargez un dossier complet en JSON.
          </p>
        </div>
        <div className="text-xs font-mono text-sky-700 dark:text-sky-400">
          Projet actif : {activeProject.name}
        </div>
      </div>

      <div className="flex flex-wrap gap-1.5 p-1 bg-slate-200/70 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl w-fit">
        {[
          { id: 'projects' as const, label: `Projets (${state.projects.length})` },
          {
            id: 'machines' as const,
            label: `Machines & Rapports (${activeProject.pumpStudies.length + state.tpReports.length})`,
          },
          { id: 'calculations' as const, label: `Calculs (${state.calculations.length})` },
          { id: 'snapshots' as const, label: `Relevés banc (${state.labSnapshots.length})` },
          { id: 'attempts' as const, label: `Exercices (${state.exerciseAttempts.length})` },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`px-3.5 py-2 text-xs sm:text-sm font-medium rounded-lg transition-colors cursor-pointer ${
              tab === t.id
                ? 'bg-white dark:bg-slate-800 text-sky-700 dark:text-sky-300 shadow-sm'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'projects' && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setShowCreateForm((v) => !v)}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg bg-sky-600 hover:bg-sky-700 text-white cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Nouveau projet</span>
              </button>
              <button
                type="button"
                onClick={handleExportActiveProject}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Exporter projet actif (.json)</span>
              </button>
              <label className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer">
                <Upload className="w-3.5 h-3.5" />
                <span>Importer projet (.json)</span>
                <input type="file" accept=".json,application/json" onChange={handleImportFile} className="hidden" />
              </label>
            </div>
          </div>

          {importError && (
            <div className="p-3 rounded-lg border border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/30 text-xs text-rose-800 dark:text-rose-200">
              {importError}
            </div>
          )}

          {showCreateForm && (
            <form
              onSubmit={handleCreateSubmit}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4"
            >
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                Créer un nouveau projet d’étude
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                <div>
                  <label htmlFor="hist-new-name" className="block text-slate-500 mb-1">
                    Nom du projet *
                  </label>
                  <input
                    id="hist-new-name"
                    type="text"
                    required
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    placeholder="Ex. Station pompage secteur Nord"
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
                  />
                </div>
                <div>
                  <label htmlFor="hist-new-author" className="block text-slate-500 mb-1">
                    Responsable / Auteur
                  </label>
                  <input
                    id="hist-new-author"
                    type="text"
                    value={newAuthor}
                    onChange={(e) => setNewAuthor(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
                  />
                </div>
                <div>
                  <label htmlFor="hist-new-affiliation" className="block text-slate-500 mb-1">
                    Laboratoire / Organisme
                  </label>
                  <input
                    id="hist-new-affiliation"
                    type="text"
                    value={newAffiliation}
                    onChange={(e) => setNewAffiliation(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
                  />
                </div>
              </div>
              <div>
                <label htmlFor="hist-new-desc" className="block text-xs text-slate-500 mb-1">
                  Objet de l’étude
                </label>
                <textarea
                  id="hist-new-desc"
                  rows={2}
                  value={newDesc}
                  onChange={(e) => setNewDesc(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowCreateForm(false)}
                  className="px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 cursor-pointer"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="px-3 py-1.5 text-xs font-medium rounded-lg bg-sky-600 text-white cursor-pointer"
                >
                  Créer et activer
                </button>
              </div>
            </form>
          )}

          {/* Active Project Metadata Editor */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
              <FolderKanban className="w-4 h-4 text-sky-600" />
              <span>Métadonnées du projet actif</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div>
                <label htmlFor="hist-active-name" className="block text-slate-500 mb-1">
                  Nom du projet
                </label>
                <input
                  id="hist-active-name"
                  type="text"
                  value={activeProject.name}
                  onChange={(e) => onUpdateActiveProjectMeta({ name: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
                />
              </div>
              <div>
                <label htmlFor="hist-active-author" className="block text-slate-500 mb-1">
                  Auteur
                </label>
                <input
                  id="hist-active-author"
                  type="text"
                  value={activeProject.author}
                  onChange={(e) => onUpdateActiveProjectMeta({ author: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
                />
              </div>
              <div>
                <label htmlFor="hist-active-affiliation" className="block text-slate-500 mb-1">
                  Affiliation / Service
                </label>
                <input
                  id="hist-active-affiliation"
                  type="text"
                  value={activeProject.affiliation}
                  onChange={(e) => onUpdateActiveProjectMeta({ affiliation: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
                />
              </div>
            </div>
            <div className="text-xs">
              <label htmlFor="hist-active-desc" className="block text-slate-500 mb-1">
                Description / Notes d’étude
              </label>
              <textarea
                id="hist-active-desc"
                rows={2}
                value={activeProject.description}
                onChange={(e) => onUpdateActiveProjectMeta({ description: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
              />
            </div>
          </div>

          {/* All Projects List */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {state.projects.map((proj) => {
              const isActive = proj.id === activeProject.id;
              return (
                <div
                  key={proj.id}
                  className={`p-5 rounded-xl border bg-white dark:bg-slate-900 space-y-2 ${
                    isActive
                      ? 'border-sky-400 dark:border-sky-600'
                      : 'border-slate-200 dark:border-slate-800'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-sm font-bold text-slate-900 dark:text-white">
                        {proj.name}
                      </div>
                      <div className="text-xs text-slate-500">
                        {proj.author || 'Auteur non renseigné'} — Mis à jour le{' '}
                        {new Date(proj.updatedAt).toLocaleDateString('fr-FR')}
                      </div>
                    </div>
                    {isActive && (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-sky-700 dark:text-sky-400">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Actif
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-2">
                    {proj.description || 'Aucune description.'}
                  </p>
                  <div className="pt-2 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 dark:border-slate-800 text-xs">
                    <span className="flex flex-wrap gap-x-3 gap-y-0.5 font-mono text-slate-500">
                      <span>{proj.datasets.length} jeux</span>
                      <span>{proj.pumpStudies.length} pompes</span>
                      <span>{proj.calculations.length} calculs</span>
                    </span>
                    <div className="flex items-center gap-2">
                      {!isActive && (
                        <button
                          type="button"
                          onClick={() => onSelectProject(proj.id)}
                          className="px-2.5 py-1 rounded-lg bg-sky-600 text-white font-medium cursor-pointer"
                        >
                          Ouvrir
                        </button>
                      )}
                      {state.projects.length > 1 && (
                        <button
                          type="button"
                          onClick={() => onDeleteProject(proj.id)}
                          className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer"
                          aria-label={`Supprimer ${proj.name}`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {tab === 'machines' && (
        <div className="space-y-5">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl divide-y divide-slate-200 dark:divide-slate-800">
            <div className="px-5 py-3.5 flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
              <Cog className="w-4 h-4 text-sky-600" />
              <span>Études de pompes rattachées à « {activeProject.name} »</span>
            </div>
            {activeProject.pumpStudies.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-500">
                Aucune étude de pompe enregistrée dans ce projet.
              </div>
            ) : (
              activeProject.pumpStudies.map((p) => (
                <div key={p.id} className="p-4 flex items-center justify-between gap-4">
                  <div>
                    <div className="text-sm font-semibold text-slate-900 dark:text-white">
                      {p.name}
                    </div>
                    <div className="flex flex-wrap gap-x-3 gap-y-0.5 text-xs text-slate-500 font-mono">
                      <span>{p.manufacturer || 'Constructeur N/C'}</span>
                      <span>{p.points.length} points</span>
                      <span>{p.ratedSpeedRpm ?? 'N/C'} tr/min</span>
                    </div>
                  </div>
                  {onOpenPumpStudy && (
                    <button
                      type="button"
                      onClick={() => onOpenPumpStudy(p.id)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium rounded-lg border border-sky-200 dark:border-sky-800 text-sky-700 dark:text-sky-300 cursor-pointer"
                    >
                      <span>Ouvrir</span>
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              ))
            )}
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl divide-y divide-slate-200 dark:divide-slate-800">
            <div className="px-5 py-3.5 flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
              <FileText className="w-4 h-4 text-sky-600" />
              <span>Rapports techniques, Turbines, Compresseurs &amp; TP sauvegardés</span>
            </div>
            {state.tpReports.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-500">
                Aucun rapport technique archivé pour le moment.
              </div>
            ) : (
              state.tpReports.map((rep) => (
                <div key={rep.id} className="p-4 flex items-center justify-between gap-4">
                  <div>
                    <div className="text-sm font-semibold text-slate-900 dark:text-white">
                      {rep.title}
                    </div>
                    <div className="flex flex-wrap gap-x-3 gap-y-0.5 text-xs text-slate-500 font-mono">
                      <span>{rep.experimentType}</span>
                      <span>{rep.date}</span>
                      {rep.machineSnapshot && (
                        <span>
                          Machine 3D : {rep.machineSnapshot.machineLabelFr} ({rep.machineSnapshot.bomRows.length} pièces)
                        </span>
                      )}
                    </div>
                  </div>
                  {onOpenTpReport && (
                    <button
                      type="button"
                      onClick={() => onOpenTpReport(rep)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium rounded-lg border border-sky-200 dark:border-sky-800 text-sky-700 dark:text-sky-300 cursor-pointer"
                    >
                      <span>Ouvrir le dossier</span>
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {tab === 'calculations' && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl divide-y divide-slate-200 dark:divide-slate-800">
          {state.calculations.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">
              Aucun calcul sauvegardé dans le projet « {activeProject.name} ».
            </div>
          ) : (
            state.calculations.map((calc) => (
              <div key={calc.id} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    {calc.model.name} (v{calc.model.version}) — {new Date(calc.timestamp).toLocaleString('fr-FR')}
                  </div>
                  <div className="text-base font-semibold text-slate-900 dark:text-white">
                    {calc.toolTitle} — <MathText text={calc.primaryResult.label} /> :{' '}
                    <span className="font-mono text-sky-700 dark:text-sky-400">
                      {fmt(calc.primaryResult.value)} {calc.primaryResult.unit}
                    </span>
                  </div>
                  <div className="text-xs font-mono text-slate-600 dark:text-slate-400 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                    <span>Entrées :</span>
                    {calc.inputs.map((i, idx) => (
                      <span key={i.id} className="inline-flex items-center gap-1">
                        {idx > 0 && <span aria-hidden="true">·</span>}
                        <MathText text={i.label} />={fmt(i.value)} {i.unit}
                      </span>
                    ))}
                  </div>
                </div>
                <div className="flex flex-wrap gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => onReloadCalculation(calc)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-sky-200 dark:border-sky-800 text-sky-700 dark:text-sky-300 hover:bg-sky-50 dark:hover:bg-sky-950/40 cursor-pointer"
                  >
                    <RotateCw className="w-3.5 h-3.5" />
                    <span>Recharger</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteCalculation(calc.id)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 hover:text-rose-600 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Supprimer</span>
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {tab === 'snapshots' && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl divide-y divide-slate-200 dark:divide-slate-800">
          {state.labSnapshots.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">
              Aucun relevé enregistré depuis le banc d’essai 1D.
            </div>
          ) : (
            state.labSnapshots.map((snap) => (
              <div key={snap.id} className="p-5 flex items-center justify-between gap-4">
                <div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    {snap.experimentTitle} — {new Date(snap.timestamp).toLocaleString('fr-FR')}
                  </div>
                  <div className="mt-1 text-sm font-mono text-slate-900 dark:text-white">
                    {snap.summary}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onDeleteSnapshot(snap.id)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 hover:text-rose-600 shrink-0 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Supprimer</span>
                </button>
              </div>
            ))
          )}
        </div>
      )}

      {tab === 'attempts' && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl divide-y divide-slate-200 dark:divide-slate-800">
          {state.exerciseAttempts.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">
              Aucune tentative d’exercice enregistrée pour le moment.
            </div>
          ) : (
            state.exerciseAttempts.map((att) => (
              <div key={att.id} className="p-4 flex items-center justify-between gap-4">
                <div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    {new Date(att.timestamp).toLocaleString('fr-FR')}
                  </div>
                  <div className="text-sm font-medium text-slate-900 dark:text-white">
                    {att.exerciseTitle}
                  </div>
                  <div className="text-xs text-slate-600 dark:text-slate-400">
                    Réponse soumise : {att.submittedAnswer}
                  </div>
                </div>
                <span
                  className={`inline-flex items-center gap-1 text-xs font-semibold shrink-0 ${
                    att.isCorrect ? 'text-emerald-600' : 'text-rose-600'
                  }`}
                >
                  {att.isCorrect ? (
                    <>
                      <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Validée</span>
                    </>
                  ) : (
                    <>
                      <XCircle className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>À revoir</span>
                    </>
                  )}
                </span>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
