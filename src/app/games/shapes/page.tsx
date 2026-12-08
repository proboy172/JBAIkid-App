"use client";

import { useMemo } from "react";
import { CalmChoiceGame, type Choice, type ChoiceRound } from "@/components/junior/CalmChoiceGame";
import { JuniorGameSession, getJuniorGame, type JuniorPlayProps } from "@/components/junior/JuniorGameSession";
import { getJuniorTopicItems } from "@/data/juniorGames";

const ROUNDS = 5;
const CHOICE_COUNTS = [4, 6, 8];

function shuffle<T>(arr: T[]): T[] {
  return [...arr].sort(() => Math.random() - 0.5);
}

const game = getJuniorGame("shapes");

function buildRounds(level: number): ChoiceRound[] {
  const items = getJuniorTopicItems("shapes");
  const choiceCount = CHOICE_COUNTS[Math.min(3, Math.max(1, level)) - 1];
  const out: ChoiceRound[] = [];

  for (let r = 0; r < ROUNDS; r++) {
    const target = items[(r * 3 + level) % items.length];
    const distractors = shuffle(items.filter((i) => i.en !== target.en)).slice(0, choiceCount - 1);
    const choices: Choice[] = shuffle([
      { id: `shape-${r}`, emoji: target.emoji, labelVi: target.vi },
      ...distractors.map((d, i) => ({ id: `d${r}-${i}`, emoji: d.emoji, labelVi: d.vi })),
    ]);

    out.push({
      key: `shape-${level}-${r}`,
      promptText: `Tìm ${target.vi} nhé.`,
      correctSpeak: `Đúng rồi! Đây là ${target.vi}.`,
      hideLabels: level >= 3,
      promptNode: (
        <div className="glass-card rounded-3xl px-5 py-4 border-2 border-cyan-200 bg-cyan-50/70 text-center">
          {level === 1 ? (
            <span className="text-6xl sm:text-7xl leading-none block" aria-hidden>
              {target.emoji}
            </span>
          ) : null}
          <p className="text-xl sm:text-2xl font-extrabold text-text mt-1" style={{ fontFamily: "var(--font-heading)" }}>
            {target.vi}
          </p>
          <p className="text-xs font-semibold text-text-light mt-1">
            {level === 1 ? "Tìm hình giống y hệt" : "Nghe tên hình rồi tìm nhé"}
          </p>
        </div>
      ),
      choices,
      correctId: `shape-${r}`,
    });
  }
  return out;
}

function ShapesPlay(props: JuniorPlayProps) {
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
      completeMessage="Bé nhận biết được nhiều hình khối quá giỏi!"
    />
  );
}

export default function ShapesPage() {
  return (
    <JuniorGameSession game={game}>
      {(props) => <ShapesPlay {...props} />}
    </JuniorGameSession>
  );
}
