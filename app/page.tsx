"use client";

import { useMemo, useState } from "react";

import { Board } from "@/components/board/board";
import { Composer } from "@/components/board/composer";
import { EditorHeader } from "@/components/board/editor-header";
import { EditorTabs, type EditorTab } from "@/components/board/editor-tabs";
import { LibraryPanel } from "@/components/board/library-panel";
import { LivePanel } from "@/components/board/live-panel";
import { LiveStatus } from "@/components/board/live-status";
import { useFlutter } from "@/components/board/use-flutter";
import { useHydrated } from "@/components/board/use-hydrated";
import { useCustomPresets, useHistory, useScenes } from "@/components/board/use-library";
import { useLocalStorage } from "@/components/board/use-local-storage";
import { useProgramMessage } from "@/components/board/use-program-message";
import { boardsEqual, BOARD_SIZES } from "@/lib/board";
import {
  DEFAULT_MESSAGE,
  layoutMessage,
  layoutText,
  messagesEqual,
  type ActiveMessage,
  type HorizontalAlign,
  type VerticalAlign,
} from "@/lib/layout";
import { PRESETS, presetMessage, randomBoardText } from "@/lib/presets";
import { autoAdvanceLabel, DEFAULT_PROGRAM, renderProgram } from "@/lib/programs";
import { READERS, STORAGE_KEYS } from "@/lib/storage";
import { cn } from "@/lib/utils";

export default function Home() {
  const [draft, setDraft] = useState(DEFAULT_MESSAGE.text);
  const [align, setAlign] = useState<HorizontalAlign>(DEFAULT_MESSAGE.align);
  const [blockAlign, setBlockAlign] = useState<HorizontalAlign>(DEFAULT_MESSAGE.blockAlign);
  const [vAlign, setVAlign] = useState<VerticalAlign>(DEFAULT_MESSAGE.vAlign);
  const draftMessage: ActiveMessage = { text: draft, align, blockAlign, vAlign };
  // Which editor tab is open. Deliberately not persisted: a reload should
  // land on composing, the common case.
  const [tab, setTab] = useState<EditorTab>("message");

  // The active program, size, and theme live in localStorage so a /present tab
  // on the same device mirrors this one (and the board survives reloads).
  const [program, setProgram] = useLocalStorage(STORAGE_KEYS.program, DEFAULT_PROGRAM, READERS.program);
  const [sizeKey, setSizeKey] = useLocalStorage(STORAGE_KEYS.size, "flagship", READERS.size);
  const [soundOn, setSoundOn] = useLocalStorage(STORAGE_KEYS.sound, false, READERS.sound);
  const [theme, setTheme] = useLocalStorage(STORAGE_KEYS.theme, "light", READERS.theme);
  const history = useHistory();
  const scenes = useScenes();
  const customPresets = useCustomPresets();

  const size = BOARD_SIZES[sizeKey];

  // The displayed board derives from what the program currently shows (a live
  // program re-renders on its own ticks), so changing the board size re-flows
  // the current content into the new dimensions.
  const message = useProgramMessage(program);
  const board = useMemo(() => layoutMessage(message, size).board, [message, size]);

  // As on /present: the board stays invisible until hydration has swapped in
  // the stored program, then remounts (keyed below) already showing it — so a
  // reload fades in the right content instead of re-rolling every cell from
  // the server-rendered default.
  const hydrated = useHydrated();
  useFlutter(board, soundOn, hydrated);

  // The draft is laid out continuously to drive Activate state and feedback, but
  // never touches the displayed board until activation.
  const layout = useMemo(
    () => layoutText(draft, { align, blockAlign, vAlign, rows: size.rows, columns: size.columns }),
    [draft, align, blockAlign, vAlign, size],
  );
  const canActivate = !boardsEqual(layout.board, board);

  function commit(message: ActiveMessage, options?: { remember?: boolean }) {
    setProgram({ kind: "message", message });
    if (options?.remember !== false) history.remember(message);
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

  // Every preset, built in and custom: what Random draws from and what the
  // rotation program cycles through.
  const presetPool = useMemo(
    () => [...PRESETS.map(presetMessage), ...customPresets.items.map((c) => c.message)],
    [customPresets.items],
  );

  function randomPreset() {
    applyMessage(presetPool[Math.floor(Math.random() * presetPool.length)]);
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

  // Which chip a playing sequence is on: the displayed `message` is (by
  // reference) one of the running program's scenes, so its position is the
  // live index. Only highlight while the saved list still matches the running
  // snapshot — after an edit, indices no longer correspond.
  const liveIndex = program.kind === "sequence" ? program.scenes.indexOf(message) : -1;
  const scenesMatchProgram =
    program.kind === "sequence" &&
    program.scenes.length === scenes.items.length &&
    program.scenes.every((scene, index) => messagesEqual(scene, scenes.items[index]));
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
    // Top-aligned, not centered: the tab panels differ in height, and centering
    // would move the board on every tab switch.
    <div className="flex flex-1 items-start justify-center bg-black p-4 font-sans text-white sm:p-8">
      <main className="flex w-full max-w-4xl flex-col gap-4">
        <EditorHeader
          sizeKey={sizeKey}
          onSizeChange={setSizeKey}
          theme={theme}
          onToggleTheme={() => setTheme(theme === "light" ? "dark" : "light")}
          soundOn={soundOn}
          onToggleSound={() => setSoundOn(!soundOn)}
          onShuffle={shuffle}
          onCopyJson={copyJson}
        />
        <div
          className={cn(
            "w-full transition-opacity duration-700",
            hydrated ? "opacity-100" : "opacity-0",
          )}
        >
          <Board
            key={hydrated ? "client" : "server"}
            state={board}
            theme={theme}
            autoAdvanceLabel={autoAdvanceLabel(program)}
            className="w-full"
          />
        </div>
        <LiveStatus program={program} onStop={stopProgram} />
        <EditorTabs
          value={tab}
          onValueChange={setTab}
          message={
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
              onActivate={() => commit(draftMessage)}
              onClear={() => setDraft("")}
              canActivate={canActivate}
              layout={layout}
            />
          }
          live={
            <LivePanel
              program={program}
              onActivateProgram={setProgram}
              onStopProgram={stopProgram}
              presetPool={presetPool}
              scenes={scenes}
              activeSceneIndex={activeSceneIndex}
              canAddScene={draft.trim().length > 0}
              onAddScene={() => scenes.add(draftMessage)}
              onLoadScene={(scene) => {
                // Jump to the composer so the loaded draft is visible.
                loadDraft(scene);
                setTab("message");
              }}
            />
          }
          library={
            <LibraryPanel
              onLoadMessage={applyMessage}
              onRandom={randomPreset}
              customPresets={customPresets}
              canSaveDraft={draft.trim().length > 0}
              onSavePreset={(label) => customPresets.save(label, draftMessage)}
              history={history}
            />
          }
        />
      </main>
    </div>
  );
}
