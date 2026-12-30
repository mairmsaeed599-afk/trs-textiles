import React from "react";

interface Props {
  description?: string | null;
}

const LABELS = [
  "Product Detail:",
  "SHIRT",
  "TROUSERS",
  "DUPATTA",
  "Note:",
];

function cleanLine(text: string): string {
  return text
    .replace(/\*DUPATTA\*/gi, "DUPATTA")
    .replace(/\bSilK\b/g, "Silk")
    .replace(/\s+/g, " ")
    .trim();
}

export default function FormattedProductDescription({ description }: Props) {
  if (!description) return null;

  const normalized = description
    .replace(/\r\n/g, "\n")
    .replace(/\s+/g, " ")
    .replace(
      /\s*(Product Detail:|\*?DUPATTA\*?|SHIRT|TROUSERS|Note:)\s*/gi,
      (_m, label: string) => {
        const cleanLabel = label.replace(/\*/g, "");
        if (/^product detail:?$/i.test(cleanLabel)) return "\nProduct Detail:\n";
        if (/^note:?$/i.test(cleanLabel)) return "\nNote:\n";
        return `\n${cleanLabel.toUpperCase()}\n`;
      }
    )
    .trim();

  const blocks = normalized
    .split(/\n{2,}|(?=\n?(?:Product Detail:|SHIRT|TROUSERS|DUPATTA|Note:)(?:\n|$))/i)
    .map((b) => b.trim())
    .filter(Boolean);

  return (
    <div className="space-y-4 text-sm leading-relaxed text-[#4A5568]">
      {blocks.map((block, idx) => {
        const lines = block.split("\n").map(cleanLine).filter(Boolean);
        const heading = lines[0] ?? "";
        const isHeading = LABELS.some(
          (l) => l.toLowerCase() === heading.toLowerCase()
        );
        const bodyLines = isHeading ? lines.slice(1) : lines;

        return (
          <div key={idx} className="space-y-1">
            {isHeading && (
              <p className="text-xs font-semibold tracking-wide text-[#0B1F3A]">
                {heading}
              </p>
            )}
            {bodyLines.map((line, i) => {
              const fabricMatch = line.match(/^(Fabric:\s*)(.+)$/i);
              if (fabricMatch) {
                return (
                  <p key={i} className="text-sm text-[#4A5568]">
                    <span className="font-semibold text-[#0B1F3A]">
                      {fabricMatch[1].replace(/fabric:/i, "Fabric:")}
                    </span>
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
        );
      })}
    </div>
  );
}
