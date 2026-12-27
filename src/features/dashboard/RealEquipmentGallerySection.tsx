import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowUpRight, BookOpen, Camera, ExternalLink, Lightbulb, Maximize2, X } from 'lucide-react';
import type { NavSectionId } from '../../components/layout/AppShell';
import {
  EquipmentGalleryCategory,
  REAL_EQUIPMENT_GALLERY,
  RealEquipmentPhoto,
  resolveGalleryAssetUrl,
} from '../../data/gallery/realEquipmentGallery';
import { useI18n } from '../../i18n/I18nContext';
import type { CalculatorToolId } from '../../physics/types';
import type { HelpTopicId } from '../help/HelpTutorialView';

interface RealEquipmentGallerySectionProps {
  onNavigate: (section: NavSectionId) => void;
  onOpenCalculatorTool: (toolId: CalculatorToolId) => void;
  onOpenHelpTopic?: (topic: HelpTopicId) => void;
}

function EquipmentPhotoFrame({
  photo,
  isEn,
  className = '',
  eager = false,
}: {
  photo: RealEquipmentPhoto;
  isEn: boolean;
  className?: string;
  eager?: boolean;
}) {
  const [hasError, setHasError] = useState(false);

  if (hasError) {
    return (
      <div
        className={`flex flex-col items-center justify-center gap-2 bg-[var(--surface-2)] border border-[var(--separator)] text-[var(--label-2)] p-4 text-center ${className}`}
      >
        <Camera className="w-6 h-6 text-[var(--tint)]" aria-hidden="true" />
        <span className="text-xs font-medium text-[var(--label)]">
          {isEn ? photo.titleEn : photo.titleFr}
        </span>
      </div>
    );
  }

  return (
    <img
      src={resolveGalleryAssetUrl(photo.localPath)}
      alt={isEn ? `${photo.titleEn} — ${photo.captionEn}` : `${photo.titleFr} — ${photo.captionFr}`}
      loading={eager ? 'eager' : 'lazy'}
      referrerPolicy="no-referrer"
      onError={() => setHasError(true)}
      className={className}
    />
  );
}

export function RealEquipmentGallerySection({
  onNavigate,
  onOpenCalculatorTool,
  onOpenHelpTopic,
}: RealEquipmentGallerySectionProps) {
  const t = useI18n();
  const isEn = t.locale === 'en';
  const [activeCategory, setActiveCategory] = useState<EquipmentGalleryCategory>('all');
  const [selectedPhoto, setSelectedPhoto] = useState<RealEquipmentPhoto | null>(null);

  const counts = useMemo(() => {
    const fluids = REAL_EQUIPMENT_GALLERY.filter((p) => p.category === 'fluids').length;
    const machines = REAL_EQUIPMENT_GALLERY.filter((p) => p.category === 'machines').length;
    const piping = REAL_EQUIPMENT_GALLERY.filter((p) => p.category === 'piping').length;
    const accessories = REAL_EQUIPMENT_GALLERY.filter((p) => p.category === 'accessories').length;
    return {
      all: REAL_EQUIPMENT_GALLERY.length,
      fluids,
      machines,
      piping,
      accessories,
    };
  }, []);

  const filteredPhotos = useMemo(() => {
    if (activeCategory === 'all') return REAL_EQUIPMENT_GALLERY;
    return REAL_EQUIPMENT_GALLERY.filter((item) => item.category === activeCategory);
  }, [activeCategory]);

  useEffect(() => {
    if (!selectedPhoto) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSelectedPhoto(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedPhoto]);

  const categoryTabs: Array<{ id: EquipmentGalleryCategory; label: string; count: number }> = [
    { id: 'all', label: isEn ? 'All Photos' : 'Tout voir', count: counts.all },
    { id: 'fluids', label: isEn ? 'Fluid Dynamics & Flows' : 'Comportement des Fluides', count: counts.fluids },
    { id: 'machines', label: isEn ? 'Machines 3D' : 'Machines 3D', count: counts.machines },
    { id: 'piping', label: isEn ? 'Conduits & Piping' : 'Conduites & Réseaux', count: counts.piping },
    { id: 'accessories', label: isEn ? 'Valves & Meters' : 'Accessoires & Métrologie', count: counts.accessories },
  ];

  const handleOpenRelated = (photo: RealEquipmentPhoto) => {
    setSelectedPhoto(null);
    if (photo.relatedToolId) {
      onOpenCalculatorTool(photo.relatedToolId);
      return;
    }
    if (photo.relatedSection) {
      onNavigate(photo.relatedSection);
    }
  };

  return (
    <section
      id="fluidlab-real-gallery"
      aria-label={
        isEn
          ? 'Real hydraulic machines, conduits and accessories photography'
          : 'Photographies réelles de machines, conduites et accessoires hydrauliques'
      }
      className="space-y-6"
    >
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="max-w-2xl space-y-1">
          <h2 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-[var(--label)]">
            {isEn
              ? 'Real Fluid Behaviors, Industrial Machines & Flow Visualizations'
              : 'Photothèque Réelle : Comportement des Fluides, Machines & Écoulements'}
          </h2>
          <p className="text-sm text-[var(--label-2)]">
            {isEn
              ? 'High-speed laboratory imaging of fluid phenomena (laminar-turbulent transition, vortex shedding, cavitation, hydraulic jumps) alongside industrial turbomachinery.'
              : 'Visualisations haute vitesse de fluides réels (transition laminaire/turbulente, tourbillons de Von Kármán, cavitation, ressauts, onde de choc) et turbomachines industrielles.'}
          </p>
        </div>

        <div
          role="tablist"
          aria-label={isEn ? 'Equipment categories' : 'Catégories d’équipements'}
          className="inline-flex flex-wrap items-center gap-1 rounded-xl border border-[var(--separator)] bg-[var(--surface-2)] p-1 self-start lg:self-auto"
        >
          {categoryTabs.map((tab) => {
            const selected = activeCategory === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => setActiveCategory(tab.id)}
                className={`press whitespace-nowrap shrink-0 px-3 py-2 rounded-lg text-xs sm:text-sm font-medium transition-colors cursor-pointer inline-flex items-center gap-1.5 ${
                  selected
                    ? 'bg-[var(--surface)] text-[var(--tint)] border border-[var(--separator)] font-semibold'
                    : 'text-[var(--label-2)] hover:text-[var(--label)]'
                }`}
              >
                <span>{tab.label}</span>
                <span className="font-mono text-xs tabular-nums opacity-75">{tab.count}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
        {filteredPhotos.map((photo) => {
          const title = isEn ? photo.titleEn : photo.titleFr;
          const caption = isEn ? photo.captionEn : photo.captionFr;
          const categoryLabel = isEn ? photo.categoryLabelEn : photo.categoryLabelFr;

          return (
            <div
              key={photo.id}
              className="group h-full rounded-2xl border border-[var(--separator)] bg-[var(--surface)] hover:border-[var(--tint)]/60 p-3 flex flex-col justify-between gap-3.5 transition-colors"
            >
              <div className="space-y-3">
                <button
                  type="button"
                  onClick={() => setSelectedPhoto(photo)}
                  aria-label={
                    isEn ? `Inspect photograph: ${title}` : `Agrandir la photographie : ${title}`
                  }
                  className="relative block w-full overflow-hidden rounded-xl aspect-[4/3] bg-[var(--surface-2)] cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--tint)]"
                >
                  <EquipmentPhotoFrame
                    photo={photo}
                    isEn={isEn}
                    className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                  />
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute right-2.5 bottom-2.5 w-8 h-8 rounded-lg bg-slate-950/75 border border-white/20 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                  >
                    <Maximize2 className="w-3.5 h-3.5" />
                  </span>
                </button>

                <div className="px-1 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[var(--tint)]">
                      {categoryLabel}
                    </span>
                    {photo.category === 'fluids' && (
                      <span className="px-1.5 py-0.5 rounded bg-[var(--surface-2)] border border-[var(--separator)] text-xs font-mono text-[var(--water)]">
                        {isEn ? 'Flow Physics' : 'Physique Fluide'}
                      </span>
                    )}
                  </div>
                  <h3 className="font-display text-sm sm:text-base font-semibold text-[var(--label)] leading-snug">
                    <button
                      type="button"
                      onClick={() => setSelectedPhoto(photo)}
                      className="text-left hover:text-[var(--tint)] transition-colors cursor-pointer"
                    >
                      {title}
                    </button>
                  </h3>
                  {photo.plainSpecFr || photo.plainSpecEn ? (
                    <div className="text-xs text-[var(--label)] font-medium flex items-center gap-1.5 bg-[var(--surface-2)] px-2.5 py-1.5 rounded-lg border border-[var(--separator)]">
                      <Lightbulb className="w-3.5 h-3.5 text-amber-500 shrink-0" aria-hidden="true" />
                      <span className="truncate">{isEn ? photo.plainSpecEn : photo.plainSpecFr}</span>
                    </div>
                  ) : (
                    <div className="text-xs font-mono text-[var(--label-2)] truncate">
                      {isEn ? photo.technicalSpecEn : photo.technicalSpecFr}
                    </div>
                  )}
                  <p className="text-xs text-[var(--label-2)] leading-relaxed line-clamp-2">{caption}</p>
                </div>
              </div>

              <div className="px-1 pt-2.5 border-t border-[var(--separator)] flex items-center justify-between gap-2 text-xs text-[var(--label-2)]">
                <a
                  href={photo.sourcePageUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 hover:text-[var(--tint)] transition-colors truncate"
                  title={`${photo.author} (${photo.license}) — ${photo.sourceName}`}
                >
                  <span className="truncate">
                    {photo.author} ({photo.license})
                  </span>
                  <ExternalLink className="w-3 h-3 shrink-0" aria-hidden="true" />
                </a>

                {(photo.relatedSection || photo.relatedToolId) && (
                  <button
                    type="button"
                    onClick={() => handleOpenRelated(photo)}
                    className="whitespace-nowrap shrink-0 text-[var(--tint)] hover:underline font-medium inline-flex items-center gap-0.5 cursor-pointer"
                  >
                    <span>{isEn ? 'Open tool' : 'Module'}</span>
                    <ArrowUpRight className="w-3 h-3 shrink-0" aria-hidden="true" />
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Lightbox inspection dialog */}
      <AnimatePresence>
        {selectedPhoto && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            role="dialog"
            aria-modal="true"
            aria-labelledby="gallery-lightbox-title"
            className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/70 backdrop-blur-sm"
            onClick={() => setSelectedPhoto(null)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.97, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.97, y: 6 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="relative w-full max-w-4xl rounded-2xl border border-[var(--separator)] bg-[var(--surface)] text-[var(--label)] p-4 sm:p-6 shadow-2xl space-y-4 max-h-[92vh] overflow-y-auto"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-4">
                <div className="space-y-1">
                  <div className="text-xs font-medium text-[var(--tint)]">
                    {isEn ? selectedPhoto.categoryLabelEn : selectedPhoto.categoryLabelFr}
                  </div>
                  <h3
                    id="gallery-lightbox-title"
                    className="font-display text-lg sm:text-xl font-bold text-[var(--label)]"
                  >
                    {isEn ? selectedPhoto.titleEn : selectedPhoto.titleFr}
                  </h3>
                </div>

                <button
                  type="button"
                  onClick={() => setSelectedPhoto(null)}
                  aria-label={isEn ? 'Close photograph preview' : 'Fermer l’aperçu'}
                  className="w-10 h-10 rounded-xl border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)] flex items-center justify-center shrink-0 cursor-pointer"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>

              <div className="overflow-hidden rounded-xl border border-[var(--separator)] bg-[var(--surface-2)] max-h-[60vh] flex items-center justify-center">
                <EquipmentPhotoFrame
                  photo={selectedPhoto}
                  isEn={isEn}
                  eager
                  className="w-full max-h-[60vh] object-contain"
                />
              </div>

              {(selectedPhoto.plainExplanationFr || selectedPhoto.plainExplanationEn) && (
                <div className="rounded-xl border border-amber-400/40 bg-amber-50/70 dark:bg-amber-950/30 p-3.5 space-y-1">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-800 dark:text-amber-300">
                    <Lightbulb className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                    <span>
                      {isEn
                        ? 'In Plain Words (No Jargon)'
                        : 'En clair : Comprendre simplement ce phénomène'}
                    </span>
                  </div>
                  <p className="text-xs sm:text-sm text-[var(--label)] leading-relaxed">
                    {isEn ? selectedPhoto.plainExplanationEn : selectedPhoto.plainExplanationFr}
                  </p>
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center pt-1">
                <div className="md:col-span-7 space-y-1.5">
                  <p className="text-sm text-[var(--label)] leading-relaxed">
                    {isEn ? selectedPhoto.captionEn : selectedPhoto.captionFr}
                  </p>
                  <p className="text-xs text-[var(--label-2)] font-mono">
                    {isEn ? selectedPhoto.technicalSpecEn : selectedPhoto.technicalSpecFr}
                  </p>
                </div>

                <div className="md:col-span-5 flex flex-wrap md:justify-end items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedPhoto(null);
                      if (onOpenHelpTopic) {
                        onOpenHelpTopic('glossary');
                      } else {
                        onNavigate('help');
                      }
                    }}
                    className="whitespace-nowrap shrink-0 min-h-[40px] px-3 rounded-xl border border-[var(--separator)] bg-[var(--surface-2)] text-xs font-medium text-[var(--tint)] inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <BookOpen className="w-3.5 h-3.5" />
                    <span>{isEn ? 'Acronym Decoder' : 'Décodeur d’abréviations'}</span>
                  </button>

                  <a
                    href={selectedPhoto.sourcePageUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="whitespace-nowrap shrink-0 min-h-[40px] px-3.5 rounded-xl border border-[var(--separator)] bg-[var(--surface-2)] text-xs font-medium text-[var(--label)] inline-flex items-center gap-1.5"
                  >
                    <span>
                      {selectedPhoto.sourceName} ({selectedPhoto.license})
                    </span>
                    <ExternalLink className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  </a>

                  {(selectedPhoto.relatedSection || selectedPhoto.relatedToolId) && (
                    <button
                      type="button"
                      onClick={() => handleOpenRelated(selectedPhoto)}
                      className="whitespace-nowrap shrink-0 min-h-[40px] px-4 rounded-xl bg-[var(--tint)] text-white dark:text-slate-950 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <span>
                        {isEn ? selectedPhoto.relatedLabelEn : selectedPhoto.relatedLabelFr}
                      </span>
                      <ArrowUpRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    </button>
                  )}
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
