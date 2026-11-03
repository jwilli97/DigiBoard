import { describe, expect, it } from "vitest";

import { flapWindow, isSingleFlaps, isSingleTick } from "@/components/board/use-flutter";
import { BOARD_SIZES } from "@/lib/board";
import { BLANK_BIT, COLOR_CHIPS } from "@/lib/cells";
import { layoutMessage } from "@/lib/layout";
import { renderProgram, type Program } from "@/lib/programs";

const CLOCK: Program = { kind: "clock", format: "12h" };

/** The flagship board a program shows at a given local time. */
function boardAt(hours: number, minutes: number, seconds = 0) {
  const now = new Date(2026, 6, 8, hours, minutes, seconds).getTime();
  return layoutMessage(renderProgram(CLOCK, now), BOARD_SIZES.flagship).board;
}

describe("isSingleTick", () => {
  it("classifies a plain minute tick as a single tick", () => {
    expect(isSingleTick(boardAt(8, 45), boardAt(8, 46))).toBe(true);
    expect(isSingleTick(boardAt(14, 41), boardAt(14, 42))).toBe(true);
  });

  it("classifies rollovers and reflows as full changes", () => {
    // 8:49 → 8:50: the 9 → 0 is a long way around the wheel.
    expect(isSingleTick(boardAt(8, 49), boardAt(8, 50))).toBe(false);
    // 12:59 → 1:00: the time line changes width, shifting every cell.
    expect(isSingleTick(boardAt(12, 59), boardAt(13, 0))).toBe(false);
  });

  it("treats an unchanged board and a countdown second tick correctly", () => {
    expect(isSingleTick(boardAt(8, 45), boardAt(8, 45))).toBe(true);
    const countdown: Program = { kind: "countdown", target: "2026-07-08T09:00" };
    const before = layoutMessage(
      renderProgram(countdown, new Date(2026, 6, 8, 8, 15, 15).getTime()),
      BOARD_SIZES.flagship,
    ).board;
    const after = layoutMessage(
      renderProgram(countdown, new Date(2026, 6, 8, 8, 15, 16).getTime()),
      BOARD_SIZES.flagship,
    ).board;
    // 44:45 → 44:44 — the last digit steps one flap back.
    expect(isSingleTick(before, after)).toBe(true);
  });
});

describe("flapWindow", () => {
  const blank = { rows: 2, columns: 3, cells: [" ", " ", " ", " ", " ", " "] };
  const withCell = (index: number, value: string) => ({
    ...blank,
    cells: blank.cells.map((cell, i) => (i === index ? value : cell)),
  });

  it("starts at the first changed cell's stagger and ends when the last one can land", () => {
    // Bottom-right cell (diagonal 3) rolling from blank to M: 3 × 18ms stagger,
    // then up to 15 flaps of 90ms.
    expect(flapWindow(blank, withCell(5, "M"))).toEqual({ startMs: 54, endMs: 54 + 15 * 90 });
  });

  it("spans every changed cell, not just the first", () => {
    const next = { ...blank, cells: ["M", " ", " ", " ", " ", "M"] };
    expect(flapWindow(blank, next)).toEqual({ startMs: 0, endMs: 54 + 15 * 90 });
  });

  it("gives an adjacent-glyph step a single flap", () => {
    expect(flapWindow(withCell(1, "4"), withCell(1, "5"))).toEqual({ startMs: 18, endMs: 18 });
  });

  it("ignores changes that don't visibly move a tile", () => {
    expect(flapWindow(blank, withCell(2, BLANK_BIT))).toBeNull();
    expect(flapWindow(blank, { rows: 1, columns: 3, cells: [" ", " ", " "] })).toBeNull();
  });

  it("rolls a chip in fully, but flips it back to text from blank", () => {
    const chip = COLOR_CHIPS[0].char;
    expect(flapWindow(blank, withCell(0, chip))).toEqual({ startMs: 0, endMs: 15 * 90 });
    // A space sits one flap from A on the wheel — so chip → A is a single flap.
    expect(flapWindow(withCell(0, chip), withCell(0, "A"))?.endMs).toBe(0);
  });
});

describe("isSingleFlaps", () => {
  const chip = COLOR_CHIPS[0].char;
  const row = (...cells: string[]) => ({ rows: 1, columns: cells.length, cells });

  it("holds for one-flap cells on different diagonals", () => {
    const span = flapWindow(row(chip, chip), row("A", "A"));
    expect(span).toEqual({ startMs: 0, endMs: 18 });
    expect(span && isSingleFlaps(span)).toBe(true);
  });

  it("fails as soon as any cell does a full roll", () => {
    const span = flapWindow(row(" ", " "), row("M", " "));
    expect(span && isSingleFlaps(span)).toBe(false);
  });

  it("holds across the largest board's stagger", () => {
    const { rows, columns } = BOARD_SIZES.flagship;
    const lastDiagonal = (rows - 1 + columns - 1) * 18;
    expect(isSingleFlaps({ startMs: 0, endMs: lastDiagonal })).toBe(true);
  });
});
