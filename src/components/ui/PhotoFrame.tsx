import Image from "next/image";

type Props = {
  src?: string | null;
  alt: string;
  /** What the real photo should show. Rendered as a visible label while no photo exists. */
  placeholder: string;
  className?: string;
  sizes?: string;
  priority?: boolean;
  children?: React.ReactNode;
};

/** Architectural photo frame: on mist, square corners. Shows a labelled placeholder until a photo exists. */
export function PhotoFrame({ src, alt, placeholder, className = "", sizes = "100vw", priority, children }: Props) {
  return (
    <div className={`relative overflow-hidden bg-mist ${className}`}>
      {src ? (
        <Image src={src} alt={alt} fill sizes={sizes} preload={priority} className="object-cover" />
      ) : (
        <>
          {children}
          <p className="absolute start-4 top-4 max-w-[80%] text-meta text-ink">{placeholder}</p>
        </>
      )}
    </div>
  );
}
