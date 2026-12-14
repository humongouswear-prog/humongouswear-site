"use client";

import { useState } from "react";

// Set once the app has hydrated; module state lives only in the browser tab.
let hydrated = false;

/**
 * Re-mounts on navigation: a 150ms fade, no slide (brief §3.5). The first page load is not faded,
 * so the first paint is the final paint (a fade there delays Largest Contentful Paint).
 */
export default function Template({ children }: { children: React.ReactNode }) {
  const [fade] = useState(() => {
    if (typeof window === "undefined") return false;
    const navigated = hydrated;
    hydrated = true;
    return navigated;
  });
  return <div className={fade ? "page-fade" : undefined}>{children}</div>;
}
