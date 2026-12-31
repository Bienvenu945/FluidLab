import { Mail } from 'lucide-react';
import { MathText } from '../../components/scientific/MathFormula';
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

export function DashboardAboutModal({ onClose }: DashboardAboutModalProps) {
  return (
    <Dialog open onOpenChange={(next) => { if (!next) onClose(); }}>
      <DialogContent closeLabel="Fermer la fenêtre À propos">
        <DialogHeader className="border-b border-[var(--separator)] pb-4 pr-10">
          <div className="flex items-center gap-3.5">
            <img
              src={`${import.meta.env.BASE_URL}assets/brand/wordmark.svg`}
              alt="Logo FluidLab"
              className="h-11 w-[min(46vw,210px)] object-contain object-left shrink-0"
            />
            <div>
              <div className="text-xs font-semibold tracking-wider text-[var(--tint)]">
                SIMULER · CALCULER · EXPLORER
              </div>
              <DialogTitle className="mt-0.5 text-lg">
                FluidLab — Suite d’ingénierie des fluides
              </DialogTitle>
            </div>
          </div>
          <DialogDescription className="sr-only">
            Présentation des fonctionnalités et informations de contact de l’environnement FLUIDLAB.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 text-sm text-[var(--label-2)] leading-relaxed">
          <div>
            <h3 className="mb-1 font-semibold text-[var(--label)]">
              À quoi sert FLUIDLAB ?
            </h3>
            <p>
              FLUIDLAB est un environnement gratuit et hors ligne de mécanique des fluides destiné aux étudiants, enseignants et ingénieurs hydrauliciens. Il permet d’analyser vos relevés, d’exécuter des calculs SI vérifiables et de dimensionner conduites, pompes et réseaux maillés.
            </p>
          </div>

          <div>
            <h3 className="mb-1 font-semibold text-[var(--label)]">
              Fonctions principales
            </h3>
            <ul className="list-none space-y-1.5 pl-0 text-sm">
              <li>
                <strong className="text-[var(--label)]">Données réelles :</strong> import/export CSV &amp; XLSX, contrôle qualité et sauvegarde locale (IndexedDB).
              </li>
              <li>
                <strong className="text-[var(--label)]">Moteur scientifique SI :</strong>{' '}
                <MathText text={"15 calculateurs déterministes (Darcy–Weisbach, 2 branches parallèles, Venturi, ISO 5167, Pitot, Bernoulli, $\\mathrm{NPSH}_a$, Poiseuille/Stokes, Mach)."} />
              </li>
              <li>
                <strong className="text-[var(--label)]">Pompes &amp; Hardy–Cross :</strong>{' '}
                <MathText text={"courbes $H(Q)$, $P(Q)$, $\\eta(Q)$, $\\mathrm{NPSH}_r$, intersection réseau, affinité $N/D$ et export PDF hors ligne."} />
              </li>
              <li>
                <strong className="text-[var(--label)]">Documentation &amp; Tutoriel :</strong> bibliothèque sourcée, catalogue externe en libre accès, recherche RAG locale et guide pas à pas.
              </li>
            </ul>
          </div>

          <div className="space-y-1.5 rounded-2xl border border-[var(--separator)] bg-[var(--surface-2)] p-4">
            <div className="text-sm font-semibold text-[var(--label)]">
              À propos de cette version — Giga Update 2026
            </div>
            <p className="text-xs leading-relaxed text-[var(--label-2)]">
              Identité visuelle et icônes PWA mises à jour, nettoyage complet des séparateurs parasites, rendu Markdown + KaTeX fiabilisé, messages officiels d’indisponibilité 3D, graphiques ECharts 2D préparés pour les légendes interactives, catalogue de ressources externes libres et nouveaux exercices corrigés.
            </p>
          </div>

          <div className="space-y-2.5 rounded-2xl border border-[var(--separator)] bg-[var(--surface-2)] p-4">
            <div className="text-sm font-semibold text-[var(--label)]">
              Contact &amp; Responsable du projet
            </div>
            <p className="text-sm text-[var(--label-2)]">
              Projet développé par <strong className="text-[var(--label)]">Bienvenu Kalenga</strong>. Pour signaler une erreur de modèle ou proposer une amélioration :
            </p>
            <Button asChild variant="default">
              <a href="mailto:bienvenukalenga07@gmail.com?subject=FLUIDLAB%20-%20Contact">
                <Mail className="h-4 w-4" aria-hidden="true" />
                <span>bienvenukalenga07@gmail.com</span>
              </a>
            </Button>
          </div>
        </div>

        <DialogFooter>
          <Button type="button" variant="secondary" onClick={onClose}>
            Fermer
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
