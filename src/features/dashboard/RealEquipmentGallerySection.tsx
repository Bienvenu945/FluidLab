import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowUpRight, Camera, ExternalLink, Maximize2, X } from 'lucide-react';
import type { NavSectionId } from '../../components/layout/AppShell';
import { ScrollReveal } from '../../components/motion';
import {
  EquipmentGalleryCategory,
  REAL_EQUIPMENT_GALLERY,
  RealEquipmentPhoto,
  resolveGalleryAssetUrl,
} from '../../data/gallery/realEquipmentGallery';
import { useI18n } from '../../i18n/I18nContext';
import type { CalculatorToolId } from '../../physics/types';

interface RealEquipmentGallerySectionProps {
  onNavigate: (section: NavSectionId) => void;
  onOpenCalculatorTool: (toolId: CalculatorToolId) => void;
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
        className={`flex flex-col items-center justify-center gap-2 bg-[#070B14] border border-white/10 text-slate-400 p-4 text-center ${className}`}
      >
        <Camera className="w-6 h-6 text-cyan-400/80" aria-hidden="true" />
        <span className="text-xs font-medium text-slate-300">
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
      className="scroll-mt-24 space-y-7"
    >
      <ScrollReveal>
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5">
          <div className="max-w-2xl space-y-1.5">
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-white">
              {isEn
                ? 'Real Fluid Behaviors, Industrial Machines & Flow Visualizations'
                : 'Photothèque Réelle : Comportement des Fluides, Machines & Écoulements'}
            </h2>
            <p className="text-sm text-slate-400">
              {isEn
                ? 'High-speed laboratory imaging of fluid phenomena (laminar-turbulent transition, vortex shedding, cavitation, hydraulic jumps) alongside heavy industrial turbomachinery.'
                : 'Visualisations haute vitesse de fluides réels (transition laminaire/turbulente, tourbillons de Von Kármán, cavitation, ressauts, onde de choc) et turbomachines industrielles en coupe.'}
            </p>
          </div>

          {/* Concentric math: outer 12px, p-1 (4px) -> inner 8px */}
          <div
            role="tablist"
            aria-label={isEn ? 'Equipment categories' : 'Catégories d’équipements'}
            className="inline-flex flex-wrap items-center gap-1 rounded-xl border border-white/8 bg-[#060C18]/80 p-1 self-start lg:self-auto"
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
                  className={`relative whitespace-nowrap shrink-0 px-3.5 py-2 rounded-[8px] text-xs sm:text-sm font-medium transition-colors cursor-pointer inline-flex items-center gap-2 ${
                    selected
                      ? 'text-slate-950 font-semibold'
                      : 'text-slate-300 hover:text-white hover:bg-white/[0.05]'
                  }`}
                >
                  {selected && (
                    <motion.span
                      layoutId="galleryActiveTab"
                      transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                      className="absolute inset-0 rounded-[8px] bg-orange-400 shadow-[0_0_18px_rgba(249,115,22,0.28)]"
                    />
                  )}
                  <span className="relative z-10">{tab.label}</span>
                  <span
                    className={`relative z-10 font-mono text-[11px] tabular-nums ${
                      selected ? 'text-slate-900/80' : 'text-slate-400'
                    }`}
                  >
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </ScrollReveal>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
        {filteredPhotos.map((photo) => {
          const title = isEn ? photo.titleEn : photo.titleFr;
          const caption = isEn ? photo.captionEn : photo.captionFr;
          const categoryLabel = isEn ? photo.categoryLabelEn : photo.categoryLabelFr;

          return (
            /* Concentric math: outer card rounded-[20px] with p-3 (12px) -> inner photo frame rounded-[8px] */
            <motion.div
              key={photo.id}
              layout
              whileHover={{ y: -4 }}
              transition={{ type: 'spring', stiffness: 320, damping: 25 }}
              className="h-full"
            >
            <div
              className="group h-full rounded-2xl border border-white/[0.08] bg-white/[0.02] hover:bg-white/[0.05] hover:border-white/15 p-3 flex flex-col justify-between gap-3.5 transition-all"
            >
              <div className="space-y-3">
                <button
                  type="button"
                  onClick={() => setSelectedPhoto(photo)}
                  aria-label={
                    isEn ? `Inspect photograph: ${title}` : `Agrandir la photographie : ${title}`
                  }
                  className="relative block w-full overflow-hidden rounded-[8px] aspect-[4/3] bg-[#070B14] cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
                >
                  <EquipmentPhotoFrame
                    photo={photo}
                    isEn={isEn}
                    className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#07090E]/55 via-transparent to-transparent opacity-80"
                  />
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute right-2.5 bottom-2.5 w-8 h-8 rounded-[6px] bg-slate-950/75 border border-white/15 text-slate-100 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                  >
                    <Maximize2 className="w-3.5 h-3.5" />
                  </span>
                </button>

                <div className="px-1 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold tracking-wider uppercase text-cyan-400">
                      {categoryLabel}
                    </span>
                    {photo.category === 'fluids' && (
                      <span className="px-1.5 py-0.5 rounded-[5px] bg-cyan-500/15 border border-cyan-400/30 text-[10px] font-mono text-cyan-300">
                        {isEn ? 'Flow Physics' : 'Physique Fluide'}
                      </span>
                    )}
                  </div>
                  <h3 className="font-display text-sm sm:text-base font-semibold text-white leading-snug">
                    <button
                      type="button"
                      onClick={() => setSelectedPhoto(photo)}
                      className="text-left hover:text-cyan-300 transition-colors cursor-pointer"
                    >
                      {title}
                    </button>
                  </h3>
                  <div className="text-[11px] font-mono text-orange-300/90 truncate">
                    {isEn ? photo.technicalSpecEn : photo.technicalSpecFr}
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed line-clamp-2">{caption}</p>
                </div>
              </div>

              <div className="px-1 pt-2.5 border-t border-white/10 flex items-center justify-between gap-2 text-[11px] text-slate-400">
                <a
                  href={photo.sourcePageUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 hover:text-cyan-300 transition-colors truncate"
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
                    className="whitespace-nowrap shrink-0 text-cyan-300 hover:text-orange-300 font-medium inline-flex items-center gap-0.5 cursor-pointer transition-colors"
                  >
                    <span>{isEn ? 'Open tool' : 'Module'}</span>
                    <ArrowUpRight className="w-3 h-3 shrink-0" aria-hidden="true" />
                  </button>
                )}
              </div>
            </div>
            </motion.div>
          );
        })}
      </div>

      {/* Lightbox inspection dialog (concentric: outer 24px, p-5 -> inner 12px / 8px) */}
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
          className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-slate-950/85 backdrop-blur-md"
          onClick={() => setSelectedPhoto(null)}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.97, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 6 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="glass-bento relative w-full max-w-4xl rounded-[24px] border border-white/15 p-4 sm:p-5 shadow-[0_24px_80px_rgba(2,6,23,0.95)] space-y-4 max-h-[92vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-1">
                <div className="text-xs font-medium text-cyan-300">
                  {isEn ? selectedPhoto.categoryLabelEn : selectedPhoto.categoryLabelFr}
                </div>
                <h3
                  id="gallery-lightbox-title"
                  className="font-display text-lg sm:text-xl font-bold text-white"
                >
                  {isEn ? selectedPhoto.titleEn : selectedPhoto.titleFr}
                </h3>
              </div>

              <button
                type="button"
                onClick={() => setSelectedPhoto(null)}
                aria-label={isEn ? 'Close photograph preview' : 'Fermer l’aperçu'}
                className="w-9 h-9 rounded-[10px] border border-white/15 bg-white/[0.04] hover:bg-white/[0.1] text-slate-200 flex items-center justify-center shrink-0 cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <div className="overflow-hidden rounded-[12px] border border-white/10 bg-[#07090E] max-h-[60vh] flex items-center justify-center">
              <EquipmentPhotoFrame
                photo={selectedPhoto}
                isEn={isEn}
                eager
                className="w-full max-h-[60vh] object-contain"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center pt-1">
              <div className="md:col-span-7 space-y-1.5">
                <p className="text-sm text-slate-200 leading-relaxed">
                  {isEn ? selectedPhoto.captionEn : selectedPhoto.captionFr}
                </p>
                <p className="text-xs text-slate-400 font-mono">
                  {isEn ? selectedPhoto.technicalSpecEn : selectedPhoto.technicalSpecFr}
                </p>
              </div>

              <div className="md:col-span-5 flex flex-wrap md:justify-end items-center gap-2.5">
                <a
                  href={selectedPhoto.sourcePageUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="whitespace-nowrap shrink-0 min-h-[40px] px-3.5 rounded-[10px] border border-white/15 bg-white/[0.04] hover:border-cyan-400/50 text-xs font-medium text-slate-200 inline-flex items-center gap-1.5"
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
                    className="whitespace-nowrap shrink-0 min-h-[40px] px-4 rounded-[10px] bg-cyan-400 hover:bg-cyan-300 text-slate-950 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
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
