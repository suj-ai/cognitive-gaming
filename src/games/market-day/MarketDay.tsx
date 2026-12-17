"use client";

import { useState } from "react";

import { Button } from "@/brand";
import { Climb, type BoardProps } from "@/games/climb/Climb";
import { Scene } from "@/games/climb/parts";
import { Feedback } from "@/games/GameFrame";
import { CHOICE } from "@/games/Options";
import { budgetOf, marketKind, type MarketSpec } from "@/games/market-day/puzzle";
import type { GameProps } from "@/games/types";

export default function MarketDay(game: GameProps) {
  return (
    <Climb
      kind={marketKind}
      game={game}
      Board={Board}
      how="Fill your basket so that it costs exactly the coins you have. Not one more, not one less."
      read={(spec) => `${spec.story} You have ${budgetOf(spec)} coins. ${spec.items.map((item) => `${item.name}, ${item.price}`).join(". ")}.`}
      summarize={(correct, total) => `Paid the exact amount ${correct} of ${total} times.`}
    />
  );
}

function Board({ spec, run }: BoardProps<MarketSpec>) {
  const [basket, setBasket] = useState<string[]>([]);
  const revealed = run.lastCorrect !== null;
  const budget = budgetOf(spec);
  const cost = spec.items.filter((item) => basket.includes(item.name)).reduce((sum, item) => sum + item.price, 0);
  const priced = (names: string[]) => spec.items.filter((item) => names.includes(item.name)).map((item) => `${item.name} ${item.price}`).join(" + ");
  return (
    <>
      <Scene title={spec.title} story={spec.story} />
      <p className="title mb-4 text-ink">
        You have <span className="text-violet-600">{budget} coins</span>. Spend them all.
      </p>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {spec.items.map(({ name, price }) => {
          const chosen = basket.includes(name);
          return (
            <button
              key={name}
              type="button"
              aria-pressed={chosen}
              disabled={revealed}
              onClick={() => setBasket(chosen ? basket.filter((entry) => entry !== name) : [...basket, name])}
              className={`${CHOICE} text-left ${chosen ? "border-violet-600! bg-violet-100!" : ""}`}
            >
              <span className="title block">{name}</span>
              <span className="body-sm text-ink-secondary">{price === 1 ? "1 coin" : `${price} coins`}</span>
            </button>
          );
        })}
      </div>
      {revealed ? null : (
        <div className="mt-6 pb-1">
          {/* The total stays hidden, because adding it up is the game. */}
          <p className="body-sm mb-3 text-ink-muted">{basket.length === 0 ? "Your basket is empty" : `In your basket: ${basket.join(", ")}`}</p>
          <Button
            disabled={basket.length === 0}
            onClick={() =>
              run.submit({
                correct: cost === budget,
                prompt: `${budget} coins. ${spec.items.map((item) => `${item.name} ${item.price}`).join(", ")}.`,
                answer: priced(basket),
                expected: priced(spec.basket),
              })
            }
          >
            Check My Basket
          </Button>
        </div>
      )}
      <Feedback run={run}>
        {cost === budget ? `${priced(basket)} = ${budget}.` : `Your basket costs ${cost}. One way to spend ${budget}: ${priced(spec.basket)}.`}
      </Feedback>
    </>
  );
}
