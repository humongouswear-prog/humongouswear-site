/**
 * Line-art muscle tank (crew neck, drop armholes) in the hippo's line style.
 * Stands in for product photography until the owner supplies photos (brief §13.5).
 */
export function TankArt({ color, className }: { color: string; className?: string }) {
  return (
    <svg viewBox="0 0 400 500" className={className} aria-hidden="true" focusable="false">
      <path
        d="M128 52h34q38 46 76 0h34c2 92 12 160 40 206l-8 200q-104 14-208 0l-8-200c28-46 38-114 40-206Z"
        fill={color}
        stroke="#000"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <path d="M162 52q38 58 76 0" fill="none" stroke="#000" strokeWidth="3" />
      <path d="M100 444q100 12 200 0" fill="none" stroke="#000" strokeWidth="2" opacity=".35" />
    </svg>
  );
}
