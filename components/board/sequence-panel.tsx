"use client";

import { ChevronLeft, ChevronRight, Play, Plus, X } from "lucide-react";
import { useState } from "react";

import { CHIP, FIELD, GHOST, previewLabel } from "@/components/board/tool-shared";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { ActiveMessage } from "@/lib/layout";
import type { Program } from "@/lib/programs";
import { cn } from "@/lib/utils";

interface SequencePanelProps {
  /** Saved sequence scenes, persisted so they survive reloads and replays. */
  scenes: ActiveMessage[];
  /** Chip a playing sequence is currently showing, or null when none applies. */
  activeSceneIndex: number | null;
  /** Capture the composer's current draft as a new scene. */
  onAddScene: () => void;
  canAddScene: boolean;
  onRemoveScene: (index: number) => void;
  /** Swap a scene with its earlier (-1) or later (+1) neighbor. */
  onMoveScene: (index: number, delta: -1 | 1) => void;
  /** Load a scene back into the composer for editing, without activating it. */
  onLoadScene: (scene: ActiveMessage) => void;
  onActivate: (program: Program) => void;
}

/** Scene builder for the sequence program: the scene list, then playback. */
export function SequencePanel({
  scenes,
  activeSceneIndex,
  onAddScene,
  canAddScene,
  onRemoveScene,
  onMoveScene,
  onLoadScene,
  onActivate,
}: SequencePanelProps) {
  /** Per-scene hold as entered; blank means manual (arrow-key) stepping only. */
  const [holdSeconds, setHoldSeconds] = useState("");

  function playSequence() {
    if (scenes.length === 0) return;
    const seconds = Number.parseInt(holdSeconds, 10);
    onActivate({
      kind: "sequence",
      scenes,
      index: 0,
      advancedAt: Date.now(),
      intervalSeconds: Number.isFinite(seconds) && seconds > 0 ? seconds : undefined,
    });
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center gap-2">
        <Button
          type="button"
          size="sm"
          variant="ghost"
          onClick={onAddScene}
          disabled={!canAddScene}
          className={GHOST}
        >
          <Plus />
          Add scene
        </Button>
        {!canAddScene && scenes.length === 0 && (
          <span className="text-xs text-white/40">Type a message to add it as a scene</span>
        )}
        {scenes.map((scene, index) => (
          <span
            key={`${scene.text}-${index}`}
            className={cn(
              CHIP,
              "flex items-center py-0.5 pr-0.5 pl-1.5",
              index === activeSceneIndex && "border-emerald-400/60 text-white",
            )}
          >
            <button
              type="button"
              title={`${scene.text}\n\nLoad into composer`}
              onClick={() => onLoadScene(scene)}
              className="max-w-[10rem] truncate rounded-full px-1 hover:text-white"
            >
              {index + 1} {previewLabel(scene.text)}
            </button>
            <Button
              type="button"
              size="icon-xs"
              variant="ghost"
              aria-label={`Move scene ${index + 1} earlier`}
              disabled={index === 0}
              onClick={() => onMoveScene(index, -1)}
              className="text-white/40 hover:bg-white/10 hover:text-white"
            >
              <ChevronLeft />
            </Button>
            <Button
              type="button"
              size="icon-xs"
              variant="ghost"
              aria-label={`Move scene ${index + 1} later`}
              disabled={index === scenes.length - 1}
              onClick={() => onMoveScene(index, 1)}
              className="text-white/40 hover:bg-white/10 hover:text-white"
            >
              <ChevronRight />
            </Button>
            <Button
              type="button"
              size="icon-xs"
              variant="ghost"
              aria-label={`Remove scene ${index + 1}`}
              onClick={() => onRemoveScene(index)}
              className="text-white/40 hover:bg-white/10 hover:text-white"
            >
              <X />
            </Button>
          </span>
        ))}
      </div>
      {scenes.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <Input
            type="number"
            min={1}
            aria-label="Seconds per scene (blank for manual stepping)"
            placeholder="MANUAL"
            value={holdSeconds}
            onChange={(event) => setHoldSeconds(event.target.value)}
            className={`${FIELD} w-24 font-mono`}
          />
          <Button type="button" size="sm" variant="ghost" onClick={playSequence} className={GHOST}>
            <Play />
            Play
          </Button>
          <span className="text-xs text-white/40">
            Blank hold time steps with ← → or edge taps in Present
          </span>
        </div>
      )}
    </div>
  );
}
