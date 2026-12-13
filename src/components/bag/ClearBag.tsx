"use client";

import { useEffect } from "react";
import { useBag } from "./BagProvider";

/** Empties the bag once, after an order is placed. */
export function ClearBag() {
  const { clear, ready } = useBag();
  useEffect(() => {
    if (!ready) return;
    clear();
    // Drop ?placed=1 so a reload doesn't look like a fresh order.
    const url = new URL(window.location.href);
    url.searchParams.delete("placed");
    window.history.replaceState(null, "", url);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready]);
  return null;
}
