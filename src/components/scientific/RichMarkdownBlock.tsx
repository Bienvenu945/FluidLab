import { MathText } from './MathFormula';

interface RichMarkdownBlockProps {
  markdown: string;
  className?: string;
}

type MdBlock =
  | { type: 'heading'; level: 1 | 2 | 3; text: string }
  | { type: 'paragraph'; text: string }
  | { type: 'ul'; items: string[] }
  | { type: 'ol'; items: string[] }
  | { type: 'quote'; text: string }
  | { type: 'code'; lang: string; code: string }
  | { type: 'table'; headers: string[]; rows: string[][] };

function isTableSeparator(line: string): boolean {
  const trimmed = line.trim();
  return /^\|?[\s:-]+\|[\s|:-]*$/.test(trimmed);
}

function splitTableRow(line: string): string[] {
  const trimmed = line.trim().replace(/^\|/, '').replace(/\|$/, '');
  return trimmed.split('|').map((cell) => cell.trim());
}

/**
 * Parses block-level Markdown into typed AST nodes while preserving fenced code blocks,
 * Markdown tables, block math ($$...$$), and inline LaTeX ($...$).
 */
export function parseMarkdownBlocks(input: string): MdBlock[] {
  if (!input.trim()) return [];
  const lines = input.replace(/\r\n/g, '\n').split('\n');
  const blocks: MdBlock[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    if (!trimmed) {
      i++;
      continue;
    }

    // Fenced code block
    if (trimmed.startsWith('```')) {
      const lang = trimmed.slice(3).trim();
      const codeLines: string[] = [];
      i++;
      while (i < lines.length && !lines[i].trim().startsWith('```')) {
        codeLines.push(lines[i]);
        i++;
      }
      if (i < lines.length) i++;
      blocks.push({ type: 'code', lang, code: codeLines.join('\n') });
      continue;
    }

    // Heading (#, ##, ###)
    const headingMatch = /^(#{1,3})\s+(.+)$/.exec(trimmed);
    if (headingMatch) {
      blocks.push({
        type: 'heading',
        level: headingMatch[1].length as 1 | 2 | 3,
        text: headingMatch[2].trim(),
      });
      i++;
      continue;
    }

    // Markdown table
    if (trimmed.includes('|') && i + 1 < lines.length && isTableSeparator(lines[i + 1])) {
      const headers = splitTableRow(trimmed);
      const rows: string[][] = [];
      i += 2;
      while (i < lines.length && lines[i].trim().includes('|')) {
        rows.push(splitTableRow(lines[i]));
        i++;
      }
      blocks.push({ type: 'table', headers, rows });
      continue;
    }

    // Blockquote
    if (trimmed.startsWith('>')) {
      const quoteLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith('>')) {
        quoteLines.push(lines[i].trim().replace(/^>\s?/, ''));
        i++;
      }
      blocks.push({ type: 'quote', text: quoteLines.join(' ') });
      continue;
    }

    // Unordered list
    if (/^[-*]\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^[-*]\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^[-*]\s+/, ''));
        i++;
      }
      blocks.push({ type: 'ul', items });
      continue;
    }

    // Ordered list
    if (/^\d+\.\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^\d+\.\s+/, ''));
        i++;
      }
      blocks.push({ type: 'ol', items });
      continue;
    }

    // Paragraph (or block math $$...$$)
    const paraLines: string[] = [];
    while (i < lines.length) {
      const curr = lines[i].trim();
      if (
        !curr ||
        curr.startsWith('```') ||
        /^#{1,3}\s+/.test(curr) ||
        curr.startsWith('>') ||
        /^[-*]\s+/.test(curr) ||
        /^\d+\.\s+/.test(curr)
      ) {
        break;
      }
      paraLines.push(curr);
      i++;
    }
    blocks.push({ type: 'paragraph', text: paraLines.join(' ') });
  }

  return blocks;
}

/**
 * Pure React Markdown + KaTeX renderer (no dangerouslySetInnerHTML for Markdown).
 * Handles headings, paragraphs, bold/italic/code, lists, blockquotes, tables,
 * fenced code blocks, and inline/block LaTeX math.
 */
export function RichMarkdownBlock({ markdown, className = '' }: RichMarkdownBlockProps) {
  const blocks = parseMarkdownBlocks(markdown);
  if (blocks.length === 0) return null;

  return (
    <div className={`space-y-3 text-sm leading-relaxed text-[var(--label)] ${className}`}>
      {blocks.map((block, idx) => {
        if (block.type === 'heading') {
          if (block.level === 1) {
            return (
              <h2 key={idx} className="text-xl font-bold tracking-tight text-[var(--label)]">
                <MathText text={block.text} />
              </h2>
            );
          }
          if (block.level === 2) {
            return (
              <h3 key={idx} className="text-lg font-semibold text-[var(--label)]">
                <MathText text={block.text} />
              </h3>
            );
          }
          return (
            <h4 key={idx} className="text-base font-semibold text-[var(--label)]">
              <MathText text={block.text} />
            </h4>
          );
        }

        if (block.type === 'quote') {
          return (
            <blockquote
              key={idx}
              className="border-l-2 border-[var(--tint)] bg-[var(--surface-2)] px-4 py-2.5 rounded-r-lg text-[var(--label-2)]"
            >
              <MathText text={block.text} />
            </blockquote>
          );
        }

        if (block.type === 'code') {
          return (
            <pre
              key={idx}
              className="overflow-x-auto rounded-xl border border-[var(--separator)] bg-[var(--surface-2)] p-3.5 text-xs font-mono text-[var(--label)]"
              data-lang={block.lang || undefined}
            >
              <code>{block.code}</code>
            </pre>
          );
        }

        if (block.type === 'ul') {
          return (
            <ul key={idx} className="list-disc pl-5 space-y-1 text-[var(--label-2)]">
              {block.items.map((item, itemIdx) => (
                <li key={itemIdx}>
                  <MathText text={item} />
                </li>
              ))}
            </ul>
          );
        }

        if (block.type === 'ol') {
          return (
            <ol key={idx} className="list-decimal pl-5 space-y-1 text-[var(--label-2)]">
              {block.items.map((item, itemIdx) => (
                <li key={itemIdx}>
                  <MathText text={item} />
                </li>
              ))}
            </ol>
          );
        }

        if (block.type === 'table') {
          return (
            <div
              key={idx}
              className="overflow-x-auto rounded-xl border border-[var(--separator)] bg-[var(--surface)]"
            >
              <table className="w-full text-left text-xs border-collapse">
                <thead className="bg-[var(--surface-2)] text-[var(--label)]">
                  <tr>
                    {block.headers.map((h, hIdx) => (
                      <th
                        key={hIdx}
                        className="px-3 py-2 font-semibold border-b border-[var(--separator)] whitespace-nowrap"
                      >
                        <MathText text={h} />
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--separator)] text-[var(--label-2)]">
                  {block.rows.map((row, rIdx) => (
                    <tr key={rIdx}>
                      {row.map((cell, cIdx) => (
                        <td key={cIdx} className="px-3 py-2 align-top">
                          <MathText text={cell} />
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          );
        }

        return (
          <p key={idx} className="text-[var(--label-2)]">
            <MathText text={block.text} />
          </p>
        );
      })}
    </div>
  );
}
