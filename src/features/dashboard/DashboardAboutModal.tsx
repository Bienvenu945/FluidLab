import { ArrowUpRight, BookOpen, Calculator, Database, FlaskConical, Mail, ShieldCheck, Waves } from 'lucide-react';
import { Button } from '../../components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '../../components/ui/dialog';

interface DashboardAboutModalProps {
  onClose: () => void;
}

const capabilities = [
  {
    icon: Calculator,
    title: 'Calculs de mécanique des fluides',
    description: 'Des outils de calcul dédiés aux écoulements, aux pertes de charge et aux grandeurs hydrauliques.',
  },
  {
    icon: Waves,
    title: 'Machines et réseaux',
    description: 'Des espaces d’étude pour les pompes, turbines, compresseurs et réseaux hydrauliques.',
  },
  {
    icon: Database,
    title: 'Données et projets',
    description: 'Import, organisation et conservation locale de vos mesures, études et résultats.',
  },
  {
    icon: BookOpen,
    title: 'Apprentissage et documentation',
    description: 'Une bibliothèque technique, des exercices et des ressources pour approfondir les notions.',
  },
];

export function DashboardAboutModal({ onClose }: DashboardAboutModalProps) {
  return (
    <Dialog open onOpenChange={(next) => { if (!next) onClose(); }}>
      <DialogContent closeLabel="Fermer la fenêtre À propos" className="max-h-[88dvh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader className="border-b border-[var(--separator)] pb-5 pr-10">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl border border-[var(--tint)]/20 bg-[var(--tint)]/10">
              <img
                src={`${import.meta.env.BASE_URL}assets/brand/icon.svg`}
                alt="Symbole FLUIDLAB"
                className="h-11 w-11 object-contain"
              />
            </div>
            <div className="min-w-0">
              <div className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[var(--tint)]">
                Ingénierie · Hydraulique · Apprentissage
              </div>
              <DialogTitle className="mt-1 text-xl tracking-tight sm:text-2xl">
                FLUIDLAB
              </DialogTitle>
              <DialogDescription className="mt-1 max-w-lg text-sm leading-relaxed">
                Un environnement de travail consacré à l’étude et à la pratique de la mécanique des fluides.
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="space-y-6 py-1">
          <section className="space-y-2">
            <h3 className="text-sm font-semibold text-[var(--label)]">Une boîte à outils pour comprendre et concevoir</h3>
            <p className="text-sm leading-relaxed text-[var(--label-2)]">
              FLUIDLAB rassemble dans un même espace des calculateurs, des outils d’analyse, des ressources pédagogiques et des fonctions de rédaction technique. L’objectif est de faciliter l’étude des phénomènes fluidiques, de structurer les démarches de calcul et de conserver les travaux réalisés.
            </p>
            <div className="flex flex-wrap gap-2 pt-1">
              <span className="rounded-full border border-[var(--separator)] bg-[var(--surface-2)] px-3 py-1 text-xs text-[var(--label-2)]">Gratuit</span>
              <span className="rounded-full border border-[var(--separator)] bg-[var(--surface-2)] px-3 py-1 text-xs text-[var(--label-2)]">Pensé pour le travail hors ligne</span>
              <span className="rounded-full border border-[var(--separator)] bg-[var(--surface-2)] px-3 py-1 text-xs text-[var(--label-2)]">Unités SI</span>
            </div>
          </section>

          <section className="grid gap-3 sm:grid-cols-2">
            {capabilities.map(({ icon: Icon, title, description }) => (
              <article key={title} className="rounded-2xl border border-[var(--separator)] bg-[var(--surface-2)] p-4">
                <div className="mb-3 flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--tint)]/10 text-[var(--tint)]">
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </div>
                <h3 className="text-sm font-semibold text-[var(--label)]">{title}</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-[var(--label-2)]">{description}</p>
              </article>
            ))}
          </section>

          <section className="rounded-2xl border border-[var(--separator)] p-4 sm:p-5">
            <div className="flex items-center gap-2 text-sm font-semibold text-[var(--label)]">
              <ShieldCheck className="h-4 w-4 text-[var(--tint)]" aria-hidden="true" />
              Données et utilisation
            </div>
            <p className="mt-2 text-xs leading-relaxed text-[var(--label-2)]">
              Les projets et études sont conçus pour être conservés localement dans le navigateur. Pensez à exporter régulièrement une sauvegarde de votre espace de travail afin de garder une copie de vos données.
            </p>
          </section>

          <section className="space-y-2 rounded-2xl border border-[var(--separator)] bg-[var(--surface-2)] p-4">
            <div className="text-sm font-semibold text-[var(--label)]">Édition et contact</div>
            <p className="text-xs leading-relaxed text-[var(--label-2)]">
              FLUIDLAB est un projet développé par <strong className="text-[var(--label)]">Bienvenu Kalenga</strong>. Les remarques, signalements d’erreurs et propositions d’amélioration sont les bienvenus.
            </p>
            <div className="flex flex-wrap items-center gap-3">
              <Button asChild variant="default">
                <a href="mailto:bienvenukalenga07@gmail.com?subject=FLUIDLAB%20-%20Contact">
                  <Mail className="h-4 w-4" aria-hidden="true" />
                  Contacter le responsable
                </a>
              </Button>
              <a href="https://github.com/Bienvenu945/FluidLab" target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs font-medium text-[var(--tint)] hover:underline">
                Code source <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            </div>
          </section>

          <div className="flex items-center justify-between gap-3 text-[11px] text-[var(--label-2)]">
            <span>FLUIDLAB · Giga Update 2026</span>
            <span>Mis à jour le 31 décembre 2026</span>
          </div>
        </div>

        <DialogFooter>
          <Button type="button" variant="secondary" onClick={onClose}>Fermer</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
