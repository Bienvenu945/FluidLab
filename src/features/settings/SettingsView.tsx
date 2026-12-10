import { useEffect, useRef, useState } from 'react';
import {
  Database,
  Download,
  Eye,
  EyeOff,
  ImagePlus,
  Monitor,
  Moon,
  RotateCcw,
  ShieldCheck,
  Sun,
  Trash2,
  Upload,
} from 'lucide-react';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { PercentBar } from '../../components/ui/LoadingIndicators';
import { processUploadedLogoFile } from '../../services/export/logoProcessor';
import {
  getLocalStorageStats,
  requestPersistentStorage,
} from '../../services/storage/indexedDbStore';
import {
  DEFAULT_PDF_BRANDING,
  exportWorkspaceBackupJson,
  FluidLabSettings,
  FluidLabState,
  parseWorkspaceBackupJson,
} from '../../services/storage/localStore';

interface SettingsViewProps {
  settings: FluidLabSettings;
  workspace: FluidLabState;
  lastSavedAt: string | null;
  onUpdateSettings: (next: FluidLabSettings) => void;
  onRestoreWorkspace: (next: FluidLabState) => void;
  onResetAllData: () => void;
  onNotify?: (type: 'success' | 'info' | 'error', message: string) => void;
}

export function SettingsView({
  settings,
  workspace,
  lastSavedAt,
  onUpdateSettings,
  onRestoreWorkspace,
  onResetAllData,
  onNotify,
}: SettingsViewProps) {
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);
  const [showVisa, setShowVisa] = useState(false);
  const [logoError, setLogoError] = useState<string | null>(null);
  const [backupError, setBackupError] = useState<string | null>(null);
  const [persistMessage, setPersistMessage] = useState<string | null>(null);
  const logoInputRef = useRef<HTMLInputElement | null>(null);
  const backupInputRef = useRef<HTMLInputElement | null>(null);
  const [storageInfo, setStorageInfo] = useState<{
    backend: string;
    usedBytes: number | null;
    quotaBytes: number | null;
    persisted: boolean | null;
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

  const handleDownloadBackup = () => {
    setBackupError(null);
    const json = exportWorkspaceBackupJson(workspace);
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `fluidlab-sauvegarde-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    onNotify?.('success', 'Sauvegarde JSON complète téléchargée.');
  };

  const handleRestoreFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setBackupError(null);
    try {
      if (file.size > 8_000_000) {
        setBackupError('Le fichier dépasse la taille maximale de 8 Mo.');
        return;
      }
      const text = await file.text();
      const restored = parseWorkspaceBackupJson(text);
      if (!restored) {
        setBackupError('Fichier de sauvegarde JSON FLUIDLAB invalide ou corrompu.');
        return;
      }
      onRestoreWorkspace(restored);
      onNotify?.('success', 'Espace de travail restauré avec succès.');
    } catch {
      setBackupError('Impossible de lire ce fichier de sauvegarde.');
    }
  };

  const handleRequestPersistence = async () => {
    setPersistMessage(null);
    const granted = await requestPersistentStorage();
    const freshStats = await getLocalStorageStats();
    setStorageInfo(freshStats);
    if (granted === true) {
      setPersistMessage('Stockage persistant activé par votre navigateur.');
    } else if (granted === false) {
      setPersistMessage('Le navigateur conserve le mode standard (ajoutez l’application à l’écran d’accueil pour renforcer la persistance).');
    } else {
      setPersistMessage('API de persistance non prise en charge sur ce navigateur.');
    }
  };

  const formattedLastSaved = lastSavedAt
    ? new Date(lastSavedAt).toLocaleTimeString('fr-FR', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      })
    : null;

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
          Paramètres de l’espace de travail
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-300">
          Personnalisez l’affichage, les conventions numériques françaises, l’en-tête des rapports PDF et vos sauvegardes hors ligne.
        </p>
      </div>

      {/* Profile */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-[20px] p-6 space-y-4">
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
              className="w-full min-h-[44px] px-3 py-2 text-sm rounded-[10px] border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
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
              className="w-full min-h-[44px] px-3 py-2 text-sm rounded-[10px] border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
            >
              <option value="Étudiant">Étudiant</option>
              <option value="Élève ingénieur">Élève ingénieur</option>
              <option value="Enseignant">Enseignant</option>
            </select>
          </div>
        </div>
      </section>

      {/* PDF Report Branding & Custom Logo */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-[20px] p-6 space-y-4">
        <div>
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">
            Identité & Logo des rapports PDF
          </h2>
          <p className="text-xs text-slate-600 dark:text-slate-300">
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
              placeholder="Ex. Polytech Hydraulique — Labo LMF"
              className="w-full min-h-[44px] px-3 py-2 text-sm rounded-[10px] border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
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
              className="w-full min-h-[44px] px-3 py-2 text-sm rounded-[10px] border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
            />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="pdf-visa" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Code / Visa de validation laboratoire (optionnel, masqué par défaut)
            </label>
            <div className="relative flex items-center">
              <input
                id="pdf-visa"
                type={showVisa ? 'text' : 'password'}
                value={branding.confidentialVisa ?? ''}
                onChange={(e) => updateBranding({ confidentialVisa: e.target.value })}
                placeholder="Ex. LMF-2026-SIG-88"
                autoComplete="off"
                className="w-full min-h-[44px] pl-3 pr-11 py-2 text-sm font-mono rounded-[10px] border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
              />
              <button
                type="button"
                onClick={() => setShowVisa((v) => !v)}
                aria-label={showVisa ? 'Masquer le code de visa' : 'Afficher le code de visa'}
                className="press absolute right-1.5 min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-[8px] text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white cursor-pointer"
              >
                {showVisa ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2 border-t border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-4">
            <div className="w-28 h-14 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 flex items-center justify-center overflow-hidden p-1.5">
              {branding.logoDataUrl ? (
                <img
                  src={branding.logoDataUrl}
                  alt="Aperçu du logo PDF"
                  className="max-h-full max-w-full object-contain"
                />
              ) : (
                <span className="text-[11px] text-slate-500 dark:text-slate-400">Aucun logo</span>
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
                  className="press inline-flex items-center gap-1.5 min-h-[40px] px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-sky-400 cursor-pointer"
                >
                  <ImagePlus className="w-3.5 h-3.5 text-[#0066CC] dark:text-sky-400" />
                  <span>{branding.logoDataUrl ? 'Changer le logo' : 'Importer un logo'}</span>
                </button>
                {branding.logoDataUrl && (
                  <button
                    type="button"
                    onClick={() => updateBranding({ logoDataUrl: null })}
                    className="press inline-flex items-center gap-1 min-h-[40px] px-2.5 py-1.5 text-xs font-medium rounded-lg text-rose-700 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Retirer</span>
                  </button>
                )}
              </div>
              <div className="text-[11px] text-slate-600 dark:text-slate-300">
                PNG, JPEG, WebP ou SVG (redimensionnement automatique hors ligne, max 2 Mo).
              </div>
              {logoError && <div className="text-[11px] text-rose-600 dark:text-rose-400">{logoError}</div>}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span className="text-xs text-slate-600 dark:text-slate-300">Position :</span>
            <div className="flex gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800">
              {(['left', 'right'] as const).map((pos) => (
                <button
                  key={pos}
                  type="button"
                  onClick={() => updateBranding({ logoPosition: pos })}
                  className={`press min-h-[36px] px-3 py-1 text-xs font-medium rounded-md cursor-pointer ${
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
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-[20px] p-6 space-y-5">
        <h2 className="text-base font-semibold text-slate-900 dark:text-white">
          Affichage et constantes scientifiques
        </h2>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="text-sm font-medium text-slate-900 dark:text-white">Thème de l’interface</div>
            <div className="text-xs text-slate-600 dark:text-slate-300">
              Synchronisé avec le système ou forcé en mode clair / sombre
            </div>
          </div>
          <div className="flex gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800 self-start sm:self-auto" role="group" aria-label="Choix du thème">
            <button
              type="button"
              onClick={() => onUpdateSettings({ ...settings, theme: 'system' })}
              aria-pressed={settings.theme === 'system'}
              className={`press inline-flex items-center gap-1.5 min-h-[38px] px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                settings.theme === 'system'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              <Monitor className="w-3.5 h-3.5" />
              <span>Auto</span>
            </button>
            <button
              type="button"
              onClick={() => onUpdateSettings({ ...settings, theme: 'light' })}
              aria-pressed={settings.theme === 'light'}
              className={`press inline-flex items-center gap-1.5 min-h-[38px] px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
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
              aria-pressed={settings.theme === 'dark'}
              className={`press inline-flex items-center gap-1.5 min-h-[38px] px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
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
            <div className="text-sm font-medium text-slate-900 dark:text-white">Langue de l’interface (i18n)</div>
            <div className="text-xs text-slate-600 dark:text-slate-300">
              Français par défaut — bascule vers l’anglais technique
            </div>
          </div>
          <select
            aria-label="Langue de l’interface"
            value={settings.locale ?? 'fr'}
            onChange={(e) =>
              onUpdateSettings({
                ...settings,
                locale: e.target.value === 'en' ? 'en' : 'fr',
              })
            }
            className="min-h-[44px] px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
          >
            <option value="fr">Français (défaut)</option>
            <option value="en">English (Technical)</option>
          </select>
        </div>

        <div className="flex items-center justify-between gap-4 pt-4 border-t border-slate-200 dark:border-slate-800">
          <div>
            <div className="text-sm font-medium text-slate-900 dark:text-white">Précision d’affichage</div>
            <div className="text-xs text-slate-600 dark:text-slate-300">
              Nombre de décimales affichées (les calculs internes restent en double précision 64 bits)
            </div>
          </div>
          <select
            aria-label="Précision d’affichage"
            value={settings.decimals}
            onChange={(e) =>
              onUpdateSettings({
                ...settings,
                decimals: Number(e.target.value) as 2 | 3 | 4,
              })
            }
            className="min-h-[44px] px-3 py-2 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
          >
            <option value={2}>2 décimales</option>
            <option value={3}>3 décimales</option>
            <option value={4}>4 décimales</option>
          </select>
        </div>

        <div className="flex items-center justify-between gap-4 pt-4 border-t border-slate-200 dark:border-slate-800">
          <div>
            <label htmlFor="french-comma-toggle" className="text-sm font-medium text-slate-900 dark:text-white">
              Séparateur décimal français (virgule)
            </label>
            <div className="text-xs text-slate-600 dark:text-slate-300">
              Affiche « 1,25 » au lieu de « 1.25 » dans les résultats
            </div>
          </div>
          <input
            id="french-comma-toggle"
            type="checkbox"
            checked={settings.useFrenchComma}
            onChange={(e) => onUpdateSettings({ ...settings, useFrenchComma: e.target.checked })}
            className="w-5 h-5 accent-[#0066CC] cursor-pointer"
          />
        </div>

        <div className="flex items-center justify-between gap-4 pt-4 border-t border-slate-200 dark:border-slate-800">
          <div>
            <div className="text-sm font-medium text-slate-900 dark:text-white">Accélération de la pesanteur g</div>
            <div className="text-xs text-slate-600 dark:text-slate-300">
              Valeur utilisée en hydrostatique, Bernoulli et Darcy-Weisbach
            </div>
          </div>
          <select
            aria-label="Accélération de la pesanteur g"
            value={settings.gravity}
            onChange={(e) =>
              onUpdateSettings({
                ...settings,
                gravity: Number(e.target.value) as 9.81 | 9.80665,
              })
            }
            className="min-h-[44px] px-3 py-2 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
          >
            <option value={9.81}>9,81 m/s² (usuel)</option>
            <option value={9.80665}>9,80665 m/s² (norme SI)</option>
          </select>
        </div>
      </section>

      {/* Local Storage, Backup & Offline Architecture */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-[20px] p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Database className="w-4 h-4 text-[#0066CC] dark:text-sky-400" />
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Stockage local & sauvegarde complète (.json)
            </h2>
          </div>
          {formattedLastSaved && (
            <span className="text-xs font-mono tabular-nums text-emerald-700 dark:text-emerald-400">
              Enregistré à {formattedLastSaved}
            </span>
          )}
        </div>

        <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
          Vos projets, jeux CSV/XLSX, courbes de pompes, réseaux maillés et rapports sont conservés localement sur cet appareil sans compte requis. Exportez une sauvegarde complète pour archiver ou transférer l’ensemble de votre espace.
        </p>

        {storageInfo && (
          <div className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs font-mono">
              <div className="p-3 rounded-[10px] bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                <div className="font-sans text-slate-600 dark:text-slate-300">Moteur de persistance</div>
                <div className="font-semibold text-slate-900 dark:text-white mt-0.5">
                  {storageInfo.backend}
                </div>
              </div>
              <div className="p-3 rounded-[10px] bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                <div className="font-sans text-slate-600 dark:text-slate-300">Espace utilisé / disponible</div>
                <div className="font-semibold text-slate-900 dark:text-white mt-0.5 tabular-nums">
                  {storageInfo.usedBytes !== null
                    ? `${(storageInfo.usedBytes / (1024 * 1024)).toFixed(2)} Mo`
                    : 'N/C'}{' '}
                  /{' '}
                  {storageInfo.quotaBytes !== null
                    ? `${(storageInfo.quotaBytes / (1024 * 1024)).toFixed(0)} Mo`
                    : 'N/C'}
                </div>
              </div>
              <div className="p-3 rounded-[10px] bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                <div className="font-sans text-slate-600 dark:text-slate-300">Persistance navigateur</div>
                <div className="font-semibold text-slate-900 dark:text-white mt-0.5">
                  {storageInfo.persisted === true
                    ? 'Protégée (persistante)'
                    : storageInfo.persisted === false
                      ? 'Standard (éviction possible)'
                      : 'Non détectée'}
                </div>
              </div>
            </div>

            {storageInfo.usedBytes !== null &&
              storageInfo.quotaBytes !== null &&
              storageInfo.quotaBytes > 0 && (
                <PercentBar
                  label="Occupation du quota navigateur"
                  value={Math.max(
                    1,
                    (storageInfo.usedBytes / storageInfo.quotaBytes) * 100
                  )}
                />
              )}
          </div>
        )}

        <div className="flex flex-wrap items-center gap-2.5 pt-2">
          <button
            type="button"
            onClick={handleDownloadBackup}
            className="press inline-flex items-center gap-2 min-h-[44px] px-4 py-2 text-xs font-semibold rounded-lg bg-[#0066CC] hover:bg-[#0052A3] text-white cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>Exporter tout l’espace (.json)</span>
          </button>

          <input
            ref={backupInputRef}
            type="file"
            accept=".json,application/json"
            onChange={(e) => void handleRestoreFileChange(e)}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => backupInputRef.current?.click()}
            className="press inline-flex items-center gap-2 min-h-[44px] px-4 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 hover:border-sky-400 text-slate-800 dark:text-slate-200 cursor-pointer"
          >
            <Upload className="w-4 h-4 text-[#0066CC] dark:text-sky-400" />
            <span>Restaurer une sauvegarde (.json)</span>
          </button>

          {storageInfo?.persisted === false && (
            <button
              type="button"
              onClick={() => void handleRequestPersistence()}
              className="press inline-flex items-center gap-2 min-h-[44px] px-3.5 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 hover:border-sky-400 text-slate-700 dark:text-slate-200 cursor-pointer"
            >
              <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              <span>Protéger le stockage</span>
            </button>
          )}
        </div>

        {backupError && (
          <div className="text-xs text-rose-700 dark:text-rose-400 font-medium">{backupError}</div>
        )}
        {persistMessage && (
          <div className="text-xs text-slate-700 dark:text-slate-300">{persistMessage}</div>
        )}
      </section>

      {/* Local Data Reset */}
      <section className="bg-white dark:bg-slate-900 border border-rose-200 dark:border-rose-900/50 rounded-[20px] p-6 space-y-3">
        <h2 className="text-base font-semibold text-slate-900 dark:text-white">
          Réinitialisation des données locales
        </h2>
        <p className="text-xs text-slate-600 dark:text-slate-300">
          Supprime l’historique des calculs, les relevés de laboratoire, les tentatives d’exercices et les rapports de TP enregistrés sur cet appareil.
        </p>

        <button
          type="button"
          onClick={() => setConfirmResetOpen(true)}
          className="press inline-flex items-center gap-1.5 min-h-[44px] px-4 py-2 text-xs font-medium rounded-[10px] border border-rose-300 dark:border-rose-800 text-rose-700 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/30 cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Effacer toutes les données locales</span>
        </button>
      </section>

      <ConfirmDialog
        open={confirmResetOpen}
        tone="danger"
        title="Effacer toutes les données locales ?"
        description="Cette action supprime définitivement vos projets, courbes de pompes, réseaux maillés, relevés de banc et rapports PDF stockés sur cet appareil. Pensez à exporter une sauvegarde JSON au préalable."
        confirmLabel="Oui, tout supprimer"
        cancelLabel="Conserver mes données"
        onCancel={() => setConfirmResetOpen(false)}
        onConfirm={() => {
          onResetAllData();
          setConfirmResetOpen(false);
          onNotify?.('info', 'Toutes les données locales ont été réinitialisées.');
        }}
      />
    </div>
  );
}
