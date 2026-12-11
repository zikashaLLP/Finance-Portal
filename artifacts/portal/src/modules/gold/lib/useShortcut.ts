import { useEffect, useRef } from "react";

/** True when the key press is meant for a text field, not a shortcut. */
function isTyping(t: EventTarget | null) {
  const el = t as HTMLElement | null;
  if (!el) return false;
  const tag = el.tagName;
  if (tag === "INPUT") {
    const type = (el as HTMLInputElement).type;
    return !["checkbox", "radio", "button", "submit", "reset", "range", "color", "file"].includes(type);
  }
  return tag === "TEXTAREA" || tag === "SELECT" || el.isContentEditable;
}

/**
 * Single-key shortcut (no Ctrl / Cmd / Alt). Ignored while typing in a field
 * and while a modal or side panel is open, unless `inDialog` is set.
 */
export function useShortcut(keys: string | string[], handler: (e: KeyboardEvent) => void, opts: { enabled?: boolean; inDialog?: boolean } = {}) {
  const { enabled = true, inDialog = false } = opts;
  const ref = useRef(handler);
  ref.current = handler;
  const list = Array.isArray(keys) ? keys : [keys];
  const sig = list.join("|");

  useEffect(() => {
    if (!enabled) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || e.repeat) return;
      if (isTyping(e.target)) return;
      if (!inDialog && document.querySelector('[role="dialog"], [role="alertdialog"]')) return;
      const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      if (!sig.split("|").includes(key)) return;
      e.preventDefault();
      ref.current(e);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [sig, enabled, inDialog]);
}
