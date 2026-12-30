import React from "react";

interface Props {
  description?: string | null;
}

const STANDALONE_HEADING =
  /^(?:\*{0,2})(product detail|shirt|trousers|dupatta|note)(?::|\*{0,2})?$/i;
const CUSTOM_HEADING =
  /^(?:\*{0,2})([A-Z][A-Z0-9\s/&()-]{1,32}:)(?:\*{0,2})$/;

function cleanText(text: string): string {
  return text
    .replace(/\*DUPATTA\*/gi, "DUPATTA")
    .replace(/\bSilK\b/g, "Silk")
    .replace(/\s+/g, " ")
    .trim();
}

function normalizeHeading(raw: string): string {
  const t = raw.replace(/^\*+|\*+$/g, "").trim();
  if (/^product detail:?$/i.test(t)) return "Product Detail:";
  if (/^note:?$/i.test(t)) return "Note:";
  if (/^(shirt|trousers|dupatta):?$/i.test(t)) {
    return t.replace(/:$/, "").toUpperCase();
  }
  return t;
}

export default function FormattedProductDescription({ description }: Props) {
  if (!description) return null;

  const lines = description
    .replace(/\r\n/g, "\n")
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);

  const sections: { heading?: string; lines: string[] }[] = [];
  let current: { heading?: string; lines: string[] } = { lines: [] };

  for (const rawLine of lines) {
    const cleaned = cleanText(rawLine);
    if (!cleaned) continue;

    if (STANDALONE_HEADING.test(cleaned) || CUSTOM_HEADING.test(cleaned)) {
      if (current.heading || current.lines.length > 0) {
        sections.push(current);
      }
      current = { heading: normalizeHeading(cleaned), lines: [] };
      continue;
    }

    current.lines.push(cleaned);
  }

  if (current.heading || current.lines.length > 0) {
    sections.push(current);
  }

  return (
    <div className="space-y-4 text-sm leading-relaxed text-[#4A5568]">
      {sections.map((sec, idx) => (
        <div key={idx} className="space-y-1">
          {sec.heading && (
            <p className="text-sm font-bold tracking-wide text-[#0B1F3A]">
              {sec.heading}
            </p>
          )}
          {sec.lines.map((line, i) => {
            const fabricMatch = line.match(/^(Fabric:\s*)(.+)$/i);
            if (fabricMatch) {
              return (
                <p key={i} className="text-sm text-[#4A5568]">
                  <span className="font-bold text-[#0B1F3A]">Fabric: </span>
                  {fabricMatch[2]}
                </p>
              );
            }
            return (
              <p key={i} className="text-sm text-[#4A5568]">
                {line}
              </p>
            );
          })}
        </div>
      ))}
    </div>
  );
}
