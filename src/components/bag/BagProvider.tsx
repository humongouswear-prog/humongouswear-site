"use client";

import { createContext, useContext, useEffect, useMemo, useState } from "react";

export type BagLine = { variantId: string; qty: number };

type BagState = {
  lines: BagLine[];
  count: number;
  ready: boolean;
  setLines: (lines: BagLine[]) => void;
  /** Adds qty of a variant, never past maxStock. Returns the quantity actually added. */
  addLine: (variantId: string, qty: number, maxStock: number) => number;
  setQty: (variantId: string, qty: number) => void;
  removeLine: (variantId: string) => void;
  clear: () => void;
  open: boolean;
  setOpen: (open: boolean) => void;
};

const BagContext = createContext<BagState | null>(null);
const STORAGE_KEY = "hum_bag_v1";

function read(): BagLine[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((l): l is BagLine => typeof l?.variantId === "string" && Number.isInteger(l?.qty) && l.qty > 0)
      .slice(0, 30);
  } catch {
    return [];
  }
}

export function BagProvider({ children }: { children: React.ReactNode }) {
  const [lines, setLinesState] = useState<BagLine[]>([]);
  const [ready, setReady] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    setLinesState(read());
    setReady(true);
    // Keep tabs in sync.
    const onStorage = (e: StorageEvent) => e.key === STORAGE_KEY && setLinesState(read());
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const value = useMemo<BagState>(() => {
    const save = (next: BagLine[]) => {
      setLinesState(next);
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        /* storage unavailable: the bag lives for this visit only */
      }
    };
    return {
      lines,
      ready,
      count: lines.reduce((n, l) => n + l.qty, 0),
      setLines: save,
      addLine(variantId, qty, maxStock) {
        const current = lines.find((l) => l.variantId === variantId)?.qty ?? 0;
        const add = Math.max(0, Math.min(qty, maxStock - current));
        if (add === 0) return 0;
        save(
          current
            ? lines.map((l) => (l.variantId === variantId ? { ...l, qty: current + add } : l))
            : [...lines, { variantId, qty: add }],
        );
        return add;
      },
      setQty(variantId, qty) {
        save(lines.map((l) => (l.variantId === variantId ? { ...l, qty: Math.max(1, qty) } : l)));
      },
      removeLine(variantId) {
        save(lines.filter((l) => l.variantId !== variantId));
      },
      clear() {
        save([]);
      },
      open,
      setOpen,
    };
  }, [lines, ready, open]);

  return <BagContext.Provider value={value}>{children}</BagContext.Provider>;
}

export function useBag() {
  const ctx = useContext(BagContext);
  if (!ctx) throw new Error("useBag must be used inside <BagProvider>");
  return ctx;
}
