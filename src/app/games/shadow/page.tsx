"use client";

import { useMemo } from "react";
import { CalmChoiceGame, type Choice, type ChoiceRound } from "@/components/junior/CalmChoiceGame";
import { JuniorGameSession, getJuniorGame, type JuniorPlayProps } from "@/components/junior/JuniorGameSession";
import { getUniqueJuniorPool } from "@/data/juniorGames";

const ROUNDS = 5;
const CHOICE_COUNTS = [4, 6, 8];

function shuffle<T>(arr: T[]): T[] {
  return [...arr].sort(() => Math.random() - 0.5);
}

const game = getJuniorGame("shadow");

function buildRounds(level: number): ChoiceRound[] {
  const pool = shuffle(getUniqueJuniorPool(["animals-basic", "fruits-basic", "toys"]));
  const choiceCount = CHOICE_COUNTS[Math.min(3, Math.max(1, level)) - 1];
  const out: ChoiceRound[] = [];

  for (let r = 0; r < ROUNDS; r++) {
    const target = pool[(r * 2 + level) % pool.length];
    const distractors = shuffle(pool.filter((p) => p.en !== target.en && p.emoji !== target.emoji)).slice(0, choiceCount - 1);
    const choices: Choice[] = shuffle([
      { id: `shadow-${r}`, emoji: target.emoji, labelVi: target.vi },
      ...distractors.map((d, i) => ({ id: `d${r}-${i}`, emoji: d.emoji, labelVi: d.vi })),
    ]);

    out.push({
      key: `shadow-${level}-${r}`,
      promptText: "Chiếc đèn pin chiếu ra một cái bóng. Bạn nào có bóng giống vậy? Tìm hình khớp với bóng nhé.",
      correctSpeak: `Đúng rồi! Đây là bóng của ${target.vi}.`,
      hideLabels: true,
      promptNode: (
        <div className="rounded-3xl px-8 py-5 border-2 border-indigo-300 bg-indigo-950 text-center shadow-lg">
          <span
            className="text-6xl sm:text-7xl leading-none block"
            style={{ filter: "brightness(0) invert(0.88)" }}
            aria-label={`Bóng của ${target.vi}`}
          >
            {target.emoji}
          </span>
          <p className="text-xs font-bold text-indigo-200 mt-2">🔦 Đây là bóng của bạn nào?</p>
        </div>
      ),
      choices,
      correctId: `shadow-${r}`,
    });
  }
  return out;
}

function ShadowPlay(props: JuniorPlayProps) {
  const { level } = props;
  const rounds = useMemo(() => buildRounds(level), [level]);
  const count = CHOICE_COUNTS[level - 1] ?? 4;

  return (
    <CalmChoiceGame
      title={game.title}
      emoji={game.emoji}
      rounds={rounds}
      level={level}
      choiceColumns={count === 6 ? 3 : 4}
      choiceSizeClass={level >= 2 ? "w-14 h-14 sm:w-16 sm:h-16" : "w-16 h-16 sm:w-20 sm:h-20"}
      onFinish={props.onFinish}
      onReplay={props.onReplay}
      onNextLevel={props.onNextLevel}
      onChangeLevel={props.onChangeLevel}
      hasNextLevel={props.hasNextLevel}
      completeMessage="Bé ghép đúng hết các cái bóng, mắt nhìn hình rất tinh!"
    />
  );
}

export default function ShadowPage() {
  return (
    <JuniorGameSession game={game}>
      {(props) => <ShadowPlay {...props} />}
    </JuniorGameSession>
  );
}
