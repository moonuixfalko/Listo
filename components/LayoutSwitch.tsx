"use client";

import { useShell } from "./shell-context";
import { IconGrid, IconList } from "./icons";

export default function LayoutSwitch() {
  const { layout, setLayout } = useShell();

  return (
    <div
      role="group"
      aria-label="Tata letak katalog"
      className="flex items-center gap-0.5 rounded-full border border-ink/20 p-0.5"
    >
      <button
        type="button"
        onClick={() => setLayout("grid")}
        aria-pressed={layout === "grid"}
        aria-label="Editorial grid"
        title="Editorial grid"
        className={`flex h-8 w-8 items-center justify-center rounded-full transition-colors duration-500 ease-[var(--ease-listo)] ${
          layout === "grid"
            ? "bg-espresso text-cream"
            : "text-ink-soft hover:text-ink"
        }`}
      >
        <IconGrid className="h-4 w-4" />
      </button>

      <button
        type="button"
        onClick={() => setLayout("list")}
        aria-pressed={layout === "list"}
        aria-label="Compact list"
        title="Compact list"
        className={`flex h-8 w-8 items-center justify-center rounded-full transition-colors duration-500 ease-[var(--ease-listo)] ${
          layout === "list"
            ? "bg-espresso text-cream"
            : "text-ink-soft hover:text-ink"
        }`}
      >
        <IconList className="h-4 w-4" />
      </button>
    </div>
  );
}
