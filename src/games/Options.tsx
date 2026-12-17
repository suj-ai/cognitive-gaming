"use client";

import { Icon } from "@/brand";

const FOCUS = "focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-violet-300";

/** A plain choice, for answers that are not a list of options. */
export const CHOICE = `min-h-12 rounded-md border-2 border-line bg-card px-4 py-3 text-ink enabled:hover:border-violet-600 enabled:hover:bg-violet-100 ${FOCUS}`;

/** Answer buttons. Once `revealed`, they show which one was right. */
export function Options({
  options,
  answer,
  chosen,
  revealed,
  onChoose,
}: {
  options: string[];
  answer: string;
  chosen: string | null;
  revealed: boolean;
  onChoose: (option: string) => void;
}) {
  const tone = (option: string) => {
    if (revealed && option === answer) return "border-success bg-success-tint";
    if (revealed && option === chosen) return "border-risk bg-risk-tint";
    if (option === chosen) return "border-violet-600 bg-violet-100";
    return "border-line bg-card enabled:hover:border-violet-600 enabled:hover:bg-violet-100";
  };
  return (
    <div className={`grid gap-3 ${options.length === 3 ? "sm:grid-cols-3" : "sm:grid-cols-2"}`}>
      {options.map((option) => (
        <button
          key={option}
          type="button"
          disabled={revealed}
          aria-pressed={option === chosen}
          onClick={() => onChoose(option)}
          className={`flex min-h-12 items-center justify-between gap-3 rounded-md border-2 px-4 py-3 text-left text-ink ${FOCUS} ${tone(option)}`}
        >
          {option}
          {revealed && option === answer ? (
            <span className="shrink-0 text-success">
              <Icon name="check" size={20} label="Right answer" />
            </span>
          ) : revealed && option === chosen ? (
            <span className="shrink-0 text-risk">
              <Icon name="close" size={20} label="Your answer" />
            </span>
          ) : null}
        </button>
      ))}
    </div>
  );
}
