import { useMemo, useState } from 'react';
import { BookMarked, Search, Table2 } from 'lucide-react';
import {
  DIMENSIONLESS_NUMBERS_TABLE,
  DimensionlessNumberRow,
  ENGINEERING_TABLES_CATALOG,
  EngineeringStandardRow,
  EngineeringTableId,
  FLUID_THERMOPHYSICAL_TABLE,
  FluidThermophysicalRow,
  PIPE_ROUGHNESS_TABLE,
  PipeRoughnessRow,
  SINGULAR_LOSSES_TABLE,
  SingularLossRow,
  STANDARDS_NORMS_TABLE,
} from '../../data/formulas/engineeringTablesData';
import { MathText, stripMathDelimiters } from '../../components/scientific/MathFormula';
import { EngineeringColumn, EngineeringDataTable } from '../../components/ui/data-table';

interface LibraryTablesPanelProps {
  onOpenRegistry: () => void;
}

export function LibraryTablesPanel({ onOpenRegistry }: LibraryTablesPanelProps) {
  const [activeTable, setActiveTable] = useState<EngineeringTableId>('roughness');
  const [filterText, setFilterText] = useState('');

  const meta =
    ENGINEERING_TABLES_CATALOG.find((t) => t.id === activeTable) ||
    ENGINEERING_TABLES_CATALOG[0];

  const q = filterText.trim().toLowerCase();

  const matchesQuery = (...fields: Array<string | number>) => {
    if (!q) return true;
    return fields.some((f) => stripMathDelimiters(String(f)).toLowerCase().includes(q));
  };

  const filteredRoughness = useMemo(
    () =>
      PIPE_ROUGHNESS_TABLE.filter((r) =>
        matchesQuery(r.material, r.roughnessMmLabel, r.regimeNote, r.standardOrSource)
      ),
    [q]
  );

  const filteredSingular = useMemo(
    () =>
      SINGULAR_LOSSES_TABLE.filter((r) =>
        matchesQuery(r.component, r.geometryOrCondition, r.kRange, r.source)
      ),
    [q]
  );

  const filteredDimensionless = useMemo(
    () =>
      DIMENSIONLESS_NUMBERS_TABLE.filter((r) =>
        matchesQuery(
          r.name,
          r.symbolLatex,
          r.physicalRatio,
          r.criticalThreshold,
          r.domain
        )
      ),
    [q]
  );

  const filteredFluids = useMemo(
    () =>
      FLUID_THERMOPHYSICAL_TABLE.filter((r) =>
        matchesQuery(r.fluid, r.phase, r.vaporOrSoundLabel, r.source)
      ),
    [q]
  );

  const filteredStandards = useMemo(
    () =>
      STANDARDS_NORMS_TABLE.filter((r) =>
        matchesQuery(
          r.code,
          r.organization,
          r.domain,
          r.scopeAndEquations,
          r.applicationInFluidLab
        )
      ),
    [q]
  );

  const roughnessColumns: EngineeringColumn<PipeRoughnessRow>[] = [
    {
      id: 'material',
      header: 'Matériau & état de paroi',
      isRowHeader: true,
      sortValue: (r) => r.material,
      cell: (r) => <MathText text={r.material} />,
    },
    {
      id: 'eps_mm',
      header: <MathText text={'Rugosité $\\varepsilon$'} />,
      unit: 'mm',
      numeric: true,
      sortValue: (r) => r.roughnessMmNumeric,
      cell: (r) => <MathText text={r.roughnessMmLabel} />,
    },
    {
      id: 'eps_m',
      header: <MathText text={'Valeur SI $\\varepsilon$'} />,
      unit: 'm',
      numeric: true,
      sortValue: (r) => r.roughnessMmNumeric,
      cell: (r) => <MathText text={r.roughnessMetersLabel} />,
    },
    {
      id: 'note',
      header: 'Régime & observation',
      cell: (r) => (
        <span className="text-[var(--label-2)]">
          <MathText text={r.regimeNote} />
        </span>
      ),
    },
    {
      id: 'source',
      header: 'Référence',
      sortValue: (r) => r.standardOrSource,
      cell: (r) => <span className="text-[var(--tint)] font-medium">{r.standardOrSource}</span>,
    },
  ];

  const singularColumns: EngineeringColumn<SingularLossRow>[] = [
    {
      id: 'component',
      header: 'Élément hydraulique',
      isRowHeader: true,
      sortValue: (r) => r.component,
      cell: (r) => <MathText text={r.component} />,
    },
    {
      id: 'geom',
      header: 'Condition géométrique',
      cell: (r) => (
        <span className="text-[var(--label-2)]">
          <MathText text={r.geometryOrCondition} />
        </span>
      ),
    },
    {
      id: 'k_nom',
      header: <MathText text="$K$ nominal" />,
      numeric: true,
      sortValue: (r) => r.kNominal,
      cell: (r) => r.kNominal.toFixed(2),
    },
    {
      id: 'k_range',
      header: 'Plage / Relation',
      numeric: true,
      cell: (r) => <MathText text={`$${r.formulaLatex}$`} />,
    },
    {
      id: 'source',
      header: 'Source',
      sortValue: (r) => r.source,
      cell: (r) => <span className="text-[var(--tint)] font-medium">{r.source}</span>,
    },
  ];

  const dimensionlessColumns: EngineeringColumn<DimensionlessNumberRow>[] = [
    {
      id: 'name',
      header: 'Grandeur adimensionnelle',
      isRowHeader: true,
      sortValue: (r) => r.name,
      cell: (r) => <MathText text={r.name} />,
    },
    {
      id: 'symbol',
      header: 'Symbole',
      cell: (r) => (
        <span className="font-semibold text-[var(--tint)]">
          <MathText text={r.symbolLatex} />
        </span>
      ),
    },
    {
      id: 'formula',
      header: 'Définition mathématique',
      cell: (r) => <MathText text={r.formulaLatex} />,
    },
    {
      id: 'ratio',
      header: 'Rapport physique',
      cell: (r) => (
        <span className="text-[var(--label-2)]">
          <MathText text={r.physicalRatio} />
        </span>
      ),
    },
    {
      id: 'threshold',
      header: 'Seuils & régimes critiques',
      cell: (r) => <MathText text={r.criticalThreshold} />,
    },
  ];

  const fluidColumns: EngineeringColumn<FluidThermophysicalRow>[] = [
    {
      id: 'fluid',
      header: 'Fluide & état de référence',
      isRowHeader: true,
      sortValue: (r) => r.fluid,
      cell: (r) => <MathText text={r.fluid} />,
    },
    {
      id: 'rho',
      header: <MathText text={'$\\rho$'} />,
      unit: 'kg/m³',
      numeric: true,
      sortValue: (r) => r.densityKgM3,
      cell: (r) => r.densityKgM3.toLocaleString('fr-FR', { maximumFractionDigits: 3 }),
    },
    {
      id: 'mu',
      header: <MathText text={'$\\mu$'} />,
      unit: 'Pa·s',
      numeric: true,
      sortValue: (r) => r.dynamicViscosityNumeric,
      cell: (r) => <MathText text={r.dynamicViscosityLabel} />,
    },
    {
      id: 'nu',
      header: <MathText text={'$\\nu$'} />,
      unit: 'm²/s',
      numeric: true,
      sortValue: (r) => r.dynamicViscosityNumeric / r.densityKgM3,
      cell: (r) => <MathText text={r.kinematicViscosityLabel} />,
    },
    {
      id: 'pv_c',
      header: <MathText text="$p_v$ ou $c$" />,
      cell: (r) => <MathText text={r.vaporOrSoundLabel} />,
    },
    {
      id: 'source',
      header: 'Source',
      sortValue: (r) => r.source,
      cell: (r) => <span className="text-[var(--tint)] font-medium">{r.source}</span>,
    },
  ];

  const standardColumns: EngineeringColumn<EngineeringStandardRow>[] = [
    {
      id: 'code',
      header: 'Norme / Ouvrage',
      isRowHeader: true,
      sortValue: (r) => r.code,
      cell: (r) => <span className="text-[var(--tint)] font-semibold">{r.code}</span>,
    },
    {
      id: 'org',
      header: 'Organisme',
      sortValue: (r) => r.organization,
      cell: (r) => r.organization,
    },
    {
      id: 'domain',
      header: 'Domaine technique',
      sortValue: (r) => r.domain,
      cell: (r) => <MathText text={r.domain} />,
    },
    {
      id: 'scope',
      header: 'Équations & portée normative',
      cell: (r) => <MathText text={r.scopeAndEquations} />,
    },
    {
      id: 'app',
      header: 'Usage dans FLUIDLAB',
      cell: (r) => (
        <span className="text-[var(--label-2)]">
          <MathText text={r.applicationInFluidLab} />
        </span>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      {/* Table switcher & search */}
      <div className="bg-[var(--surface)] border border-[var(--separator)] rounded-[14px] p-4 sm:p-5 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <h2 className="text-[17px] font-semibold text-[var(--label)] flex items-center gap-2">
              <Table2 className="w-4 h-4 text-[var(--tint)]" />
              <span>Abaques &amp; tables d’ingénierie (Système International)</span>
            </h2>
            <p className="text-[13px] text-[var(--label-2)] mt-0.5">
              Constantes vérifiées prêtes pour le dimensionnement : rugosités, singularités, adimensionnels, fluides NIST/IAPWS et normes.
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenRegistry}
            className="press inline-flex items-center gap-1.5 min-h-[40px] px-3.5 text-[13px] font-medium rounded-xl border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--tint)] cursor-pointer shrink-0"
          >
            <BookMarked className="w-4 h-4" />
            <span>Registre bibliographique</span>
          </button>
        </div>

        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 lg:flex-wrap lg:overflow-visible">
            {ENGINEERING_TABLES_CATALOG.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveTable(item.id);
                  setFilterText('');
                }}
                className={`press min-h-[40px] px-3 text-[13px] font-medium rounded-xl border whitespace-nowrap shrink-0 cursor-pointer ${
                  activeTable === item.id
                    ? 'bg-[var(--tint)]/10 border-[var(--tint)] text-[var(--tint)]'
                    : 'bg-[var(--surface-2)] border-[var(--separator)] text-[var(--label-2)]'
                }`}
              >
                <MathText text={item.title} />
              </button>
            ))}
          </div>

          <div className="relative w-full lg:w-64 shrink-0">
            <Search className="w-4 h-4 text-[var(--label-2)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              inputMode="search"
              value={filterText}
              onChange={(e) => setFilterText(e.target.value)}
              placeholder="Filtrer cette table..."
              className="w-full min-h-[40px] pl-9 pr-3 text-[14px] rounded-xl border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)] focus:outline-none focus:border-[var(--tint)]"
            />
          </div>
        </div>
      </div>

      {/* Active table card */}
      <div className="space-y-2">
        <div className="px-1 flex flex-wrap items-center justify-between gap-2 text-[13px] text-[var(--label-2)]">
          <MathText text={meta.subtitle} />
          <span className="font-mono text-[12px]">Sources : {meta.sourceSummary}</span>
        </div>

        {activeTable === 'roughness' && (
          <EngineeringDataTable
            data={filteredRoughness}
            columns={roughnessColumns}
            getRowKey={(r) => r.id}
            caption="Table de rugosité absolue des conduites en millimètres et mètres (SI)."
            toolbarLabel={`Rugosité des conduites (${filteredRoughness.length} matériaux)`}
            toolbarMeta="Triable par matériau ou rugosité"
          />
        )}

        {activeTable === 'singular_losses' && (
          <EngineeringDataTable
            data={filteredSingular}
            columns={singularColumns}
            getRowKey={(r) => r.id}
            caption="Coefficients de pertes de charge singulières K pour coudes, vannes, entrées et élargissements."
            toolbarLabel={`Pertes singulières (${filteredSingular.length} composants)`}
            toolbarMeta="Δh_s = K · v² / (2g)"
          />
        )}

        {activeTable === 'dimensionless' && (
          <EngineeringDataTable
            data={filteredDimensionless}
            columns={dimensionlessColumns}
            getRowKey={(r) => r.id}
            caption="Nombres sans dimension utilisés en similitude, hydrodynamique, turbulence et turbomachines."
            toolbarLabel={`Nombres adimensionnels (${filteredDimensionless.length} critères)`}
            toolbarMeta="Théorème Π de Buckingham"
          />
        )}

        {activeTable === 'fluids_si' && (
          <EngineeringDataTable
            data={filteredFluids}
            columns={fluidColumns}
            getRowKey={(r) => r.id}
            caption="Propriétés thermophysiques de référence en unités SI."
            toolbarLabel={`Fluides SI (${filteredFluids.length} états)`}
            toolbarMeta="IAPWS-95 / NIST Chemistry WebBook"
          />
        )}

        {activeTable === 'standards' && (
          <EngineeringDataTable
            data={filteredStandards}
            columns={standardColumns}
            getRowKey={(r) => r.id}
            caption="Normes ISO, CEI, API, EN et ouvrages de référence en mécanique des fluides."
            toolbarLabel={`Référentiel normatif (${filteredStandards.length} textes)`}
            toolbarMeta="Ingénierie & essais de réception"
          />
        )}
      </div>
    </div>
  );
}
