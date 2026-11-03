"use client";

import { useEffect } from "react";

import { Button } from "@/components/ui/button";
import { STORAGE_KEYS } from "@/lib/storage";

/**
 * Last-resort recovery for both routes. Stored values are validated on read,
 * so this should be rare — but if saved state ever does crash the board,
 * retrying alone would crash again, so offer to clear it as well.
 */
export default function ErrorPage({
  error,
  unstable_retry,
}: {
  error: Error & { digest?: string };
  unstable_retry: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  function resetSavedData() {
    try {
      for (const key of Object.values(STORAGE_KEYS)) localStorage.removeItem(key);
    } catch {
      // Storage unavailable — retrying is all that's left.
    }
    unstable_retry();
  }

  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-4 bg-black p-8 text-center font-sans text-white">
      <h1 className="text-lg font-semibold">The board hit a snag</h1>
      <p className="max-w-sm text-sm text-white/60">
        Try again, or reset saved data if it keeps happening. Resetting clears your presets,
        scenes, and history.
      </p>
      <div className="flex gap-2">
        <Button type="button" onClick={unstable_retry} className="bg-white text-black hover:bg-white/85">
          Try again
        </Button>
        <Button
          type="button"
          variant="ghost"
          onClick={resetSavedData}
          className="text-white/70 hover:bg-white/10 hover:text-white"
        >
          Reset saved data
        </Button>
      </div>
    </main>
  );
}
