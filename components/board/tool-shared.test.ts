import { describe, expect, it } from "vitest";

import { previewLabel } from "@/components/board/tool-shared";
import { BLANK_BIT, COLOR_CHIPS } from "@/lib/cells";

describe("previewLabel", () => {
  it("shows the first line only", () => {
    expect(previewLabel("HELLO\nWORLD")).toBe("HELLO");
  });

  it("renders special bits as boxes", () => {
    expect(previewLabel(`${COLOR_CHIPS[0].char} GO${BLANK_BIT}`)).toBe("□ GO□");
  });

  it("truncates long lines with an ellipsis", () => {
    expect(previewLabel("A".repeat(30))).toBe(`${"A".repeat(22)}…`);
  });

  it("falls back to a box for a blank first line", () => {
    expect(previewLabel("   \nSECOND")).toBe("□");
    expect(previewLabel("")).toBe("□");
  });
});
