import katex from 'katex';
import { Check, Copy } from 'lucide-react';
import { useMemo, useState } from 'react';

interface MathFormulaProps {
  latex: string;
  block?: boolean;
  caption?: string;
  copyable?: boolean;
  align?: 'center' | 'left';
  className?: string;
}

/**
 * Formats French decimal commas inside numeric literals (e.g. 1,002 -> 1{,}002)
 * so KaTeX does not insert an unwanted argument-separator space after the comma.
 */
export function normalizeLatexForDisplay(raw: string): string {
  return raw.replace(/(\d),(\d)/g, '$1{,}$2').trim();
}

export function MathFormula({
  latex,
  block = false,
  caption,
  copyable = false,
  align = 'center',
  className = '',
}: MathFormulaProps) {
  const [copied, setCopied] = useState(false);

  const normalizedLatex = useMemo(() => normalizeLatexForDisplay(latex), [latex]);

  const html = useMemo(() => {
    try {
      return katex.renderToString(normalizedLatex, {
        displayMode: block,
        throwOnError: false,
        strict: false,
        trust: false,
        maxSize: 500,
        maxExpand: 120,
      });
    } catch {
      return '';
    }
  }, [normalizedLatex, block]);

  const handleCopyLatex = async () => {
    try {
      await navigator.clipboard.writeText(latex.trim());
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard may be restricted inside sandboxed contexts
    }
  };

  if (!html) {
    return (
      <span className={`font-mono text-xs text-slate-600 dark:text-slate-400 ${className}`}>
        {latex}
      </span>
    );
  }

  if (block) {
    return (
      <div className={`formula-card group relative ${className}`}>
        {(caption || copyable) && (
          <div className="flex items-center justify-between gap-2 mb-1.5 text-[11px]">
            <span className="font-medium tracking-wide uppercase text-slate-400 dark:text-slate-500">
              {caption || 'Relation mathématique'}
            </span>
            {copyable && (
              <button
                type="button"
                onClick={() => void handleCopyLatex()}
                className="no-print inline-flex items-center gap-1 px-2 py-0.5 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-500 hover:text-sky-600 dark:hover:text-sky-400 text-[10px] font-mono cursor-pointer transition-colors"
                title="Copier le code LaTeX"
              >
                {copied ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                <span>{copied ? 'Copié' : 'LaTeX'}</span>
              </button>
            )}
          </div>
        )}
        <div
          className={`formula-scroll overflow-x-auto py-1 text-slate-900 dark:text-slate-100 ${
            align === 'left' ? 'formula-left' : 'formula-center'
          }`}
          dangerouslySetInnerHTML={{ __html: html }}
        />
      </div>
    );
  }

  return (
    <span
      className={`inline-block align-middle text-slate-900 dark:text-slate-100 ${className}`}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
