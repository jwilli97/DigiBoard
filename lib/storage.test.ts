import { describe, expect, it } from "vitest";

import type { ActiveMessage } from "@/lib/layout";
import {
  isActiveMessage,
  isBoardSizeKey,
  isBoardTheme,
  isBoolean,
  isCustomPreset,
  isMessageList,
  isProgram,
  READERS,
} from "@/lib/storage";

const message: ActiveMessage = { text: "HI", align: "left", blockAlign: "center", vAlign: "top" };

describe("isActiveMessage", () => {
  it("accepts a well-formed message", () => {
    expect(isActiveMessage(message)).toBe(true);
  });

  it("rejects missing fields and unknown alignments", () => {
    expect(isActiveMessage({ ...message, text: 3 })).toBe(false);
    expect(isActiveMessage({ ...message, align: "justify" })).toBe(false);
    expect(isActiveMessage({ text: "HI" })).toBe(false);
    expect(isActiveMessage(null)).toBe(false);
    expect(isActiveMessage([message])).toBe(false);
  });

  it("checks every entry of a list", () => {
    expect(isMessageList([message, message])).toBe(true);
    expect(isMessageList([message, { text: "X" }])).toBe(false);
    expect(isMessageList(message)).toBe(false);
  });
});

describe("isProgram", () => {
  it("accepts each program kind", () => {
    expect(isProgram({ kind: "message", message })).toBe(true);
    expect(isProgram({ kind: "clock", format: "24h" })).toBe(true);
    expect(isProgram({ kind: "countdown", target: "2026-07-11T18:30" })).toBe(true);
    expect(isProgram({ kind: "countdown", target: "2026-07-11T18:30", label: "GO" })).toBe(true);
    expect(isProgram({ kind: "rotation", messages: [message], intervalSeconds: 10 })).toBe(true);
    expect(isProgram({ kind: "sequence", scenes: [message], index: 0, advancedAt: 5 })).toBe(true);
    expect(
      isProgram({ kind: "sequence", scenes: [], index: 2, advancedAt: 5, intervalSeconds: 4 }),
    ).toBe(true);
  });

  it("rejects unknown kinds and malformed fields", () => {
    expect(isProgram({ kind: "weather" })).toBe(false);
    expect(isProgram({ kind: "message", message: { text: "HI" } })).toBe(false);
    expect(isProgram({ kind: "clock", format: "36h" })).toBe(false);
    expect(isProgram({ kind: "countdown", target: 12 })).toBe(false);
    expect(isProgram({ kind: "rotation", messages: [message] })).toBe(false);
    expect(isProgram({ kind: "sequence", scenes: [message], index: 0.5, advancedAt: 0 })).toBe(
      false,
    );
    expect(isProgram({ kind: "sequence", index: 0, advancedAt: 0 })).toBe(false);
    expect(isProgram("message")).toBe(false);
  });
});

describe("settings guards", () => {
  it("accepts only known sizes, themes, and booleans", () => {
    expect(isBoardSizeKey("note")).toBe(true);
    expect(isBoardSizeKey("huge")).toBe(false);
    expect(isBoardTheme("dark")).toBe(true);
    expect(isBoardTheme("sepia")).toBe(false);
    expect(isBoolean(false)).toBe(true);
    expect(isBoolean("false")).toBe(false);
  });

  it("validates custom presets", () => {
    expect(isCustomPreset({ id: "a", label: "A", message })).toBe(true);
    expect(isCustomPreset({ id: "a", label: "A", message: { text: "A" } })).toBe(false);
    expect(isCustomPreset({ label: "A", message })).toBe(false);
  });
});

describe("READERS", () => {
  it("rejects a malformed whole value so the default applies", () => {
    expect(READERS.program({ kind: "weather" })).toBeUndefined();
    expect(READERS.size("huge")).toBeUndefined();
    expect(READERS.theme("dark")).toBe("dark");
  });

  it("keeps the valid entries of a saved list rather than discarding it", () => {
    const preset = { id: "a", label: "A", message };
    expect(READERS.presets([preset, { id: "b" }, "junk"])).toEqual([preset]);
    expect(READERS.scenes([message, { text: 1 }])).toEqual([message]);
    expect(READERS.history({ not: "a list" })).toBeUndefined();
  });
});
