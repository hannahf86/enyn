"use client";

import { Icon } from "./icons";

/**
 * Light or dark, remembered in a cookie.
 *
 * The toggle reads the current theme off the document rather than from
 * React state. That is deliberate: the theme is decided by an inline
 * script before the first paint, so React never knows it at render
 * time, and any component that tried to would disagree with the server
 * and throw a hydration error. Both labels are in the markup and CSS
 * shows one.
 */
export function ThemeSwitch() {
  function toggle() {
    const root = document.documentElement;
    const next = root.dataset.theme === "light" ? "dark" : "light";
    root.dataset.theme = next;
    // A year, on this device. Not a setting that follows you around:
    // the screen you are looking at is a property of the room you are
    // in, not of the account.
    document.cookie = `enyn-theme=${next};path=/;max-age=31536000;samesite=lax`;
  }

  return (
    <button
      type="button"
      onClick={toggle}
      className="flex w-full items-center gap-4 rounded-lg px-3 py-2.5 text-body text-muted transition-colors hover:bg-subtle hover:text-text"
    >
      <Icon name="sun" />
      <span className="only-dark">Light workspace</span>
      <span className="only-light">Dark workspace</span>
    </button>
  );
}
