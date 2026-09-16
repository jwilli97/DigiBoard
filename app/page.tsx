"use client";

import { useMemo, useState } from "react";

import { Board } from "@/components/board/board";
import { BoardTools } from "@/components/board/board-tools";
import { Composer } from "@/components/board/composer";
import { useFlutter } from "@/components/board/use-flutter";
import { useLocalStorage } from "@/components/board/use-local-storage";
import { useProgramMessage } from "@/components/board/use-program-message";
import { boardsEqual, BOARD_SIZES, type BoardSizeKey, type BoardTheme } from "@/lib/board";
import {
  DEFAULT_MESSAGE,
  layoutMessage,
  layoutText,
  messagesEqual,
  type ActiveMessage,
  type HorizontalAlign,
  type VerticalAlign,
} from "@/lib/layout";
import { PRESETS, presetMessage, randomBoardText, type CustomPreset } from "@/lib/presets";
import { DEFAULT_PROGRAM, renderProgram, type Program } from "@/lib/programs";
import { STORAGE_KEYS } from "@/lib/storage";

const EMPTY_HISTORY: ActiveMessage[] = [];
const EMPTY_SCENES: ActiveMessage[] = [];
const EMPTY_PRESETS: CustomPreset[] = [];
const HISTORY_LIMIT = 8;

export default function Home() {
  const [draft, setDraft] = useState(DEFAULT_MESSAGE.text);
  const [align, setAlign] = useState<HorizontalAlign>(DEFAULT_MESSAGE.align);
  const [blockAlign, setBlockAlign] = useState<HorizontalAlign>(DEFAULT_MESSAGE.blockAlign);
  const [vAlign, setVAlign] = useState<VerticalAlign>(DEFAULT_MESSAGE.vAlign);

  // The active program, size, and theme live in localStorage so a /present tab
  // on the same device mirrors this one (and the board survives reloads).
  const [program, setProgram] = useLocalStorage<Program>(STORAGE_KEYS.program, DEFAULT_PROGRAM);
  const [sizeKey, setSizeKey] = useLocalStorage<BoardSizeKey>(STORAGE_KEYS.size, "flagship");
  const [history, setHistory] = useLocalStorage<ActiveMessage[]>(
    STORAGE_KEYS.history,
    EMPTY_HISTORY,
  );
  const [soundOn, setSoundOn] = useLocalStorage<boolean>(STORAGE_KEYS.sound, false);
  // Sequence scenes persist separately from the active program so the list
  // stays editable between plays (a running sequence holds its own copy).
  const [scenes, setScenes] = useLocalStorage<ActiveMessage[]>(STORAGE_KEYS.scenes, EMPTY_SCENES);
  const [customPresets, setCustomPresets] = useLocalStorage<CustomPreset[]>(
    STORAGE_KEYS.presets,
    EMPTY_PRESETS,
  );
  const [theme, setTheme] = useLocalStorage<BoardTheme>(STORAGE_KEYS.theme, "light");

  const size = BOARD_SIZES[sizeKey];

  // The displayed board derives from what the program currently shows (a live
  // program re-renders on its own ticks), so changing the board size re-flows
  // the current content into the new dimensions.
  const message = useProgramMessage(program);
  const board = useMemo(() => layoutMessage(message, size).board, [message, size]);

  useFlutter(board, soundOn);

  // The draft is laid out continuously to drive Activate state and feedback, but
  // never touches the displayed board until activation.
  const layout = useMemo(
    () => layoutText(draft, { align, blockAlign, vAlign, rows: size.rows, columns: size.columns }),
    [draft, align, blockAlign, vAlign, size],
  );
  const canActivate = !boardsEqual(layout.board, board);

  function remember(message: ActiveMessage) {
    if (!message.text.trim()) return;
    setHistory((previous) =>
      [message, ...previous.filter((item) => !messagesEqual(item, message))].slice(
        0,
        HISTORY_LIMIT,
      ),
    );
  }

  function commit(message: ActiveMessage, options?: { remember?: boolean }) {
    setProgram({ kind: "message", message });
    if (options?.remember !== false) remember(message);
  }

  // Freeze the board on whatever the live program is showing right now.
  // Rendered directly (not via the hook's `message`) so stopping in the instant
  // before the program's first tick doesn't freeze the pre-mount blank board.
  function stopProgram() {
    setProgram({ kind: "message", message: renderProgram(program, Date.now()) });
  }

  // Load a message into the composer for editing, without touching the board.
  function loadDraft(message: ActiveMessage) {
    setDraft(message.text);
    setAlign(message.align);
    setBlockAlign(message.blockAlign);
    setVAlign(message.vAlign);
  }

  // Load a message into the composer and activate it in one step.
  function applyMessage(message: ActiveMessage) {
    loadDraft(message);
    commit(message);
  }

  function randomPreset() {
    const pool = [...PRESETS.map(presetMessage), ...customPresets.map((c) => c.message)];
    applyMessage(pool[Math.floor(Math.random() * pool.length)]);
  }

  function shuffle() {
    // Fill every cell with a random glyph to exercise the flip animation; this
    // is an ephemeral test, so it isn't remembered.
    commit(
      {
        text: randomBoardText(size.rows, size.columns),
        align: "left",
        blockAlign: "left",
        vAlign: "top",
      },
      { remember: false },
    );
  }

  function addScene() {
    if (!draft.trim()) return;
    setScenes((previous) => [...previous, { text: draft, align, blockAlign, vAlign }]);
  }

  function moveScene(index: number, delta: -1 | 1) {
    setScenes((previous) => {
      const target = index + delta;
      if (target < 0 || target >= previous.length) return previous;
      const next = [...previous];
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  }

  function savePreset(label: string) {
    if (!draft.trim()) return;
    setCustomPresets((previous) => [
      ...previous,
      { id: crypto.randomUUID(), label, message: { text: draft, align, blockAlign, vAlign } },
    ]);
  }

  // Which chip a playing sequence is on: the displayed `message` is (by
  // reference) one of the running program's scenes, so its position is the
  // live index. Only highlight while the saved list still matches the running
  // snapshot — after an edit, indices no longer correspond.
  const liveIndex = program.kind === "sequence" ? program.scenes.indexOf(message) : -1;
  const scenesMatchProgram =
    program.kind === "sequence" &&
    program.scenes.length === scenes.length &&
    program.scenes.every((scene, index) => messagesEqual(scene, scenes[index]));
  const activeSceneIndex = scenesMatchProgram && liveIndex >= 0 ? liveIndex : null;

  async function copyJson(): Promise<boolean> {
    try {
      await navigator.clipboard.writeText(JSON.stringify(board, null, 2));
      return true;
    } catch {
      return false;
    }
  }

  return (
    <div className="flex flex-1 items-center justify-center bg-black p-4 font-sans text-white sm:p-8">
      <main className="flex w-full max-w-4xl flex-col items-center gap-6">
        <Board state={board} theme={theme} className="w-full" />
        <Composer
          draft={draft}
          onDraftChange={setDraft}
          align={blockAlign}
          onAlignChange={(value) => {
            // One "Align" control drives both line alignment and block
            // position; presets/history can still carry them independently.
            setAlign(value);
            setBlockAlign(value);
          }}
          vAlign={vAlign}
          onVAlignChange={setVAlign}
          onActivate={() => commit({ text: draft, align, blockAlign, vAlign })}
          onClear={() => setDraft("")}
          canActivate={canActivate}
          layout={layout}
        />
        <BoardTools
          onLoadMessage={applyMessage}
          onRandom={randomPreset}
          onShuffle={shuffle}
          onCopyJson={copyJson}
          sizeKey={sizeKey}
          onSizeChange={setSizeKey}
          theme={theme}
          onToggleTheme={() => setTheme(theme === "light" ? "dark" : "light")}
          soundOn={soundOn}
          onToggleSound={() => setSoundOn(!soundOn)}
          history={history}
          onClearHistory={() => setHistory(EMPTY_HISTORY)}
          program={program}
          onActivateProgram={setProgram}
          onStopProgram={stopProgram}
          canSaveDraft={draft.trim().length > 0}
          scenes={scenes}
          activeSceneIndex={activeSceneIndex}
          onAddScene={addScene}
          onRemoveScene={(index) => setScenes((previous) => previous.filter((_, i) => i !== index))}
          onMoveScene={moveScene}
          onLoadScene={loadDraft}
          customPresets={customPresets}
          onSavePreset={savePreset}
          onRemovePreset={(id) =>
            setCustomPresets((previous) => previous.filter((preset) => preset.id !== id))
          }
        />
      </main>
    </div>
  );
}
