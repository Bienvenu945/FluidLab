import { MathText } from '../../components/scientific/MathFormula';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../../components/ui/card';
import { EngineeringDataTable, type EngineeringColumn } from '../../components/ui/data-table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../../components/ui/tabs';
import { solveHardyCrossNetwork } from '../../physics/calculations/hardyCross';

type HardyCrossSolved = ReturnType<typeof solveHardyCrossNetwork>;
type PipeRow = HardyCrossSolved['pipes'][number];
type NodeRow = HardyCrossSolved['nodes'][number];
type IterationRow = HardyCrossSolved['history'][number];

interface NetworkResultsTablesProps {
  resultTab: 'pipes' | 'nodes' | 'iterations';
  onChangeResultTab: (tab: 'pipes' | 'nodes' | 'iterations') => void;
  solved: HardyCrossSolved;
  fmt: (val: number, d?: number) => string;
}

export function NetworkResultsTables({
  resultTab,
  onChangeResultTab,
  solved,
  fmt,
}: NetworkResultsTablesProps) {
  const tabs = [
    { id: 'pipes' as const, label: 'Conduites', detail: solved.pipes.length },
    { id: 'nodes' as const, label: 'Nœuds', detail: solved.nodes.length },
    { id: 'iterations' as const, label: 'Convergence', detail: solved.history.length },
  ];

  const pipeColumns: EngineeringColumn<PipeRow>[] = [
    {
      id: 'pipe-id',
      header: 'Conduite',
      align: 'left',
      isRowHeader: true,
      sortValue: (p) => p.id,
      cell: (p) => p.id,
    },
    {
      id: 'direction',
      header: 'Sens orienté',
      align: 'left',
      cell: (p) => (
        <span className="text-[var(--label-2)]">
          {p.flowLs >= 0 ? `${p.fromNodeId} → ${p.toNodeId}` : `${p.toNodeId} → ${p.fromNodeId} (inversé)`}
        </span>
      ),
    },
    {
      id: 'flow',
      header: <MathText text={'Débit $Q$'} />,
      unit: 'L/s',
      numeric: true,
      sortValue: (p) => Math.abs(p.flowLs),
      cell: (p) => fmt(p.flowLs, 2),
      cellClassName: () => 'font-semibold text-[var(--tint)]',
    },
    {
      id: 'velocity',
      header: <MathText text={'Vitesse $v$'} />,
      unit: 'm/s',
      numeric: true,
      sortValue: (p) => p.velocityMs,
      cell: (p) => fmt(p.velocityMs, 2),
    },
    {
      id: 'reynolds',
      header: <MathText text={'Reynolds $Re$'} />,
      numeric: true,
      sortValue: (p) => p.reynolds,
      cell: (p) => fmt(p.reynolds, 0),
    },
    {
      id: 'friction',
      header: <MathText text={'Facteur $f$'} />,
      numeric: true,
      sortValue: (p) => p.frictionFactor,
      cell: (p) => fmt(p.frictionFactor, 4),
    },
    {
      id: 'head-loss',
      header: <MathText text={'Perte $\\Delta H$'} />,
      unit: 'm',
      numeric: true,
      sortValue: (p) => p.headLossM,
      cell: (p) => fmt(p.headLossM, 3),
    },
  ];

  const nodeColumns: EngineeringColumn<NodeRow>[] = [
    {
      id: 'node-id',
      header: 'Nœud',
      align: 'left',
      isRowHeader: true,
      sortValue: (n) => n.id,
      cell: (n) => (
        <>
          {n.id} <span className="font-normal text-[var(--label-2)]">— {n.label}</span>
        </>
      ),
    },
    {
      id: 'elevation',
      header: <MathText text={'Cote $z$'} />,
      unit: 'm',
      numeric: true,
      sortValue: (n) => n.elevationM,
      cell: (n) => fmt(n.elevationM, 2),
    },
    {
      id: 'demand',
      header: <MathText text={'Demande $q$'} />,
      unit: 'L/s',
      numeric: true,
      sortValue: (n) => n.demandLs,
      cell: (n) => fmt(n.demandLs, 2),
    },
    {
      id: 'head',
      header: <MathText text={'Charge $H$'} />,
      unit: 'm',
      numeric: true,
      sortValue: (n) => n.headM,
      cell: (n) => fmt(n.headM, 2),
      cellClassName: () => 'font-semibold text-[var(--tint)]',
    },
    {
      id: 'pressure-m',
      header: 'Pression',
      unit: 'mCE',
      numeric: true,
      sortValue: (n) => n.pressureHeadM,
      cell: (n) => fmt(n.pressureHeadM, 2),
      cellClassName: (n) =>
        n.pressureHeadM < 0 ? 'font-semibold text-rose-600 dark:text-rose-400' : 'font-semibold',
    },
    {
      id: 'pressure-kpa',
      header: 'Pression',
      unit: 'kPa',
      numeric: true,
      sortValue: (n) => n.pressureKpa,
      cell: (n) => fmt(n.pressureKpa, 1),
    },
  ];

  const iterationColumns: EngineeringColumn<IterationRow>[] = [
    {
      id: 'iteration',
      header: 'Itération',
      align: 'left',
      isRowHeader: true,
      sortValue: (row) => row.iteration,
      cell: (row) => row.iteration,
    },
    {
      id: 'delta-q',
      header: <MathText text={'Correction max $|\\Delta Q|$'} />,
      unit: 'L/s',
      numeric: true,
      sortValue: (row) => row.maxDeltaQLs,
      cell: (row) => fmt(row.maxDeltaQLs, 5),
    },
    {
      id: 'closure',
      header: 'Résidu fermeture maille max',
      unit: 'm',
      numeric: true,
      sortValue: (row) => row.maxLoopClosureM,
      cell: (row) => fmt(row.maxLoopClosureM, 5),
    },
  ];

  return (
    <Card aria-label="Résultats du calcul du réseau hydraulique" className="min-w-0">
      <CardHeader className="pb-4">
        <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-baseline gap-2.5">
              <CardTitle className="text-base">Résultats hydrauliques</CardTitle>
              <span className="text-xs font-semibold uppercase tracking-[0.08em] text-[var(--tint)]">
                Hardy–Cross
              </span>
            </div>
            <CardDescription className="mt-1">
              Bilan des conduites, états nodaux et historique de convergence.
            </CardDescription>
          </div>

          <div className="flex min-w-0 flex-wrap items-center gap-3 text-xs text-[var(--label-2)]">
            <span>Darcy–Weisbach · Colebrook–White</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono">
              <MathText text={'Tolérance $10^{-4}\\text{ L/s}$'} />
            </span>
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        <Tabs
          value={resultTab}
          onValueChange={(val) => onChangeResultTab(val as 'pipes' | 'nodes' | 'iterations')}
        >
          <TabsList aria-label="Choisir le tableau de résultats" className="w-full justify-start">
            {tabs.map((tab) => (
              <TabsTrigger key={tab.id} value={tab.id}>
                <span>{tab.label}</span>
                <span className="font-mono text-xs opacity-80">{tab.detail}</span>
              </TabsTrigger>
            ))}
          </TabsList>

          <TabsContent value="pipes">
            <EngineeringDataTable
              data={solved.pipes}
              columns={pipeColumns}
              getRowKey={(p) => p.id}
              caption="Débits, vitesses, nombres de Reynolds, facteurs de frottement et pertes de charge par conduite."
              toolbarLabel={`${solved.pipes.length} conduites analysées`}
              toolbarMeta="Cliquer un en-tête pour trier"
              minWidthClassName="min-w-[760px]"
            />
          </TabsContent>

          <TabsContent value="nodes">
            <EngineeringDataTable
              data={solved.nodes}
              columns={nodeColumns}
              getRowKey={(n) => n.id}
              caption="Cotes, demandes, charges et pressions calculées pour chaque nœud."
              toolbarLabel={`${solved.nodes.length} nœuds calculés`}
              toolbarMeta="Cliquer un en-tête pour trier"
              minWidthClassName="min-w-[720px]"
            />
          </TabsContent>

          <TabsContent value="iterations">
            <EngineeringDataTable
              data={solved.history}
              columns={iterationColumns}
              getRowKey={(row) => row.iteration}
              caption="Historique des corrections de débit et des résidus de fermeture des mailles."
              toolbarLabel={`${solved.history.length} itérations enregistrées`}
              toolbarMeta="Convergence numérique SI"
              minWidthClassName="min-w-[560px]"
            />
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}
