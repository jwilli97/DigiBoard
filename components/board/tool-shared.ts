// Styling and label helpers shared by the board-tools rows and the inline
// panels extracted from them (countdown, sequence, presets).

import { isSpecialBit } from "@/lib/cells";

/** Ghost-button styling on the black page background. */
export const GHOST = "text-white/70 hover:bg-white/10 hover:text-white";

/** Compact input styling matching the ghost toolbar. */
export const FIELD =
  "h-8 rounded-md border-white/15 bg-white/5 px-2 text-sm text-white placeholder:text-white/30 [color-scheme:dark]";

/** Readable one-line label for a stored message (special bits become a box). */
export function previewLabel(text: string): string {
  const firstLine = text.split("\n")[0] ?? "";
  const cleaned = [...firstLine]
    .map((char) => (isSpecialBit(char) ? "□" : char))
    .join("")
    .trim();
  return cleaned.length > 22 ? `${cleaned.slice(0, 22)}…` : cleaned || "□";
}
