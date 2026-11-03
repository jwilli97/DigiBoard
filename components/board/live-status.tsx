"use client";

import { Square } from "lucide-react";

import { Button } from "@/components/ui/button";
import { PROGRAM_LABELS, type Program } from "@/lib/programs";

interface LiveStatusProps {
  /** The active program; the "message" kind means nothing live is running. */
  program: Program;
  /** Stop the live program, freezing the board on what it currently shows. */
  onStop: () => void;
}

/**
 * What's running on the board right now, with a Stop button. The row keeps
 * its height while idle so starting or stopping a program never shifts the
 * editor below.
 */
export function LiveStatus({ program, onStop }: LiveStatusProps) {
  return (
    <div className="flex h-8 w-full items-center justify-center gap-2 text-xs text-white/60">
      {program.kind !== "message" && (
        <>
          <span aria-hidden="true" className="size-1.5 animate-pulse rounded-full bg-emerald-400" />
          <span>{PROGRAM_LABELS[program.kind]} is live</span>
          <Button
            type="button"
            size="xs"
            variant="ghost"
            aria-label="Stop program"
            onClick={onStop}
            className="text-white/60 hover:bg-white/10 hover:text-white"
          >
            <Square />
            Stop
          </Button>
        </>
      )}
    </div>
  );
}
