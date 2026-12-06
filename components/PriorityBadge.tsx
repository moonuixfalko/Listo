import { priorityLabel } from "@/lib/savings";
import type { Priority } from "@/lib/types";

const TONE: Record<Priority, string> = {
  must: "border-rust/55 text-rust",
  high: "border-ochre/55 text-ochre",
  medium: "border-tan-deep/70 text-ink-soft",
  low: "border-ink/20 text-ink-soft",
};

const DOT: Record<Priority, string> = {
  must: "bg-rust",
  high: "bg-ochre",
  medium: "bg-tan-deep",
  low: "bg-ink/40",
};

export default function PriorityBadge({
  priority,
  className = "",
}: {
  priority: Priority | null;
  className?: string;
}) {
  const label = priorityLabel(priority);
  if (!priority || !label) return null;

  return (
    <span
      className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 font-sans text-[11px] leading-none ${TONE[priority]} ${className}`}
    >
      <span aria-hidden className={`h-1.5 w-1.5 rounded-full ${DOT[priority]}`} />
      {label}
    </span>
  );
}
