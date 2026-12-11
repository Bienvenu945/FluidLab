import { Mail, X } from 'lucide-react';
import { MathText } from '../../components/scientific/MathFormula';

interface DashboardAboutModalProps {
  onClose: () => void;
}

export function DashboardAboutModal({ onClose }: DashboardAboutModalProps) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="fluidlab-about-title"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-xl rounded-[16px] border border-[var(--separator)] bg-[var(--surface)] p-6 sm:p-7 space-y-5 shadow-xl max-h-[90dvh] overflow-y-auto"
      >
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-[var(--separator)]">
          <div className="flex items-center gap-3.5">
            <img
              src={`${import.meta.env.BASE_URL}assets/aistudio/file_000000009f9c8211b9d9456486457061_36f55972.png`}
              alt="Logo FluidLab"
              referrerPolicy="no-referrer"
              className="w-12 h-12 rounded-[12px] object-cover ring-1 ring-black/10 dark:ring-white/15 shrink-0"
            />
            <div>
              <div className="text-[12px] font-semibold tracking-wider text-orange-500 dark:text-orange-400">
                SIMULER · CALCULER · EXPLORER
              </div>
              <h2
                id="fluidlab-about-title"
                className="text-[20px] font-bold text-[var(--label)] mt-0.5"
              >
                FluidLab — Suite d’ingénierie des fluides
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer la fenêtre À propos"
            className="press min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-xl text-[var(--label-2)] hover:bg-[var(--surface-2)] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-4 text-[15px] text-[var(--label-2)] leading-relaxed">
          <div>
            <h3 className="font-semibold text-[var(--label)] mb-1">
              À quoi sert FLUIDLAB ?
            </h3>
            <p>
              FLUIDLAB est un environnement gratuit et hors ligne de mécanique des fluides destiné aux étudiants, enseignants et ingénieurs hydrauliciens. Il permet d’analyser vos relevés, d’exécuter des calculs SI vérifiables et de dimensionner conduites, pompes et réseaux maillés.
            </p>
          </div>

          <div>
            <h3 className="font-semibold text-[var(--label)] mb-1">
              Fonctions principales
            </h3>
            <ul className="list-none pl-0 space-y-1.5 text-[14px]">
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
                <strong className="text-[var(--label)]">Documentation &amp; Tutoriel :</strong> bibliothèque sourcée, recherche documentaire locale et guide de prise en main pas à pas.
              </li>
            </ul>
          </div>

          <div className="p-4 rounded-[14px] border border-[var(--separator)] bg-[var(--surface-2)] space-y-2.5">
            <div className="text-[15px] font-semibold text-[var(--label)]">
              Contact &amp; Responsable du projet
            </div>
            <p className="text-[14px] text-[var(--label-2)]">
              Projet développé par <strong className="text-[var(--label)]">Bienvenu Kalenga</strong>. Pour signaler une erreur de modèle ou proposer une amélioration :
            </p>
            <a
              href="mailto:bienvenukalenga07@gmail.com?subject=FLUIDLAB%20-%20Contact"
              className="press inline-flex items-center gap-2 min-h-[44px] px-4 rounded-xl bg-[var(--tint)] text-white dark:text-slate-950 text-[14px] font-semibold"
            >
              <Mail className="w-4 h-4" />
              <span>bienvenukalenga07@gmail.com</span>
            </a>
          </div>
        </div>

        <div className="flex justify-end pt-2 border-t border-[var(--separator)]">
          <button
            type="button"
            onClick={onClose}
            className="press min-h-[44px] px-5 text-[15px] font-medium rounded-xl border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)] cursor-pointer"
          >
            Fermer
          </button>
        </div>
      </div>
    </div>
  );
}
