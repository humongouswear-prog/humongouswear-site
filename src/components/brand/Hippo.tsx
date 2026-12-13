import { HIPPO_VIEWBOX, hippoDetails, hippoFills, hippoLine } from "./paths";

type Variant = "solid" | "outline" | "purple" | "flat";

// fill = body/head/ears, line = the outline work, detail = eyes & nostrils.
const palettes: Record<Variant, { fill: string; line: string; detail: string }> = {
  solid: { fill: "var(--ink)", line: "var(--paper)", detail: "var(--paper)" }, // logo-2
  outline: { fill: "var(--paper)", line: "var(--ink)", detail: "var(--ink)" }, // logo-1
  purple: { fill: "var(--hippo)", line: "var(--ink)", detail: "var(--ink)" }, // logo-3
  flat: { fill: "var(--hippo)", line: "var(--paper)", detail: "var(--paper)" }, // logo-4
};

type Props = {
  variant?: Variant;
  className?: string;
  /** Accessible name. Omit for a decorative hippo. */
  title?: string;
};

/**
 * The Humongous hippo. Its flat base sits exactly on the bottom edge of the viewBox,
 * so placing it directly on a `.waterline` reads as surfacing. Never mirror, rotate or stretch.
 */
export function Hippo({ variant = "purple", className, title }: Props) {
  const c = palettes[variant];
  return (
    <svg
      viewBox={HIPPO_VIEWBOX}
      className={className}
      role={title ? "img" : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
      focusable="false"
      preserveAspectRatio="xMidYMax meet"
    >
      {hippoFills.map((d, i) => (
        <path key={`f${i}`} d={d} fill={c.fill} />
      ))}
      <path d={hippoLine} fill={c.line} />
      {hippoDetails.map((d, i) => (
        <path key={`d${i}`} d={d} fill={c.detail} />
      ))}
    </svg>
  );
}
