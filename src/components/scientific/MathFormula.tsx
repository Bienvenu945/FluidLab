import katex from 'katex';
import { Check, Copy } from 'lucide-react';
import { Fragment, useMemo, useState } from 'react';

interface MathFormulaProps {
  latex: string;
  block?: boolean;
  caption?: string;
  copyable?: boolean;
  align?: 'center' | 'left';
  className?: string;
}

export interface MathSegment {
  type: 'text' | 'inline' | 'block';
  content: string;
}

/**
 * Formats French decimal commas inside numeric literals (e.g. 1,002 -> 1{,}002)
 * so KaTeX does not insert an unwanted argument-separator space after the comma.
 */
export function normalizeLatexForDisplay(raw: string): string {
  return raw.replace(/(\d),(\d)/g, '$1{,}$2').trim();
}

/**
 * Splits prose containing $$...$$ (block math) and $...$ (inline math) into safe
 * typed segments. Escaped `\$` produces a literal `$`.
 */
export function parseMathSegments(text: string): MathSegment[] {
  if (!text) return [];
  const tokenRegex = /\\\$|\$\$([\s\S]+?)\$\$|\$([^$\n]+?)\$/g;
  const segments: MathSegment[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  const pushText = (chunk: string) => {
    if (!chunk) return;
    const prev = segments[segments.length - 1];
    if (prev && prev.type === 'text') {
      prev.content += chunk;
    } else {
      segments.push({ type: 'text', content: chunk });
    }
  };

  while ((match = tokenRegex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      pushText(text.slice(lastIndex, match.index));
    }
    if (match[0] === '\\$') {
      pushText('$');
    } else if (match[1] !== undefined) {
      const content = match[1].trim();
      if (content) {
        segments.push({ type: 'block', content });
      }
    } else if (match[2] !== undefined) {
      const content = match[2].trim();
      if (content) {
        segments.push({ type: 'inline', content });
      }
    }
    lastIndex = tokenRegex.lastIndex;
  }

  if (lastIndex < text.length) {
    pushText(text.slice(lastIndex));
  }

  return segments;
}

/**
 * Removes $ / $$ delimiters for plain-text accessibility attributes (aria-label, select options, titles).
 */
export function stripMathDelimiters(text: string): string {
  return text
    .replace(/\\\$/g, '$')
    .replace(/\$\$([\s\S]+?)\$\$/g, '$1')
    .replace(/\$([^$\n]+?)\$/g, '$1')
    .replace(/\\text\{([^{}]*)\}/g, '$1')
    .replace(/\\mathrm\{([^{}]*)\}/g, '$1')
    .replace(/\\mathbf\{([^{}]*)\}/g, '$1')
    .replace(/\\bar\{([^{}]*)\}/g, '$1̄')
    .replace(/\\dot\{([^{}]*)\}/g, '$1̇')
    .replace(/\\vec\{([^{}]*)\}/g, '$1⃗')
    .replace(/\\sqrt\{([^{}]*)\}/g, '√($1)')
    .replace(/\\frac\{([^{}]*)\}\{([^{}]*)\}/g, '($1)/($2)')
    .replace(/\\left/g, '')
    .replace(/\\right/g, '')
    .replace(/\{,\}/g, ',')
    .replace(/([_^])\{([^{}]+)\}/g, '$1$2')
    .replace(/\\,/g, ' ')
    .replace(/\\;/g, ' ')
    .replace(/\\quad/g, ' ')
    .replace(/\\qquad/g, '  ')
    .replace(/\\%/g, '%')
    .replace(/\\times/g, '×')
    .replace(/\\cdot/g, '·')
    .replace(/\\ge/g, '≥')
    .replace(/\\le/g, '≤')
    .replace(/\\approx/g, '≈')
    .replace(/\\sim/g, '~')
    .replace(/\\propto/g, '∝')
    .replace(/\\in/g, '∈')
    .replace(/\\to/g, '→')
    .replace(/\\sum/g, '∑')
    .replace(/\\max/g, 'max')
    .replace(/\\min/g, 'min')
    .replace(/\\alpha/g, 'α')
    .replace(/\\rho/g, 'ρ')
    .replace(/\\eta/g, 'η')
    .replace(/\\Delta/g, 'Δ')
    .replace(/\\varepsilon/g, 'ε')
    .replace(/\\beta/g, 'β')
    .replace(/\\mu/g, 'μ')
    .replace(/\\nu/g, 'ν')
    .replace(/\\gamma/g, 'γ')
    .replace(/\\theta/g, 'θ')
    .replace(/\\sigma/g, 'σ')
    .replace(/\\tau/g, 'τ')
    .replace(/\\omega/g, 'ω')
    .replace(/\\Omega/g, 'Ω')
    .replace(/\\lambda/g, 'λ')
    .replace(/\\psi/g, 'ψ')
    .replace(/\\phi/g, 'φ')
    .replace(/\\pi/g, 'π');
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
      <span className={`font-mono text-[13px] text-[var(--label-2)] ${className}`}>
        {latex}
      </span>
    );
  }

  if (block) {
    return (
      <div className={`formula-card group relative ${className}`}>
        {(caption || copyable) && (
          <div className="flex items-center justify-between gap-2 mb-1.5 text-[12px]">
            <span className="font-medium text-[var(--label-2)]">
              {caption || 'Relation mathématique'}
            </span>
            {copyable && (
              <button
                type="button"
                onClick={() => void handleCopyLatex()}
                className="no-print press inline-flex items-center gap-1 min-h-[32px] px-2.5 py-1 rounded-md border border-[var(--separator)] bg-[var(--surface-2)] text-[var(--label-2)] hover:text-[var(--tint)] text-xs font-mono cursor-pointer transition-colors"
                title="Copier le code LaTeX"
              >
                {copied ? <Check className="w-3 h-3 text-emerald-600 dark:text-emerald-400" /> : <Copy className="w-3 h-3" />}
                <span>{copied ? 'Copié' : 'LaTeX'}</span>
              </button>
            )}
          </div>
        )}
        <div
          className={`formula-scroll overflow-x-auto py-1 text-[var(--label)] ${
            align === 'left' ? 'formula-left' : 'formula-center'
          }`}
          dangerouslySetInnerHTML={{ __html: html }}
        />
      </div>
    );
  }

  return (
    <span
      className={`inline-block align-baseline text-[var(--label)] ${className}`}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}

interface MathTextProps {
  text: string;
  className?: string;
  inlineClassName?: string;
  blockClassName?: string;
}

/**
 * Renders plain prose mixed with inline ($...$) and block ($$...$$) LaTeX expressions
 * safely using KaTeX and React text nodes.
 */
export function MathText({
  text,
  className = '',
  inlineClassName = '',
  blockClassName = '',
}: MathTextProps) {
  const segments = useMemo(() => parseMathSegments(text), [text]);
  const hasMath = useMemo(
    () => segments.some((s) => s.type === 'inline' || s.type === 'block'),
    [segments]
  );

  if (!text) return null;
  if (!hasMath) {
    return className ? <span className={className}>{text}</span> : <>{text}</>;
  }

  return (
    <span className={`math-text ${className}`}>
      {segments.map((seg, idx) => {
        if (seg.type === 'text') {
          return <Fragment key={idx}>{seg.content}</Fragment>;
        }
        if (seg.type === 'block') {
          return (
            <MathFormula
              key={idx}
              latex={seg.content}
              block
              align="left"
              className={`my-2 ${blockClassName}`}
            />
          );
        }
        return (
          <MathFormula
            key={idx}
            latex={seg.content}
            className={`math-inline mx-[0.06em] ${inlineClassName}`}
          />
        );
      })}
    </span>
  );
}
