"use client";

import { Plus, X } from "lucide-react";
import { useState } from "react";

import { CHIP, FIELD, GHOST, previewLabel } from "@/components/board/tool-shared";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { ActiveMessage } from "@/lib/layout";
import type { CustomPreset } from "@/lib/presets";

interface PresetManagerProps {
  customPresets: CustomPreset[];
  /** Whether the composer currently holds a saveable draft. */
  canSave: boolean;
  /** Save the composer's current draft under the given label. */
  onSave: (label: string) => void;
  onRemove: (id: string) => void;
  /** Load a saved preset onto the board (same as picking a built-in one). */
  onLoad: (message: ActiveMessage) => void;
}

/** The user's own presets, and the form that saves the current draft as one. */
export function PresetManager({ customPresets, canSave, onSave, onRemove, onLoad }: PresetManagerProps) {
  const [name, setName] = useState("");

  return (
    <div className="flex flex-col gap-2">
      {customPresets.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="mr-1 text-xs text-white/40">Yours</span>
          {customPresets.map((preset) => (
            <span key={preset.id} className={`${CHIP} flex items-center gap-1 py-0.5 pr-0.5 pl-2.5`}>
              <button
                type="button"
                title={preset.message.text}
                onClick={() => onLoad(preset.message)}
                className="max-w-[10rem] truncate hover:text-white"
              >
                {preset.label || previewLabel(preset.message.text)}
              </button>
              <Button
                type="button"
                size="icon-xs"
                variant="ghost"
                aria-label={`Delete preset ${preset.label}`}
                onClick={() => onRemove(preset.id)}
                className="text-white/40 hover:bg-white/10 hover:text-white"
              >
                <X />
              </Button>
            </span>
          ))}
        </div>
      )}
      <form
        className="flex flex-wrap items-center gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          const label = name.trim();
          if (!label || !canSave) return;
          onSave(label);
          setName("");
        }}
      >
        <Input
          aria-label="Preset name"
          placeholder="PRESET NAME"
          value={name}
          onChange={(event) => setName(event.target.value)}
          className={`${FIELD} w-40 font-mono`}
        />
        <Button
          type="submit"
          size="sm"
          variant="ghost"
          disabled={!name.trim() || !canSave}
          className={GHOST}
        >
          <Plus />
          Save draft as preset
        </Button>
        {!canSave && <span className="text-xs text-white/40">Type a message to save it</span>}
      </form>
    </div>
  );
}
