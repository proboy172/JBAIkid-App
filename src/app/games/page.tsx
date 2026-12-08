"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import BackButton from "@/components/layout/BackButton";
import BottomNav from "@/components/layout/BottomNav";
import {
  JUNIOR_GAMES,
  JUNIOR_GAME_SUGGESTIONS,
  JUNIOR_LEVEL_OPTIONS,
  JUNIOR_SKILLS,
  type JuniorGame,
} from "@/data/juniorGames";
import { JUNIOR_LEARNING_SOURCES, REVIEWED_OPEN_SOURCE_REPOS } from "@/data/juniorSources";
import { useAppStore, type GameProgress } from "@/stores/appStore";
import { playSFX } from "@/utils/soundEffects";

const TOTAL_LEVELS = JUNIOR_LEVEL_OPTIONS.length;

interface GameSummary {
  stars: number;
  done: number;
  last: string;
  lastLevel: number;
}

function summarize(gameId: string, progress: Record<string, GameProgress>): GameSummary {
  let stars = 0;
  let done = 0;
  let last = "";
  let lastLevel = 1;
  for (const opt of JUNIOR_LEVEL_OPTIONS) {
    const p = progress[`${gameId}:${opt.level}`];
    if (!p) continue;
    stars += p.starsEarned;
    if (p.completed > 0) done += 1;
    if (p.lastPlayed > last) {
      last = p.lastPlayed;
      lastLevel = opt.level;
    }
  }
  return { stars, done, last, lastLevel };
}

function GameCard({ game, index, summary }: { game: JuniorGame; index: number; summary?: GameSummary }) {
  const s = summary;
  return (
    <Link key={game.id} href={game.href} className="w-full" onClick={() => playSFX("tap")}>
      <motion.div
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: index * 0.05 }}
        whileTap={{ scale: 0.98 }}
        whileHover={{ translateY: -2 }}
        className="glass-card px-3.5 sm:px-4 py-3 flex items-center gap-3 sm:gap-3.5 border-2 border-transparent hover:border-current transition-all cursor-pointer group min-h-[96px]"
        style={{ color: game.color }}
      >
        <div
          className={`w-14 h-14 rounded-2xl flex items-center justify-center text-3xl shadow-sm shrink-0 ${game.bg} group-hover:scale-105 transition-transform`}
          aria-hidden
        >
          {game.emoji}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5">
            <h3 className="text-base sm:text-lg font-bold truncate leading-tight" style={{ fontFamily: "var(--font-heading)" }}>
              {game.title}
            </h3>
            {game.isNew ? (
              <span className="text-[10px] bg-rose-100 text-rose-700 font-black px-1.5 py-0.2 rounded-md shrink-0">MỚI</span>
            ) : null}
          </div>
          <p className="text-xs text-text-light font-medium mt-0.5 line-clamp-2">{game.desc}</p>
          <div className="flex items-center gap-2 mt-1 text-[11px] font-bold text-text-light">
            {s && s.stars > 0 ? (
              <>
                <span className="text-amber-600">⭐ {s.stars}</span>
                <span className="text-emerald-600">🏅 {s.done}/{TOTAL_LEVELS} mức</span>
              </>
            ) : (
              <span className="text-text-light">Chưa chơi · ⏱ {game.minutes}</span>
            )}
          </div>
        </div>
        <div
          className="w-7 h-7 rounded-full bg-gray-100/80 flex items-center justify-center text-gray-400 group-hover:text-current group-hover:translate-x-0.5 transition-all shrink-0"
          aria-hidden
        >
          <span className="text-sm font-black">›</span>
        </div>
      </motion.div>
    </Link>
  );
}

export default function JuniorPlayPage() {
  const totalStars = useAppStore((s) => s.totalStars);
  const gameProgress = useAppStore((s) => s.gameProgress);
  const [isMounted, setIsMounted] = useState(false);
  useEffect(() => setIsMounted(true), []);

  const stats = useMemo(() => {
    const map: Record<string, ReturnType<typeof summarize>> = {};
    let lastGame: JuniorGame | null = null;
    let lastAt = "";
    let lastLevel = 1;
    let totalGameStars = 0;
    let totalDone = 0;
    for (const g of JUNIOR_GAMES) {
      const s = summarize(g.id, isMounted ? gameProgress : {});
      map[g.id] = s;
      totalGameStars += s.stars;
      totalDone += s.done;
      if (s.last > lastAt) {
        lastAt = s.last;
        lastGame = g;
        lastLevel = s.lastLevel;
      }
    }
    return { map, lastGame, lastLevel, totalGameStars, totalDone };
  }, [gameProgress, isMounted]);

  const lastOption = JUNIOR_LEVEL_OPTIONS.find((l) => l.level === stats.lastLevel);

  return (
    <div className="min-h-dvh flex flex-col">
      {/* Header */}
      <div className="pt-3 sm:pt-5 pb-2 px-5 relative z-10 flex items-center justify-between max-w-2xl mx-auto w-full">
        <BackButton label="Home" href="/" />
        <div className="glass-card px-3 py-1 text-sm font-bold flex items-center gap-1">
          <span>⭐</span>
          <span style={{ color: "var(--color-primary)", fontFamily: "var(--font-heading)" }}>{isMounted ? totalStars : 0}</span>
        </div>
      </div>

      {/* Title */}
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="text-center px-5 relative z-10 mb-3">
        <span className="text-4xl sm:text-5xl block mb-1" aria-hidden>🎠</span>
        <h1 className="text-2xl sm:text-3xl font-extrabold" style={{ fontFamily: "var(--font-heading)", color: "var(--color-text)" }}>
          Khu Vui Chơi
        </h1>
        <p className="text-xs sm:text-sm text-text-light mt-0.5">11 trò chơi nhẹ nhàng cho bé 3-5 tuổi · 3 mức Dễ – Vừa – Thử thách</p>
        <div className="mt-2 inline-flex flex-wrap items-center justify-center gap-1.5 text-[11px] font-bold">
          <span className="px-2 py-0.5 rounded-full bg-pink-100 text-pink-700">👶 3-5 tuổi</span>
          <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700">🔊 Có giọng đọc tiếng Việt</span>
          <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800">⭐ Thưởng cố định</span>
          <span className="px-2 py-0.5 rounded-full bg-sky-100 text-sky-700">🛡️ An toàn · không quảng cáo</span>
        </div>
      </motion.div>

      <div className="flex-1 px-4 sm:px-6 pb-32 sm:pb-36 lg:pb-40 scroll-area relative z-10 w-full flex flex-col justify-start max-w-2xl mx-auto">
        {/* Chơi tiếp + tổng quan */}
        {isMounted && stats.lastGame ? (
          <Link href={stats.lastGame.href} className="block mb-4" onClick={() => playSFX("tap")}>
            <div
              className="rounded-3xl p-4 text-white shadow-lg flex items-center gap-3 active:scale-[0.99] transition-transform"
              style={{ background: "linear-gradient(135deg, #FF6B9D 0%, #C084FC 100%)" }}
            >
              <span className="text-3xl" aria-hidden>{stats.lastGame.emoji}</span>
              <div className="flex-1 min-w-0">
                <p className="text-[11px] font-bold uppercase tracking-wide opacity-90">▶ Chơi tiếp</p>
                <p className="text-base sm:text-lg font-extrabold truncate" style={{ fontFamily: "var(--font-heading)" }}>
                  {stats.lastGame.title}
                </p>
              </div>
              <span className="text-[11px] font-bold bg-white/25 px-2 py-1 rounded-full shrink-0">
                {lastOption ? `Mức ${lastOption.label}` : ""}
              </span>
            </div>
          </Link>
        ) : null}

        {isMounted && stats.totalGameStars > 0 ? (
          <div className="grid grid-cols-3 gap-2 mb-4">
            <div className="glass-card rounded-2xl px-2 py-2.5 text-center">
              <p className="text-xl font-extrabold text-amber-500" style={{ fontFamily: "var(--font-heading)" }}>{stats.totalGameStars}</p>
              <p className="text-[11px] font-bold text-text-light">⭐ Sao trong trò chơi</p>
            </div>
            <div className="glass-card rounded-2xl px-2 py-2.5 text-center">
              <p className="text-xl font-extrabold text-emerald-500" style={{ fontFamily: "var(--font-heading)" }}>{stats.totalDone}/{JUNIOR_GAMES.length * TOTAL_LEVELS}</p>
              <p className="text-[11px] font-bold text-text-light">🏅 Mức đã xong</p>
            </div>
            <div className="glass-card rounded-2xl px-2 py-2.5 text-center">
              <p className="text-xl font-extrabold text-pink-500" style={{ fontFamily: "var(--font-heading)" }}>{JUNIOR_GAMES.length}</p>
              <p className="text-[11px] font-bold text-text-light">🎮 Trò chơi</p>
            </div>
          </div>
        ) : null}

        {/* Nhóm kỹ năng */}
        {JUNIOR_SKILLS.map((skill) => {
          const games = JUNIOR_GAMES.filter((g) => g.skill === skill.id);
          return (
            <section key={skill.id} className="mb-5">
              <div className="flex items-center gap-2 mb-2">
                <span className={`w-9 h-9 rounded-xl flex items-center justify-center text-lg ${skill.bg}`} aria-hidden>
                  {skill.emoji}
                </span>
                <div className="min-w-0">
                  <h2 className="text-base sm:text-lg font-extrabold leading-tight" style={{ fontFamily: "var(--font-heading)", color: skill.color }}>
                    {skill.label}
                  </h2>
                  <p className="text-[11px] text-text-light leading-tight">{skill.desc}</p>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-3.5">
                {games.map((g, i) => (
                  <GameCard key={g.id} game={g} index={i} summary={isMounted ? stats.map[g.id] : undefined} />
                ))}
              </div>
            </section>
          );
        })}

        {/* Sang Góc tiếng Anh */}
        <Link href="/play" className="block mt-1" onClick={() => playSFX("tap")}>
          <div className="glass-card rounded-2xl p-4 flex items-center gap-3 border-2 border-indigo-200 hover:border-indigo-400 transition-colors">
            <span className="text-3xl" aria-hidden>🇬🇧</span>
            <div className="flex-1 min-w-0">
              <p className="text-base font-extrabold text-indigo-700" style={{ fontFamily: "var(--font-heading)" }}>Góc tiếng Anh</p>
              <p className="text-xs text-text-light font-medium">Bé đã học từ rồi? Chơi quiz, lật thẻ, nối hình với các từ tiếng Anh.</p>
            </div>
            <span className="text-indigo-400 font-black">›</span>
          </div>
        </Link>

        {/* Dành cho phụ huynh & giáo viên */}
        <details className="mt-5 glass-card rounded-2xl border border-amber-200 overflow-hidden">
          <summary className="cursor-pointer select-none px-4 py-3 text-sm font-extrabold flex items-center gap-2" style={{ fontFamily: "var(--font-heading)" }}>
            <span aria-hidden>👨‍👩‍👧</span> Dành cho phụ huynh &amp; giáo viên
            <span className="ml-auto text-[11px] font-bold text-text-light">Bấm để mở</span>
          </summary>
          <div className="px-4 pb-4 space-y-5">
            <ul className="text-xs text-text-light space-y-1 list-disc pl-4">
              <li>Chơi cùng con, hỏi nhẹ: &quot;Con tìm được cái gì giống nhau?&quot;, &quot;Tại sao con chọn nhóm này?&quot; (cùng chơi hỗ trợ học - Hirsh-Pasek).</li>
              <li>Không hẹn giờ, không phạt sai; khen cố gắng &amp; cách con nghĩ.</li>
              <li>Trò ngắn 2-3 phút; tổng màn hình trẻ 2-5 tuổi ≤1 giờ/ngày &amp; chọn nội dung chất lượng (AAP 2016); nghỉ giữa các hoạt động.</li>
              <li>Không quảng cáo, không thu thập dữ liệu trẻ; không &apos;streak&apos;/timer/thưởng ngẫu nhiên.</li>
              <li>Nếu con mệt, dừng; màn hình không thay thế vận động, nói chuyện &amp; chơi thật.</li>
            </ul>

            <div>
              <h3 className="text-sm font-extrabold mb-1" style={{ fontFamily: "var(--font-heading)" }}>💡 Gợi ý thêm trò chơi phù hợp trẻ 3-5</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {JUNIOR_GAME_SUGGESTIONS.map((s) => (
                  <div key={s.title} className="bg-white/70 rounded-2xl p-3">
                    <div className="flex items-start gap-2.5">
                      <span className="text-2xl shrink-0" aria-hidden>{s.emoji}</span>
                      <div className="min-w-0 flex-1">
                        <h4 className="font-bold text-sm leading-tight" style={{ fontFamily: "var(--font-heading)" }}>{s.title}</h4>
                        <p className="text-xs text-text-light mt-0.5">{s.why}</p>
                        {s.note && <p className="text-[11px] text-text-light mt-1 italic">🛠 {s.note}</p>}
                        {s.existingHref && (
                          <Link href={s.existingHref} onClick={() => playSFX("tap")} className="inline-block mt-1.5 text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md">
                            Mở trò có sẵn →
                          </Link>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <h3 className="text-sm font-extrabold mb-1" style={{ fontFamily: "var(--font-heading)" }}>📚 Nguồn học tập uy tín</h3>
              <div className="space-y-2">
                {JUNIOR_LEARNING_SOURCES.map((src) => (
                  <div key={src.id} className="bg-white/70 rounded-2xl p-3">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h4 className="font-bold text-sm leading-tight" style={{ fontFamily: "var(--font-heading)" }}>{src.title}</h4>
                      <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-gray-100 text-gray-600">{src.kind}</span>
                    </div>
                    <p className="text-[11px] font-bold text-text-light mt-0.5">{src.org}</p>
                    <p className="text-xs text-text-light mt-1">{src.note}</p>
                    {src.url && (
                      <a href={src.url} target="_blank" rel="noopener noreferrer" className="inline-block mt-1.5 text-[11px] font-bold text-sky-700 break-all">
                        Xem nguồn ↗
                      </a>
                    )}
                  </div>
                ))}
              </div>
            </div>

            <div>
              <h3 className="text-sm font-extrabold mb-1" style={{ fontFamily: "var(--font-heading)" }}>🧰 Repo mở đã rà soát / học hỏi</h3>
              <div className="space-y-2">
                {REVIEWED_OPEN_SOURCE_REPOS.map((r) => (
                  <div key={r.name} className="bg-white/70 rounded-2xl p-3">
                    <div className="flex items-center gap-2 flex-wrap">
                      <a href={r.url} target="_blank" rel="noopener noreferrer" className="font-bold text-sm text-sky-700">{r.name}</a>
                      {r.license && <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-gray-100 text-gray-600">{r.license}</span>}
                    </div>
                    <p className="text-xs text-text-light mt-1">{r.what}</p>
                    <p className="text-[11px] text-emerald-700 mt-1">✓ Áp dụng: {r.applied}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </details>

        <p className="text-[11px] text-text-light mt-4 text-center">
          Nguồn nội dung: Chương trình Giáo dục mầm non 2019 (Bộ GD&amp;ĐT Việt Nam); từ vựng có sẵn trong app. Thiết kế tham khảo repo mở MIT Pasujki &amp; khuyến nghị NAEYC/AAP/WCAG.
        </p>
      </div>

      <BottomNav />
    </div>
  );
}
