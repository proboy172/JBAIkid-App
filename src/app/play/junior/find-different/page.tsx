"use client";

import { useMemo } from "react";
import { CalmChoiceGame, type ChoiceRound, type Choice } from "@/components/junior/CalmChoiceGame";
import { getJuniorPool, JUNIOR_LEVEL1_TOPIC_IDS } from "@/data/juniorGames";
import { useAppStore } from "@/stores/appStore";

const ROUNDS = 5;

function shuffle<T>(arr: T[]): T[] {
  return [...arr].sort(() => Math.random() - 0.5);
}

function toChoice(v: { en: string; vi: string; emoji: string; photoUrl?: string; illustrationUrl?: string }, id: string): Choice {
  return { id, emoji: v.emoji, labelVi: v.vi, photoUrl: v.photoUrl, illustrationUrl: v.illustrationUrl };
}

export default function FindDifferentPage() {
  const addStars = useAppStore((s) => s.addStars);

  const rounds = useMemo<ChoiceRound[]>(() => {
    const pool = getJuniorPool(JUNIOR_LEVEL1_TOPIC_IDS);
    const out: ChoiceRound[] = [];

    for (let r = 0; r < ROUNDS; r++) {
      // 3 món giống nhau + 1 món khác biệt.
      const same = shuffle(pool)[r % pool.length];
      const others = shuffle(pool.filter((p) => p.en !== same.en));
      const different = others[0];
      const sameChoice = toChoice(same, "");
      const diffChoice = toChoice(different, `odd-${r}`);
      const choices: Choice[] = shuffle([
        { ...sameChoice, id: `same1-${r}` },
        { ...sameChoice, id: `same2-${r}` },
        { ...sameChoice, id: `same3-${r}` },
        diffChoice,
      ]);

      out.push({
        key: `odd-${r}`,
        promptText: `Tìm món khác biệt.`,
        correctSpeak: `Đúng rồi! ${different.vi} khác biệt.`,
        hideLabels: false,
        promptNode: (
          <div className="glass-card rounded-2xl px-4 py-2 text-sm font-bold text-text-light">
            3 món giống nhau, 1 món khác. Con tìm món khác nhé!
          </div>
        ),
        choices,
        correctId: `odd-${r}`,
      });
    }
    return out;
  }, []);

  return (
    <CalmChoiceGame
      title="Tìm Món Khác Biệt"
      emoji="🧐"
      rounds={rounds}
      choiceColumns={4}
      choiceSizeClass="w-16 h-16 sm:w-20 sm:h-20"
      addStars={addStars}
      completeMessage="Mắt sáng quá! Bé tìm được món khác biệt!"
    />
  );
}
