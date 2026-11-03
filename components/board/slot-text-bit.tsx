"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { SlotOptions } from "slot-text";
import { SlotText } from "slot-text/react";

import { SUPPORTED_CHARS, wheelDistance } from "@/lib/charset";

// Reduced-motion swap: zeroed timings make SlotText snap to the new glyph
// instantly instead of rolling.
const INSTANT_OPTIONS: SlotOptions = {
  duration: 0,
  stagger: 0,
  exitOffset: 0,
  colorFade: 0,
  bounce: 0,
};

/** The wheel of glyphs a flap rolls through, in canonical character order. */
const FLAP_ORDER = SUPPORTED_CHARS;

/** Base number of glyphs to flip through before landing, plus random variance. */
export const FLAP_BASE_SPINS = 10;
export const FLAP_SPIN_VARIANCE = 6;
/** Time between successive flaps, in ms. */
export const FLAP_INTERVAL = 90;

/**
 * Build the glyphs to roll through, stepping forward along the wheel from `from`
 * for `spins` frames and then landing exactly on `to`.
 */
function flapSequence(from: string, to: string, spins: number): string[] {
  const length = FLAP_ORDER.length;
  const start = Math.max(0, FLAP_ORDER.indexOf(from));

  const sequence: string[] = [];
  for (let step = 1; step <= spins; step++) {
    sequence.push(FLAP_ORDER[(start + step) % length]);
  }
  sequence.push(to);
  return sequence;
}

interface SlotTextBitProps {
  /** Single character to display (space for a blank face). */
  value: string;
  /** Glyph to start from on mount, rolling to `value` — used when a cell that
   * was showing a color chip becomes text again. Omitted, the bit mounts
   * already showing `value`. */
  fromGlyph?: string;
  /** Board-level stagger before this bit starts rolling, in ms. */
  delay?: number;
  options?: SlotOptions;
  /** Swap instantly with no animation (reduced motion). */
  instant?: boolean;
}

/**
 * A single board character rendered with SlotText. When its value changes it
 * rolls through several intermediate glyphs — like a real split-flap cell —
 * before settling on the target. Unchanged cells stay perfectly still, and the
 * fixed cell size means the roll never shifts the layout.
 */
export function SlotTextBit({ value, fromGlyph, delay = 0, options, instant }: SlotTextBitProps) {
  // Mounting with fromGlyph ≠ value leaves the roll effect below to bridge the
  // gap, so a remounted cell (chip → text) rolls in like any other change.
  // `landing` marks the final glyph of a roll, which gets the full settle.
  const [flap, setFlap] = useState({ glyph: fromGlyph ?? value, landing: true });
  // Tracks what's currently on screen without retriggering the roll effect.
  const shownRef = useRef(fromGlyph ?? value);
  // The glyph the last roll was heading for, which differs from what's shown
  // while that roll is still in progress.
  const targetRef = useRef(value);

  useEffect(() => {
    const previousTarget = targetRef.current;
    targetRef.current = value;
    if (instant || value === shownRef.current) return;

    // Adjacent glyphs — a clock minute ticking 5 → 6, a countdown second
    // dropping 4 → 3 — advance with a single flap, like a real wheel would.
    // Anything farther away gets the full theatrical roll. The previous target
    // counts too: a full roll outlasts a one-second tick, so measuring only from
    // the mid-roll glyph would restart the roll each second and never land.
    const adjacent =
      wheelDistance(shownRef.current, value) === 1 || wheelDistance(previousTarget, value) === 1;
    const spins = adjacent ? 0 : FLAP_BASE_SPINS + Math.floor(Math.random() * FLAP_SPIN_VARIANCE);
    const sequence = flapSequence(shownRef.current, value, spins);

    let cancelled = false;
    let step = 0;
    let timer: ReturnType<typeof setTimeout>;

    const tick = () => {
      if (cancelled) return;
      shownRef.current = sequence[step];
      setFlap({ glyph: sequence[step], landing: step === sequence.length - 1 });
      step += 1;
      if (step < sequence.length) timer = setTimeout(tick, FLAP_INTERVAL);
    };

    // The board-level stagger applies before the first flap.
    timer = setTimeout(tick, delay);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [value, delay, instant]);

  // Mid-roll flaps must finish inside the flap interval and shouldn't bounce —
  // otherwise every flap interrupts the previous animation mid-settle and the
  // roll looks jittery. Only the landing glyph gets the longer, bouncy settle.
  const rollOptions = useMemo<SlotOptions>(
    () => ({ ...options, duration: FLAP_INTERVAL, bounce: 0 }),
    [options],
  );

  return (
    <SlotText
      text={instant ? value : flap.glyph}
      options={instant ? INSTANT_OPTIONS : flap.landing ? options : rollOptions}
      className="font-mono leading-none"
    />
  );
}
