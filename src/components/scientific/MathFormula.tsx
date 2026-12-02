import katex from 'katex';
import { useMemo } from 'react';

interface MathFormulaProps {
  latex: string;
  block?: boolean;
  className?: string;
}

export function MathFormula({ latex, block = false, className = '' }: MathFormulaProps) {
  const html = useMemo(() => {
    try {
      return katex.renderToString(latex, {
        displayMode: block,
        throwOnError: false,
        strict: false,
        trust: false,
        maxSize: 500,
        maxExpand: 100,
      });
    } catch {
      return '';
    }
  }, [latex, block]);

  if (!html) {
    return (
      <span className={`font-mono text-xs text-slate-600 dark:text-slate-400 ${className}`}>
        {latex}
      </span>
    );
  }

  if (block) {
    return (
      <div
        className={`overflow-x-auto py-1 text-slate-900 dark:text-slate-100 ${className}`}
        dangerouslySetInnerHTML={{ __html: html }}
      />
    );
  }

  return (
    <span
      className={`inline-block align-middle ${className}`}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
