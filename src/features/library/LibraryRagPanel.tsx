import { Calculator, Database, Gauge, Search, Table2 } from 'lucide-react';
import { EngineeringProject } from '../../core/models';
import { CalculatorToolId } from '../../physics/types';
import { searchLocalFluidKnowledge } from '../../services/rag/localRag';
import { MathFormula, MathText } from '../../components/scientific/MathFormula';

const RAG_QUICK_QUERIES = [
  'Colebrook-White rugosité acier',
  'NPSHa cavitation pompe Saker',
  'Coup de bélier Allievi Joukowsky',
  'Manning Strickler Froude ressaut',
  'Coude vanne singulière Idelchik',
  'Vanne régulation Kv Cv',
  'Bingham non newtonien rhéologie',
  'Cordier Thoma cavitation',
  'Poiseuille Stokes sédimentation Landau',
  'Compressible Mach Saint-Venant',
];

interface LibraryRagPanelProps {
  ragQuery: string;
  onChangeRagQuery: (q: string) => void;
  includeProjectInRag: boolean;
  onChangeIncludeProjectInRag: (val: boolean) => void;
  activeProject?: EngineeringProject;
  ragHits: ReturnType<typeof searchLocalFluidKnowledge>;
  onOpenEntry: (entryId: string) => void;
  onOpenTables: () => void;
  onOpenRegistry: () => void;
  onOpenPumpsModule: () => void;
  onOpenCalculatorTool: (toolId: CalculatorToolId) => void;
}

export function LibraryRagPanel({
  ragQuery,
  onChangeRagQuery,
  includeProjectInRag,
  onChangeIncludeProjectInRag,
  activeProject,
  ragHits,
  onOpenEntry,
  onOpenTables,
  onOpenRegistry,
  onOpenPumpsModule,
  onOpenCalculatorTool,
}: LibraryRagPanelProps) {
  return (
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
                onChange={(e) => onChangeIncludeProjectInRag(e.target.checked)}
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
            onChange={(e) => onChangeRagQuery(e.target.value)}
            placeholder="Rechercher un modèle, une norme, un fluide (ex. NPSHa, Colebrook, Venturi)..."
            className="w-full min-h-[44px] pl-10 pr-4 text-[17px] sm:text-[15px] rounded-xl border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)] focus:outline-none focus:border-[var(--tint)]"
          />
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible">
          {RAG_QUICK_QUERIES.map((q) => (
            <button
              key={q}
              type="button"
              onClick={() => onChangeRagQuery(q)}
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
                    <span aria-hidden="true">·</span>
                    <MathText text={hit.subtitle} />
                    <span aria-hidden="true">·</span>
                    <span>{hit.provenanceLabel}</span>
                  </div>
                  <h3 className="text-[17px] font-bold text-[var(--label)] mt-1">
                    <MathText text={hit.title} />
                  </h3>
                </div>

                <div className="flex flex-wrap gap-2">
                  {hit.entryId && (
                    <button
                      type="button"
                      onClick={() => onOpenEntry(hit.entryId!)}
                      className="press inline-flex items-center gap-1 min-h-[44px] px-3 text-[14px] font-medium rounded-xl border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)] cursor-pointer"
                    >
                      <span>Ouvrir la fiche</span>
                    </button>
                  )}
                  {hit.kind === 'engineering_table' && (
                    <button
                      type="button"
                      onClick={onOpenTables}
                      className="press inline-flex items-center gap-1.5 min-h-[44px] px-3 text-[14px] font-medium rounded-xl border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)] cursor-pointer"
                    >
                      <Table2 className="w-4 h-4" />
                      <span>Tables SI</span>
                    </button>
                  )}
                  {hit.kind === 'bibliography' && (
                    <button
                      type="button"
                      onClick={onOpenRegistry}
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
  );
}
