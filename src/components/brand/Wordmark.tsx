import { WORDMARK_VIEWBOX, wordmarkPaths } from "./paths";

type Props = { className?: string; title?: string };

/** The "humongous" wordmark as drawn. Never retype it in a font. Colour follows `currentColor`. */
export function Wordmark({ className, title }: Props) {
  return (
    <svg
      viewBox={WORDMARK_VIEWBOX}
      className={className}
      role={title ? "img" : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
      focusable="false"
    >
      {wordmarkPaths.map((d, i) => (
        <path key={i} d={d} fill="currentColor" />
      ))}
    </svg>
  );
}
