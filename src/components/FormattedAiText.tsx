import React, { useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { copyTextSafe } from '../utils/formatAiText';

interface FormattedAiTextProps {
  text: string;
  className?: string;
  compact?: boolean;
}

/**
 * Renders AI responses cleanly as structured React elements without exposing
 * raw Markdown asterisks (**), heading hashes (###), or raw blockquote markers.
 */
function renderInlineTokens(line: string, keyPrefix: string): React.ReactNode[] {
  // Tokenize links, bold, italic, and inline code without leaking raw markers
  const tokenRegex =
    /(\[[^\]]+\]\([^)]+\)|\*\*[^*\n]+\*\*|__[^_\n]+__|`[^`\n]+`|\*[^*\n]+\*)/g;

  const nodes: React.ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let idx = 0;

  while ((match = tokenRegex.exec(line)) !== null) {
    if (match.index > lastIndex) {
      const plain = line.slice(lastIndex, match.index).replace(/\*\*/g, '');
      if (plain) nodes.push(<React.Fragment key={`${keyPrefix}-t-${idx++}`}>{plain}</React.Fragment>);
    }

    const token = match[0];
    if (token.startsWith('**') && token.endsWith('**')) {
      const inner = token.slice(2, -2).replace(/\*\*/g, '');
      nodes.push(
        <strong key={`${keyPrefix}-b-${idx++}`} className="font-bold text-white">
          {inner}
        </strong>
      );
    } else if (token.startsWith('__') && token.endsWith('__')) {
      const inner = token.slice(2, -2);
      nodes.push(
        <strong key={`${keyPrefix}-u-${idx++}`} className="font-bold text-white">
          {inner}
        </strong>
      );
    } else if (token.startsWith('`') && token.endsWith('`')) {
      const inner = token.slice(1, -1);
      nodes.push(
        <code
          key={`${keyPrefix}-c-${idx++}`}
          className="px-1.5 py-0.5 mx-0.5 rounded bg-black/60 border border-cyan-500/25 text-cyan-300 font-mono text-[0.9em] break-all"
        >
          {inner}
        </code>
      );
    } else if (token.startsWith('*') && token.endsWith('*') && token.length > 2) {
      const inner = token.slice(1, -1);
      nodes.push(
        <em key={`${keyPrefix}-i-${idx++}`} className="italic text-cyan-100/95">
          {inner}
        </em>
      );
    } else if (token.startsWith('[')) {
      const linkMatch = token.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
      if (linkMatch) {
        const [, label, href] = linkMatch;
        if (/^https?:\/\//i.test(href)) {
          nodes.push(
            <a
              key={`${keyPrefix}-a-${idx++}`}
              href={href}
              target="_blank"
              rel="noreferrer"
              className="text-cyan-300 underline hover:text-cyan-200 break-all"
            >
              {label}
            </a>
          );
        } else {
          nodes.push(
            <span key={`${keyPrefix}-l-${idx++}`} className="font-semibold text-cyan-200">
              {label}
            </span>
          );
        }
      } else {
        nodes.push(<React.Fragment key={`${keyPrefix}-r-${idx++}`}>{token}</React.Fragment>);
      }
    }

    lastIndex = tokenRegex.lastIndex;
  }

  if (lastIndex < line.length) {
    const tail = line.slice(lastIndex).replace(/\*\*/g, '');
    if (tail) nodes.push(<React.Fragment key={`${keyPrefix}-end`}>{tail}</React.Fragment>);
  }

  return nodes.length > 0 ? nodes : [line.replace(/\*\*/g, '')];
}

const CodeSnippetBlock: React.FC<{ lang: string; code: string }> = ({ lang, code }) => {
  const [copied, setCopied] = useState(false);

  const handleCopyCode = async () => {
    const ok = await copyTextSafe(code);
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    }
  };

  return (
    <div className="my-2 rounded-xl overflow-hidden border border-cyan-500/25 bg-[#05080f]">
      <div className="px-3 py-1.5 bg-slate-900/90 border-b border-white/10 flex items-center justify-between text-[10px] font-mono text-cyan-300/80">
        <span className="uppercase">{lang || 'code'}</span>
        <button
          type="button"
          onClick={handleCopyCode}
          className="flex items-center gap-1 px-2 py-0.5 rounded bg-white/5 hover:bg-white/10 text-slate-200 transition cursor-pointer"
        >
          {copied ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
          <span>{copied ? 'Đã copy' : 'Copy'}</span>
        </button>
      </div>
      <pre className="p-3 text-[11px] font-mono text-cyan-200 overflow-x-auto whitespace-pre-wrap leading-relaxed">
        <code>{code}</code>
      </pre>
    </div>
  );
};

export const FormattedAiText: React.FC<FormattedAiTextProps> = ({
  text,
  className = '',
  compact = false,
}) => {
  if (!text) return null;

  const normalized = text.replace(/\r\n/g, '\n');
  const segments = normalized.split(/```/);

  return (
    <div className={`${compact ? 'space-y-1.5' : 'space-y-2'} break-words ${className}`}>
      {segments.map((segment, segIdx) => {
        if (segIdx % 2 === 1) {
          const firstBreak = segment.indexOf('\n');
          const lang = firstBreak >= 0 ? segment.slice(0, firstBreak).trim() : 'text';
          const code = firstBreak >= 0 ? segment.slice(firstBreak + 1).trimEnd() : segment.trim();
          return <CodeSnippetBlock key={`code-${segIdx}`} lang={lang} code={code} />;
        }

        const lines = segment.split('\n');
        return (
          <div key={`txt-${segIdx}`} className={compact ? 'space-y-1' : 'space-y-1.5'}>
            {lines.map((rawLine, lineIdx) => {
              const trimmed = rawLine.trim();
              if (!trimmed) {
                return <div key={`sp-${lineIdx}`} className="h-1" />;
              }

              // Horizontal rule
              if (/^([-*_]){3,}$/.test(trimmed)) {
                return <hr key={`hr-${lineIdx}`} className="border-white/10 my-1.5" />;
              }

              // Headings (#, ##, ###...)
              const headingMatch = trimmed.match(/^(#{1,6})\s+(.+)$/);
              if (headingMatch) {
                const level = headingMatch[1].length;
                const headingText = headingMatch[2];
                const sizeClass =
                  level <= 2 ? 'text-sm font-bold text-cyan-200' : 'text-xs font-bold text-amber-200';
                return (
                  <div key={`h-${lineIdx}`} className={`${sizeClass} pt-1`}>
                    {renderInlineTokens(headingText, `h-${segIdx}-${lineIdx}`)}
                  </div>
                );
              }

              // Blockquote (> ...)
              const quoteMatch = trimmed.match(/^>\s?(.*)$/);
              if (quoteMatch) {
                return (
                  <div
                    key={`q-${lineIdx}`}
                    className="pl-3 py-1 border-l-2 border-cyan-400/60 bg-cyan-500/5 rounded-r text-cyan-100/90"
                  >
                    {renderInlineTokens(quoteMatch[1], `q-${segIdx}-${lineIdx}`)}
                  </div>
                );
              }

              // Bullet list (- item or * item)
              const bulletMatch = rawLine.match(/^\s*[-*+]\s+(.+)$/);
              if (bulletMatch) {
                return (
                  <div key={`ul-${lineIdx}`} className="flex items-start gap-2 pl-1">
                    <span className="text-cyan-400 font-bold shrink-0 leading-relaxed">•</span>
                    <div className="flex-1 min-w-0 leading-relaxed">
                      {renderInlineTokens(bulletMatch[1], `ul-${segIdx}-${lineIdx}`)}
                    </div>
                  </div>
                );
              }

              // Numbered list (1. item)
              const orderedMatch = rawLine.match(/^\s*(\d+[.)])\s+(.+)$/);
              if (orderedMatch) {
                return (
                  <div key={`ol-${lineIdx}`} className="flex items-start gap-2 pl-1">
                    <span className="text-amber-300 font-mono font-bold shrink-0 leading-relaxed">
                      {orderedMatch[1]}
                    </span>
                    <div className="flex-1 min-w-0 leading-relaxed">
                      {renderInlineTokens(orderedMatch[2], `ol-${segIdx}-${lineIdx}`)}
                    </div>
                  </div>
                );
              }

              // Standard paragraph line
              return (
                <p key={`p-${lineIdx}`} className="leading-relaxed">
                  {renderInlineTokens(rawLine, `p-${segIdx}-${lineIdx}`)}
                </p>
              );
            })}
          </div>
        );
      })}
    </div>
  );
};
