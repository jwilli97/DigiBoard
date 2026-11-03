"use client";

import { Menu } from "@base-ui/react/menu";
import { Check, Copy, Ellipsis, Moon, Presentation, Shuffle, Sun, Volume2, VolumeX } from "lucide-react";
import Link from "next/link";
import { useRef, useState } from "react";

import { SegmentedControl, type SegmentOption } from "@/components/board/segmented-control";
import { GHOST } from "@/components/board/tool-shared";
import { Button, buttonVariants } from "@/components/ui/button";
import { BOARD_SIZES, type BoardSizeKey, type BoardTheme } from "@/lib/board";

const SIZE_OPTIONS: SegmentOption<BoardSizeKey>[] = [
  { value: "flagship", label: BOARD_SIZES.flagship.label },
  { value: "note", label: BOARD_SIZES.note.label },
];

const MENU_ITEM =
  "flex cursor-default items-center gap-2 rounded-md px-2.5 py-1.5 text-sm text-white/80 outline-none select-none data-highlighted:bg-white/10 data-highlighted:text-white [&_svg]:size-4 [&_svg]:text-white/60";

interface EditorHeaderProps {
  /** Selected board format. */
  sizeKey: BoardSizeKey;
  onSizeChange: (value: BoardSizeKey) => void;
  theme: BoardTheme;
  onToggleTheme: () => void;
  soundOn: boolean;
  onToggleSound: () => void;
  /** Fill the board with random glyphs to exercise the flip animation. */
  onShuffle: () => void;
  /** Copy the displayed board as JSON; resolves false when the clipboard refused. */
  onCopyJson: () => Promise<boolean>;
}

/**
 * Slim bar above the board: the wordmark, board settings (size, theme, sound),
 * an overflow menu for rarely used tools, and the Present link.
 */
export function EditorHeader({
  sizeKey,
  onSizeChange,
  theme,
  onToggleTheme,
  soundOn,
  onToggleSound,
  onShuffle,
  onCopyJson,
}: EditorHeaderProps) {
  const [copied, setCopied] = useState(false);
  const copiedTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  async function handleCopy() {
    const ok = await onCopyJson();
    if (!ok) return;
    setCopied(true);
    clearTimeout(copiedTimer.current);
    copiedTimer.current = setTimeout(() => setCopied(false), 1500);
  }

  return (
    <header className="flex w-full flex-wrap items-center justify-between gap-x-4 gap-y-2">
      {/* Phones drop the wordmark (and Present's text) so the controls fit on one line. */}
      <h1 className="sr-only text-sm font-medium tracking-wide text-white/60 sm:not-sr-only">DigiBoard</h1>

      <div className="flex w-full flex-wrap items-center justify-between gap-1.5 sm:ml-auto sm:w-auto sm:justify-start">
        <SegmentedControl
          label="Size"
          labelHidden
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

        {/* The menu closes on pick, so copy feedback floats under the trigger
            instead of living inside the (now closed) menu. */}
        <div className="relative">
          <Menu.Root>
            <Menu.Trigger
              aria-label="More tools"
              className={buttonVariants({ size: "icon-sm", variant: "ghost", className: GHOST })}
            >
              {copied ? <Check /> : <Ellipsis />}
            </Menu.Trigger>
            <Menu.Portal>
              <Menu.Positioner align="end" sideOffset={6} className="z-50 outline-none">
                <Menu.Popup className="min-w-44 rounded-lg border border-white/15 bg-neutral-900 p-1 text-white shadow-lg shadow-black/40 outline-none transition-[opacity,scale] duration-100 data-ending-style:scale-95 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0 motion-reduce:transition-none">
                  <Menu.Item className={MENU_ITEM} onClick={onShuffle}>
                    <Shuffle />
                    Shuffle test
                  </Menu.Item>
                  <Menu.Item className={MENU_ITEM} onClick={handleCopy}>
                    <Copy />
                    Copy JSON
                  </Menu.Item>
                </Menu.Popup>
              </Menu.Positioner>
            </Menu.Portal>
          </Menu.Root>
          {/* Always mounted so the status region exists before its text changes. */}
          <span
            role="status"
            className="pointer-events-none absolute top-full right-0 mt-1 whitespace-nowrap text-xs text-white/70"
          >
            {copied ? "Copied" : null}
          </span>
        </div>

        <Link
          href="/present"
          aria-label="Present"
          className={buttonVariants({ size: "sm", variant: "ghost", className: GHOST })}
        >
          <Presentation />
          <span className="hidden sm:inline">Present</span>
        </Link>
      </div>
    </header>
  );
}
