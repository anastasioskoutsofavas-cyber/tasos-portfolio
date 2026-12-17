"use client";

import { useEffect } from "react";

/**
 * Notes on <html data-input> whether the visitor last used the mouse (or a finger) or the Tab key. Browsers show the
 * focus ring on a text field however it was reached; with this, a field clicked with the mouse shows only its caret,
 * and the ring stays for the keyboard (globals.css).
 */
export function InputModality() {
  useEffect(() => {
    const html = document.documentElement;
    const pointer = () => (html.dataset.input = "pointer");
    const key = (e: KeyboardEvent) => {
      if (e.key === "Tab") html.dataset.input = "keyboard";
    };
    document.addEventListener("pointerdown", pointer, true);
    document.addEventListener("keydown", key, true);
    return () => {
      document.removeEventListener("pointerdown", pointer, true);
      document.removeEventListener("keydown", key, true);
    };
  }, []);
  return null;
}
