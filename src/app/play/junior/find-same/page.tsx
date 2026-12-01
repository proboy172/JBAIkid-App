"use client";

import { useMemo } from "react";
import { CalmChoiceGame, type ChoiceRound, type Choice } from "@/components/junior/CalmChoiceGame";
import { JuniorItemArt } from "@/components/junior/JuniorGameShell";
import { getJuniorPool, JUNIOR_LEVEL1_TOPIC_IDS } from "@/data/juniorGames";
import { useAppStore } from "@/stores/appStore";

const ROUNDS = 5;

function shuffle<T>(arr: T[]): T[] {
  return [...arr].sort(() => Math.random() - 0.5);
}

function toChoice(v: { en: string; vi: string; emoji: string; photoUrl?: string; illustrationUrl?: string }, id: string): Choice {
  return { id, emoji: v.emoji, labelVi: v.vi, photoUrl: v.photoUrl, illustrationUrl: v.illustrationUrl };
}

export default function FindSamePage() {
  const addStars = useAppStore((s) => s.addStars);

  const rounds = useMemo<ChoiceRound[]>(() => {
    const pool = getJuniorPool(JUNIOR_LEVEL1_TOPIC_IDS);
    const order = shuffle(pool);
    const out: ChoiceRound[] = [];

    for (let r = 0; r < ROUNDS; r++) {
      const target = order[r % order.length];
      // Cùng "món" nhưng là một thực thể khác (id khác) để kiểm tra nhận biết sự giống nhau.
      const distractorSource = shuffle(pool.filter((p) => p.en !== target.en));
      const distractors = distractorSource.slice(0, 3);
      const targetChoice = toChoice(target, `target-${r}`);
      const choices: Choice[] = shuffle([
        // Một ô là chính hình mẫu (giống hệt), ba ô khác.
        { ...targetChoice, id: `match-${r}` },
        ...distractors.map((d, i) => toChoice(d, `d${r}-${i}`)),
      ]);

      out.push({
        key: `same-${r}`,
        promptText: `Tìm món giống nhau với hình này.`,
        correctSpeak: `Đúng rồi! Cũng là ${target.vi}.`,
        promptNode: (
          <div className="glass-card rounded-3xl p-3 border-2 border-sky-200 bg-sky-50/70">
            <JuniorItemArt emoji={target.emoji} photoUrl={target.photoUrl} illustrationUrl={target.illustrationUrl} alt={target.vi} sizeClass="w-24 h-24 sm:w-32 sm:h-32" />
            <p className="text-xs font-bold text-text-light mt-1 text-center">{target.vi}</p>
          </div>
        ),
        choices,
        correctId: `match-${r}`,
      });
    }
    return out;
  }, []);

  return (
    <CalmChoiceGame
      title="Tìm Món Giống Nhau"
      emoji="🔍"
      rounds={rounds}
      choiceColumns={4}
      choiceSizeClass="w-16 h-16 sm:w-20 sm:h-20"
      addStars={addStars}
      completeMessage="Bé tìm được món giống nhau!"
    />
  );
}
