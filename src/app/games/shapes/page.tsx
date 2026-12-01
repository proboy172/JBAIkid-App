"use client";

import { useMemo } from "react";
import { CalmChoiceGame, type ChoiceRound, type Choice } from "@/components/junior/CalmChoiceGame";
import { getJuniorTopicItems } from "@/data/juniorGames";
import { useAppStore } from "@/stores/appStore";

const ROUNDS = 5;

function shuffle<T>(arr: T[]): T[] { return [...arr].sort(() => Math.random() - 0.5); }

export default function ShapesPage() {
  const addStars = useAppStore((s) => s.addStars);

  const rounds = useMemo<ChoiceRound[]>(() => {
    const pool = getJuniorTopicItems("shapes");
    const order = shuffle(pool);
    const out: ChoiceRound[] = [];

    for (let r = 0; r < ROUNDS; r++) {
      const target = order[r % order.length];
      const distractors = shuffle(pool.filter((p) => p.en !== target.en)).slice(0, 3);
      const targetChoice: Choice = { id: `t${r}`, emoji: target.emoji, labelVi: target.vi, photoUrl: target.photoUrl, illustrationUrl: target.illustrationUrl };
      const choices: Choice[] = shuffle([
        targetChoice,
        ...distractors.map((d, i) => ({ id: `d${r}-${i}`, emoji: d.emoji, labelVi: d.vi, photoUrl: d.photoUrl, illustrationUrl: d.illustrationUrl })),
      ]);

      out.push({
        key: `shape-${r}`,
        promptText: `Tìm ${target.vi}.`,
        correctSpeak: `Đúng rồi! Đây là ${target.vi}.`,
        hideLabels: true,
        promptNode: (
          <div className="glass-card rounded-2xl px-4 py-2 text-sm font-bold text-text-light">
            Tìm <span className="text-rose-500">{target.vi}</span>
          </div>
        ),
        choices,
        correctId: `t${r}`,
      });
    }
    return out;
  }, []);

  return (
    <CalmChoiceGame
      title="Nhận Biết Hình Khối"
      emoji="🔷"
      rounds={rounds}
      choiceColumns={4}
      choiceSizeClass="w-16 h-16 sm:w-20 sm:h-20"
      addStars={addStars}
      completeMessage="Nhận biết hình khối tuyệt vời!"
    />
  );
}
