import { useId } from "react";

/**
 * NORIA brand.
 * Palette: ink #101b35 · deep blue #244b78 · cyan #35c6d9 · mist #e9f4f8
 * Mark: an "N" whose diagonal carries the cyan→blue flow, inside the orbit of a turning wheel (the noria)
 * with a point of light: knowledge being lifted and brought to everyone. Every part is a separate
 * element (.noria-orbit, .noria-track, .noria-n, .noria-flow, .noria-spark) so it can be animated later.
 */
export const BRAND = { ink: "#101b35", blue: "#244b78", cyan: "#35c6d9", mist: "#e9f4f8" } as const;

export const MARK_PATHS = {
  orbitArc: "M8.62 18.5A27 27 0 0 1 51.09 12.91",
  spark: { cx: 51.09, cy: 12.91 },
  stems: ["M21.5 42.5V21.5", "M42.5 42.5V21.5"],
  diagonal: "M21.5 21.5L42.5 42.5",
};

export const WORDMARK = {
  width: 101.45,
  d: "M1.6 22V2L16.6 22V2M35.1 2a10 10 0 1 1 0 20a10 10 0 1 1 0-20M53.6 22V2H61.1a5.75 5.75 0 0 1 0 11.5H53.6M60.6 13.5L66.6 22M75.35 2V22M83.85 22L91.85 2L99.85 22M87.25 15.4H96.45",
};

type Tone = "dark" | "light"; // "dark" = on a dark background

export function NoriaMark({ size = 32, tone = "light", className }: { size?: number; tone?: Tone; className?: string }) {
  const id = useId().replace(/:/g, "");
  const fg = tone === "dark" ? BRAND.mist : BRAND.ink;
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" className={className} role="img" aria-label="NORIA">
      <defs>
        <linearGradient id={`${id}o`} x1="0" y1="1" x2="1" y2="0">
          <stop offset="0" stopColor={BRAND.blue} />
          <stop offset="1" stopColor={BRAND.cyan} />
        </linearGradient>
        <linearGradient id={`${id}d`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={BRAND.cyan} />
          <stop offset="1" stopColor={BRAND.blue} />
        </linearGradient>
        <radialGradient id={`${id}g`}>
          <stop offset="0" stopColor={BRAND.cyan} stopOpacity=".85" />
          <stop offset="1" stopColor={BRAND.cyan} stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle className="noria-track" cx="32" cy="32" r="27" fill="none" stroke={fg} strokeOpacity={tone === "dark" ? 0.16 : 0.12} strokeWidth="2" />
      <g className="noria-orbit" style={{ transformOrigin: "32px 32px" }}>
        <path d={MARK_PATHS.orbitArc} fill="none" stroke={`url(#${id}o)`} strokeWidth="2.6" strokeLinecap="round" />
        <circle className="noria-spark-glow" cx={MARK_PATHS.spark.cx} cy={MARK_PATHS.spark.cy} r="7" fill={`url(#${id}g)`} />
        <circle className="noria-spark" cx={MARK_PATHS.spark.cx} cy={MARK_PATHS.spark.cy} r="3.3" fill={BRAND.cyan} />
      </g>
      <g className="noria-n" stroke={fg} strokeWidth="6" strokeLinecap="round">
        {MARK_PATHS.stems.map((d) => (
          <path key={d} d={d} />
        ))}
      </g>
      <path className="noria-flow" d={MARK_PATHS.diagonal} stroke={`url(#${id}d)`} strokeWidth="6" strokeLinecap="round" />
    </svg>
  );
}

export function NoriaWordmark({ height = 14, tone = "light", className }: { height?: number; tone?: Tone; className?: string }) {
  const fg = tone === "dark" ? BRAND.mist : BRAND.ink;
  return (
    <svg
      height={height}
      width={(height * WORDMARK.width) / 24}
      viewBox={`0 0 ${WORDMARK.width} 24`}
      className={className}
      role="img"
      aria-label="NORIA"
    >
      <path d={WORDMARK.d} fill="none" stroke={fg} strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** Full lockup: mark + wordmark. */
export function NoriaLogo({ size = 30, tone = "light", className }: { size?: number; tone?: Tone; className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className ?? ""}`}>
      <NoriaMark size={size} tone={tone} />
      <NoriaWordmark height={Math.round(size * 0.44)} tone={tone} />
    </span>
  );
}
