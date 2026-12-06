type Props = {
  pct: number;
  label?: string;
  tone?: "ink" | "cream";
  className?: string;
};

export default function ProgressBar({
  pct,
  label,
  tone = "ink",
  className = "",
}: Props) {
  const value = Math.min(100, Math.max(0, Number.isFinite(pct) ? pct : 0));

  return (
    <div
      className={`relative h-[2px] w-full overflow-hidden ${
        tone === "cream" ? "bg-cream/25" : "bg-ink/15"
      } ${className}`}
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(value)}
      aria-label={label ?? "Progres tabungan"}
    >
      <div
        className={`absolute inset-0 origin-left ${
          tone === "cream" ? "bg-tan" : "bg-ochre"
        } transition-transform duration-700 ease-[var(--ease-listo)]`}
        style={{ transform: `scaleX(${value / 100})` }}
      />
    </div>
  );
}
