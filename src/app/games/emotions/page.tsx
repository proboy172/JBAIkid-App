"use client";

import { useMemo } from "react";
import { CalmChoiceGame, type ChoiceRound, type Choice } from "@/components/junior/CalmChoiceGame";
import { getJuniorTopicItems } from "@/data/juniorGames";
import { useAppStore } from "@/stores/appStore";

const ROUNDS = 5;
// Cảm xúc an toàn, phù hợp trẻ 3-5 (không buộc cảm xúc mạnh; cùng phụ huynh nói chuyện).
const SAFE_EMOTIONS = ["Happy", "Sad", "Angry", "Surprised", "Sleepy", "Tired", "Hungry", "Thirsty", "Scared"];
function shuffle<T>(arr: T[]): T[] { return [...arr].sort(() => Math.random() - 0.5); }

export default function EmotionsPage() {
  const addStars = useAppStore((s) => s.addStars);

  const rounds = useMemo<ChoiceRound[]>(() => {
    const all = getJuniorTopicItems("emotions");
    const pool = all.filter((v) => SAFE_EMOTIONS.includes(v.en));
    const order = shuffle(pool);
    const out: ChoiceRound[] = [];
    for (let r = 0; r < Math.min(ROUNDS, order.length); r++) {
      const target = order[r];
      const distractors = shuffle(pool.filter((p) => p.en !== target.en)).slice(0, 3);
      const choices: Choice[] = shuffle([
        { id: `t${r}`, emoji: target.emoji, labelVi: target.vi, photoUrl: target.photoUrl, illustrationUrl: target.illustrationUrl },
        ...distractors.map((d, i) => ({ id: `d${r}-${i}`, emoji: d.emoji, labelVi: d.vi, photoUrl: d.photoUrl, illustrationUrl: d.illustrationUrl })),
      ]);
      const scenario = target.exampleSentenceVi || target.association || `Tìm ${target.vi}.`;
      out.push({
        key: `emotion-${r}`,
        promptText: scenario,
        correctSpeak: `Đúng rồi! ${target.vi}.`,
        promptNode: <div className="glass-card rounded-2xl px-4 py-2 text-sm font-bold text-text-light max-w-md text-center">{scenario}</div>,
        choices,
        correctId: `t${r}`,
      });
    }
    return out;
  }, []);

  return <CalmChoiceGame title="Nhận Biết Tình Cảm" emoji="😊" rounds={rounds} choiceColumns={4} choiceSizeClass="w-16 h-16 sm:w-20 sm:h-20" addStars={addStars} completeMessage="Con hiểu cảm xúc tốt lắm!" />;
}
