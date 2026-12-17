"use client";

import { useEffect } from "react";

/** Students this young may not read yet. */
export const READS_ALOUD_TO = 4;

/** Says the words with the device's own voice. Nothing is sent anywhere by us. */
export function ReadAloud({ text }: { text: string }) {
  useEffect(() => () => window.speechSynthesis?.cancel(), [text]);
  return (
    <button
      type="button"
      className="body-sm min-h-11 rounded-pill bg-tag px-4 font-semibold text-tag-ink hover:bg-violet-100 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-violet-300"
      onClick={() => {
        if (!window.speechSynthesis) return;
        window.speechSynthesis.cancel();
        const words = new SpeechSynthesisUtterance(text);
        words.rate = 0.9;
        window.speechSynthesis.speak(words);
      }}
    >
      Read Aloud
    </button>
  );
}
