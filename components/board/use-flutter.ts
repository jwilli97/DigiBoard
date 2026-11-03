"use client";

import { useEffect, useRef } from "react";

import { DEFAULT_STAGGER_STEP } from "@/components/board/board";
import {
  FLAP_BASE_SPINS,
  FLAP_INTERVAL,
  FLAP_SPIN_VARIANCE,
} from "@/components/board/slot-text-bit";
import { boardsEqual, type BoardState } from "@/lib/board";
import { isBlankBit, isColorChip } from "@/lib/cells";
import { wheelDistance } from "@/lib/charset";
import { playClick, playFlutter, unlockSound } from "@/lib/sound";

/**
 * True when every cell that changed is exactly one wheel step away — the whole
 * change is single flaps (a clock minute ticking over), not rolls.
 */
export function isSingleTick(prev: BoardState, next: BoardState): boolean {
  if (prev.rows !== next.rows || prev.columns !== next.columns) return false;
  return prev.cells.every(
    (cell, index) => cell === next.cells[index] || wheelDistance(cell, next.cells[index]) === 1,
  );
}

/** The most glyphs a full roll steps through before landing (see SlotTextBit). */
const MAX_ROLL_STEPS = FLAP_BASE_SPINS + FLAP_SPIN_VARIANCE - 1;

/**
 * The glyph a text tile rolls from or to: fillers show a blank face, and a
 * chip turning back into text rolls on from blank (see Bit).
 */
function faceGlyph(cell: string): string {
  return isBlankBit(cell) || isColorChip(cell) ? " " : cell;
}

/**
 * How many glyphs a cell steps through after its stagger: none if its face
 * doesn't visibly change, one flap for an adjacent glyph, and otherwise the
 * longest possible roll — rolls are randomized, so the sound covers the
 * slowest one rather than risk ending while a flap is still turning.
 */
function flapSteps(before: string, after: string): number | null {
  if (isColorChip(after)) return MAX_ROLL_STEPS;
  const distance = wheelDistance(faceGlyph(before), faceGlyph(after));
  if (distance === 0) return null;
  return distance === 1 ? 0 : MAX_ROLL_STEPS;
}

/**
 * When the changed cells' flaps start and stop moving, in ms from now, so the
 * sound spans the visible motion instead of a fixed burst. Null when nothing
 * visibly moves (e.g. cells a resized board adds mount without rolling).
 */
export function flapWindow(
  prev: BoardState,
  next: BoardState,
): { startMs: number; endMs: number } | null {
  let startMs = Number.POSITIVE_INFINITY;
  let endMs = 0;
  next.cells.forEach((cell, index) => {
    const before = prev.cells[index];
    if (before === undefined || cell === before) return;
    const steps = flapSteps(before, cell);
    if (steps === null) return;
    const delay = (Math.floor(index / next.columns) + (index % next.columns)) * DEFAULT_STAGGER_STEP;
    startMs = Math.min(startMs, delay);
    endMs = Math.max(endMs, delay + steps * FLAP_INTERVAL);
  });
  return Number.isFinite(startMs) ? { startMs, endMs } : null;
}

/**
 * True when no cell in the window does a full roll. Any roll spans at least
 * MAX_ROLL_STEPS flaps, longer than the stagger across the largest board, so a
 * shorter window can only be single flaps.
 */
export function isSingleFlaps(span: { startMs: number; endMs: number }): boolean {
  return span.endMs - span.startMs < MAX_ROLL_STEPS * FLAP_INTERVAL;
}

/**
 * Play the mechanical sound whenever the board's flaps actually move — whether
 * from a local activation, another tab, or a program tick. Changes made
 * entirely of adjacent-glyph ticks get a single click, matching their
 * single-flap animation; anything bigger gets the full flutter. The first
 * board seen while `active` seeds the comparison, so mounting is silent —
 * pass `active: false` while the board isn't displayed yet (e.g. /present
 * before hydration) so pre-display boards can't trigger phantom sounds.
 */
export function useFlutter(board: BoardState, enabled: boolean, active = true) {
  const prev = useRef<BoardState | null>(null);

  useEffect(() => {
    unlockSound();
  }, []);

  useEffect(() => {
    if (!active) return;
    const previous = prev.current;
    prev.current = board;
    if (previous === null) return;
    // Hidden tabs stay silent: browsers throttle their timers, so a background
    // clock jumps several minutes at once and would play a phantom flutter —
    // and with a composer and a /present tab open, every change would sound
    // twice.
    if (!enabled || document.hidden || boardsEqual(previous, board)) return;
    const span = flapWindow(previous, board);
    if (!span) return;
    // Single flaps that aren't a single tick by raw cell (e.g. chip → A) also get
    // a click: a flutter would stack all its ticks into a brief window and pop.
    if (isSingleTick(previous, board) || isSingleFlaps(span)) {
      playClick(span.startMs);
      return;
    }
    playFlutter(span.startMs, span.endMs - span.startMs);
  }, [board, enabled, active]);
}
