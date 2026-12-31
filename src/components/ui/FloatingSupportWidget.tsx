import React, { useEffect, useState } from 'react';
import {
  Check,
  Copy,
  HelpCircle,
  Mail,
  MessageSquare,
  Moon,
  Send,
  Sun,
  X,
} from 'lucide-react';
import { useI18n } from '../../i18n/I18nContext';
import { readLocalUtmAttribution } from '../../services/analytics/localUtm';
import { NavSectionId } from '../layout/AppShell';

interface FloatingSupportWidgetProps {
  isDarkTheme: boolean;
  onToggleTheme: () => void;
  onNavigate: (section: NavSectionId) => void;
  onNotify: (type: 'success' | 'info' | 'error', message: string) => void;
}

const CONTACT_EMAIL = 'factoengineering.group@gmail.com';

export function FloatingSupportWidget({
  isDarkTheme,
  onToggleTheme,
  onNavigate,
  onNotify,
}: FloatingSupportWidgetProps) {
  const t = useI18n();
  const isEn = t.locale === 'en';
  const [open, setOpen] = useState(false);
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [copiedEmail, setCopiedEmail] = useState(false);
  const [backToTopVisible, setBackToTopVisible] = useState(false);

  const attribution = readLocalUtmAttribution();

  useEffect(() => {
    const onScroll = () => {
      setBackToTopVisible((window.scrollY || 0) > 280);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(CONTACT_EMAIL);
      setCopiedEmail(true);
      onNotify('success', isEn ? 'Email address copied.' : 'Adresse e-mail copiée.');
      window.setTimeout(() => setCopiedEmail(false), 1800);
    } catch {
      onNotify('info', CONTACT_EMAIL);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedMsg = message.trim();
    const trimmedSubj = subject.trim();
    if (trimmedSubj.length < 3) {
      setFormError(
        isEn
          ? 'Please enter a short subject (at least 3 characters).'
          : 'Veuillez indiquer un objet court (au moins 3 caractères).'
      );
      return;
    }
    if (trimmedMsg.length < 10) {
      setFormError(
        isEn
          ? 'Please describe your feedback or question (at least 10 characters).'
          : 'Veuillez détailler votre question ou remarque (au moins 10 caractères).'
      );
      return;
    }

    setFormError(null);
    setSubmitted(true);
    onNotify(
      'success',
      isEn
        ? 'Message prepared — opening your mail client or copy ready.'
        : 'Message validé et prêt pour envoi par e-mail.'
    );

    const mailBody = attribution?.utm_source
      ? `${trimmedMsg}\n\n[Source: ${attribution.utm_source}${attribution.utm_campaign ? ` / ${attribution.utm_campaign}` : ''}]`
      : trimmedMsg;

    const mailtoUrl = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(
      `FLUIDLAB — ${trimmedSubj}`
    )}&body=${encodeURIComponent(mailBody)}`;
    window.location.href = mailtoUrl;
  };

  const bottomOffsetClass = backToTopVisible ? 'bottom-38 lg:bottom-22' : 'bottom-24 lg:bottom-6';

  return (
    <div className={`no-print fixed right-4 sm:right-6 ${bottomOffsetClass} z-40 transition-[bottom] duration-200`}>
      {open && (
        <div
          role="dialog"
          aria-modal="false"
          aria-label={isEn ? 'Engineering support & quick actions' : 'Contact & Aide rapide'}
          className="mb-3 w-[calc(100vw-2rem)] sm:w-88 rounded-2xl border border-[var(--separator)] bg-[var(--surface)] text-[var(--label)] p-4 shadow-xl space-y-4"
        >
          <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-[var(--separator)]">
            <div className="space-y-0.5">
              <h3 className="text-sm font-bold">
                {isEn ? 'Contact & Support' : 'Contact & Assistance'}
              </h3>
              <p className="text-xs text-[var(--label-2)]">
                FACTO ENGINEERING — FLUIDLAB
              </p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label={isEn ? 'Close support panel' : 'Fermer le panneau'}
              className="press min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-xl hover:bg-[var(--surface-2)] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onToggleTheme}
              className="press min-h-[36px] px-2.5 rounded-xl border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)] text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
            >
              {isDarkTheme ? (
                <Sun className="w-3.5 h-3.5 text-amber-400" />
              ) : (
                <Moon className="w-3.5 h-3.5 text-[var(--tint)]" />
              )}
              <span>{isDarkTheme ? (isEn ? 'Light mode' : 'Mode clair') : isEn ? 'Dark mode' : 'Mode sombre'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setOpen(false);
                onNavigate('help');
              }}
              className="press min-h-[36px] px-2.5 rounded-xl border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)] text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
            >
              <HelpCircle className="w-3.5 h-3.5 text-[var(--tint)]" />
              <span>{isEn ? 'FAQ & Guide' : 'FAQ & Tutoriel'}</span>
            </button>

            <button
              type="button"
              onClick={() => void handleCopyEmail()}
              className="press min-h-[36px] px-2.5 rounded-xl border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)] text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
            >
              {copiedEmail ? (
                <Check className="w-3.5 h-3.5 text-emerald-500" />
              ) : (
                <Copy className="w-3.5 h-3.5 text-[var(--tint)]" />
              )}
              <span>{copiedEmail ? (isEn ? 'Copied' : 'Copié') : 'E-mail'}</span>
            </button>
          </div>

          {submitted ? (
            <div className="p-3.5 rounded-xl border border-emerald-500/35 bg-emerald-500/10 space-y-2 text-xs">
              <div className="font-semibold text-emerald-600 dark:text-emerald-300 flex items-center gap-1.5">
                <Check className="w-4 h-4 shrink-0" />
                <span>
                  {isEn ? 'Feedback ready to send!' : 'Votre message est prêt à être envoyé.'}
                </span>
              </div>
              <p className="text-[var(--label-2)]">
                {isEn
                  ? `If your mail app did not open automatically, contact ${CONTACT_EMAIL}.`
                  : `Si votre messagerie ne s’est pas ouverte, écrivez directement à ${CONTACT_EMAIL}.`}
              </p>
              <button
                type="button"
                onClick={() => {
                  setSubmitted(false);
                  setSubject('');
                  setMessage('');
                }}
                className="press min-h-[34px] px-3 rounded-lg border border-[var(--separator)] font-medium cursor-pointer"
              >
                {isEn ? 'New message' : 'Nouveau message'}
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} noValidate className="space-y-2.5 text-xs">
              <div>
                <label htmlFor="support-subject" className="block font-medium mb-1">
                  {isEn ? 'Subject' : 'Objet'}
                </label>
                <input
                  id="support-subject"
                  type="text"
                  value={subject}
                  onChange={(e) => {
                    setSubject(e.target.value);
                    if (formError) setFormError(null);
                  }}
                  placeholder={isEn ? 'Model question, bug report…' : 'Question calcul, retour TP…'}
                  className="w-full min-h-[40px] px-3 py-1.5 rounded-xl border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)] text-xs focus:border-[var(--tint)] focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="support-message" className="block font-medium mb-1">
                  Message
                </label>
                <textarea
                  id="support-message"
                  rows={3}
                  value={message}
                  onChange={(e) => {
                    setMessage(e.target.value);
                    if (formError) setFormError(null);
                  }}
                  placeholder={
                    isEn
                      ? 'Describe your study context or issue…'
                      : 'Décrivez votre étude ou le point à améliorer…'
                  }
                  className="w-full px-3 py-2 rounded-xl border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label)] text-xs resize-none focus:border-[var(--tint)] focus:outline-none"
                />
              </div>

              {formError && (
                <div
                  role="alert"
                  className="p-2 rounded-lg border border-rose-500/40 bg-rose-500/10 text-rose-600 dark:text-rose-300 font-medium"
                >
                  {formError}
                </div>
              )}

              <div className="flex items-center justify-between gap-2 pt-1">
                <a
                  href={`mailto:${CONTACT_EMAIL}?subject=FLUIDLAB`}
                  className="inline-flex items-center gap-1 text-xs text-[var(--label-2)] hover:text-[var(--tint)] hover:underline truncate"
                >
                  <Mail className="w-3 h-3 shrink-0" />
                  <span className="truncate">{CONTACT_EMAIL}</span>
                </a>
                <button
                  type="submit"
                  className="press min-h-[38px] px-3.5 rounded-xl font-semibold bg-[var(--tint)] text-white dark:text-slate-950 inline-flex items-center gap-1.5 cursor-pointer shrink-0"
                >
                  <Send className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{isEn ? 'Send' : 'Envoyer'}</span>
                </button>
              </div>
            </form>
          )}
        </div>
      )}

      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-label={isEn ? 'Open support and contact drawer' : 'Contacter le support FLUIDLAB'}
        title={isEn ? 'Contact & Support' : 'Contact & Assistance'}
        className={`press ml-auto w-12 h-12 rounded-full flex items-center justify-center border shadow-lg cursor-pointer transition-colors ${
          open
            ? 'bg-[var(--tint)] border-[var(--tint)] text-white dark:text-slate-950'
            : 'bg-[var(--surface)]/95 border-[var(--separator)] text-[var(--label)] hover:border-[var(--tint)] hover:text-[var(--tint)]'
        }`}
      >
        {open ? <X className="w-5 h-5" /> : <MessageSquare className="w-5 h-5" />}
      </button>
    </div>
  );
}
