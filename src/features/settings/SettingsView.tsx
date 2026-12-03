import { useEffect, useRef, useState } from 'react';
import { Database, ImagePlus, Moon, RotateCcw, Sun, Trash2 } from 'lucide-react';
import { processUploadedLogoFile } from '../../services/export/logoProcessor';
import { getLocalStorageStats } from '../../services/storage/indexedDbStore';
import { DEFAULT_PDF_BRANDING, FluidLabSettings } from '../../services/storage/localStore';

interface SettingsViewProps {
  settings: FluidLabSettings;
  onUpdateSettings: (next: FluidLabSettings) => void;
  onResetAllData: () => void;
}

export function SettingsView({
  settings,
  onUpdateSettings,
  onResetAllData,
}: SettingsViewProps) {
  const [confirmReset, setConfirmReset] = useState(false);
  const [logoError, setLogoError] = useState<string | null>(null);
  const logoInputRef = useRef<HTMLInputElement | null>(null);
  const [storageInfo, setStorageInfo] = useState<{
    backend: string;
    usedBytes: number | null;
    quotaBytes: number | null;
  } | null>(null);

  const branding = settings.pdfBranding || DEFAULT_PDF_BRANDING;

  useEffect(() => {
    void getLocalStorageStats().then(setStorageInfo);
  }, []);

  const updateBranding = (patch: Partial<typeof DEFAULT_PDF_BRANDING>) => {
    onUpdateSettings({
      ...settings,
      pdfBranding: {
        ...branding,
        ...patch,
      },
    });
  };

  const handleLogoFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setLogoError(null);
    try {
      const dataUrl = await processUploadedLogoFile(file);
      updateBranding({ logoDataUrl: dataUrl });
    } catch (err) {
      setLogoError(err instanceof Error ? err.message : 'Erreur lors du traitement du logo.');
    }
  };

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
          Paramètres de l’espace de travail
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Personnalisez l’affichage, les conventions numériques françaises, l’en-tête des rapports PDF et les constantes physiques.
        </p>
      </div>

      {/* Profile */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
        <h2 className="text-base font-semibold text-slate-900 dark:text-white">
          Profil utilisateur (stocké localement)
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="set-name" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Nom ou prénom
            </label>
            <input
              id="set-name"
              type="text"
              value={settings.userName}
              onChange={(e) => onUpdateSettings({ ...settings, userName: e.target.value })}
              placeholder="Ex. Marie Dupont"
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
            />
          </div>
          <div>
            <label htmlFor="set-role" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Statut académique
            </label>
            <select
              id="set-role"
              value={settings.userRole}
              onChange={(e) =>
                onUpdateSettings({
                  ...settings,
                  userRole: e.target.value as FluidLabSettings['userRole'],
                })
              }
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
            >
              <option value="Étudiant">Étudiant</option>
              <option value="Élève ingénieur">Élève ingénieur</option>
              <option value="Enseignant">Enseignant</option>
            </select>
          </div>
        </div>
      </section>

      {/* PDF Report Branding & Custom Logo */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
        <div>
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">
            Identité & Logo des rapports PDF
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Ajoutez le logo de votre université, laboratoire ou bureau d’études dans l’en-tête des exports PDF hors ligne (TP, Pompes et Réseaux).
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="pdf-org" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Établissement / Bureau d’études
            </label>
            <input
              id="pdf-org"
              type="text"
              value={branding.organizationName}
              onChange={(e) => updateBranding({ organizationName: e.target.value })}
              placeholder="Ex. Polytech Hydraulique · Labo LMF"
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
            />
          </div>
          <div>
            <label htmlFor="pdf-sub" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Sous-titre / Mention d’en-tête
            </label>
            <input
              id="pdf-sub"
              type="text"
              value={branding.subtitle}
              onChange={(e) => updateBranding({ subtitle: e.target.value })}
              placeholder="Ex. Département Génie des Procédés & Fluides"
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
            />
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2 border-t border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-4">
            <div className="w-28 h-14 rounded-lg border border-dashed border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 flex items-center justify-center overflow-hidden p-1.5">
              {branding.logoDataUrl ? (
                <img
                  src={branding.logoDataUrl}
                  alt="Aperçu du logo PDF"
                  className="max-h-full max-w-full object-contain"
                />
              ) : (
                <span className="text-[11px] text-slate-400">Aucun logo</span>
              )}
            </div>
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <input
                  ref={logoInputRef}
                  type="file"
                  accept=".png,.jpg,.jpeg,.webp,.svg,image/*"
                  onChange={(e) => void handleLogoFileChange(e)}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => logoInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-sky-400 cursor-pointer"
                >
                  <ImagePlus className="w-3.5 h-3.5 text-sky-600" />
                  <span>{branding.logoDataUrl ? 'Changer le logo' : 'Importer un logo'}</span>
                </button>
                {branding.logoDataUrl && (
                  <button
                    type="button"
                    onClick={() => updateBranding({ logoDataUrl: null })}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-lg text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Retirer</span>
                  </button>
                )}
              </div>
              <div className="text-[11px] text-slate-500">
                PNG, JPEG, WebP ou SVG (redimensionnement automatique hors ligne, max 2 Mo).
              </div>
              {logoError && <div className="text-[11px] text-rose-600">{logoError}</div>}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span className="text-xs text-slate-500">Position :</span>
            <div className="flex gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800">
              {(['left', 'right'] as const).map((pos) => (
                <button
                  key={pos}
                  type="button"
                  onClick={() => updateBranding({ logoPosition: pos })}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md cursor-pointer ${
                    branding.logoPosition === pos
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {pos === 'left' ? 'Gauche' : 'Droite'}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Visual & Scientific Conventions */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5">
        <h2 className="text-base font-semibold text-slate-900 dark:text-white">
          Affichage et constantes scientifiques
        </h2>

        <div className="flex items-center justify-between gap-4">
          <div>
            <div className="text-sm font-medium text-slate-900 dark:text-white">Thème de l’interface</div>
            <div className="text-xs text-slate-500 dark:text-slate-400">
              Mode clair scientifique ou mode sombre contrasté
            </div>
          </div>
          <div className="flex gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800">
            <button
              type="button"
              onClick={() => onUpdateSettings({ ...settings, theme: 'light' })}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                settings.theme === 'light'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              <Sun className="w-3.5 h-3.5" />
              <span>Clair</span>
            </button>
            <button
              type="button"
              onClick={() => onUpdateSettings({ ...settings, theme: 'dark' })}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                settings.theme === 'dark'
                  ? 'bg-slate-900 text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              <Moon className="w-3.5 h-3.5" />
              <span>Sombre</span>
            </button>
          </div>
        </div>

        <div className="flex items-center justify-between gap-4 pt-4 border-t border-slate-200 dark:border-slate-800">
          <div>
            <div className="text-sm font-medium text-slate-900 dark:text-white">Précision d’affichage</div>
            <div className="text-xs text-slate-500 dark:text-slate-400">
              Nombre de décimales affichées (les calculs internes restent en double précision 64 bits)
            </div>
          </div>
          <select
            value={settings.decimals}
            onChange={(e) =>
              onUpdateSettings({
                ...settings,
                decimals: Number(e.target.value) as 2 | 3 | 4,
              })
            }
            className="px-3 py-2 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
          >
            <option value={2}>2 décimales</option>
            <option value={3}>3 décimales</option>
            <option value={4}>4 décimales</option>
          </select>
        </div>

        <div className="flex items-center justify-between gap-4 pt-4 border-t border-slate-200 dark:border-slate-800">
          <div>
            <div className="text-sm font-medium text-slate-900 dark:text-white">Séparateur décimal français (virgule)</div>
            <div className="text-xs text-slate-500 dark:text-slate-400">
              Affiche « 1,25 » au lieu de « 1.25 » dans les résultats
            </div>
          </div>
          <input
            type="checkbox"
            checked={settings.useFrenchComma}
            onChange={(e) => onUpdateSettings({ ...settings, useFrenchComma: e.target.checked })}
            className="w-4 h-4 accent-sky-600 cursor-pointer"
          />
        </div>

        <div className="flex items-center justify-between gap-4 pt-4 border-t border-slate-200 dark:border-slate-800">
          <div>
            <div className="text-sm font-medium text-slate-900 dark:text-white">Accélération de la pesanteur g</div>
            <div className="text-xs text-slate-500 dark:text-slate-400">
              Valeur utilisée en hydrostatique, Bernoulli et Darcy-Weisbach
            </div>
          </div>
          <select
            value={settings.gravity}
            onChange={(e) =>
              onUpdateSettings({
                ...settings,
                gravity: Number(e.target.value) as 9.81 | 9.80665,
              })
            }
            className="px-3 py-2 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
          >
            <option value={9.81}>9,81 m/s² (usuel)</option>
            <option value={9.80665}>9,80665 m/s² (norme SI)</option>
          </select>
        </div>
      </section>

      {/* Local Storage & Offline Architecture */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-2">
        <div className="flex items-center gap-2">
          <Database className="w-4 h-4 text-sky-600" />
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">
            Stockage local & fonctionnement hors ligne (100 % gratuit)
          </h2>
        </div>
        <p className="text-xs text-slate-600 dark:text-slate-400">
          Aucun compte ni abonnement requis : vos projets, relevés CSV/XLSX, courbes de pompes et rapports sont sauvegardés localement sur cet appareil sans dépendre d’un serveur payant.
        </p>
        {storageInfo && (
          <div className="pt-2 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs font-mono">
            <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
              <div className="font-sans text-slate-500">Moteur de persistance</div>
              <div className="font-semibold text-slate-900 dark:text-white mt-0.5">
                {storageInfo.backend}
              </div>
            </div>
            <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
              <div className="font-sans text-slate-500">Espace utilisé / disponible</div>
              <div className="font-semibold text-slate-900 dark:text-white mt-0.5">
                {storageInfo.usedBytes !== null
                  ? `${(storageInfo.usedBytes / (1024 * 1024)).toFixed(2)} Mo`
                  : 'N/C'}{' '}
                /{' '}
                {storageInfo.quotaBytes !== null
                  ? `${(storageInfo.quotaBytes / (1024 * 1024)).toFixed(0)} Mo`
                  : 'N/C'}
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Local Data Reset */}
      <section className="bg-white dark:bg-slate-900 border border-rose-200 dark:border-rose-900/50 rounded-xl p-6 space-y-3">
        <h2 className="text-base font-semibold text-slate-900 dark:text-white">
          Réinitialisation des données locales
        </h2>
        <p className="text-xs text-slate-600 dark:text-slate-400">
          Supprime l’historique des calculs, les relevés de laboratoire, les tentatives d’exercices et les rapports de TP enregistrés sur cet appareil.
        </p>

        {!confirmReset ? (
          <button
            type="button"
            onClick={() => setConfirmReset(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-lg border border-rose-300 dark:border-rose-800 text-rose-700 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/30 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Effacer toutes les données locales</span>
          </button>
        ) : (
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <span className="text-xs font-medium text-rose-700 dark:text-rose-300">
              Confirmer la suppression définitive ?
            </span>
            <button
              type="button"
              onClick={() => {
                onResetAllData();
                setConfirmReset(false);
              }}
              className="px-3.5 py-1.5 text-xs font-medium rounded-lg bg-rose-600 hover:bg-rose-700 text-white cursor-pointer"
            >
              Oui, tout supprimer
            </button>
            <button
              type="button"
              onClick={() => setConfirmReset(false)}
              className="px-3.5 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 cursor-pointer"
            >
              Annuler
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
