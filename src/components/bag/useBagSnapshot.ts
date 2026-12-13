"use client";

import { useEffect, useRef, useState } from "react";
import { useLocale } from "next-intl";
import { getBagSnapshot, type BagItem, type DeliveryFees } from "@/lib/orders/actions";
import { useBag } from "./BagProvider";

/**
 * Loads live prices and stock for the bag, then clamps quantities to what's in stock and drops
 * lines that no longer exist. `adjusted` tells the UI to say so.
 */
export function useBagSnapshot(active = true, refreshKey = 0) {
  const { lines, setLines, ready } = useBag();
  const locale = useLocale() as "en" | "ar";
  const [items, setItems] = useState<Map<string, BagItem>>(new Map());
  const [fees, setFees] = useState<DeliveryFees | null>(null);
  const [loading, setLoading] = useState(true);
  const [adjusted, setAdjusted] = useState(false);
  const key = lines.map((l) => l.variantId).sort().join(",");
  const linesRef = useRef(lines);
  linesRef.current = lines;

  useEffect(() => {
    if (!active || !ready) return;
    let cancelled = false;
    setLoading(true);
    getBagSnapshot(key ? key.split(",") : [], locale)
      .then(({ items: list, fees: f }) => {
        if (cancelled) return;
        const map = new Map(list.map((i) => [i.variantId, i]));
        setItems(map);
        setFees(f);
        const current = linesRef.current;
        const next = current
          .filter((l) => map.has(l.variantId))
          .map((l) => ({ ...l, qty: Math.min(l.qty, Math.max(map.get(l.variantId)!.stock, 0)) }));
        const changed =
          next.length !== current.length || next.some((l, i) => l.qty !== current[i]!.qty);
        if (changed) {
          // Keep sold-out lines visible (qty 0 → shown as sold out) only until the shopper sees the notice.
          setLines(next.filter((l) => l.qty > 0));
          setAdjusted(true);
        }
      })
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, locale, active, ready, refreshKey]);

  return { items, fees, loading, adjusted, dismissAdjusted: () => setAdjusted(false) };
}
