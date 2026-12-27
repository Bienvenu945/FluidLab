import { useState } from 'react';
import { ShieldCheck, X } from 'lucide-react';
import { useI18n } from '../../i18n/I18nContext';

const CONSENT_STORAGE_KEY = 'fluidlab_local_privacy_ack_v1';

interface PrivacyNoticeBannerProps {
  onOpenSettings: () => void;
}

export function PrivacyNoticeBanner({
  onOpenSettings,
}: PrivacyNoticeBannerProps) {
  const t = useI18n();
  const isEn = t.locale === 'en';
  const [dismissed, setDismissed] = useState<boolean>(() => {
    if (typeof window === 'undefined') return true;
    try {
      return window.localStorage.getItem(CONSENT_STORAGE_KEY) === '1';
    } catch {
      return false;
    }
  });

  if (dismissed) return null;

  const acknowledge = () => {
    try {
      window.localStorage.setItem(CONSENT_STORAGE_KEY, '1');
    } catch {
      // Ignore storage quota restrictions
    }
    setDismissed(true);
  };

  return (
    <aside
      aria-label={isEn ? 'Local storage notice' : 'Confidentialité et stockage local'}
      className="no-print fixed bottom-24 lg:bottom-4 left-4 right-4 sm:right-auto z-30 max-w-sm rounded-2xl border border-[var(--separator)] bg-[var(--surface)]/95 text-[var(--label)] backdrop-blur-xl p-3.5 shadow-lg transition-colors"
    >
      <div className="flex items-start gap-2.5">
        <ShieldCheck className="w-4 h-4 text-[var(--tint)] shrink-0 mt-0.5" aria-hidden="true" />
        <div className="flex-1 space-y-2 text-xs leading-relaxed">
          <p className="text-[var(--label-2)]">
            {isEn
              ? 'Zero third-party cookies or telemetry. Calculations, .glb models and reports stay locally in your browser (IndexedDB).'
              : 'Aucun cookie publicitaire ni traceur. Vos calculs, modèles .glb et rapports restent stockés localement sur cet appareil.'}
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={acknowledge}
              className="press min-h-[34px] px-3 rounded-lg bg-[var(--tint)] text-white dark:text-slate-950 font-semibold cursor-pointer"
            >
              {isEn ? 'Got it' : 'Compris'}
            </button>
            <button
              type="button"
              onClick={() => {
                acknowledge();
                onOpenSettings();
              }}
              className="press min-h-[34px] px-2.5 rounded-lg font-medium text-[var(--label-2)] hover:bg-[var(--surface-2)] cursor-pointer"
            >
              {isEn ? 'Manage data' : 'Gérer mes données'}
            </button>
          </div>
        </div>
        <button
          type="button"
          onClick={acknowledge}
          aria-label={isEn ? 'Dismiss privacy notice' : 'Fermer l’avis de confidentialité'}
          className="press min-h-[32px] min-w-[32px] inline-flex items-center justify-center rounded-lg text-[var(--label-2)] hover:bg-[var(--surface-2)] cursor-pointer shrink-0"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
    </aside>
  );
}
