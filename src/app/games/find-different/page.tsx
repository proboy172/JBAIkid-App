"use client";

import { useMemo } from "react";
import { CalmChoiceGame, type Choice, type ChoiceRound } from "@/components/junior/CalmChoiceGame";
import { JuniorGameSession, getJuniorGame, type JuniorPlayProps } from "@/components/junior/JuniorGameSession";
import { getUniqueJuniorPool, JUNIOR_LEVEL1_TOPIC_IDS } from "@/data/juniorGames";

const ROUNDS = 5;
const CHOICE_COUNTS = [4, 6, 8];

function shuffle<T>(arr: T[]): T[] {
  return [...arr].sort(() => Math.random() - 0.5);
}

type PoolItem = { en: string; vi: string; emoji: string; photoUrl?: string; illustrationUrl?: string };

function toChoice(v: PoolItem, id: string): Choice {
  return { id, emoji: v.emoji, labelVi: v.vi, photoUrl: v.photoUrl, illustrationUrl: v.illustrationUrl };
}

const game = getJuniorGame("find-different");

function buildRounds(level: number): ChoiceRound[] {
  const pool = shuffle(getUniqueJuniorPool(JUNIOR_LEVEL1_TOPIC_IDS));
  const choiceCount = CHOICE_COUNTS[Math.min(3, Math.max(1, level)) - 1];
  const out: ChoiceRound[] = [];

  for (let r = 0; r < ROUNDS; r++) {
    const odd = pool[(r * 2 + level) % pool.length];
    const others = pool.filter((p) => p.en !== odd.en && p.emoji !== odd.emoji);
    const filler = others[(r * 3 + level) % others.length];

    const choices: Choice[] = shuffle([
      toChoice(odd, `odd-${r}`),
      ...Array.from({ length: choiceCount - 1 }, (_, i) => toChoice(filler, `same-${r}-${i}`)),
    ]);

    out.push({
      key: `diff-${level}-${r}`,
      promptText: "Các hình này giống nhau, chỉ có một hình là khác. Tìm hình khác biệt nhé.",
      correctSpeak: `Đúng rồi! ${odd.vi} khác với ${filler.vi}.`,
      hideLabels: true,
      promptNode: (
        <div className="glass-card rounded-3xl px-5 py-4 border-2 border-purple-200 bg-purple-50/70 text-center">
          <p className="text-sm font-bold text-text">👀 Có 1 hình khác biệt</p>
          <p className="text-xs font-semibold text-text-light mt-1">Các hình còn lại đều giống hệt nhau</p>
        </div>
      ),
      choices,
      correctId: `odd-${r}`,
    });
  }
  return out;
}

function FindDifferentPlay(props: JuniorPlayProps) {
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
      completeMessage="Bé có đôi mắt tinh ghê, tìm ra hết các hình khác biệt!"
    />
  );
}

export default function FindDifferentPage() {
  return (
    <JuniorGameSession game={game}>
      {(props) => <FindDifferentPlay {...props} />}
    </JuniorGameSession>
  );
}
