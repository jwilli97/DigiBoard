// Styling and label helpers shared by the editor header, the Live and Library
// tab panels, and the inline forms inside them (countdown, sequence, presets).

import { isSpecialBit } from "@/lib/cells";

/** Ghost-button styling on the black page background. */
export const GHOST = "text-white/70 hover:bg-white/10 hover:text-white";

/** Compact input styling matching the ghost toolbar. */
export const FIELD =
  "h-8 rounded-md border-white/15 bg-white/5 px-2 text-sm text-white placeholder:text-white/30 [color-scheme:dark]";

/** Pill for a stored message (preset, history item, scene); add padding per use. */
export const CHIP = "rounded-full border border-white/10 bg-white/5 font-mono text-xs text-white/70";

/** Readable one-line label for a stored message (special bits become a box). */
export function previewLabel(text: string): string {
  const firstLine = text.split("\n")[0] ?? "";
  const cleaned = [...firstLine]
    .map((char) => (isSpecialBit(char) ? "□" : char))
    .join("")
    .trim();
  return cleaned.length > 22 ? `${cleaned.slice(0, 22)}…` : cleaned || "□";
}
