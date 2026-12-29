"use client";

import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import BackButton from "@/components/layout/BackButton";
import BottomNav from "@/components/layout/BottomNav";
import { useAppStore, appStorage } from "@/stores/appStore";
import { getAllTopics } from "@/data/vocabulary";
import { RotateCcw, Clock, Key, Plus, Trash2, CheckCircle2, Download, Upload, Database, HardDrive } from "lucide-react";
import { playSFX } from "@/utils/soundEffects";
import { getLocalDateStr } from "@/utils/dateUtils";

const PROGRESS_STORAGE_KEY = "kidstar-progress";
const VIDEO_HEALTH_STORAGE_KEY = "jbaikid_unplayable_videos";

async function getProgressSizeKB(): Promise<number> {
  try {
    const raw = (await appStorage.getItem(PROGRESS_STORAGE_KEY)) || "";
    return Math.max(0, Math.round((new Blob([raw]).size / 1024) * 10) / 10);
  } catch {
    return 0;
  }
}

// API keys must never be included in backups or restored from them.
function stripApiKeys(data: unknown): unknown {
  if (data && typeof data === "object" && "state" in data) {
    const state = (data as { state?: unknown }).state;
    if (state && typeof state === "object") {
      delete (state as Record<string, unknown>).aiApiKeys;
    }
  }
  return data;
}

const generateMathProblem = () => {
  const a = Math.floor(Math.random() * 20) + 10;
  const b = Math.floor(Math.random() * 20) + 5;
  return { a, b, answer: a + b };
};

// Giá trị đầu tiên cố định để server và client khớp nhau (tránh lỗi hydration).
// Sau lần trả lời sai đầu tiên, phép toán sẽ được đổi ngẫu nhiên.
const INITIAL_MATH_PROBLEM = { a: 12, b: 15, answer: 27 };

export default function ParentPage() {
  const [unlocked, setUnlocked] = useState(false);
  const [mathProblem, setMathProblem] = useState(INITIAL_MATH_PROBLEM);
  const [userAnswer, setUserAnswer] = useState("");
  const [error, setError] = useState(false);
  const { 
    learnedWords, streak, totalStars, lifetimeStars, quizHighScore, resetProgress, 
    screenTimeLimit, setScreenTimeLimit, dailyPlayTime, resetDailyPlayTime,
    aiApiKeys, addApiKey, removeApiKey,
    getWeeklyStudyStats, clearTempCache, getDueWords, srsCards,
    ecoMode, toggleEcoMode, sessionsCompleted, lastSessionDate
  } = useAppStore();
  const [showReset, setShowReset] = useState(false);
  const [newApiKey, setNewApiKey] = useState("");
  const [storageKB, setStorageKB] = useState(0);
  const [cleanMessage, setCleanMessage] = useState("");
  const [diagMessage, setDiagMessage] = useState("");
  const [backupMessage, setBackupMessage] = useState("");
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Đổi phép toán sau khi hydrate để không lệch server/client (React #418).
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMathProblem(generateMathProblem());
  }, []);

  const handleAddKey = () => {
    if (newApiKey.trim().length > 10) {
      addApiKey(newApiKey.trim());
      setNewApiKey("");
    }
  };

  const handleExportProgress = async () => {
    try {
      const progressRaw = (await appStorage.getItem(PROGRESS_STORAGE_KEY)) || "{}";
      const videoHealthRaw = (await appStorage.getItem(VIDEO_HEALTH_STORAGE_KEY)) || "{}";
      const payload = {
        app: "JBAIkid",
        exportedAt: new Date().toISOString(),
        progress: stripApiKeys(JSON.parse(progressRaw)),
        videoHealth: JSON.parse(videoHealthRaw),
      };
      const blob = new Blob([JSON.stringify(payload, null, 2)], {
        type: "application/json",
      });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `jbaikid-progress-${getLocalDateStr()}.json`;
      anchor.click();
      URL.revokeObjectURL(url);
      setBackupMessage("Đã tải file sao lưu tiến trình (không gồm mã API).");
      playSFX("star");
    } catch {
      setBackupMessage("Không thể sao lưu. Ba mẹ thử lại nhé.");
    }
  };

  const handleImportProgress = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const data = JSON.parse(text) as {
        progress?: unknown;
        videoHealth?: unknown;
      };
      if (!data.progress || typeof data.progress !== "object") {
        throw new Error("invalid");
      }
      await appStorage.setItem(
        PROGRESS_STORAGE_KEY,
        JSON.stringify(stripApiKeys(data.progress))
      );
      if (data.videoHealth && typeof data.videoHealth === "object") {
        await appStorage.setItem(
          VIDEO_HEALTH_STORAGE_KEY,
          JSON.stringify(data.videoHealth)
        );
      }
      setStorageKB(await getProgressSizeKB());
      setBackupMessage("Khôi phục thành công (giữ nguyên mã API hiện có). Đang tải lại...");
      window.setTimeout(() => window.location.reload(), 700);
    } catch {
      setBackupMessage("File không hợp lệ hoặc không phải bản sao lưu JBAIkid.");
    } finally {
      event.target.value = "";
    }
  };

  const handleCheckData = async () => {
    try {
      const raw = await appStorage.getItem(PROGRESS_STORAGE_KEY);
      if (!raw) {
        setDiagMessage("Chưa có dữ liệu tiến trình trên thiết bị này.");
        return;
      }
      const parsed = JSON.parse(raw) as {
        state?: { learnedWords?: Record<string, string[]> };
      };
      const words = Object.values(parsed.state?.learnedWords || {}).flat().length;
      setDiagMessage(
        `Dữ liệu hợp lệ • ${words} từ đã học • ${sessionsCompleted} buổi học • ${storageKB} KB`
      );
      playSFX("correct");
    } catch {
      setDiagMessage("Dữ liệu tiến trình bị lỗi định dạng. Hãy khôi phục từ file sao lưu.");
    }
  };

  const handleCleanCache = async () => {
    try {
      const result = clearTempCache();
      setStorageKB(await getProgressSizeKB());
      setCleanMessage(`Đã dọn ${result.freedKB.toFixed(1)} KB cache tạm.`);
      playSFX("tap");
    } catch {
      setCleanMessage("Không thể dọn cache lúc này.");
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (parseInt(userAnswer) === mathProblem.answer) {
      setUnlocked(true);
      setStorageKB(await getProgressSizeKB());
    } else {
      setError(true);
      setUserAnswer("");
      setTimeout(() => setError(false), 500);
      setMathProblem(generateMathProblem());
    }
  };

  // Lock screen
  if (!unlocked) {
    return (
      <div className="min-h-dvh flex flex-col">
        <div className="pt-10 pb-4 px-5 relative z-10">
          <BackButton label="Home" />
        </div>

        <div className="flex-1 flex flex-col items-center justify-center px-5 pb-32 sm:pb-36 lg:pb-40 overflow-y-auto relative z-10">
          <motion.div
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="text-center glass-card p-8 max-w-sm w-full"
          >
            <span className="text-6xl block mb-4">🔒</span>
            <h1
              className="text-2xl font-extrabold mb-2"
              style={{ fontFamily: "var(--font-heading)", color: "var(--color-text)" }}
            >
              Khu Vực Phụ Huynh
            </h1>
            <p className="text-sm text-text-light mb-6">
              Vui lòng giải phép toán để tiếp tục
            </p>

            <motion.div 
              animate={error ? { x: [-10, 10, -10, 10, 0] } : {}}
              className="bg-white/50 border-2 border-white/80 p-4 rounded-2xl mb-6 shadow-sm"
            >
              <span className="text-3xl font-black" style={{ fontFamily: "var(--font-heading)", color: "var(--color-primary)" }}>
                {mathProblem.a} + {mathProblem.b} = ?
              </span>
            </motion.div>

            <form onSubmit={handleSubmit} className="flex flex-col gap-3">
              <input 
                type="number"
                value={userAnswer}
                onChange={(e) => setUserAnswer(e.target.value)}
                placeholder="Nhập kết quả..."
                className="w-full text-center text-xl font-bold p-4 rounded-2xl bg-white focus:outline-none focus:ring-4 focus:ring-primary/20"
                autoFocus
              />
              <button 
                type="submit"
                className="w-full bg-primary text-white font-bold py-4 rounded-2xl shadow-lg active:scale-95 transition-transform"
              >
                Mở khoá
              </button>
            </form>
          </motion.div>
        </div>

        <BottomNav />
      </div>
    );
  }

  // Unlocked: Dashboard
  const totalLearned = Object.values(learnedWords).reduce((a, b) => a + b.length, 0);
  const totalWords = getAllTopics().reduce((a, c) => a + c.items.length, 0);

  return (
    <div className="min-h-dvh flex flex-col">
      <div className="pt-3 sm:pt-5 pb-2 px-4 sm:px-5 relative z-10 max-w-4xl mx-auto w-full">
        <BackButton label="Home" />
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mt-1"
        >
          <h1
            className="text-2xl font-extrabold"
            style={{ fontFamily: "var(--font-heading)", color: "var(--color-text)" }}
          >
            👨‍👩‍👧 Phụ Huynh
          </h1>
        </motion.div>
      </div>

      <div className="flex-1 px-4 sm:px-5 pb-32 sm:pb-36 lg:pb-40 scroll-area relative z-10 w-full">
        <div className="max-w-4xl mx-auto flex flex-col gap-4 w-full">
          {/* Stats Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
            {[
              { icon: "🔥", label: "Streak", value: `${streak} ngày`, color: "#FB923C" },
              { icon: "⭐", label: "Sao có thể tiêu", value: `${totalStars}`, color: "#FBBF24" },
              { icon: "🌟", label: "Tổng sao đã kiếm (mở khóa)", value: `${lifetimeStars}`, color: "#F59E0B" },
              { icon: "📚", label: "Từ đã học", value: `${totalLearned}/${totalWords}`, color: "#34D399" },
              { icon: "🏆", label: "Quiz cao nhất", value: `${quizHighScore}/8`, color: "#C084FC" },
            ].map((stat, i) => (
              <motion.div
                key={stat.label}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.1 }}
                className="glass-card p-4 text-center"
              >
                <span className="text-3xl block mb-1">{stat.icon}</span>
                <p className="text-xs text-text-light font-medium">{stat.label}</p>
                <p className="text-xl font-bold" style={{ fontFamily: "var(--font-heading)", color: stat.color }}>
                  {stat.value}
                </p>
              </motion.div>
            ))}
          </div>

          {/* Cuộc gọi AI: truy cập trực tiếp từ khu vực phụ huynh */}
          <div className="glass-card p-5">
            <div className="flex items-center gap-2 mb-3">
              <div className="w-8 h-8 rounded-xl bg-purple-500/15 flex items-center justify-center text-purple-600 font-bold">
                📞
              </div>
              <div>
                <h3 className="font-bold text-base text-gray-800" style={{ fontFamily: "var(--font-heading)" }}>
                  Cuộc gọi tương tác AI
                </h3>
                <p className="text-xs text-text-light">Mở trực tiếp để thiết lập hoặc cho bé trò chuyện (cần mã Gemini API)</p>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Link
                href="/ai-teacher"
                className="flex items-center gap-3 p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 hover:bg-emerald-100 transition-colors"
              >
                <span className="text-3xl">👩‍🏫</span>
                <div>
                  <strong className="block text-sm text-emerald-800">Cô Giáo AI (Miss Sophia)</strong>
                  <span className="text-xs text-emerald-700">Dạy tiếng Anh, đố từ vựng, đóng vai</span>
                </div>
              </Link>
              <Link
                href="/police-call"
                className="flex items-center gap-3 p-3.5 rounded-2xl bg-blue-50 border border-blue-200 hover:bg-blue-100 transition-colors"
              >
                <span className="text-3xl">👮</span>
                <div>
                  <strong className="block text-sm text-blue-800">Chú Công An</strong>
                  <span className="text-xs text-blue-700">Khuyên bé ăn ngoan, ngủ sớm, vâng lời</span>
                </div>
              </Link>
            </div>
            <p className="text-[11px] text-text-light mt-2.5">
              🔒 Quyền riêng tư: Khi ba mẹ đã nhập API key, giọng nói và tin nhắn của bé có thể được gửi đến Gemini, OpenAI hoặc ElevenLabs để xử lý.
            </p>
          </div>

          {/* Báo Cáo Học Tập Tuần (Weekly Learning Intelligence) */}
          {(() => {
            const weeklyStats = getWeeklyStudyStats();
            const maxMinutes = Math.max(10, ...weeklyStats.map((d) => d.minutes));
            const totalWeeklyMinutes = Math.round(weeklyStats.reduce((acc, d) => acc + d.minutes, 0) * 10) / 10;
            const avgDailyMinutes = Math.round((totalWeeklyMinutes / 7) * 10) / 10;
            const masteredWords = Object.values(srsCards || {})
              .filter((card) => card.repetitions >= 2 || card.interval >= 3)
              .map((card) => card.wordEn)
              .slice(0, 6);
            const dueWords = getDueWords();

            return (
              <div className="glass-card p-5">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-xl bg-blue-500/15 flex items-center justify-center text-primary font-bold">
                      📊
                    </div>
                    <div>
                      <h3 className="font-bold text-base text-gray-800" style={{ fontFamily: "var(--font-heading)" }}>
                        Báo Cáo Học Tập Tuần
                      </h3>
                      <p className="text-xs text-text-light">Thống kê 7 ngày gần nhất của bé</p>
                    </div>
                  </div>
                  <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-600 border border-emerald-500/30">
                    Tổng: {totalWeeklyMinutes} phút
                  </span>
                </div>

                {/* 7-Day Bar Chart */}
                <div className="bg-white/70 rounded-2xl p-4 border border-gray-100 shadow-inner">
                  <div className="flex items-end justify-between h-36 gap-2 pt-6 pb-1">
                    {weeklyStats.map((day, idx) => {
                      const heightPct = Math.max(8, Math.round((day.minutes / maxMinutes) * 100));
                      return (
                        <div key={idx} className="flex-1 flex flex-col items-center h-full justify-end relative">
                          <span className="text-[10px] font-extrabold text-gray-600 mb-1">
                            {day.minutes > 0 ? `${day.minutes}p` : "0"}
                          </span>

                          <div className="w-full max-w-[28px] h-full flex items-end justify-center">
                            <motion.div
                              initial={{ height: 0 }}
                              animate={{ height: `${heightPct}%` }}
                              transition={{ duration: 0.6, delay: idx * 0.08 }}
                              className={`w-full rounded-xl transition-all shadow-sm ${
                                day.isToday
                                  ? "bg-gradient-to-t from-amber-500 to-orange-400 shadow-orange-500/30 ring-2 ring-orange-300"
                                  : day.minutes > 0
                                  ? "bg-gradient-to-t from-primary to-sky-400"
                                  : "bg-gray-200/80"
                              }`}
                            />
                          </div>

                          <span className={`text-xs mt-2 font-bold ${day.isToday ? "text-orange-500 underline font-black" : "text-gray-500"}`}>
                            {day.dayLabel}
                          </span>
                        </div>
                      );
                    })}
                  </div>

                  {/* Summary footer */}
                  <div className="flex items-center justify-between border-t border-gray-200/80 pt-3 mt-2 text-xs text-gray-600 font-medium">
                    <span>🎯 Trung bình: <strong className="text-gray-800">{avgDailyMinutes} phút/ngày</strong></span>
                    <span>⭐ Hôm nay: <strong className="text-orange-600">{weeklyStats.find((d) => d.isToday)?.minutes || 0} phút</strong></span>
                  </div>
                  <div className="flex items-center justify-between border-t border-gray-200/80 pt-2 mt-2 text-xs text-gray-600 font-medium">
                    <span>🧠 Buổi học 10 phút: <strong className="text-emerald-700">{sessionsCompleted}</strong></span>
                    <span>Gần nhất: <strong className="text-gray-800">{lastSessionDate || "chưa có"}</strong></span>
                  </div>
                </div>

                {/* Mastered words & SRS insights */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-4">
                  <div className="bg-emerald-50/80 border border-emerald-200/70 p-3 rounded-2xl">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-800 mb-1.5">
                      <span>🌟 Từ vựng đã ghi nhớ tốt:</span>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {masteredWords.length > 0 ? (
                        masteredWords.map((w) => (
                          <span key={w} className="px-2.5 py-0.5 rounded-lg bg-emerald-600 text-white text-xs font-bold shadow-xs">
                            {w}
                          </span>
                        ))
                      ) : (
                        <span className="text-xs text-emerald-600 italic">Bé đang làm quen các từ vựng đầu tiên!</span>
                      )}
                    </div>
                  </div>

                  <div className="bg-sky-50/80 border border-sky-200/70 p-3 rounded-2xl">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-sky-800 mb-1.5">
                      <span>🔄 Trạng thái ôn tập (SRS):</span>
                    </div>
                    <p className="text-xs text-sky-700">
                      {dueWords.length > 0
                        ? `Có ${dueWords.length} từ vựng sẵn sàng để ôn lại!`
                        : "Tuyệt vời! Toàn bộ từ vựng đã được ôn tập đúng hạn."}
                    </p>
                  </div>
                </div>
              </div>
            );
          })()}

          {/* Phương pháp học */}
          <div className="glass-card p-5">
            <div className="flex items-center gap-2 mb-3">
              <div className="w-8 h-8 rounded-xl bg-emerald-500/15 flex items-center justify-center text-emerald-600 font-bold">
                🧠
              </div>
              <div>
                <h3 className="font-bold text-base text-gray-800" style={{ fontFamily: "var(--font-heading)" }}>
                  Buổi học được thiết kế thế nào?
                </h3>
                <p className="text-xs text-text-light">8–10 phút, phù hợp khả năng chú ý của bé 3–5 tuổi</p>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs text-slate-600">
              <div className="rounded-2xl bg-emerald-50/80 border border-emerald-100 p-3">
                <strong className="block text-emerald-700 mb-1">1. 3 từ mới + 3 từ ôn</strong>
                Ít từ để bé không quá tải; từ cũ được ôn theo lịch ngắt quãng.
              </div>
              <div className="rounded-2xl bg-sky-50/80 border border-sky-100 p-3">
                <strong className="block text-sky-700 mb-1">2. Nhìn – nghe – nói – chọn</strong>
                Hình ảnh, phát âm, câu ví dụ và thao tác giúp bé ghi nhớ đa giác quan.
              </div>
              <div className="rounded-2xl bg-amber-50/80 border border-amber-100 p-3">
                <strong className="block text-amber-700 mb-1">3. Sai không bị phạt</strong>
                Sau 2 lần chưa đúng, app gợi ý nhẹ nhàng; không có đồng hồ hay buzzers.
              </div>
            </div>
          </div>

          {/* Per-category progress */}
          <div className="glass-card p-5">
            <h3 className="font-bold text-base mb-3" style={{ fontFamily: "var(--font-heading)" }}>
              Tiến trình từng chủ đề
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4">
              {getAllTopics().map((cat) => {
                const learned = (learnedWords[cat.id] || []).length;
                const pct = Math.round((learned / cat.items.length) * 100);
                return (
                  <div key={cat.id} className="w-full">
                    <div className="flex justify-between text-sm font-medium mb-1">
                      <span>{cat.emoji} {cat.nameVi}</span>
                      <span className="text-text-light">{learned}/{cat.items.length}</span>
                    </div>
                    <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                      <motion.div
                        className="h-full rounded-full"
                        style={{ backgroundColor: cat.color }}
                        initial={{ width: 0 }}
                        animate={{ width: `${pct}%` }}
                        transition={{ duration: 0.5 }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Dữ liệu học trên thiết bị */}
          <div className="glass-card p-5">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-blue-500/15 flex items-center justify-center text-blue-600 font-bold">
                  <Database size={17} />
                </div>
                <div>
                  <h3 className="font-bold text-base text-gray-800" style={{ fontFamily: "var(--font-heading)" }}>
                    Dữ liệu học trên thiết bị
                  </h3>
                  <p className="text-xs text-text-light">Lưu trên máy • Ba mẹ có thể sao lưu bất cứ lúc nào</p>
                </div>
              </div>
              <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-700 border border-emerald-200">
                🔒 Riêng tư
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-4">
              <div className="bg-white/70 p-3 rounded-2xl border border-gray-100">
                <span className="text-xs text-gray-500 block">Dữ liệu tiến trình</span>
                <span className="text-base font-extrabold text-gray-800">{storageKB} KB</span>
                <span className="text-[10px] text-blue-600 font-medium block mt-0.5">Lưu tự động sau mỗi hoạt động</span>
              </div>
              <div className="bg-white/70 p-3 rounded-2xl border border-gray-100">
                <span className="text-xs text-gray-500 block">Từ đã học</span>
                <span className="text-base font-extrabold text-gray-800">{totalLearned}/{totalWords}</span>
                <span className="text-[10px] text-emerald-600 font-medium block mt-0.5">Theo từng chủ đề</span>
              </div>
              <div className="bg-white/70 p-3 rounded-2xl border border-gray-100">
                <span className="text-xs text-gray-500 block">Buổi học 10 phút</span>
                <span className="text-base font-extrabold text-gray-800">{sessionsCompleted}</span>
                <span className="text-[10px] text-amber-600 font-medium block mt-0.5">
                  {lastSessionDate ? `Gần nhất: ${lastSessionDate}` : "Chưa có buổi nào"}
                </span>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-2">
              <button
                type="button"
                onClick={handleExportProgress}
                className="flex-1 py-2.5 px-4 rounded-xl bg-blue-50 text-blue-700 border border-blue-200 text-xs font-bold hover:bg-blue-100 flex items-center justify-center gap-1.5 transition-colors active:scale-95"
              >
                <Download size={16} />
                <span>Sao lưu tiến trình</span>
              </button>

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="flex-1 py-2.5 px-4 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-bold hover:bg-emerald-100 flex items-center justify-center gap-1.5 transition-colors active:scale-95"
              >
                <Upload size={16} />
                <span>Khôi phục</span>
              </button>

              <button
                type="button"
                onClick={handleCheckData}
                className="flex-1 py-2.5 px-4 rounded-xl bg-slate-50 text-slate-700 border border-slate-200 text-xs font-bold hover:bg-slate-100 flex items-center justify-center gap-1.5 transition-colors active:scale-95"
              >
                <CheckCircle2 size={16} />
                <span>Kiểm tra dữ liệu</span>
              </button>
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              className="hidden"
              onChange={handleImportProgress}
            />

            <p className="text-[11px] text-slate-500 mt-2">
              🔒 File sao lưu không chứa mã API; khi khôi phục, mã API đang có trên máy được giữ nguyên.
            </p>

            <button
              type="button"
              onClick={handleCleanCache}
              className="mt-2 w-full py-2 rounded-xl text-[11px] font-bold text-slate-400 hover:text-slate-600 transition-colors"
            >
              <HardDrive size={13} className="inline mr-1" />
              Dọn cache tạm
            </button>

            {(backupMessage || diagMessage || cleanMessage) && (
              <div className="mt-2 rounded-xl bg-slate-50 border border-slate-100 px-3 py-2 text-[11px] font-medium text-slate-600">
                {backupMessage || diagMessage || cleanMessage}
              </div>
            )}
          </div>

          {/* Settings */}
          <div className="glass-card p-5">
            <h3 className="font-bold text-base mb-4" style={{ fontFamily: "var(--font-heading)" }}>
              Cài đặt & Bảo vệ
            </h3>

            {/* Screen Time Limiter */}
            <div className="mb-6">
              <div className="flex items-center justify-between gap-2 mb-2">
                <div className="flex items-center gap-2">
                  <Clock size={18} className="text-primary" />
                  <span className="font-semibold text-sm">Thời gian học tối đa mỗi ngày</span>
                </div>
                <span className="text-xs font-bold text-slate-700 bg-slate-100 px-2.5 py-1 rounded-full border border-slate-200">
                  Đã dùng: <strong className="text-primary">{Math.floor(dailyPlayTime / 60)} phút</strong>
                </span>
              </div>

              {/* Status Warning if time expired */}
              {screenTimeLimit > 0 && dailyPlayTime >= screenTimeLimit * 60 && (
                <div className="mb-3 p-3 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-800 flex items-center justify-between gap-2">
                  <div>
                    <span className="font-bold block">⚠️ Hôm nay bé đã học đủ {Math.floor(dailyPlayTime / 60)} phút.</span>
                    <span className="text-[11px] text-amber-700">Ứng dụng đã kích hoạt khóa bảo vệ mắt. Bấm nút bên để cấp lượt học mới.</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      playSFX("correct");
                      resetDailyPlayTime();
                    }}
                    className="shrink-0 px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-bold text-xs shadow-sm active:scale-95 transition-all cursor-pointer"
                  >
                    🔄 Cấp lượt mới
                  </button>
                </div>
              )}

              <div className="grid grid-cols-4 gap-2">
                {[15, 30, 60, 0].map((limit) => (
                  <motion.button
                    key={limit}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => {
                      playSFX("tap");
                      setScreenTimeLimit(limit);
                    }}
                    className={`py-2 px-1 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                      screenTimeLimit === limit
                        ? "bg-primary text-white shadow-md"
                        : "bg-gray-100 text-text-light hover:bg-gray-200"
                    }`}
                  >
                    {limit === 0 ? "Vô hạn" : `${limit} phút`}
                  </motion.button>
                ))}
              </div>

              <div className="flex items-center justify-between mt-2.5">
                <p className="text-[11px] text-text-light italic">
                  {screenTimeLimit === 0
                    ? "✨ Đang tắt giới hạn thời gian (Bé học thoải mái)."
                    : `Tự động nhắc nghỉ ngơi khi bé học đủ ${screenTimeLimit} phút mỗi ngày.`}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    playSFX("tap");
                    resetDailyPlayTime();
                  }}
                  className="text-xs font-bold text-amber-600 hover:text-amber-800 underline transition-colors cursor-pointer"
                  title="Đặt lại số phút bé đã học hôm nay về 0"
                >
                  🔄 Đặt lại về 0 phút
                </button>
              </div>
            </div>

            {/* Cool Tablet & Battery Saver Eco Mode */}
            <div className="mb-6 p-4 rounded-2xl bg-gradient-to-r from-sky-50 to-indigo-50 border border-sky-200">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-sky-500 text-white flex items-center justify-center text-lg shadow-sm">
                    ❄️
                  </div>
                  <div>
                    <h4 className="font-bold text-sm text-slate-800">Chế độ Máy Mát & Tiết Kiệm Pin</h4>
                    <p className="text-[11px] text-slate-500">Tắt hiệu ứng kính mờ nặng, giảm tải GPU giúp máy tính bảng mát rượi và dùng lâu</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    playSFX("tap");
                    toggleEcoMode();
                  }}
                  className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                    ecoMode ? "bg-emerald-500" : "bg-gray-300"
                  }`}
                >
                  <span
                    className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-md ring-0 transition duration-200 ease-in-out ${
                      ecoMode ? "translate-x-5" : "translate-x-0"
                    }`}
                  />
                </button>
              </div>
              {ecoMode && (
                <p className="text-[11px] font-bold text-emerald-700 mt-2 bg-emerald-100/70 px-2.5 py-1 rounded-lg">
                  ✓ Đang bật chế độ siêu mát. Ứng dụng đã loại bỏ toàn bộ hiệu ứng blur nặng để bảo vệ thiết bị.
                </p>
              )}
            </div>

            {/* AI API Keys Config */}
            <div className="mb-6">
              <div className="flex items-center gap-2 mb-3">
                <Key size={18} className="text-primary" />
                <span className="font-semibold text-sm">Cấu hình AI API Keys (Xoay vòng)</span>
              </div>
              
              <div className="flex flex-col gap-2 mb-3">
                {aiApiKeys && aiApiKeys.map((key) => (
                  <div key={key} className="flex items-center justify-between bg-gray-50 px-3 py-2 rounded-xl border border-gray-100">
                    <span className="text-xs font-mono text-gray-600">
                      {key.substring(0, 8)}...{key.substring(key.length - 6)}
                    </span>
                    <button 
                      onClick={() => removeApiKey(key)}
                      className="text-red-400 hover:text-red-600 p-1"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                ))}
                {(!aiApiKeys || aiApiKeys.length === 0) && (
                  <p className="text-xs text-amber-600 bg-amber-50 p-2.5 rounded-xl border border-amber-200">
                    💡 <strong>Chưa có API Key nào.</strong> Ba mẹ hãy thêm mã Gemini API để kích hoạt tính năng Cô Giáo AI và Cuộc Gọi Cảnh Sát nhé!
                  </p>
                )}
              </div>

              <div className="flex gap-2">
                <input
                  type="text"
                  value={newApiKey}
                  onChange={(e) => setNewApiKey(e.target.value)}
                  placeholder="Dán mã Gemini API (AIzaSy...)..."
                  className="flex-1 text-xs px-3 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-primary/20 bg-white"
                />
                <button
                  onClick={handleAddKey}
                  disabled={newApiKey.trim().length < 10}
                  className="bg-primary text-white px-3 py-2 rounded-xl flex items-center gap-1 disabled:opacity-50"
                >
                  <Plus size={16} /> <span className="text-xs font-bold">Thêm</span>
                </button>
              </div>
              <p className="text-[11px] text-text-light mt-2 flex items-center gap-1">
                <span>🔗 Lấy mã miễn phí 100% tại:</span>
                <a 
                  href="https://aistudio.google.com/apikey" 
                  target="_blank" 
                  rel="noopener noreferrer" 
                  className="text-primary font-bold underline"
                >
                  Google AI Studio
                </a>
              </p>
            </div>

            <div className="h-[1px] w-full bg-gray-200 mb-6" />

            {!showReset ? (
              <motion.button
                whileTap={{ scale: 0.95 }}
                onClick={() => setShowReset(true)}
                className="w-full py-3 rounded-2xl bg-gray-100 text-sm font-semibold flex items-center justify-center gap-2"
              >
                <RotateCcw size={16} /> Reset tiến trình
              </motion.button>
            ) : (
              <div className="flex gap-3">
                <motion.button
                  whileTap={{ scale: 0.95 }}
                  onClick={() => {
                    resetProgress();
                    setShowReset(false);
                    setStorageKB(0);
                  }}
                  className="flex-1 py-3 rounded-2xl bg-danger text-white text-sm font-bold"
                >
                  Xác nhận xoá
                </motion.button>
                <motion.button
                  whileTap={{ scale: 0.95 }}
                  onClick={() => setShowReset(false)}
                  className="flex-1 py-3 rounded-2xl bg-gray-100 text-sm font-semibold"
                >
                  Huỷ
                </motion.button>
              </div>
            )}
          </div>
        </div>
      </div>

      <BottomNav />
    </div>
  );
}
