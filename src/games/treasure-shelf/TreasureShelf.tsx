"use client";

import { useState } from "react";

import { Climb, type BoardProps } from "@/games/climb/Climb";
import { PictureOptions } from "@/games/climb/pictures";
import { Scene } from "@/games/climb/parts";
import { StudyTime } from "@/games/climb/StudyTime";
import { describe, type Item } from "@/games/mission/rules";
import { ShapeArt } from "@/games/mission/ShapeArt";
import { askShelf, shelfKind, shelfPlan, type ShelfSpec } from "@/games/treasure-shelf/puzzle";
import type { GameProps } from "@/games/types";

const SIZE = "h-16 w-16 sm:h-20 sm:w-20";

export default function TreasureShelf(game: GameProps) {
  return (
    <Climb
      kind={shelfKind}
      game={game}
      Board={Board}
      how="Look at the treasures on the shelf and remember them. Then something changes, and you say what."
      read={(spec) => spec.story}
      summarize={(correct, total) => `Remembered ${correct} of ${total} shelves.`}
    />
  );
}

function Shelf({ items }: { items: Item[] }) {
  return (
    <ul className="flex flex-wrap justify-center gap-4 rounded-md bg-tag p-5">
      {items.map((item) => (
        <li key={describe(item)}>
          <ShapeArt item={item} className={SIZE} />
        </li>
      ))}
    </ul>
  );
}

function Board({ spec, level, run }: BoardProps<ShelfSpec>) {
  const [hidden, setHidden] = useState(false);
  const [asked] = useState(() => askShelf(spec, level));
  const { ask, question, after, options, answer, at } = asked;
  const revealed = run.lastCorrect !== null;
  const described = `Shelf: ${spec.items.map(describe).join(", ")}.`;

  if (!hidden) {
    return (
      <>
        <Scene title={spec.title} story={spec.story} />
        <StudyTime
          seconds={shelfPlan(level).seconds}
          onReady={() => {
            run.startClock();
            setHidden(true);
          }}
        >
          <Shelf items={spec.items} />
        </StudyTime>
      </>
    );
  }

  if (ask === "place") {
    return (
      <>
        <div className="mb-5 flex items-center gap-4">
          <ShapeArt item={answer} className={SIZE} />
        </div>
        <PictureOptions
          run={run}
          question={question}
          wide
          options={spec.items.map((item, index) => ({
            name: `Place ${index + 1}`,
            art: revealed ? <ShapeArt item={item} className="h-14 w-14" /> : <span className="heading-sm text-ink-muted">{index + 1}</span>,
          }))}
          answer={`Place ${at + 1}`}
          described={`${described} The ${describe(answer)}.`}
          explanation={`The ${describe(answer)} stood in place ${at + 1}, counting from the left.`}
        />
      </>
    );
  }

  return (
    <>
      {ask === "gone" ? (
        <div className="mb-5">
          <Shelf items={after} />
        </div>
      ) : null}
      <PictureOptions
        run={run}
        question={question}
        options={options.map((item) => ({ name: describe(item), art: <ShapeArt item={item} className="h-16 w-16" /> }))}
        answer={describe(answer)}
        described={described}
        explanation={ask === "gone" ? `The ${describe(answer)} is gone.` : `There was no ${describe(answer)}. The shelf had: ${spec.items.map(describe).join(", ")}.`}
      />
    </>
  );
}
