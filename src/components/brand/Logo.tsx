import { Hippo } from "./Hippo";
import { Wordmark } from "./Wordmark";

/**
 * Inline lockup for the header: hippo + wordmark. Forced LTR so RTL pages never mirror it.
 * `compact` hides the wordmark (used when the header shrinks on scroll).
 */
export function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <span dir="ltr" className="flex items-end gap-2.5">
      <Hippo variant="purple" className="h-[26px] w-auto shrink-0" />
      <span
        className="grid [overflow-x:clip] transition-[grid-template-columns,opacity] duration-300 ease-out"
        style={{ gridTemplateColumns: compact ? "0fr" : "1fr", opacity: compact ? 0 : 1 }}
      >
        <span className="min-w-0">
          <Wordmark className="block h-[18px] w-auto translate-y-[4.8px]" />
        </span>
      </span>
    </span>
  );
}
