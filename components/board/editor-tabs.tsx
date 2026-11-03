"use client";

import { Tabs } from "@base-ui/react/tabs";
import type { ReactNode } from "react";

const EDITOR_TABS = ["message", "live", "library"] as const;

export type EditorTab = (typeof EDITOR_TABS)[number];

const TAB_LABELS: Record<EditorTab, string> = {
  message: "Message",
  live: "Live",
  library: "Library",
};

function isEditorTab(value: unknown): value is EditorTab {
  return typeof value === "string" && (EDITOR_TABS as readonly string[]).includes(value);
}

const TAB =
  "relative h-9 px-3 text-sm text-white/55 outline-none transition-colors select-none hover:text-white data-active:text-white focus-visible:text-white focus-visible:ring-3 focus-visible:ring-white/15 rounded-t-md";

const PANEL = "w-full pt-4 outline-none";

interface EditorTabsProps {
  value: EditorTab;
  onValueChange: (value: EditorTab) => void;
  message: ReactNode;
  live: ReactNode;
  library: ReactNode;
}

/**
 * The editor's three areas under the board. Panels stay mounted while hidden
 * so half-filled forms (a countdown target, a preset name) survive a peek at
 * another tab.
 */
export function EditorTabs({ value, onValueChange, message, live, library }: EditorTabsProps) {
  return (
    <Tabs.Root
      value={value}
      onValueChange={(next) => {
        if (isEditorTab(next)) onValueChange(next);
      }}
      className="w-full"
    >
      <Tabs.List aria-label="Editor" className="relative flex gap-1 border-b border-white/10">
        {EDITOR_TABS.map((tab) => (
          <Tabs.Tab key={tab} value={tab} className={TAB}>
            {TAB_LABELS[tab]}
          </Tabs.Tab>
        ))}
        <Tabs.Indicator className="absolute bottom-0 left-0 h-px w-(--active-tab-width) translate-x-(--active-tab-left) bg-white transition-[translate,width] duration-150 ease-out motion-reduce:transition-none" />
      </Tabs.List>
      <Tabs.Panel value="message" keepMounted className={PANEL}>
        {message}
      </Tabs.Panel>
      <Tabs.Panel value="live" keepMounted className={PANEL}>
        {live}
      </Tabs.Panel>
      <Tabs.Panel value="library" keepMounted className={PANEL}>
        {library}
      </Tabs.Panel>
    </Tabs.Root>
  );
}
