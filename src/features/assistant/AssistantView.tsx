import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  Flag,
  Send,
  ShieldCheck,
  Sparkles,
  ThumbsUp,
  Trash2,
  WifiOff,
} from 'lucide-react';
import { BibliographicSource, EngineeringProject } from '../../core/models';
import { useOnlineStatus } from '../../hooks/useOfflineAndPwa';
import {
  askFluidTutor,
  fetchTutorStatus,
  ProjectSnapshotForTutor,
  TutorContext,
  TutorErrorReason,
  TutorMessage,
} from '../../services/ai/tutorClient';
import { buildLocalRagFallbackAnswer } from '../../services/rag/localRag';
import { MathFormula } from '../../components/scientific/MathFormula';

interface AssistantViewProps {
  activeContext: TutorContext | null;
  activeProject: EngineeringProject;
  customSources?: BibliographicSource[];
  onClearContext: () => void;
}

const SUGGESTED_PROMPTS = [
  'Interprète le point de fonctionnement, le rendement et la marge NPSHa - NPSHr du contexte transmis.',
  'Quelles sont les limites de validité des lois d’affinité en vitesse et du rognage de roue ?',
  'Explique l’origine physique des écarts entre Colebrook-White et des relevés expérimentaux en conduite.',
  'Quelles données supplémentaires faut-il mesurer pour valider rigoureusement cette étude ?',
];

// Safe pure-React markdown & LaTeX renderer (zero raw-HTML injection on prose)
function renderInlineTokens(text: string): React.ReactNode[] {
  const tokens = text.split(
    /(\*\*[^*]+\*\*|`[^`]+`|\\\([^)\n]+\\\)|\$(?!\s)[^$\n]+?(?<!\s)\$)/g
  );
  return tokens.map((tok, i) => {
    if (!tok) return null;
    if (tok.startsWith('**') && tok.endsWith('**') && tok.length > 4) {
      return (
        <strong key={i} className="font-semibold text-slate-900 dark:text-white">
          {renderInlineTokens(tok.slice(2, -2))}
        </strong>
      );
    }
    if (tok.startsWith('`') && tok.endsWith('`') && tok.length > 2) {
      return (
        <code
          key={i}
          className="px-1.5 py-0.5 rounded bg-slate-200/70 dark:bg-slate-800 font-mono text-xs text-sky-800 dark:text-sky-300"
        >
          {tok.slice(1, -1)}
        </code>
      );
    }
    if (tok.startsWith('\\(') && tok.endsWith('\\)') && tok.length > 4) {
      return (
        <span key={i} className="inline-block px-0.5">
          <MathFormula latex={tok.slice(2, -2)} />
        </span>
      );
    }
    if (tok.startsWith('$') && tok.endsWith('$') && tok.length > 2) {
      return (
        <span key={i} className="inline-block px-0.5">
          <MathFormula latex={tok.slice(1, -1)} />
        </span>
      );
    }
    return <React.Fragment key={i}>{tok}</React.Fragment>;
  });
}

function FormattedTutorMessage({ text }: { text: string }) {
  // Split out display math blocks ($$...$$ and \[...\]) before line-based markdown parsing
  const segments = text.split(/(\$\$[\s\S]+?\$\$|\\\[[\s\S]+?\\\])/g);

  return (
    <div className="text-sm space-y-2">
      {segments.map((segment, segIdx) => {
        if (!segment) return null;

        if (
          (segment.startsWith('$$') && segment.endsWith('$$') && segment.length > 4) ||
          (segment.startsWith('\\[') && segment.endsWith('\\]') && segment.length > 4)
        ) {
          const latex = segment.slice(2, -2).trim();
          return (
            <div
              key={`math-${segIdx}`}
              className="my-2.5 p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800"
            >
              <MathFormula latex={latex} block copyable />
            </div>
          );
        }

        const lines = segment.split(/\r?\n/);
        const blocks: React.ReactNode[] = [];
        let listItems: string[] = [];

        const flushList = (keyPrefix: number) => {
          if (listItems.length === 0) return;
          blocks.push(
            <ul key={`list-${segIdx}-${keyPrefix}`} className="list-disc pl-5 space-y-1 my-1.5">
              {listItems.map((item, idx) => (
                <li key={idx} className="leading-relaxed">
                  {renderInlineTokens(item)}
                </li>
              ))}
            </ul>
          );
          listItems = [];
        };

        lines.forEach((line, idx) => {
          const trimmed = line.trim();
          if (!trimmed) {
            flushList(idx);
            return;
          }
          if (/^[-*]\s+/.test(trimmed)) {
            listItems.push(trimmed.replace(/^[-*]\s+/, ''));
            return;
          }
          flushList(idx);

          if (trimmed.startsWith('### ')) {
            blocks.push(
              <h4 key={`h4-${segIdx}-${idx}`} className="font-semibold text-sm text-slate-900 dark:text-white mt-3 mb-1">
                {renderInlineTokens(trimmed.slice(4))}
              </h4>
            );
          } else if (trimmed.startsWith('## ') || trimmed.startsWith('# ')) {
            const content = trimmed.replace(/^#+\s+/, '');
            blocks.push(
              <h3 key={`h3-${segIdx}-${idx}`} className="font-bold text-sm text-slate-900 dark:text-white mt-3 mb-1">
                {renderInlineTokens(content)}
              </h3>
            );
          } else if (trimmed.startsWith('*') && trimmed.endsWith('*') && trimmed.length > 2 && !trimmed.includes('**')) {
            blocks.push(
              <p key={`em-${segIdx}-${idx}`} className="my-1 text-xs italic text-slate-500 dark:text-slate-400">
                {renderInlineTokens(trimmed.slice(1, -1))}
              </p>
            );
          } else {
            blocks.push(
              <p key={`p-${segIdx}-${idx}`} className="my-1 leading-relaxed">
                {renderInlineTokens(trimmed)}
              </p>
            );
          }
        });
        flushList(lines.length);

        return <React.Fragment key={`seg-${segIdx}`}>{blocks}</React.Fragment>;
      })}
    </div>
  );
}

const REASON_LABELS: Record<TutorErrorReason, string> = {
  offline: 'Hors ligne — bascule vers la base documentaire RAG locale',
  static_no_backend: 'Déploiement statique sans proxy IA — base RAG locale active',
  quota_exhausted: 'Quota gratuit Gemini atteint — bascule vers la base RAG locale',
  unconfigured: 'Clé Gemini absente côté serveur — base RAG locale active',
  network: 'Serveur IA momentanément indisponible — base RAG locale active',
  bad_request: 'Requête invalide',
};

export function AssistantView({
  activeContext,
  activeProject,
  customSources = [],
  onClearContext,
}: AssistantViewProps) {
  const isOnline = useOnlineStatus();
  const [messages, setMessages] = useState<TutorMessage[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [noticeMsg, setNoticeMsg] = useState<string | null>(null);
  const [authorizeProjectShare, setAuthorizeProjectShare] = useState(false);
  const [statusInfo, setStatusInfo] = useState<{
    available: boolean;
    reason?: TutorErrorReason;
    quota?: { dailyRemaining: number; dailyLimit: number };
  }>({ available: isOnline });

  useEffect(() => {
    let mounted = true;
    void fetchTutorStatus().then((st) => {
      if (mounted) setStatusInfo(st);
    });
    return () => {
      mounted = false;
    };
  }, [isOnline]);

  const buildProjectSnapshot = (): ProjectSnapshotForTutor => ({
    projectName: activeProject.name,
    datasetsSummary: activeProject.datasets.slice(0, 6).map((d) => ({
      name: d.name,
      rows: d.quality.totalRows,
      validRows: d.quality.validRows,
      columns: d.columns.map((c) => `${c.label} (${c.unit})`),
    })),
    pumpStudiesSummary: activeProject.pumpStudies.slice(0, 6).map((p) => ({
      name: p.name,
      provenance: p.provenance,
      pointsCount: p.points.length,
      fluidName: p.fluidName,
    })),
    recentCalculations: activeProject.calculations.slice(0, 5).map((c) => ({
      toolTitle: c.toolTitle,
      resultText: `${c.primaryResult.label} = ${c.primaryResult.value.toPrecision(4)} ${c.primaryResult.unit}`,
    })),
  });

  const buildEffectiveContext = (): TutorContext | null =>
    authorizeProjectShare
      ? {
          ...(activeContext || { source: 'project', toolTitle: `Projet : ${activeProject.name}` }),
          projectSnapshot: buildProjectSnapshot(),
        }
      : activeContext;

  const runLocalRagOnly = (promptText: string, reasonLabel?: string) => {
    const trimmed = promptText.trim();
    if (!trimmed) return;

    const userMsg: TutorMessage = {
      id: `u_${Date.now()}`,
      role: 'user',
      text: trimmed,
      timestamp: new Date().toISOString(),
    };

    const effectiveContext = buildEffectiveContext();
    const ragResult = buildLocalRagFallbackAnswer(trimmed, {
      customSources,
      project: authorizeProjectShare ? activeProject : null,
      context: effectiveContext,
      reasonLabel: reasonLabel || 'Interrogation directe de la base documentaire locale',
    });

    const citations = Array.from(new Set(ragResult.hits.flatMap((h) => h.citations))).slice(0, 4);
    const localMsg: TutorMessage = {
      id: `rag_${Date.now() + 1}`,
      role: 'model',
      text: ragResult.answer,
      timestamp: new Date().toISOString(),
      sourceMode: 'local_rag',
      citations,
    };

    setMessages((prev) => [...prev, userMsg, localMsg]);
    setInput('');
  };

  const sendPrompt = async (promptText: string) => {
    const trimmed = promptText.trim();
    if (!trimmed || loading) return;

    const userMsg: TutorMessage = {
      id: `u_${Date.now()}`,
      role: 'user',
      text: trimmed,
      timestamp: new Date().toISOString(),
    };

    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput('');
    setNoticeMsg(null);
    setLoading(true);

    const effectiveContext = buildEffectiveContext();

    const response = await askFluidTutor({
      question: trimmed,
      history: nextHistory.map((m) => ({ role: m.role, text: m.text })),
      context: effectiveContext,
    });

    setLoading(false);

    if (!response.ok) {
      setStatusInfo((prev) => ({
        ...prev,
        available: false,
        reason: response.reason,
      }));

      if (response.reason === 'bad_request') {
        setNoticeMsg(response.error);
        return;
      }

      // Graceful Local RAG Fallback: keep the software fully useful when Gemini Free Tier is unavailable/exhausted
      setNoticeMsg(response.error);
      const ragResult = buildLocalRagFallbackAnswer(trimmed, {
        customSources,
        project: authorizeProjectShare ? activeProject : null,
        context: effectiveContext,
        reasonLabel: REASON_LABELS[response.reason],
      });
      const citations = Array.from(new Set(ragResult.hits.flatMap((h) => h.citations))).slice(0, 4);
      const fallbackMsg: TutorMessage = {
        id: `rag_${Date.now() + 1}`,
        role: 'model',
        text: ragResult.answer,
        timestamp: new Date().toISOString(),
        sourceMode: 'local_rag',
        citations,
      };
      setMessages((prev) => [...prev, fallbackMsg]);
      return;
    }

    if (response.quota) {
      setStatusInfo({
        available: true,
        quota: {
          dailyRemaining: response.quota.dailyRemaining,
          dailyLimit: response.quota.dailyLimit,
        },
      });
    }

    const modelMsg: TutorMessage = {
      id: `m_${Date.now()}`,
      role: 'model',
      text: response.answer,
      timestamp: new Date().toISOString(),
      sourceMode: response.cached ? 'gemini_cached' : 'gemini',
    };
    setMessages((prev) => [...prev, modelMsg]);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void sendPrompt(input);
  };

  const setFeedback = (id: string, fb: 'helpful' | 'flagged') => {
    setMessages((prev) => prev.map((m) => (m.id === id ? { ...m, feedback: fb } : m)));
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            Assistant scientifique (Gemini Free + RAG locale)
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Interprète vos résultats sans jamais calculer à la place du moteur SI. Bascule automatiquement sur la base documentaire locale si le quota gratuit est atteint ou hors ligne.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          {!isOnline ? (
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 font-medium">
              <WifiOff className="w-3.5 h-3.5" />
              <span>Hors ligne · RAG locale active</span>
            </span>
          ) : statusInfo.available ? (
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 font-medium">
              <Sparkles className="w-3.5 h-3.5" />
              <span>
                Gemini Free actif
                {statusInfo.quota
                  ? ` · ${statusInfo.quota.dailyRemaining}/${statusInfo.quota.dailyLimit} req. jour`
                  : ''}
              </span>
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-sky-200 dark:border-sky-800 bg-sky-50 dark:bg-sky-950/40 text-sky-700 dark:text-sky-300 font-medium">
              <BookOpen className="w-3.5 h-3.5" />
              <span>
                {statusInfo.reason === 'quota_exhausted'
                  ? 'Quota gratuit saturé · RAG locale active'
                  : 'Mode autonome · RAG locale active'}
              </span>
            </span>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Structured Context Panel */}
        <aside className="lg:col-span-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
              Contexte scientifique transmis
            </h2>
            {activeContext && (
              <button
                type="button"
                onClick={onClearContext}
                className="text-xs text-slate-500 hover:text-rose-600 cursor-pointer"
              >
                Retirer
              </button>
            )}
          </div>

          {!activeContext ? (
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              Aucun calcul ponctuel n’est attaché. Depuis le calculateur, le module Pompes ou le banc 1D, cliquez sur « Expliquer » / « Analyser » pour transmettre les grandeurs et hypothèses exactes.
            </p>
          ) : (
            <div className="space-y-3 text-xs">
              <div>
                <div className="text-slate-500 dark:text-slate-400">Source active</div>
                <div className="font-semibold text-slate-900 dark:text-white mt-0.5">
                  {activeContext.toolTitle}
                </div>
              </div>

              {activeContext.formulaLatex && (
                <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                  <MathFormula latex={activeContext.formulaLatex} />
                </div>
              )}

              {activeContext.result && (
                <div className="p-2.5 rounded-lg border border-sky-200 dark:border-sky-800 bg-sky-50/50 dark:bg-sky-950/30">
                  <div className="text-slate-500 dark:text-slate-400">Résultat moteur</div>
                  <div className="font-mono font-semibold text-sky-700 dark:text-sky-300 mt-0.5">
                    {activeContext.result.label} : {activeContext.result.value} {activeContext.result.unit}
                  </div>
                </div>
              )}

              {activeContext.assumptions && activeContext.assumptions.length > 0 && (
                <div>
                  <div className="text-slate-500 dark:text-slate-400 mb-1">Hypothèses</div>
                  <ul className="list-disc pl-4 space-y-1 text-slate-700 dark:text-slate-300">
                    {activeContext.assumptions.map((a, i) => (
                      <li key={i}>{a}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}

          {/* Explicit Opt-in Consent for Sharing Active Project Summary */}
          <div className="p-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 space-y-2 text-xs">
            <label className="flex items-start gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={authorizeProjectShare}
                onChange={(e) => setAuthorizeProjectShare(e.target.checked)}
                className="mt-0.5 accent-sky-600"
              />
              <span className="text-slate-700 dark:text-slate-300">
                <strong>Autoriser l’envoi du résumé du projet actif</strong> ({activeProject.name} : {activeProject.datasets.length} jeux, {activeProject.pumpStudies.length} pompes, {activeProject.calculations.length} calculs) à l’assistant.
              </span>
            </label>
            <div className="flex items-center gap-1.5 text-[11px] text-slate-500">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              <span>Vos fichiers complets restent stockés en local (IndexedDB).</span>
            </div>
          </div>

          <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2">
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Questions d’analyse rapide
            </div>
            {SUGGESTED_PROMPTS.map((p, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => void sendPrompt(p)}
                className="w-full text-left p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 hover:border-sky-400 text-xs text-slate-700 dark:text-slate-300 transition-colors cursor-pointer"
              >
                {p}
              </button>
            ))}
          </div>
        </aside>

        {/* Right Conversation Area */}
        <div className="lg:col-span-8 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl flex flex-col min-h-[520px]">
          <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
              Gemini Free côté serveur (avec cache & garde-fou quota) + Repli RAG local
            </span>
            {messages.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setMessages([]);
                  setNoticeMsg(null);
                }}
                className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-rose-600 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Effacer l’échange</span>
              </button>
            )}
          </div>

          <div className="flex-1 p-5 space-y-4 overflow-y-auto max-h-[520px]">
            {messages.length === 0 ? (
              <div className="py-12 text-center max-w-md mx-auto space-y-2">
                <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
                  Posez une question d’interprétation sur une courbe, un choix de pompe, un régime d’écoulement ou un écart expérimental.
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Vous pouvez interroger Gemini Free ou consulter instantanément la base documentaire locale sans consommer de quota IA.
                </p>
              </div>
            ) : (
              messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`p-4 rounded-xl border text-sm ${
                    msg.role === 'user'
                      ? 'ml-8 bg-sky-50/70 dark:bg-sky-950/30 border-sky-200 dark:border-sky-800 text-slate-900 dark:text-slate-100'
                      : 'mr-4 bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1.5">
                    <span>
                      {msg.role === 'user'
                        ? 'Vous'
                        : msg.sourceMode === 'local_rag'
                          ? 'Synthèse documentaire locale (RAG · sans IA)'
                          : msg.sourceMode === 'gemini_cached'
                            ? 'Assistant Gemini Free (réponse en cache · 0 quota)'
                            : 'Assistant Gemini Free'}
                    </span>
                  </div>
                  {msg.role === 'user' ? (
                    <div className="whitespace-pre-wrap leading-relaxed">{msg.text}</div>
                  ) : (
                    <FormattedTutorMessage text={msg.text} />
                  )}
                  {msg.citations && msg.citations.length > 0 && (
                    <div className="mt-3 pt-2 border-t border-slate-200 dark:border-slate-800 flex flex-wrap gap-1.5 text-[11px] text-slate-500">
                      <span className="font-semibold text-slate-700 dark:text-slate-300">Références :</span>
                      {msg.citations.map((cit, i) => (
                        <span
                          key={i}
                          className="px-2 py-0.5 rounded bg-slate-200/70 dark:bg-slate-800 text-slate-700 dark:text-slate-300"
                        >
                          {cit}
                        </span>
                      ))}
                    </div>
                  )}
                  {msg.role === 'model' && (
                    <div className="mt-3 pt-2 border-t border-slate-200 dark:border-slate-800 flex items-center gap-3 text-xs text-slate-500">
                      <button
                        type="button"
                        onClick={() => setFeedback(msg.id, 'helpful')}
                        className={`inline-flex items-center gap-1 cursor-pointer ${
                          msg.feedback === 'helpful' ? 'text-emerald-600 font-medium' : 'hover:text-slate-800'
                        }`}
                      >
                        <ThumbsUp className="w-3.5 h-3.5" />
                        <span>{msg.feedback === 'helpful' ? 'Utile' : 'Réponse utile'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setFeedback(msg.id, 'flagged')}
                        className={`inline-flex items-center gap-1 cursor-pointer ${
                          msg.feedback === 'flagged' ? 'text-amber-600 font-medium' : 'hover:text-slate-800'
                        }`}
                      >
                        <Flag className="w-3.5 h-3.5" />
                        <span>{msg.feedback === 'flagged' ? 'Signalée' : 'Signaler une imprécision'}</span>
                      </button>
                    </div>
                  )}
                </div>
              ))
            )}

            {loading && (
              <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-xs text-slate-500">
                Analyse scientifique en cours…
              </div>
            )}

            {noticeMsg && (
              <div
                role="status"
                className="p-3.5 rounded-xl border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 text-xs text-amber-900 dark:text-amber-200 flex items-start gap-2"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{noticeMsg}</span>
              </div>
            )}
          </div>

          <form
            onSubmit={handleSubmit}
            className="p-4 border-t border-slate-200 dark:border-slate-800 flex flex-wrap sm:flex-nowrap gap-2"
          >
            <label htmlFor="tutor-input" className="sr-only">
              Votre question pour l’assistant
            </label>
            <input
              id="tutor-input"
              type="text"
              maxLength={2000}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Posez votre question d’analyse ou de dimensionnement..."
              className="flex-1 min-w-[200px] px-3.5 py-2.5 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 focus:outline-none focus:ring-2 focus:ring-sky-600"
            />
            <button
              type="button"
              disabled={loading || !input.trim()}
              onClick={() => runLocalRagOnly(input)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-50 text-slate-700 dark:text-slate-200 text-xs sm:text-sm font-medium transition-colors cursor-pointer"
              title="Rechercher uniquement dans la bibliothèque locale sans appeler Gemini"
            >
              <BookOpen className="w-4 h-4 text-sky-600" />
              <span>Base locale</span>
            </button>
            <button
              type="submit"
              disabled={loading || !input.trim()}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-sky-600 hover:bg-sky-700 disabled:opacity-50 text-white text-sm font-medium transition-colors cursor-pointer"
            >
              <Send className="w-4 h-4" />
              <span>Gemini</span>
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
