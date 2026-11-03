"use client";

import { useEffect, useMemo, useState } from "react";

import type { ActiveMessage } from "@/lib/layout";
import { nextTickAt, renderProgram, type Program } from "@/lib/programs";

const BLANK_MESSAGE: ActiveMessage = { text: "", align: "left", blockAlign: "left", vAlign: "top" };

/** setTimeout's delay is a signed 32-bit int; anything longer fires immediately. */
const MAX_TIMER_MS = 2_147_483_647;

/**
 * The message a program is currently showing, re-evaluated at each moment its
 * output can change (per minute for clocks, per second for countdowns, per
 * slide for rotations). Time-based programs render blank until mounted so the
 * server and client's first renders agree; the board then rolls the content in.
 */
export function useProgramMessage(program: Program): ActiveMessage {
  const [now, setNow] = useState<number | null>(null);

  // `now` only advances on the running program's ticks, so it can be long stale
  // when a new program starts. Rendering with it would roll the board to an old
  // time and then roll again (with sound) once the effect below corrects it.
  const [renderedProgram, setRenderedProgram] = useState(program);
  if (program !== renderedProgram) {
    setRenderedProgram(program);
    // Safe here: the value goes straight into state and React restarts this
    // render, so nothing is painted from a timestamp a re-render could change.
    // eslint-disable-next-line react-hooks/purity
    setNow(Date.now());
  }

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;

    const tick = () => {
      const current = Date.now();
      setNow(current);
      const next = nextTickAt(program, current);
      if (next !== null) {
        // Waking early for a very distant tick is harmless: it just re-evaluates.
        timer = setTimeout(tick, Math.min(Math.max(next - current, 20), MAX_TIMER_MS));
      }
    };

    // Timers lag while a tab is hidden or the machine sleeps; realign as soon
    // as the sign is visible again.
    const realign = () => {
      if (document.visibilityState !== "visible") return;
      clearTimeout(timer);
      tick();
    };

    tick();
    document.addEventListener("visibilitychange", realign);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", realign);
    };
  }, [program]);

  return useMemo(() => {
    if (now === null) return program.kind === "message" ? program.message : BLANK_MESSAGE;
    return renderProgram(program, now);
  }, [program, now]);
}
