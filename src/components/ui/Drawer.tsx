"use client";

import { useEffect, useRef } from "react";

type Props = {
  open: boolean;
  onClose: () => void;
  label: string;
  closeLabel: string;
  children: React.ReactNode;
};

const DURATION = 320;
const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * Slides in from the inline end (from the left in RTL). Built on <dialog>.showModal(),
 * which traps focus, closes on Esc and makes the page behind it inert.
 */
export function Drawer({ open, onClose, label, closeLabel, children }: Props) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    let timer: number | undefined;
    if (open && !dialog.open) {
      dialog.showModal();
      requestAnimationFrame(() => requestAnimationFrame(() => dialog.setAttribute("data-open", "")));
    } else if (!open && dialog.open) {
      dialog.removeAttribute("data-open");
      timer = window.setTimeout(() => dialog.close(), reducedMotion() ? 0 : DURATION);
    }
    return () => window.clearTimeout(timer);
  }, [open]);

  return (
    <dialog
      ref={ref}
      className="drawer"
      aria-label={label}
      onCancel={(e) => {
        e.preventDefault(); // animate out instead of closing instantly
        onClose();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose(); // backdrop click
      }}
    >
      <div className="flex h-full flex-col">
        <div className="flex min-h-[var(--header-h)] items-center justify-end px-6 md:px-8">
          <button
            type="button"
            onClick={onClose}
            className="-me-3 inline-flex size-11 items-center justify-center rounded-full hover:bg-mist"
            aria-label={closeLabel}
          >
            <svg viewBox="0 0 24 24" className="size-5" aria-hidden="true">
              <path d="M5 5l14 14M19 5L5 19" stroke="currentColor" strokeWidth="1.5" fill="none" />
            </svg>
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-6 pb-10 md:px-8">{children}</div>
      </div>
    </dialog>
  );
}
