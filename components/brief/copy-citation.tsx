"use client";

import { useState } from "react";

/** `path` is joined to the current origin, so previews and production each cite themselves. */
export function CopyCitation({ text, path }: { text: string; path: string }) {
  const [state, setState] = useState<"idle" | "done" | "failed">("idle");
  const copy = () => {
    const done = (s: "done" | "failed") => {
      setState(s);
      setTimeout(() => setState("idle"), 2500);
    };
    if (!navigator.clipboard) return done("failed");
    navigator.clipboard.writeText(`${text} ${window.location.origin}${path}`).then(
      () => done("done"),
      () => done("failed"),
    );
  };
  return (
    <button type="button" onClick={copy} className="font-medium underline underline-offset-4" aria-live="polite">
      {state === "done" ? "Citation copied" : state === "failed" ? "Copying is blocked in this browser" : "Copy citation"}
    </button>
  );
}
