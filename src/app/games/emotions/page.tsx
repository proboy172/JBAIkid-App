"use client";

import { useMemo } from "react";
import { CalmChoiceGame, type Choice, type ChoiceRound } from "@/components/junior/CalmChoiceGame";
import { JuniorGameSession, getJuniorGame, type JuniorPlayProps } from "@/components/junior/JuniorGameSession";
import { getJuniorTopicItems } from "@/data/juniorGames";

const SAFE_EMOTIONS = ["Happy", "Sad", "Angry", "Surprised", "Sleepy", "Tired", "Hungry", "Thirsty", "Scared"];
const ROUNDS = 5;
const CHOICE_COUNTS = [4, 6, 6];

function shuffle<T>(arr: T[]): T[] {
  return [...arr].sort(() => Math.random() - 0.5);
}

function lowerFirst(s: string) {
  return s.charAt(0).toLowerCase() + s.slice(1);
}

const game = getJuniorGame("emotions");

function buildRounds(level: number): ChoiceRound[] {
  const items = getJuniorTopicItems("emotions").filter((i) => SAFE_EMOTIONS.includes(i.en));
  const choiceCount = CHOICE_COUNTS[Math.min(3, Math.max(1, level)) - 1];
  const out: ChoiceRound[] = [];

  for (let r = 0; r < ROUNDS; r++) {
    const target = items[(r * 2 + level) % items.length];
    const distractors = shuffle(items.filter((i) => i.en !== target.en)).slice(0, choiceCount - 1);
    const targetChoice: Choice = {
      id: `emo-${r}`,
      emoji: target.emoji,
      labelVi: target.vi,
      photoUrl: target.photoUrl,
      illustrationUrl: target.illustrationUrl,
    };
    const choices: Choice[] = shuffle([
      targetChoice,
      ...distractors.map((d, i) => ({
        id: `d${r}-${i}`,
        emoji: d.emoji,
        labelVi: d.vi,
        photoUrl: d.photoUrl,
        illustrationUrl: d.illustrationUrl,
      })),
    ]);

    const scenario = target.exampleSentenceVi || target.association || `Bé đang ${lowerFirst(target.vi)}.`;
    const simple = level === 1;

    out.push({
      key: `emo-${level}-${r}`,
      promptText: simple ? `Tìm khuôn mặt đang ${lowerFirst(target.vi)} nhé.` : `${scenario} Bé đang cảm thấy thế nào?`,
      correctSpeak: `Đúng rồi! Khuôn mặt này đang ${lowerFirst(target.vi)}.`,
      hideLabels: level >= 3,
      promptNode: (
        <div className="glass-card rounded-3xl px-5 py-4 border-2 border-fuchsia-200 bg-fuchsia-50/70 text-center">
          {simple ? (
            <>
              <span className="text-6xl sm:text-7xl leading-none block" aria-hidden>
                {target.emoji}
              </span>
              <p className="text-lg font-extrabold text-text mt-1" style={{ fontFamily: "var(--font-heading)" }}>
                Đang {lowerFirst(target.vi)}
              </p>
            </>
          ) : (
            <>
              <p className="text-sm sm:text-base font-bold text-text leading-relaxed">{scenario}</p>
              <p className="text-xs font-semibold text-text-light mt-2">🔊 Nghe câu chuyện rồi tìm khuôn mặt phù hợp nhé</p>
            </>
          )}
        </div>
      ),
      choices,
      correctId: targetChoice.id,
    });
  }
  return out;
}

function EmotionsPlay(props: JuniorPlayProps) {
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
      choiceSizeClass={level >= 2 ? "w-16 h-16 sm:w-20 sm:h-20" : "w-20 h-20 sm:w-24 sm:h-24"}
      onFinish={props.onFinish}
      onReplay={props.onReplay}
      onNextLevel={props.onNextLevel}
      onChangeLevel={props.onChangeLevel}
      hasNextLevel={props.hasNextLevel}
      completeMessage="Bé nhận biết được nhiều tình cảm ghê! Hỏi bé: 'Bây giờ bé cảm thấy thế nào?'"
      completeTitle="Bé hiểu lòng mình hơn rồi! 💗"
    />
  );
}

export default function EmotionsPage() {
  return (
    <JuniorGameSession game={game}>
      {(props) => <EmotionsPlay {...props} />}
    </JuniorGameSession>
  );
}
