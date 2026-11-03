"use client";

import { useState } from "react";

import { FIELD, GHOST } from "@/components/board/tool-shared";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { Program } from "@/lib/programs";

/** Inline row for configuring and starting the countdown program. */
export function CountdownForm({ onActivate }: { onActivate: (program: Program) => void }) {
  const [target, setTarget] = useState("");
  const [label, setLabel] = useState("");

  return (
    <form
      className="flex flex-wrap items-center gap-2"
      onSubmit={(event) => {
        event.preventDefault();
        if (!target) return;
        onActivate({ kind: "countdown", target, label: label.trim() || undefined });
      }}
    >
      <Input
        type="datetime-local"
        aria-label="Count down to"
        value={target}
        onChange={(event) => setTarget(event.target.value)}
        className={`${FIELD} w-auto`}
      />
      <Input
        aria-label="Countdown label"
        placeholder="LABEL (OPTIONAL)"
        value={label}
        onChange={(event) => setLabel(event.target.value)}
        className={`${FIELD} w-44 font-mono uppercase`}
      />
      <Button
        type="submit"
        size="sm"
        variant="ghost"
        aria-label="Start countdown"
        disabled={!target}
        className={GHOST}
      >
        Start
      </Button>
    </form>
  );
}
