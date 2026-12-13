"use client";

export function PrintButton({ label }: { label: string }) {
  return (
    <button type="button" className="btn btn-primary w-full" onClick={() => window.print()}>
      {label}
    </button>
  );
}
