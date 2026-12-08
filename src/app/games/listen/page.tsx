"use client";

import { useEffect, useMemo } from "react";
import { CalmChoiceGame, type Choice, type ChoiceRound } from "@/components/junior/CalmChoiceGame";
import { JuniorGameSession, getJuniorGame, type JuniorPlayProps } from "@/components/junior/JuniorGameSession";
import { getJuniorTopicItems } from "@/data/juniorGames";
import type { VocabItem } from "@/data/vocabulary";
import { playRealLifeSound } from "@/utils/soundEffects";

const ROUNDS = 5;
const CHOICE_COUNTS = [3, 4, 6];

function shuffle<T>(arr: T[]): T[] {
  return [...arr].sort(() => Math.random() - 0.5);
}

/** Chỉ lấy con vật có sẵn tiếng kêu thật (file mp3) và bỏ con gà (âm gà trống dễ gây nhầm). */
function getListenPool(): VocabItem[] {
  return getJuniorTopicItems("animals-basic").filter((a) => Boolean(a.realSoundType) && a.realSound && a.en !== "Chicken");
}

let currentAudio: HTMLAudioElement | null = null;

function playAnimal(target: VocabItem) {
  // Dừng tiếng kêu cũ để không bị chồng âm khi bé chạm nghe lại nhiều lần.
  try {
    currentAudio?.pause();
  } catch {
    // ignore
  }

  if (target.realSound) {
    try {
      const audio = new Audio(target.realSound);
      audio.volume = 0.85;
      currentAudio = audio;
      audio.play().catch(() => {
        // Trình duyệt chặn tự phát hoặc thiếu file → dùng âm tổng hợp sẵn có.
        playRealLifeSound(target.realSoundType);
      });
      return;
    } catch {
      // fallthrough
    }
  }

  playRealLifeSound(target.realSoundType);
}

/**
 * Nút to "Nghe tiếng kêu" – tự phát một lần sau khi giọng đọc nhắc xong câu,
 * chạm để nghe lại. (Chờ giọng đọc xong để tiếng kêu không bị nói đè lên.)
 */
function ListenPrompt({ target }: { target: VocabItem }) {
  useEffect(() => {
    let cancelled = false;
    let timer = 0;

    const tryPlay = (attempt: number) => {
      if (cancelled) return;
      const synth = window.speechSynthesis;
      const voiceBusy = attempt < 2 || Boolean(synth && synth.speaking);
      if (voiceBusy && attempt < 24) {
        timer = window.setTimeout(() => tryPlay(attempt + 1), 250);
        return;
      }
      playAnimal(target);
    };

    timer = window.setTimeout(() => tryPlay(0), 700);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      // Sang vòng khác / rời trang thì dừng tiếng kêu cũ.
      try {
        currentAudio?.pause();
        currentAudio = null;
      } catch {
        // ignore
      }
    };
  }, [target]);

  return (
    <button
      type="button"
      onClick={() => playAnimal(target)}
      className="glass-card rounded-3xl px-8 py-5 border-2 border-amber-300 bg-amber-50/80 active:scale-95 transition-transform min-h-[72px] flex flex-col items-center justify-center"
      aria-label="Nghe lại tiếng kêu"
    >
      <span className="text-4xl sm:text-5xl leading-none">🔊</span>
      <span className="text-sm sm:text-base font-extrabold text-text mt-1" style={{ fontFamily: "var(--font-heading)" }}>
        Nghe tiếng kêu
      </span>
      <span className="text-xs font-semibold text-text-light">Chạm để nghe lại</span>
    </button>
  );
}

const game = getJuniorGame("listen");

function buildRounds(level: number): ChoiceRound[] {
  const pool = shuffle(getListenPool());
  const choiceCount = CHOICE_COUNTS[Math.min(3, Math.max(1, level)) - 1];
  const out: ChoiceRound[] = [];

  for (let r = 0; r < ROUNDS; r++) {
    const target = pool[(r * 2 + level) % pool.length];
    const distractors = shuffle(pool.filter((p) => p.en !== target.en && p.emoji !== target.emoji)).slice(0, choiceCount - 1);
    const choices: Choice[] = shuffle([
      { id: `sound-${r}`, emoji: target.emoji, labelVi: target.vi },
      ...distractors.map((d, i) => ({ id: `d${r}-${i}`, emoji: d.emoji, labelVi: d.vi })),
    ]);

    out.push({
      key: `listen-${level}-${r}`,
      promptText: "Lắng nghe tiếng kêu, rồi tìm con vật nào kêu như vậy nhé.",
      correctSpeak: target.soundLabel
        ? `Đúng rồi! ${target.vi} kêu ${target.soundLabel}.`
        : `Đúng rồi! Đó là tiếng ${target.vi} kêu.`,
      hideLabels: true,
      promptNode: <ListenPrompt target={target} />,
      choices,
      correctId: `sound-${r}`,
    });
  }
  return out;
}

function ListenPlay(props: JuniorPlayProps) {
  const { level } = props;
  const rounds = useMemo(() => buildRounds(level), [level]);
  const count = CHOICE_COUNTS[level - 1] ?? 3;

  return (
    <CalmChoiceGame
      title={game.title}
      emoji={game.emoji}
      rounds={rounds}
      level={level}
      choiceColumns={count === 6 ? 3 : count === 3 ? 3 : 4}
      choiceSizeClass={level >= 2 ? "w-16 h-16 sm:w-20 sm:h-20" : "w-20 h-20 sm:w-24 sm:h-24"}
      onFinish={props.onFinish}
      onReplay={props.onReplay}
      onNextLevel={props.onNextLevel}
      onChangeLevel={props.onChangeLevel}
      hasNextLevel={props.hasNextLevel}
      completeMessage="Bé đoán đúng hết các tiếng kêu, tai nghe nhạy ghê!"
    />
  );
}

export default function ListenPage() {
  return (
    <JuniorGameSession game={game}>
      {(props) => <ListenPlay {...props} />}
    </JuniorGameSession>
  );
}
