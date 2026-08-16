import React from 'react';
import { cleanUrl } from '../utils/urlUtils';
import { ExternalLink } from 'lucide-react';

interface Props {
  content: string;
  fontSize?: number;
}

export const MarkdownRenderer: React.FC<Props> = ({ content, fontSize = 16 }) => {
  const lines = content.split('\n');

  const renderTextSegment = (text: string) => {
    const mdLinkRegex = /\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g;
    const elements: React.ReactNode[] = [];
    let lastIndex = 0;
    let match;

    while ((match = mdLinkRegex.exec(text)) !== null) {
      if (match.index > lastIndex) {
        elements.push(renderRawUrlsAndBold(text.slice(lastIndex, match.index)));
      }

      const linkText = match[1];
      const href = cleanUrl(match[2]);

      elements.push(
        <a
          key={`md-link-${match.index}`}
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          className="text-[#2DD4BF] hover:text-[#5EEAD4] underline font-semibold break-all px-2 py-0.5 rounded bg-[rgba(45,212,191,0.14)] hover:bg-[rgba(45,212,191,0.22)] transition-all inline-flex items-center gap-1.5 mx-1"
        >
          <span>{linkText}</span>
          <ExternalLink className="w-3.5 h-3.5 opacity-80 shrink-0" />
        </a>
      );

      lastIndex = match.index + match[0].length;
    }

    if (lastIndex < text.length) {
      elements.push(renderRawUrlsAndBold(text.slice(lastIndex)));
    }

    return elements;
  };

  const renderRawUrlsAndBold = (text: string) => {
    const rawUrlRegex = /(https?:\/\/[^\s\)\*<>"'\`]+)/g;
    const parts = text.split(rawUrlRegex);

    return parts.map((part, i) => {
      if (/^https?:\/\//.test(part)) {
        const href = cleanUrl(part);
        const trailingPunctuation = part.slice(href.length);

        return (
          <React.Fragment key={`raw-url-${i}`}>
            <a
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[#2DD4BF] hover:text-[#5EEAD4] underline font-semibold break-all px-2 py-0.5 rounded bg-[rgba(45,212,191,0.14)] hover:bg-[rgba(45,212,191,0.22)] transition-all inline-flex items-center gap-1 mx-1"
            >
              <span>{href}</span>
              <ExternalLink className="w-3.5 h-3.5 opacity-80 shrink-0" />
            </a>
            {trailingPunctuation}
          </React.Fragment>
        );
      }

      const boldParts = part.split(/(\*\*[^*]+\*\*)/g);
      return (
        <span key={`bold-wrap-${i}`}>
          {boldParts.map((bPart, j) => {
            if (bPart.startsWith('**') && bPart.endsWith('**')) {
              return (
                <strong key={`b-${j}`} className="font-bold text-white bg-[rgba(255,255,255,0.06)] px-1 py-0.5 rounded">
                  {bPart.slice(2, -2)}
                </strong>
              );
            }
            return bPart;
          })}
        </span>
      );
    });
  };

  return (
    <div 
      className="space-y-2.5 leading-[1.8] text-[#F1F5F9] font-normal"
      style={{ fontSize: `${fontSize}px` }}
    >
      {lines.map((line, idx) => {
        const trimmed = line.trim();
        if (!trimmed) return <div key={idx} className="h-2" />;

        if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
          return (
            <div key={idx} className="flex items-start space-x-2.5 rtl:space-x-reverse pr-1 my-1.5">
              <span className="inline-block w-2 h-2 rounded-full bg-[#2DD4BF] shadow-[0_0_8px_rgba(45,212,191,0.6)] mt-2.5 flex-shrink-0" />
              <div className="flex-1 text-[#F8FAFC]">{renderTextSegment(trimmed.substring(2))}</div>
            </div>
          );
        }

        const numberedMatch = trimmed.match(/^(\d+)\.\s+(.*)/);
        if (numberedMatch) {
          return (
            <div key={idx} className="flex items-start space-x-2.5 rtl:space-x-reverse pr-1 my-2">
              <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-[rgba(45,212,191,0.25)] text-[#2DD4BF] text-xs font-bold flex-shrink-0 mt-1 border border-[rgba(45,212,191,0.4)]">
                {numberedMatch[1]}
              </span>
              <div className="flex-1 text-[#F8FAFC]">{renderTextSegment(numberedMatch[2])}</div>
            </div>
          );
        }

        if (trimmed.startsWith('### ')) {
          return (
            <h4 key={idx} className="text-[1.15em] font-bold text-[#2DD4BF] mt-3.5 mb-1.5 flex items-center gap-2">
              <span className="w-1 h-4 bg-[#2DD4BF] rounded-full inline-block"></span>
              {trimmed.substring(4)}
            </h4>
          );
        }

        if (trimmed.startsWith('## ') || trimmed.startsWith('# ')) {
          return (
            <h3 key={idx} className="text-[1.25em] font-bold text-[#A78BFA] mt-4 mb-2">
              {trimmed.replace(/^#+\s*/, '')}
            </h3>
          );
        }

        return <p key={idx} className="text-[#F1F5F9]">{renderTextSegment(line)}</p>;
      })}
    </div>
  );
};