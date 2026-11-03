"use client";

import { Dices, Trash2 } from "lucide-react";
import type { ReactNode } from "react";

import { PresetManager } from "@/components/board/preset-manager";
import { CHIP, GHOST, previewLabel } from "@/components/board/tool-shared";
import type { CustomPresetList, HistoryList } from "@/components/board/use-library";
import { Button } from "@/components/ui/button";
import type { ActiveMessage } from "@/lib/layout";
import { PRESETS, presetMessage } from "@/lib/presets";

const CHIP_BUTTON = `${CHIP} max-w-[12rem] truncate px-2.5 py-1 hover:bg-white/10 hover:text-white`;

interface LibraryPanelProps {
  /** Load a stored message (preset, history item) into the composer and show it. */
  onLoadMessage: (message: ActiveMessage) => void;
  /** Show a random preset. */
  onRandom: () => void;
  customPresets: CustomPresetList;
  /** Whether the composer holds a non-empty draft (gates saving a preset). */
  canSaveDraft: boolean;
  /** Save the composer's current draft under the given label. */
  onSavePreset: (label: string) => void;
  history: HistoryList;
}

/** Stored messages: built-in and custom presets, then recently shown messages. */
export function LibraryPanel({
  onLoadMessage,
  onRandom,
  customPresets,
  canSaveDraft,
  onSavePreset,
  history,
}: LibraryPanelProps) {
  return (
    <div className="flex flex-col gap-6">
      <LibrarySection
        title="Presets"
        action={
          <Button type="button" size="sm" variant="ghost" onClick={onRandom} className={GHOST}>
            <Dices />
            Random
          </Button>
        }
      >
        <div className="flex flex-wrap items-center gap-1.5">
          {PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              title={preset.text}
              onClick={() => onLoadMessage(presetMessage(preset))}
              className={CHIP_BUTTON}
            >
              {preset.label}
            </button>
          ))}
        </div>
        <PresetManager
          customPresets={customPresets.items}
          canSave={canSaveDraft}
          onSave={onSavePreset}
          onRemove={customPresets.remove}
          onLoad={onLoadMessage}
        />
      </LibrarySection>

      <LibrarySection
        title="History"
        action={
          history.items.length > 0 && (
            <Button
              type="button"
              size="icon-xs"
              variant="ghost"
              aria-label="Clear history"
              onClick={history.clear}
              className="text-white/40 hover:bg-white/10 hover:text-white"
            >
              <Trash2 />
            </Button>
          )
        }
      >
        {history.items.length > 0 ? (
          <div className="flex flex-wrap items-center gap-1.5">
            {history.items.map((item, index) => (
              <button
                key={`${item.text}-${index}`}
                type="button"
                onClick={() => onLoadMessage(item)}
                title={item.text}
                className={CHIP_BUTTON}
              >
                {previewLabel(item.text)}
              </button>
            ))}
          </div>
        ) : (
          <p className="text-xs text-white/40">Messages you activate will show up here.</p>
        )}
      </LibrarySection>
    </div>
  );
}

function LibrarySection({
  title,
  action,
  children,
}: {
  title: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section aria-label={title} className="flex flex-col gap-2">
      <div className="flex h-8 items-center justify-between gap-2">
        <h2 className="text-xs font-medium tracking-wide text-white/40 uppercase">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}
