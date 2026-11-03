"use client";

import { CalendarClock, Clock3, ListVideo, type LucideIcon, RotateCw } from "lucide-react";
import { useState, type ReactNode } from "react";

import { CountdownForm } from "@/components/board/countdown-form";
import { SegmentedControl, type SegmentOption } from "@/components/board/segmented-control";
import { SequencePanel } from "@/components/board/sequence-panel";
import { GHOST } from "@/components/board/tool-shared";
import type { SceneList } from "@/components/board/use-library";
import { Button } from "@/components/ui/button";
import type { ActiveMessage } from "@/lib/layout";
import type { Program } from "@/lib/programs";

/** How long each slide of the preset rotation holds. */
const ROTATION_SECONDS = 10;

type ClockFormat = Extract<Program, { kind: "clock" }>["format"];

const CLOCK_FORMAT_OPTIONS: SegmentOption<ClockFormat>[] = [
  { value: "12h", label: "12H" },
  { value: "24h", label: "24H" },
];

interface LivePanelProps {
  /** The active program; the "message" kind means nothing live is running. */
  program: Program;
  onActivateProgram: (program: Program) => void;
  /** Stop the live program, freezing the board on what it currently shows. */
  onStopProgram: () => void;
  /** Every preset (built in and custom), the pool the rotation cycles through. */
  presetPool: ActiveMessage[];
  /** Saved sequence scenes (see SequencePanel). */
  scenes: SceneList;
  activeSceneIndex: number | null;
  /** Whether the composer holds a non-empty draft (gates adding a scene). */
  canAddScene: boolean;
  /** Capture the composer's current draft as a new scene. */
  onAddScene: () => void;
  onLoadScene: (scene: ActiveMessage) => void;
}

/** Live programs, one row each: what it does, its settings, and Start. */
export function LivePanel({
  program,
  onActivateProgram,
  onStopProgram,
  presetPool,
  scenes,
  activeSceneIndex,
  canAddScene,
  onAddScene,
  onLoadScene,
}: LivePanelProps) {
  // Format chosen before starting the clock; once it's running the program
  // itself is the source of truth and format changes restart it live.
  const [pendingFormat, setPendingFormat] = useState<ClockFormat>("12h");
  const clockFormat = program.kind === "clock" ? program.format : pendingFormat;

  function changeClockFormat(format: ClockFormat) {
    setPendingFormat(format);
    if (program.kind === "clock") onActivateProgram({ kind: "clock", format });
  }

  return (
    <div className="flex flex-col divide-y divide-white/10">
      <ProgramRow
        icon={Clock3}
        name="Clock"
        description="Today's date and the time, refreshed each minute."
        running={program.kind === "clock"}
        controls={
          <>
            <SegmentedControl
              label="Clock format"
              labelHidden
              value={clockFormat}
              onChange={changeClockFormat}
              options={CLOCK_FORMAT_OPTIONS}
            />
            <StartButton
              name="clock"
              running={program.kind === "clock"}
              onStart={() => onActivateProgram({ kind: "clock", format: clockFormat })}
              onStop={onStopProgram}
            />
          </>
        }
      />
      <ProgramRow
        icon={CalendarClock}
        name="Countdown"
        description="Counts down to a moment, then celebrates."
        running={program.kind === "countdown"}
        controls={<CountdownForm onActivate={onActivateProgram} />}
      />
      <ProgramRow
        icon={RotateCw}
        name="Rotate presets"
        description={`Cycles through every preset, ${ROTATION_SECONDS} seconds each.`}
        running={program.kind === "rotation"}
        controls={
          <StartButton
            name="preset rotation"
            running={program.kind === "rotation"}
            onStop={onStopProgram}
            onStart={() =>
              onActivateProgram({
                kind: "rotation",
                messages: presetPool,
                intervalSeconds: ROTATION_SECONDS,
              })
            }
          />
        }
      />
      <ProgramRow
        icon={ListVideo}
        name="Sequence"
        description="Your own scenes, stepped by hand or on a timer."
        running={program.kind === "sequence"}
      >
        <SequencePanel
          scenes={scenes.items}
          activeSceneIndex={activeSceneIndex}
          onAddScene={onAddScene}
          canAddScene={canAddScene}
          onRemoveScene={scenes.remove}
          onMoveScene={scenes.move}
          onLoadScene={onLoadScene}
          onActivate={onActivateProgram}
        />
      </ProgramRow>
    </div>
  );
}

/**
 * Start, or Stop while this program is the one running — restarting a clock or
 * rotation would change nothing. Visibly one word; the label names the program
 * for screen readers.
 */
function StartButton({
  name,
  running,
  onStart,
  onStop,
}: {
  name: string;
  running: boolean;
  onStart: () => void;
  onStop: () => void;
}) {
  const verb = running ? "Stop" : "Start";
  return (
    <Button
      type="button"
      size="sm"
      variant="ghost"
      aria-label={`${verb} ${name}`}
      onClick={running ? onStop : onStart}
      className={GHOST}
    >
      {verb}
    </Button>
  );
}

interface ProgramRowProps {
  icon: LucideIcon;
  name: string;
  description: string;
  running: boolean;
  /** Settings and Start, kept to the right of the description when they fit. */
  controls?: ReactNode;
  /** Larger editors that need the full width, laid out beneath the header. */
  children?: ReactNode;
}

function ProgramRow({ icon: Icon, name, description, running, controls, children }: ProgramRowProps) {
  return (
    <div role="group" aria-label={name} className="flex flex-wrap items-center gap-x-4 gap-y-3 py-3">
      <Icon aria-hidden="true" className="size-4 shrink-0 text-white/50" />
      <div className="min-w-0 flex-1 basis-48">
        <div className="flex items-center gap-2 text-sm text-white">
          {name}
          {running && (
            <span className="flex items-center gap-1.5 text-[11px] text-emerald-400">
              <span aria-hidden="true" className="size-1.5 rounded-full bg-emerald-400" />
              Running
            </span>
          )}
        </div>
        <p className="text-xs text-white/45">{description}</p>
      </div>
      {controls && <div className="ml-auto flex flex-wrap items-center gap-2">{controls}</div>}
      {children && <div className="basis-full pl-8">{children}</div>}
    </div>
  );
}
