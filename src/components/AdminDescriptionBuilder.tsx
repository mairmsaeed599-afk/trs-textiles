import React, { useEffect, useMemo, useState } from "react";

export interface DescriptionSectionItem {
  id: string;
  label: string;
  content: string;
  fabric?: string;
  isCustom?: boolean;
}

interface Props {
  value: string;
  onChange: (serialized: string) => void;
}

const DEFAULT_SECTIONS: Omit<DescriptionSectionItem, "id">[] = [
  { label: "Product Detail:", content: "" },
  { label: "SHIRT", content: "", fabric: "" },
  { label: "TROUSERS", content: "", fabric: "" },
  { label: "DUPATTA", content: "", fabric: "" },
  { label: "Note:", content: "" },
];

function serializeSections(items: DescriptionSectionItem[]): string {
  const parts: string[] = [];
  for (const item of items) {
    const label = item.label.trim();
    const content = item.content.trim();
    const fabric = (item.fabric ?? "").trim();
    if (!label && !content && !fabric) continue;

    if (label) parts.push(label);
    if (content) parts.push(content);
    if (fabric) parts.push(`Fabric: ${fabric}`);
  }
  return parts.join("\n");
}

function parseInitial(raw: string): DescriptionSectionItem[] {
  if (!raw || !raw.trim()) {
    return DEFAULT_SECTIONS.map((s, idx) => ({ ...s, id: `def-${idx}` }));
  }
  return [
    { id: "raw-0", label: "Product Detail:", content: raw.trim(), isCustom: false },
  ];
}

export default function AdminDescriptionBuilder({ value, onChange }: Props) {
  const [sections, setSections] = useState<DescriptionSectionItem[]>(() =>
    parseInitial(value)
  );
  const [newLabel, setNewLabel] = useState("");
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    if (!hydrated && value) {
      setSections(parseInitial(value));
      setHydrated(true);
    }
  }, [value, hydrated]);

  const serialized = useMemo(() => serializeSections(sections), [sections]);

  useEffect(() => {
    if (serialized !== value) {
      onChange(serialized);
    }
  }, [serialized, value, onChange]);

  const updateItem = (id: string, patch: Partial<DescriptionSectionItem>) => {
    setSections((prev) =>
      prev.map((item) => (item.id === id ? { ...item, ...patch } : item))
    );
  };

  const addCustomLabel = () => {
    const clean = newLabel.trim();
    if (!clean) return;
    setSections((prev) => [
      ...prev,
      {
        id: `custom-${Date.now()}`,
        label: clean,
        content: "",
        fabric: "",
        isCustom: true,
      },
    ]);
    setNewLabel("");
  };

  const removeItem = (id: string) => {
    setSections((prev) => prev.filter((item) => item.id !== id));
  };

  const supportsFabric = (label: string) =>
    /^(SHIRT|TROUSERS|DUPATTA)$/i.test(label.trim());

  return (
    <div className="space-y-3 rounded-lg border border-slate-200 bg-white p-4">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-semibold text-slate-900">Product Description</p>
          <p className="text-xs text-slate-500">
            All labels are optional — fill only what you need before saving.
          </p>
        </div>
      </div>

      <div className="space-y-3">
        {sections.map((sec) => (
          <div
            key={sec.id}
            className="space-y-2 rounded-md border border-slate-100 bg-slate-50/60 p-3"
          >
            <div className="flex items-center justify-between gap-2">
              <input
                type="text"
                value={sec.label}
                onChange={(e) => updateItem(sec.id, { label: e.target.value })}
                placeholder="Label (e.g. SHIRT, CARE:)"
                className="w-full max-w-xs rounded border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-900"
              />
              {sec.isCustom && (
                <button
                  type="button"
                  onClick={() => removeItem(sec.id)}
                  className="text-xs text-red-600 hover:underline"
                >
                  Remove
                </button>
              )}
            </div>

            <textarea
              rows={2}
              value={sec.content}
              onChange={(e) => updateItem(sec.id, { content: e.target.value })}
              placeholder={`Details for ${sec.label || "section"} (optional)`}
              className="w-full rounded border border-slate-200 bg-white px-3 py-1.5 text-sm text-slate-800"
            />

            {supportsFabric(sec.label) && (
              <input
                type="text"
                value={sec.fabric ?? ""}
                onChange={(e) => updateItem(sec.id, { fabric: e.target.value })}
                placeholder="Fabric (optional, e.g. Premium Viscose)"
                className="w-full rounded border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-700"
              />
            )}
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-2 pt-1">
        <input
          type="text"
          value={newLabel}
          onChange={(e) => setNewLabel(e.target.value)}
          placeholder="Custom label (e.g. CARE INSTRUCTIONS)"
          className="flex-1 min-w-[200px] rounded border border-slate-300 px-3 py-1.5 text-sm"
        />
        <button
          type="button"
          onClick={addCustomLabel}
          className="rounded bg-slate-900 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-slate-800"
        >
          + Add Another Label
        </button>
      </div>
    </div>
  );
}
