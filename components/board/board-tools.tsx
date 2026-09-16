"use client";

import {
  BookmarkPlus,
  CalendarClock,
  Check,
  Clock,
  Clock3,
  Copy,
  Dices,
  ListVideo,
  Moon,
  Presentation,
  RotateCw,
  Shuffle,
  Square,
  Sun,
  Trash2,
  Volume2,
  VolumeX,
} from "lucide-react";
import Link from "next/link";
import { useRef, useState } from "react";

import { CountdownForm } from "@/components/board/countdown-form";
import { PresetManager } from "@/components/board/preset-manager";
import { SegmentedControl, type SegmentOption } from "@/components/board/segmented-control";
import { SequencePanel } from "@/components/board/sequence-panel";
import { GHOST, previewLabel } from "@/components/board/tool-shared";
import { Button, buttonVariants } from "@/components/ui/button";
import { BOARD_SIZES, type BoardSizeKey, type BoardTheme } from "@/lib/board";
import type { ActiveMessage } from "@/lib/layout";
import { PRESETS, presetMessage, type CustomPreset } from "@/lib/presets";
import type { Program } from "@/lib/programs";

/** How long each slide of the preset rotation holds. */
const ROTATION_SECONDS = 10;

const LIVE_LABEL: Record<Exclude<Program["kind"], "message">, string> = {
  clock: "Clock",
  countdown: "Countdown",
  rotation: "Preset rotation",
  sequence: "Sequence",
};

const SIZE_OPTIONS: SegmentOption<BoardSizeKey>[] = [
  { value: "flagship", label: BOARD_SIZES.flagship.label },
  { value: "note", label: BOARD_SIZES.note.label },
];

const CLOCK_FORMAT_OPTIONS: SegmentOption<"12h" | "24h">[] = [
  { value: "12h", label: "12H" },
  { value: "24h", label: "24H" },
];

interface BoardToolsProps {
  /** Load a stored message (preset, history…) into the composer and show it. */
  onLoadMessage: (message: ActiveMessage) => void;
  onRandom: () => void;
  onShuffle: () => void;
  onCopyJson: () => Promise<boolean>;
  /** Selected board format. */
  sizeKey: BoardSizeKey;
  onSizeChange: (value: BoardSizeKey) => void;
  theme: BoardTheme;
  onToggleTheme: () => void;
  soundOn: boolean;
  onToggleSound: () => void;
  history: ActiveMessage[];
  onClearHistory: () => void;
  /** The active program; the "message" kind means nothing live is running. */
  program: Program;
  onActivateProgram: (program: Program) => void;
  /** Stop the live program, freezing the board on what it currently shows. */
  onStopProgram: () => void;
  /** Whether the composer holds a non-empty draft (gates scene/preset saves). */
  canSaveDraft: boolean;
  /** Sequence scene list and its editing handlers (see SequencePanel). */
  scenes: ActiveMessage[];
  activeSceneIndex: number | null;
  onAddScene: () => void;
  onRemoveScene: (index: number) => void;
  onMoveScene: (index: number, delta: -1 | 1) => void;
  onLoadScene: (scene: ActiveMessage) => void;
  /** User-saved presets and their handlers (see PresetManager). */
  customPresets: CustomPreset[];
  onSavePreset: (label: string) => void;
  onRemovePreset: (id: string) => void;
}

/**
 * Everything quieter than composing: the message library (presets, random,
 * shuffle), live programs (clock, countdown, rotation, sequence), board
 * settings (size, theme, sound), utilities, and history. Grouped into calm
 * rows so the composer above keeps the visual focus.
 */
export function BoardTools({
  onLoadMessage,
  onRandom,
  onShuffle,
  onCopyJson,
  sizeKey,
  onSizeChange,
  theme,
  onToggleTheme,
  soundOn,
  onToggleSound,
  history,
  onClearHistory,
  program,
  onActivateProgram,
  onStopProgram,
  canSaveDraft,
  scenes,
  activeSceneIndex,
  onAddScene,
  onRemoveScene,
  onMoveScene,
  onLoadScene,
  customPresets,
  onSavePreset,
  onRemovePreset,
}: BoardToolsProps) {
  const [copied, setCopied] = useState(false);
  const copiedTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const [presetsOpen, setPresetsOpen] = useState(false);
  const [countdownOpen, setCountdownOpen] = useState(false);
  const [sequenceOpen, setSequenceOpen] = useState(false);

  async function handleCopy() {
    const ok = await onCopyJson();
    if (!ok) return;
    setCopied(true);
    clearTimeout(copiedTimer.current);
    copiedTimer.current = setTimeout(() => setCopied(false), 1500);
  }

  function loadPresetById(value: string) {
    const builtin = PRESETS.find((preset) => `preset:${preset.id}` === value);
    if (builtin) onLoadMessage(presetMessage(builtin));
    const custom = customPresets.find((preset) => `custom:${preset.id}` === value);
    if (custom) onLoadMessage(custom.message);
  }

  return (
    <div className="flex w-full flex-col gap-3 border-t border-white/10 pt-4">
      {/* Library and live programs */}
      <div className="flex flex-wrap items-center gap-2">
        <select
          aria-label="Load a preset"
          value=""
          onChange={(event) => {
            loadPresetById(event.target.value);
            event.target.value = "";
          }}
          className="h-8 rounded-md border border-white/15 bg-white/5 px-2 text-sm text-white outline-none focus-visible:border-white/40"
        >
          <option value="" disabled>
            Presets…
          </option>
          <optgroup label="Built in" className="bg-neutral-900">
            {PRESETS.map((preset) => (
              <option key={preset.id} value={`preset:${preset.id}`} className="bg-neutral-900">
                {preset.label}
              </option>
            ))}
          </optgroup>
          {customPresets.length > 0 && (
            <optgroup label="Yours" className="bg-neutral-900">
              {customPresets.map((preset) => (
                <option key={preset.id} value={`custom:${preset.id}`} className="bg-neutral-900">
                  {preset.label}
                </option>
              ))}
            </optgroup>
          )}
        </select>
        <Button
          type="button"
          size="icon-sm"
          variant="ghost"
          aria-label="Save draft as preset"
          aria-expanded={presetsOpen}
          onClick={() => setPresetsOpen(!presetsOpen)}
          className={GHOST}
        >
          <BookmarkPlus />
        </Button>
        <Button type="button" size="sm" variant="ghost" onClick={onRandom} className={GHOST}>
          <Dices />
          Random
        </Button>
        <Button type="button" size="sm" variant="ghost" onClick={onShuffle} className={GHOST}>
          <Shuffle />
          Shuffle
        </Button>

        <span aria-hidden="true" className="mx-1 h-4 w-px bg-white/15" />

        <Button
          type="button"
          size="sm"
          variant="ghost"
          className={GHOST}
          onClick={() =>
            onActivateProgram({
              kind: "clock",
              format: program.kind === "clock" ? program.format : "12h",
            })
          }
        >
          <Clock3 />
          Clock
        </Button>
        {program.kind === "clock" && (
          <SegmentedControl
            label="Clock format"
            labelHidden
            value={program.format}
            onChange={(format) => onActivateProgram({ kind: "clock", format })}
            options={CLOCK_FORMAT_OPTIONS}
          />
        )}
        <Button
          type="button"
          size="sm"
          variant="ghost"
          className={GHOST}
          aria-expanded={countdownOpen}
          onClick={() => setCountdownOpen(!countdownOpen)}
        >
          <CalendarClock />
          Countdown
        </Button>
        <Button
          type="button"
          size="sm"
          variant="ghost"
          className={GHOST}
          onClick={() =>
            onActivateProgram({
              kind: "rotation",
              messages: [...PRESETS.map(presetMessage), ...customPresets.map((c) => c.message)],
              intervalSeconds: ROTATION_SECONDS,
            })
          }
        >
          <RotateCw />
          Rotate presets
        </Button>
        <Button
          type="button"
          size="sm"
          variant="ghost"
          className={GHOST}
          aria-expanded={sequenceOpen}
          onClick={() => setSequenceOpen(!sequenceOpen)}
        >
          <ListVideo />
          Sequence
        </Button>

        {program.kind !== "message" && (
          <span className="ml-auto flex items-center gap-2 text-xs text-white/60">
            <span className="size-1.5 animate-pulse rounded-full bg-emerald-400" />
            {LIVE_LABEL[program.kind]}
            <Button
              type="button"
              size="icon-xs"
              variant="ghost"
              aria-label="Stop program"
              onClick={onStopProgram}
              className="text-white/40 hover:bg-white/10 hover:text-white"
            >
              <Square />
            </Button>
          </span>
        )}
      </div>

      {presetsOpen && (
        <PresetManager
          customPresets={customPresets}
          canSave={canSaveDraft}
          onSave={onSavePreset}
          onRemove={onRemovePreset}
          onLoad={onLoadMessage}
        />
      )}

      {countdownOpen && (
        <CountdownForm
          onActivate={(next) => {
            onActivateProgram(next);
            setCountdownOpen(false);
          }}
        />
      )}

      {sequenceOpen && (
        <SequencePanel
          scenes={scenes}
          activeSceneIndex={activeSceneIndex}
          onAddScene={onAddScene}
          canAddScene={canSaveDraft}
          onRemoveScene={onRemoveScene}
          onMoveScene={onMoveScene}
          onLoadScene={onLoadScene}
          onActivate={onActivateProgram}
        />
      )}

      {/* Board settings and utilities */}
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <SegmentedControl
          label="Size"
          value={sizeKey}
          onChange={onSizeChange}
          options={SIZE_OPTIONS}
        />
        <Button
          type="button"
          size="icon-sm"
          variant="ghost"
          aria-label={theme === "light" ? "Switch to dark board" : "Switch to light board"}
          aria-pressed={theme === "dark"}
          onClick={onToggleTheme}
          className={GHOST}
        >
          {theme === "light" ? <Moon /> : <Sun />}
        </Button>
        <Button
          type="button"
          size="icon-sm"
          variant="ghost"
          aria-label={soundOn ? "Mute sound" : "Enable sound"}
          aria-pressed={soundOn}
          onClick={onToggleSound}
          className={GHOST}
        >
          {soundOn ? <Volume2 /> : <VolumeX />}
        </Button>
        <Button type="button" size="sm" variant="ghost" onClick={handleCopy} className={GHOST}>
          {copied ? <Check /> : <Copy />}
          {copied ? "Copied" : "Copy JSON"}
        </Button>

        <Link
          href="/present"
          className={buttonVariants({
            size: "sm",
            variant: "ghost",
            className: `ml-auto ${GHOST}`,
          })}
        >
          <Presentation />
          Present
        </Link>
      </div>

      {history.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5">
          <Clock className="size-3.5 text-white/40" />
          {history.map((item, index) => (
            <button
              key={`${item.text}-${index}`}
              type="button"
              onClick={() => onLoadMessage(item)}
              title={item.text}
              className="max-w-[12rem] truncate rounded-full border border-white/10 bg-white/5 px-2.5 py-1 font-mono text-xs text-white/70 hover:bg-white/10 hover:text-white"
            >
              {previewLabel(item.text)}
            </button>
          ))}
          <Button
            type="button"
            size="icon-xs"
            variant="ghost"
            aria-label="Clear history"
            onClick={onClearHistory}
            className="text-white/40 hover:bg-white/10 hover:text-white"
          >
            <Trash2 />
          </Button>
        </div>
      )}
    </div>
  );
}
