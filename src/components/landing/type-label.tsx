import type { AnswerType } from "@/content/landing";

/** Answer type, written as plain text with a neutral dot (no coloured pill). */
export function TypeLabel({ label, type }: { label: string; type: AnswerType }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-fg-3">
      <span className={`size-1.5 rounded-full ${type === "rule" ? "bg-fg" : type === "none" ? "border border-fg-4" : "bg-fg-4"}`} />
      {label}
    </span>
  );
}
