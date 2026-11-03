/**
 * localStorage keys shared between the composer page and /present. Both pages
 * read the same keys through useLocalStorage, whose cross-tab sync is what
 * lets a composer tab drive a presentation tab on the same device.
 */

import { BOARD_SIZES, type BoardSizeKey, type BoardTheme } from "@/lib/board";
import type { ActiveMessage } from "@/lib/layout";
import type { CustomPreset } from "@/lib/presets";
import type { Program } from "@/lib/programs";

export const STORAGE_KEYS = {
  /** Active program driving the board (Program). */
  program: "digiboard:program",
  /** Board format (BoardSizeKey). */
  size: "digiboard:size",
  /** Tile theme (BoardTheme). */
  theme: "digiboard:theme",
  /** Flutter sound toggle (boolean). */
  sound: "digiboard:sound",
  /** Recent messages (ActiveMessage[]). */
  history: "digiboard:history",
  /** Saved sequence scenes (ActiveMessage[]), kept for editing between plays. */
  scenes: "digiboard:scenes",
  /** User-saved presets (CustomPreset[]). */
  presets: "digiboard:presets",
} as const;

// Stored values outlive the code that wrote them (the Program union has
// already grown), and a single malformed value would otherwise crash layout on
// every load. Each key is read through one of the READERS below; a value that
// fails validation reads as undefined and falls back to the default.

export type Guard<T> = (value: unknown) => value is T;

/** Turns parsed JSON into a trusted value, or undefined to use the default. */
export type Reader<T> = (value: unknown) => T | undefined;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

function isOneOf<T extends string>(options: readonly T[]): Guard<T> {
  return (value): value is T => options.includes(value as T);
}

function arrayOf<T>(guard: Guard<T>): Guard<T[]> {
  return (value): value is T[] => Array.isArray(value) && value.every(guard);
}

export const isBoolean: Guard<boolean> = (value) => typeof value === "boolean";

export const isBoardSizeKey = isOneOf(Object.keys(BOARD_SIZES) as BoardSizeKey[]);

export const isBoardTheme = isOneOf<BoardTheme>(["light", "dark"]);

const isHorizontalAlign = isOneOf(["left", "center", "right"] as const);
const isVerticalAlign = isOneOf(["top", "middle", "bottom"] as const);

export const isActiveMessage: Guard<ActiveMessage> = (value): value is ActiveMessage =>
  isRecord(value) &&
  typeof value.text === "string" &&
  isHorizontalAlign(value.align) &&
  isHorizontalAlign(value.blockAlign) &&
  isVerticalAlign(value.vAlign);

export const isMessageList = arrayOf(isActiveMessage);

export const isCustomPreset: Guard<CustomPreset> = (value): value is CustomPreset =>
  isRecord(value) &&
  typeof value.id === "string" &&
  typeof value.label === "string" &&
  isActiveMessage(value.message);

export const isProgram: Guard<Program> = (value): value is Program => {
  if (!isRecord(value)) return false;
  switch (value.kind) {
    case "message":
      return isActiveMessage(value.message);
    case "clock":
      return value.format === "12h" || value.format === "24h";
    case "countdown":
      return (
        typeof value.target === "string" &&
        (value.label === undefined || typeof value.label === "string")
      );
    case "rotation":
      return isMessageList(value.messages) && isFiniteNumber(value.intervalSeconds);
    case "sequence":
      return (
        isMessageList(value.scenes) &&
        Number.isInteger(value.index) &&
        isFiniteNumber(value.advancedAt) &&
        (value.intervalSeconds === undefined || isFiniteNumber(value.intervalSeconds))
      );
    default:
      return false;
  }
};

function whole<T>(guard: Guard<T>): Reader<T> {
  return (value) => (guard(value) ? value : undefined);
}

/**
 * Lists of user-saved items keep their valid entries: rejecting the whole list
 * over one bad entry would read as empty, and the next save would then
 * overwrite everything the user had kept.
 */
function validEntries<T>(guard: Guard<T>): Reader<T[]> {
  return (value) => (Array.isArray(value) ? value.filter(guard) : undefined);
}

/**
 * One reader per storage key. Module-level so each keeps a stable identity —
 * useLocalStorage memoizes on it, and a new reader per render would hand out a
 * new value (and restart program timers) on every render.
 */
export const READERS = {
  program: whole(isProgram),
  size: whole(isBoardSizeKey),
  theme: whole(isBoardTheme),
  sound: whole(isBoolean),
  history: validEntries(isActiveMessage),
  scenes: validEntries(isActiveMessage),
  presets: validEntries(isCustomPreset),
} satisfies Record<keyof typeof STORAGE_KEYS, Reader<unknown>>;
