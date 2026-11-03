// The composer's saved lists — message history, sequence scenes, and custom
// presets — each persisted in localStorage with its editing operations.

import { useLocalStorage } from "@/components/board/use-local-storage";
import { messagesEqual, type ActiveMessage } from "@/lib/layout";
import type { CustomPreset } from "@/lib/presets";
import { READERS, STORAGE_KEYS } from "@/lib/storage";

const EMPTY_MESSAGES: ActiveMessage[] = [];
const EMPTY_PRESETS: CustomPreset[] = [];
const HISTORY_LIMIT = 8;

/** Recently activated messages, newest first and de-duplicated. */
export function useHistory() {
  const [items, setItems] = useLocalStorage(STORAGE_KEYS.history, EMPTY_MESSAGES, READERS.history);
  return {
    items,
    remember(message: ActiveMessage) {
      if (!message.text.trim()) return;
      setItems((previous) =>
        [message, ...previous.filter((item) => !messagesEqual(item, message))].slice(
          0,
          HISTORY_LIMIT,
        ),
      );
    },
    clear() {
      setItems(EMPTY_MESSAGES);
    },
  };
}

export type HistoryList = ReturnType<typeof useHistory>;

/**
 * Sequence scenes. They persist separately from the active program so the list
 * stays editable between plays (a running sequence holds its own copy).
 */
export function useScenes() {
  const [items, setItems] = useLocalStorage(STORAGE_KEYS.scenes, EMPTY_MESSAGES, READERS.scenes);
  return {
    items,
    add(scene: ActiveMessage) {
      if (!scene.text.trim()) return;
      setItems((previous) => [...previous, scene]);
    },
    remove(index: number) {
      setItems((previous) => previous.filter((_, i) => i !== index));
    },
    /** Swap a scene with its earlier (-1) or later (+1) neighbor. */
    move(index: number, delta: -1 | 1) {
      setItems((previous) => {
        const target = index + delta;
        if (target < 0 || target >= previous.length) return previous;
        const next = [...previous];
        [next[index], next[target]] = [next[target], next[index]];
        return next;
      });
    },
  };
}

export type SceneList = ReturnType<typeof useScenes>;

/** User-saved presets, listed after the built-in ones. */
export function useCustomPresets() {
  const [items, setItems] = useLocalStorage(STORAGE_KEYS.presets, EMPTY_PRESETS, READERS.presets);
  return {
    items,
    save(label: string, message: ActiveMessage) {
      if (!message.text.trim()) return;
      setItems((previous) => [...previous, { id: crypto.randomUUID(), label, message }]);
    },
    remove(id: string) {
      setItems((previous) => previous.filter((preset) => preset.id !== id));
    },
  };
}

export type CustomPresetList = ReturnType<typeof useCustomPresets>;
