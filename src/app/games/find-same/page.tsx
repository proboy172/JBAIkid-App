"use client";

import { useMemo } from "react";
import { CalmChoiceGame, type Choice, type ChoiceRound } from "@/components/junior/CalmChoiceGame";
import { JuniorItemArt } from "@/components/junior/JuniorGameShell";
import { JuniorGameSession, getJuniorGame, type JuniorPlayProps } from "@/components/junior/JuniorGameSession";
import { getUniqueJuniorPool, JUNIOR_LEVEL1_TOPIC_IDS } from "@/data/juniorGames";

const ROUNDS = 5;
const CHOICE_COUNTS = [4, 6, 8];

function shuffle<T>(arr: T[]): T[] {
  return [...arr].sort(() => Math.random() - 0.5);
}

function toChoice(v: { vi: string; emoji: string; photoUrl?: string; illustrationUrl?: string }, id: string): Choice {
  return { id, emoji: v.emoji, labelVi: v.vi, photoUrl: v.photoUrl, illustrationUrl: v.illustrationUrl };
}

const game = getJuniorGame("find-same");

function buildRounds(level: number): ChoiceRound[] {
  const pool = shuffle(getUniqueJuniorPool(JUNIOR_LEVEL1_TOPIC_IDS));
  const choiceCount = CHOICE_COUNTS[Math.min(3, Math.max(1, level)) - 1];
  const out: ChoiceRound[] = [];

  for (let r = 0; r < ROUNDS; r++) {
    const target = pool[(r * 2 + level) % pool.length];
    const distractors = shuffle(pool.filter((p) => p.en !== target.en && p.emoji !== target.emoji)).slice(0, choiceCount - 1);
    const targetChoice = toChoice(target, `match-${r}`);
    const choices: Choice[] = shuffle([
      targetChoice,
      ...distractors.map((d, i) => toChoice(d, `d${r}-${i}`)),
    ]);

    out.push({
      key: `same-${level}-${r}`,
      promptText: "Tìm món giống hệt hình mẫu.",
      correctSpeak: `Đúng rồi! Cũng là ${target.vi}.`,
      promptNode: (
        <div className="glass-card rounded-3xl p-3 border-2 border-sky-200 bg-sky-50/70">
          <JuniorItemArt
            emoji={target.emoji}
            photoUrl={target.photoUrl}
            illustrationUrl={target.illustrationUrl}
            alt={target.vi}
            sizeClass="w-24 h-24 sm:w-32 sm:h-32"
          />
          <p className="text-xs font-bold text-text-light mt-1 text-center">{target.vi}</p>
        </div>
      ),
      choices,
      correctId: targetChoice.id,
    });
  }
  return out;
}

function FindSamePlay(props: JuniorPlayProps) {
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
      completeMessage="Bé tìm được món giống nhau và nhận thêm sao!"
    />
  );
}

export default function FindSamePage() {
  return (
    <JuniorGameSession game={game}>
      {(props) => <FindSamePlay {...props} />}
    </JuniorGameSession>
  );
}
