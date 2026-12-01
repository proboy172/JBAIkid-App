"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import BackButton from "@/components/layout/BackButton";
import BottomNav from "@/components/layout/BottomNav";
import { JUNIOR_GAMES, JUNIOR_GAME_SUGGESTIONS } from "@/data/juniorGames";
import { JUNIOR_LEARNING_SOURCES, REVIEWED_OPEN_SOURCE_REPOS } from "@/data/juniorSources";
import { useAppStore } from "@/stores/appStore";
import { playSFX } from "@/utils/soundEffects";

export default function JuniorPlayPage() {
  const totalStars = useAppStore((s) => s.totalStars);
  const [isMounted, setIsMounted] = useState(false);
  useEffect(() => setIsMounted(true), []);

  return (
    <div className="min-h-dvh flex flex-col">
      {/* Header */}
      <div className="pt-3 sm:pt-5 pb-2 px-5 relative z-10 flex items-center justify-between max-w-2xl mx-auto w-full">
        <BackButton label="Game Center" href="/play" />
        <div className="glass-card px-3 py-1 text-sm font-bold flex items-center gap-1">
          <span>⭐</span>
          <span style={{ color: "var(--color-primary)", fontFamily: "var(--font-heading)" }}>{isMounted ? totalStars : 0}</span>
        </div>
      </div>

      {/* Title */}
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="text-center px-5 relative z-10 mb-2">
        <span className="text-4xl sm:text-5xl block mb-1" aria-hidden>🎠</span>
        <h1 className="text-2xl sm:text-3xl font-extrabold" style={{ fontFamily: "var(--font-heading)", color: "var(--color-text)" }}>
          Khu Vui Chơi
        </h1>
        <p className="text-xs sm:text-sm text-text-light mt-0.5">Trò chơi nhẹ nhàng cho bé 3-5 tuổi · không cần đọc · không hẹn giờ · không phạt sai</p>
        <div className="mt-2 inline-flex flex-wrap items-center justify-center gap-1.5 text-[11px] font-bold">
          <span className="px-2 py-0.5 rounded-full bg-pink-100 text-pink-700">👶 3-5 tuổi</span>
          <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700">🔊 Giọng đọc tiếng Việt</span>
          <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800">⭐ Thưởng cố định</span>
          <span className="px-2 py-0.5 rounded-full bg-sky-100 text-sky-700">🛡️ An toàn · không quảng cáo</span>
        </div>
      </motion.div>

      <div className="flex-1 px-4 sm:px-6 pb-32 sm:pb-36 lg:pb-40 scroll-area relative z-10 w-full flex flex-col justify-start max-w-2xl mx-auto">
        {/* Games */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-3.5">
          {JUNIOR_GAMES.map((game, i) => (
            <Link key={game.id} href={game.href} className="w-full" onClick={() => playSFX("tap")}>
              <motion.div
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.06 }}
                whileTap={{ scale: 0.98 }}
                whileHover={{ translateY: -2 }}
                className="glass-card px-3.5 sm:px-4 py-3 flex items-center gap-3 sm:gap-3.5 border-2 border-transparent hover:border-current transition-all cursor-pointer group min-h-[96px]"
                style={{ color: game.color }}
              >
                <div className={`w-14 h-14 rounded-2xl flex items-center justify-center text-3xl shadow-sm shrink-0 ${game.bg} group-hover:scale-105 transition-transform`} aria-hidden>
                  {game.emoji}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5">
                    <h2 className="text-base sm:text-lg font-bold truncate leading-tight" style={{ fontFamily: "var(--font-heading)" }}>{game.title}</h2>
                    <span className="text-[10px] bg-emerald-100 text-emerald-800 font-bold px-1.5 py-0.2 rounded-md shrink-0">{game.age} tuổi</span>
                  </div>
                  <p className="text-xs text-text-light font-medium mt-0.5 line-clamp-2">{game.desc}</p>
                  <p className="text-[11px] text-text-light mt-0.5">⏱ {game.minutes} · rèn: {game.learns}</p>
                </div>
                <div className="w-7 h-7 rounded-full bg-gray-100/80 flex items-center justify-center text-gray-400 group-hover:text-current group-hover:translate-x-0.5 transition-all shrink-0" aria-hidden>
                  <span className="text-sm font-black">›</span>
                </div>
              </motion.div>
            </Link>
          ))}
        </div>

        {/* Gợi ý thêm trò chơi */}
        <section className="mt-6">
          <h2 className="text-lg sm:text-xl font-extrabold mb-1" style={{ fontFamily: "var(--font-heading)" }}>💡 Gợi ý thêm trò chơi phù hợp trẻ 3-5</h2>
          <p className="text-xs text-text-light mb-3">Căn cứ chương trình mầm non & nghiên cứu thiết kế trò chơi màn hình cho trẻ. Một số đã có sẵn trong app.</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {JUNIOR_GAME_SUGGESTIONS.map((s, i) => (
              <motion.div key={s.title} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }} className="glass-card p-3 rounded-2xl">
                <div className="flex items-start gap-2.5">
                  <span className="text-2xl shrink-0" aria-hidden>{s.emoji}</span>
                  <div className="min-w-0 flex-1">
                    <h3 className="font-bold text-sm leading-tight" style={{ fontFamily: "var(--font-heading)" }}>{s.title}</h3>
                    <p className="text-xs text-text-light mt-0.5">{s.why}</p>
                    {s.note && <p className="text-[11px] text-text-light mt-1 italic">🛠 {s.note}</p>}
                    {s.existingHref && (
                      <Link href={s.existingHref} onClick={() => playSFX("tap")} className="inline-block mt-1.5 text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md">
                        Mở trò có sẵn →
                      </Link>
                    )}
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </section>

        {/* Nguồn học tập uy tín */}
        <section className="mt-6">
          <h2 className="text-lg sm:text-xl font-extrabold mb-1" style={{ fontFamily: "var(--font-heading)" }}>📚 Nguồn học tập uy tín</h2>
          <p className="text-xs text-text-light mb-3">Nội dung & nguyên tắc trò chơi học hỏi từ các nguồn này. Không bịa sự thật; nội dung phù hợp lứa tuổi.</p>
          <div className="space-y-2">
            {JUNIOR_LEARNING_SOURCES.map((src) => (
              <div key={src.id} className="glass-card p-3 rounded-2xl">
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="font-bold text-sm leading-tight" style={{ fontFamily: "var(--font-heading)" }}>{src.title}</h3>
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
        </section>

        {/* Repo mở đã rà soát */}
        <section className="mt-6">
          <h2 className="text-lg sm:text-xl font-extrabold mb-1" style={{ fontFamily: "var(--font-heading)" }}>🧰 Repo mở đã rà soát / học hỏi</h2>
          <p className="text-xs text-text-light mb-3">Không sao chép mã; vận dụng nguyên tắc & ý tưởng, tôn trọng license. Chưa có repo "kỹ năng" preschool riêng trong môi trường này; nếu có repo MIT phù hợp sẽ dùng cho tiện.</p>
          <div className="space-y-2">
            {REVIEWED_OPEN_SOURCE_REPOS.map((r) => (
              <div key={r.name} className="glass-card p-3 rounded-2xl">
                <div className="flex items-center gap-2 flex-wrap">
                  <a href={r.url} target="_blank" rel="noopener noreferrer" className="font-bold text-sm text-sky-700">{r.name}</a>
                  {r.license && <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-gray-100 text-gray-600">{r.license}</span>}
                </div>
                <p className="text-xs text-text-light mt-1">{r.what}</p>
                <p className="text-[11px] text-emerald-700 mt-1">✓ Áp dụng: {r.applied}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Ghi chú phụ huynh */}
        <section className="mt-6 glass-card p-4 rounded-2xl border border-amber-200">
          <h2 className="text-base font-extrabold mb-1" style={{ fontFamily: "var(--font-heading)" }}>👨‍👩‍👧 Gợi ý cho phụ huynh &amp; cùng chơi</h2>
          <ul className="text-xs text-text-light space-y-1 list-disc pl-4">
            <li>Chơi cùng con, hỏi nhẹ: &quot;Con tìm được cái gì giống nhau?&quot;, &quot;Tại sao con chọn nhóm này?&quot; (cùng chơi hỗ trợ học - Hirsh-Pasek).</li>
            <li>Không hẹn giờ, không phạt sai; khen cố gắng &amp; cách con nghĩ.</li>
            <li>Trò ngắn 2-3 phút; tổng màn hình trẻ 2-5 tuổi ≤1 giờ/ngày &amp; chọn nội dung chất lượng (AAP 2016); nghỉ giữa các hoạt động.</li>
            <li>Không quảng cáo, không thu thập dữ liệu trẻ; không 'streak'/timer/thưởng ngẫu nhiên.</li>
            <li>Nếu con mệt, dừng; màn hình không thay thế vận động, nói chuyện &amp; chơi thật.</li>
          </ul>
        </section>

        <p className="text-[11px] text-text-light mt-4 text-center">
          Nguồn nội dung: Chương trình Giáo dục mầm non 2019 (Bộ GD&amp;ĐT Việt Nam); từ vựng có sẵn trong app. Thiết kế tham khảo repo mở MIT Pasujki &amp; khuyến nghị NAEYC/AAP/WCAG.
        </p>
      </div>

      <BottomNav />
    </div>
  );
}
