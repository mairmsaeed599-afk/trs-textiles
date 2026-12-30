import React, { useEffect, useRef, useState } from "react";

interface Props {
  value: string;
  onChange: (serialized: string) => void;
}

const DEFAULT_TEMPLATE = [
  "Product Detail:",
  "",
  "SHIRT",
  "",
  "Fabric: ",
  "",
  "TROUSERS",
  "",
  "Fabric: ",
  "",
  "DUPATTA",
  "",
  "Fabric: ",
  "",
  "Note:",
  "",
].join("\n");

export default function AdminDescriptionBuilder({ value, onChange }: Props) {
  const editorRef = useRef<HTMLTextAreaElement | null>(null);
  const [newLabel, setNewLabel] = useState("");
  const [draft, setDraft] = useState<string>(() =>
    value && value.trim() ? value : DEFAULT_TEMPLATE
  );

  useEffect(() => {
    if (value && value !== draft && document.activeElement !== editorRef.current) {
      setDraft(value);
    }
  }, [value]);

  const handleDraftChange = (next: string) => {
    setDraft(next);
    onChange(next);
  };

  const addCustomLabel = () => {
    const clean = newLabel.trim();
    if (!clean) return;
    const base = draft.trimEnd();
    const next = `${base}${base ? "\n\n" : ""}${clean}\n`;
    setDraft(next);
    onChange(next);
    setNewLabel("");
    requestAnimationFrame(() => editorRef.current?.focus());
  };

  const insertPreset = (label: string) => {
    const base = draft.trimEnd();
    const snippet = /^fabric:?$/i.test(label) ? "Fabric: " : `${label}\n`;
    const next = `${base}${base ? "\n\n" : ""}${snippet}`;
    setDraft(next);
    onChange(next);
    requestAnimationFrame(() => editorRef.current?.focus());
  };

  return (
    <div className="space-y-3 rounded-xl border border-[#D8D2C5] bg-white p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-sm font-semibold text-[#0B1F3A]">Product Description</p>
          <p className="text-xs text-slate-500">
            Format details with headings (Product Detail:, SHIRT, TROUSERS, DUPATTA, Note:). All labels are optional.
          </p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {["Product Detail:", "SHIRT", "TROUSERS", "DUPATTA", "Fabric:", "Note:"].map(
            (lbl) => (
              <button
                key={lbl}
                type="button"
                onClick={() => insertPreset(lbl)}
                className="rounded-md border border-[#D8D2C5] bg-[#FAF8F5] px-2 py-1 text-[11px] font-medium text-[#0B1F3A] hover:bg-[#EFECE6]"
              >
                + {lbl.replace(":", "")}
              </button>
            )
          )}
        </div>
      </div>

      <textarea
        ref={editorRef}
        rows={16}
        value={draft}
        onChange={(e) => handleDraftChange(e.target.value)}
        placeholder={DEFAULT_TEMPLATE}
        className="min-h-[340px] w-full rounded-lg border border-[#D8D2C5] bg-white px-4 py-3 text-sm leading-relaxed text-[#0B1F3A] outline-none focus:border-[#0B1F3A]"
      />

      <div className="flex flex-wrap items-center gap-2">
        <input
          type="text"
          value={newLabel}
          onChange={(e) => setNewLabel(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              addCustomLabel();
            }
          }}
          placeholder="Custom label (e.g. CARE INSTRUCTIONS, SIZE GUIDE)"
          className="min-w-[220px] flex-1 rounded-lg border border-[#D8D2C5] px-3 py-2 text-sm text-[#0B1F3A] outline-none focus:border-[#0B1F3A]"
        />
        <button
          type="button"
          onClick={addCustomLabel}
          className="rounded-lg bg-[#0B1F3A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#16325B]"
        >
          + Add Another Label
        </button>
      </div>

      <p className="text-[11px] text-slate-500">
        Tip: Leave any section blank if not needed — saving never blocks on empty labels.
      </p>
    </div>
  );
}
