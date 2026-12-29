"use client";

import { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { 
  Star, ArrowLeft, Lock, Check, Sparkles, 
  Palette, BookMarked, RotateCw, ZoomIn, ZoomOut, 
  Trash2, RefreshCw, Download, Dices
} from "lucide-react";
import Link from "next/link";
import { useAppStore } from "@/stores/appStore";
import { STICKERS, Sticker } from "@/data/stickers";
import { playSFX, speakCheer } from "@/utils/soundEffects";
import { ConfettiOverlay } from "@/components/shared/ConfettiOverlay";
import { useConfetti } from "@/hooks/useConfetti";

// Canvas background themes
interface Theme {
  id: string;
  name: string;
  emoji: string;
  bgGradient: string;
  decorations: string[];
}

const THEMES: Theme[] = [
  {
    id: "park",
    name: "Công viên xanh",
    emoji: "🏞️",
    bgGradient: "from-sky-300 via-emerald-100 to-emerald-300",
    decorations: ["☀️", "☁️", "🌳", "🌸", "🦋"],
  },
  {
    id: "space",
    name: "Vũ trụ ngân hà",
    emoji: "🌌",
    bgGradient: "from-slate-950 via-indigo-950 to-purple-950",
    decorations: ["⭐", "✨", "🪐", "🌙", "☄️"],
  },
  {
    id: "beach",
    name: "Bãi biển vàng",
    emoji: "🏖️",
    bgGradient: "from-amber-200 via-sky-200 to-cyan-300",
    decorations: ["🌞", "🌴", "🐚", "🦀", "🌊"],
  },
  {
    id: "fairy",
    name: "Lâu đài phép thuật",
    emoji: "🏰",
    bgGradient: "from-pink-300 via-purple-200 to-violet-300",
    decorations: ["✨", "🌈", "🏰", "🦄", "💫"],
  },
  {
    id: "ocean",
    name: "Đáy đại dương",
    emoji: "🌊",
    bgGradient: "from-cyan-400 via-blue-500 to-indigo-700",
    decorations: ["🫧", "🪸", "🐠", "🐡", "🐙"],
  },
];

interface PlacedSticker {
  id: string;
  stickerId: string;
  emoji: string;
  name: string;
  x: number;
  y: number;
  scale: number;
  rotation: number;
}

const CANVAS_STORAGE_KEY = "jbkid-sticker-canvas-scene";

export default function StickerBookPage() {
  const { totalStars, lifetimeStars, unlockedStickers, spendStars, unlockSticker } = useAppStore();
  const { pieces, fire } = useConfetti();
  
  const [activeTab, setActiveTab] = useState<"book" | "canvas">("book");
  const [selectedStickerForBuy, setSelectedStickerForBuy] = useState<string | null>(null);
  const [showUnlockModal, setShowUnlockModal] = useState(false);
  const [needToast, setNeedToast] = useState<string | null>(null);
  const needTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Canvas States
  const [currentTheme, setCurrentTheme] = useState<Theme>(THEMES[0]);
  const [placedStickers, setPlacedStickers] = useState<PlacedSticker[]>([]);
  const [selectedPlacedId, setSelectedPlacedId] = useState<string | null>(null);
  const [saveToast, setSaveToast] = useState(false);
  const canvasRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    return () => {
      if (needTimerRef.current) clearTimeout(needTimerRef.current);
    };
  }, []);

  // Load saved canvas on mount
  useEffect(() => {
    if (typeof window !== "undefined") {
      try {
        const saved = localStorage.getItem(CANVAS_STORAGE_KEY);
        if (saved) {
          const parsed = JSON.parse(saved);
          if (Array.isArray(parsed) && parsed.length > 0) {
            setPlacedStickers(parsed);
          }
        }
      } catch (e) {
        console.error("Failed to load saved canvas", e);
      }
    }
  }, []);

  // Free starter stickers for canvas if none unlocked
  const availableStickers = STICKERS.filter(
    (s) => unlockedStickers.includes(s.id) || s.id === "s1" || s.id === "s7"
  );

  const handleBuySticker = (sticker: Sticker) => {
    if (unlockedStickers.includes(sticker.id)) {
      playSFX("tap");
      return;
    }

    if (totalStars >= sticker.price) {
      if (spendStars(sticker.price)) {
        unlockSticker(sticker.id);
        setSelectedStickerForBuy(sticker.id);
        playSFX("star");
        playSFX("cheer");
        fire();
        setShowUnlockModal(true);
        speakCheer(`Chúc mừng bé mở khóa nhãn dán ${sticker.name}!`);
      }
    } else {
      const needed = sticker.price - totalStars;
      const message = `Con cần thêm ${needed} sao để mở nhãn dán này nhé!`;
      playSFX("boop");
      setNeedToast(
        lifetimeStars >= sticker.price
          ? `${message} Bé đã kiếm đủ ${sticker.price} sao rồi nhưng đã tiêu bớt, học thêm chút nữa nhé!`
          : message
      );
      if (needTimerRef.current) clearTimeout(needTimerRef.current);
      needTimerRef.current = setTimeout(() => setNeedToast(null), 4500);
      speakCheer(message);
    }
  };

  // Canvas Actions
  const addStickerToCanvas = (sticker: Sticker) => {
    playSFX("pop");
    const newPlaced: PlacedSticker = {
      id: `placed-${Date.now()}-${Math.random()}`,
      stickerId: sticker.id,
      emoji: sticker.emoji,
      name: sticker.name,
      x: 30 + Math.random() * 40, // percent
      y: 30 + Math.random() * 40,
      scale: 1,
      rotation: 0,
    };
    setPlacedStickers((prev) => [...prev, newPlaced]);
    setSelectedPlacedId(newPlaced.id);
  };

  const updateSelectedSticker = (updates: Partial<PlacedSticker>) => {
    if (!selectedPlacedId) return;
    setPlacedStickers((prev) =>
      prev.map((item) => (item.id === selectedPlacedId ? { ...item, ...updates } : item))
    );
  };

  const removeSelectedSticker = () => {
    if (!selectedPlacedId) return;
    playSFX("pop");
    setPlacedStickers((prev) => prev.filter((item) => item.id !== selectedPlacedId));
    setSelectedPlacedId(null);
  };

  const clearCanvas = () => {
    playSFX("tap");
    setPlacedStickers([]);
    setSelectedPlacedId(null);
  };

  const randomizeScene = () => {
    playSFX("star");
    const count = Math.min(availableStickers.length, 5);
    const randomized: PlacedSticker[] = [];
    for (let i = 0; i < count; i++) {
      const s = availableStickers[i % availableStickers.length];
      randomized.push({
        id: `placed-rand-${Date.now()}-${i}`,
        stickerId: s.id,
        emoji: s.emoji,
        name: s.name,
        x: 15 + Math.random() * 70,
        y: 20 + Math.random() * 60,
        scale: 0.9 + Math.random() * 0.4,
        rotation: (Math.random() - 0.5) * 30,
      });
    }
    setPlacedStickers(randomized);
    setSelectedPlacedId(null);
  };

  const saveCanvasScene = () => {
    try {
      localStorage.setItem(CANVAS_STORAGE_KEY, JSON.stringify(placedStickers));
      playSFX("cheer");
      fire();
      setSaveToast(true);
      setTimeout(() => setSaveToast(false), 3000);
    } catch (e) {
      console.error("Save failed", e);
    }
  };

  const selectedItem = placedStickers.find((item) => item.id === selectedPlacedId);

  return (
    <div className="min-h-dvh bg-gradient-to-b from-pink-50 via-amber-50 to-sky-50 pb-24 text-text overflow-x-hidden relative flex flex-col">
      <ConfettiOverlay pieces={pieces} />

      {/* Ambient pastel glows */}
      <div className="absolute top-[-10%] left-[-10%] w-96 h-96 bg-pink-200/40 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-[-10%] right-[-10%] w-96 h-96 bg-sky-200/40 rounded-full blur-3xl pointer-events-none" />

      {/* Header */}
      <header className="pt-3 sm:pt-5 pb-2 px-4 sm:px-5 flex justify-between items-center gap-2 relative z-20 max-w-5xl mx-auto w-full">
        <Link 
          href="/play" 
          onClick={() => playSFX("tap")}
          className="w-11 h-11 min-w-[44px] glass-card rounded-2xl flex items-center justify-center text-text active:scale-90 transition-transform"
        >
          <ArrowLeft size={20} />
        </Link>

        {/* Tab Switcher */}
        <div className="flex bg-white/80 p-1 rounded-2xl border border-white/70 shadow-sm">
          <button
            onClick={() => {
              playSFX("tap");
              setActiveTab("book");
            }}
            className={`flex items-center gap-1.5 px-3 sm:px-4 min-h-[44px] rounded-xl text-sm font-bold transition-all ${
              activeTab === "book"
                ? "bg-primary text-white shadow-md"
                : "text-text-light hover:text-text"
            }`}
          >
            <BookMarked size={16} />
            <span>Sổ Nhãn Dán</span>
          </button>
          <button
            onClick={() => {
              playSFX("tap");
              setActiveTab("canvas");
            }}
            className={`flex items-center gap-1.5 px-3 sm:px-4 min-h-[44px] rounded-xl text-sm font-bold transition-all ${
              activeTab === "canvas"
                ? "bg-gradient-to-r from-amber-500 to-pink-500 text-white shadow-md"
                : "text-text-light hover:text-text"
            }`}
          >
            <Palette size={16} />
            <span>Phòng Sáng Tạo</span>
          </button>
        </div>

        {/* Sao tiêu được & tổng sao tích lũy để mở khóa */}
        <div className="flex flex-col items-end gap-1 shrink-0">
          <div className="bg-amber-100 border border-amber-300 px-3 py-1.5 rounded-2xl flex items-center gap-1.5">
            <Star size={16} className="text-amber-500 fill-amber-400" />
            <span className="text-amber-900 font-extrabold text-sm sm:text-base">{totalStars}</span>
          </div>
          <span className="text-sm font-bold text-text-light" title="Tổng sao đã tích lũy (dùng để mở khóa)">
            🏆 {lifetimeStars}
          </span>
        </div>
      </header>

      {/* TAB 1: SỔ NHÃN DÁN (COLLECTION / SHOP) */}
      {activeTab === "book" && (
        <main className="px-4 sm:px-5 pb-28 sm:pb-32 lg:pb-36 relative z-10 max-w-4xl mx-auto w-full flex-1">
          <div className="text-center mb-4 sm:mb-5">
            <h2 className="text-xl sm:text-2xl font-black tracking-wide text-text mb-1" style={{ fontFamily: "var(--font-heading)" }}>
              Bộ Sưu Tập Nhãn Dán
            </h2>
            <p className="text-sm text-text-light">
              Đã tích lũy {lifetimeStars} ⭐ • Đã có {unlockedStickers.length}/{STICKERS.length} nhãn dán
            </p>
            <p className="text-sm text-text-light">
              Học chăm chỉ để có sao đổi nhãn dán thần kỳ nhé!
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4 max-w-3xl mx-auto">
            {STICKERS.map((sticker) => {
              const isUnlocked = unlockedStickers.includes(sticker.id);
              const canAfford = totalStars >= sticker.price;

              return (
                <motion.div
                  key={sticker.id}
                  whileHover={{ scale: 1.03 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => handleBuySticker(sticker)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") handleBuySticker(sticker);
                  }}
                  className={`
                    relative aspect-[4/3] sm:aspect-[5/4] md:aspect-square max-h-[160px] sm:max-h-[175px] min-h-[120px] rounded-2xl sm:rounded-3xl p-2.5 sm:p-3 flex flex-col items-center justify-center cursor-pointer transition-all duration-300
                    ${isUnlocked 
                      ? "bg-white/90 border-2 border-amber-200 shadow-md" 
                      : "bg-white/65 border-2 border-white/80 shadow-sm"
                    }
                  `}
                >
                  {/* Sticker Emoji */}
                  <div className={`text-4xl sm:text-5xl md:text-5xl mb-1 transition-all duration-500 ${
                    !isUnlocked 
                      ? "grayscale opacity-40 blur-[1px]" 
                      : "filter-none scale-110 drop-shadow-sm"
                  }`}>
                    {sticker.emoji}
                  </div>
                  
                  {/* Name */}
                  <span className={`text-sm font-bold text-center ${isUnlocked ? "text-text" : "text-text-light"}`}>
                    {sticker.name}
                  </span>

                  {/* Price Tag / Status */}
                  <div className="absolute bottom-0 translate-y-1/2">
                    {isUnlocked ? (
                      <div className="bg-emerald-500 text-white text-sm font-bold px-3 py-1 rounded-full flex items-center gap-1 shadow-md">
                        <Check size={14} /> Đã Có
                      </div>
                    ) : (
                      <div className={`text-sm font-bold px-3 py-1 rounded-full flex items-center gap-1 shadow-sm ${
                        canAfford 
                          ? "bg-amber-400 text-amber-950 animate-pulse" 
                          : "bg-gray-200 text-gray-600"
                      }`}>
                        {canAfford ? <Star size={14} className="fill-amber-950" /> : <Lock size={14} />}
                        {sticker.price} sao
                      </div>
                    )}
                  </div>
                </motion.div>
              );
            })}
          </div>

          <div className="mt-6 sm:mt-8 text-center">
            <button
              onClick={() => {
                playSFX("tap");
                setActiveTab("canvas");
              }}
              className="px-5 min-h-[48px] rounded-2xl bg-gradient-to-r from-purple-500 to-indigo-500 text-white font-bold text-sm shadow-lg flex items-center gap-2 mx-auto active:scale-95 transition-transform"
            >
              <Palette size={16} />
              <span>Vào Phòng Sáng Tạo Dán Tranh 🎨</span>
            </button>
          </div>
        </main>
      )}

      {/* TAB 2: PHÒNG SÁNG TẠO (INTERACTIVE CANVAS) */}
      {activeTab === "canvas" && (
        <main className="px-4 sm:px-5 pb-28 sm:pb-32 lg:pb-36 relative z-10 max-w-4xl mx-auto w-full flex-1 flex flex-col gap-2.5 sm:gap-3">
          {/* Top Canvas Controls Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 bg-white/85 p-2.5 sm:p-3 rounded-2xl border border-white/80 shadow-sm">
            {/* Theme Selector */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 max-w-full">
              <span className="text-sm font-bold text-text-light shrink-0 mr-1">Bối cảnh:</span>
              {THEMES.map((theme) => (
                <button
                  key={theme.id}
                  onClick={() => {
                    playSFX("tap");
                    setCurrentTheme(theme);
                  }}
                  className={`flex items-center gap-1 px-3 min-h-[44px] rounded-xl text-sm font-bold shrink-0 transition-all ${
                    currentTheme.id === theme.id
                      ? "bg-primary text-white shadow-md"
                      : "bg-white/70 text-text-light hover:bg-white"
                  }`}
                >
                  <span>{theme.emoji}</span>
                  <span className="hidden sm:inline">{theme.name}</span>
                </button>
              ))}
            </div>

            {/* Quick Action Tools */}
            <div className="flex items-center gap-1.5 ml-auto">
              <button
                onClick={randomizeScene}
                className="min-w-[44px] min-h-[44px] px-3 rounded-xl bg-white hover:bg-amber-50 text-amber-700 border border-amber-100 text-sm font-bold flex items-center gap-1 active:scale-95 transition-transform"
                title="Xếp tự động"
              >
                <Dices size={16} />
                <span className="hidden sm:inline">Ngẫu nhiên</span>
              </button>

              <button
                onClick={clearCanvas}
                disabled={placedStickers.length === 0}
                className="min-w-[44px] min-h-[44px] px-3 rounded-xl bg-white hover:bg-rose-50 text-rose-600 border border-rose-100 text-sm font-bold flex items-center gap-1 disabled:opacity-30 active:scale-95 transition-transform"
                title="Xoá tranh"
              >
                <RefreshCw size={16} />
                <span className="hidden sm:inline">Làm sạch</span>
              </button>

              <button
                onClick={saveCanvasScene}
                disabled={placedStickers.length === 0}
                className="min-h-[44px] px-4 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 text-white text-sm font-bold flex items-center gap-1.5 shadow-md disabled:opacity-30 active:scale-95 transition-transform"
              >
                <Download size={16} />
                <span>Lưu kiệt tác</span>
              </button>
            </div>
          </div>

          {/* Interactive Canvas Stage */}
          <div
            ref={canvasRef}
            onClick={() => setSelectedPlacedId(null)}
            className={`
              relative w-full aspect-[4/3] sm:aspect-[16/9] md:aspect-[2/1] max-h-[330px] rounded-3xl overflow-hidden shadow-lg border-4 border-white/90
              bg-gradient-to-b ${currentTheme.bgGradient} transition-colors duration-700 select-none
            `}
          >
            {/* Ambient Background Scenery Elements */}
            <div className="absolute inset-0 pointer-events-none p-4 flex flex-wrap justify-between items-start opacity-70">
              {currentTheme.decorations.map((deco, idx) => (
                <motion.span
                  key={idx}
                  className="text-3xl md:text-5xl drop-shadow-md"
                  animate={{ y: [0, -6, 0] }}
                  transition={{ duration: 3 + idx, repeat: Infinity, ease: "easeInOut" }}
                >
                  {deco}
                </motion.span>
              ))}
            </div>

            {/* Empty Canvas Guidance */}
            {placedStickers.length === 0 && (
              <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center pointer-events-none">
                <div className="w-16 h-16 rounded-full bg-white/40 backdrop-blur-md flex items-center justify-center text-3xl mb-3 shadow-lg">
                  🎨
                </div>
                <h3 className="text-lg font-black text-slate-800 drop-shadow-sm mb-1">
                  Bảng Vẽ Chưa Có Nhãn Dán
                </h3>
                <p className="text-sm text-slate-700 font-medium max-w-xs">
                  Chạm vào bất kỳ nhãn dán nào ở khay bên dưới để thả vào tranh và bắt đầu sáng tạo nhé!
                </p>
              </div>
            )}

            {/* Placed Stickers Layer */}
            {placedStickers.map((item) => {
              const isSelected = selectedPlacedId === item.id;
              return (
                <motion.div
                  key={item.id}
                  drag
                  dragConstraints={canvasRef}
                  dragMomentum={false}
                  onDragEnd={(_, info) => {
                    if (!canvasRef.current) return;
                    const rect = canvasRef.current.getBoundingClientRect();
                    // Update relative percentage coordinates
                    const newX = Math.max(5, Math.min(90, ((info.point.x - rect.left) / rect.width) * 100));
                    const newY = Math.max(5, Math.min(90, ((info.point.y - rect.top) / rect.height) * 100));
                    updateSelectedSticker({ x: newX, y: newY });
                  }}
                  onClick={(e) => {
                    e.stopPropagation();
                    playSFX("pop");
                    setSelectedPlacedId(item.id);
                  }}
                  style={{
                    position: "absolute",
                    left: `${item.x}%`,
                    top: `${item.y}%`,
                    transform: `translate(-50%, -50%) scale(${item.scale}) rotate(${item.rotation}deg)`,
                  }}
                  className={`
                    cursor-grab active:cursor-grabbing touch-none p-2 rounded-2xl transition-shadow
                    ${isSelected ? "ring-4 ring-amber-400 bg-white/20 backdrop-blur-xs shadow-2xl z-30" : "z-10"}
                  `}
                >
                  <motion.div
                    whileHover={{ scale: 1.1 }}
                    whileTap={{ scale: 0.9 }}
                    className="text-6xl md:text-7xl drop-shadow-[0_8px_16px_rgba(0,0,0,0.3)] filter-none"
                  >
                    {item.emoji}
                  </motion.div>
                </motion.div>
              );
            })}
          </div>

          {/* Selected Sticker Manipulation Toolbar */}
          {selectedItem && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex items-center justify-between bg-amber-50/90 border border-amber-200 p-2.5 rounded-2xl shadow-sm"
            >
              <div className="flex items-center gap-2">
                <span className="text-2xl">{selectedItem.emoji}</span>
                <span className="text-sm font-bold text-amber-900">{selectedItem.name}</span>
              </div>

              <div className="flex items-center gap-1">
                {/* Scale Up */}
                <button
                  onClick={() => {
                    playSFX("tap");
                    updateSelectedSticker({ scale: Math.min(2.2, selectedItem.scale + 0.2) });
                  }}
                  className="w-11 h-11 rounded-xl bg-white text-text-light border border-amber-100 hover:bg-amber-100 active:scale-90 transition-transform"
                  title="Phóng to"
                >
                  <ZoomIn size={18} />
                </button>

                {/* Scale Down */}
                <button
                  onClick={() => {
                    playSFX("tap");
                    updateSelectedSticker({ scale: Math.max(0.6, selectedItem.scale - 0.2) });
                  }}
                  className="w-11 h-11 rounded-xl bg-white text-text-light border border-amber-100 hover:bg-amber-100 active:scale-90 transition-transform"
                  title="Thu nhỏ"
                >
                  <ZoomOut size={18} />
                </button>

                {/* Rotate */}
                <button
                  onClick={() => {
                    playSFX("tap");
                    updateSelectedSticker({ rotation: (selectedItem.rotation + 30) % 360 });
                  }}
                  className="w-11 h-11 rounded-xl bg-white text-text-light border border-amber-100 hover:bg-amber-100 active:scale-90 transition-transform"
                  title="Xoay"
                >
                  <RotateCw size={18} />
                </button>

                {/* Delete */}
                <button
                  onClick={removeSelectedSticker}
                  className="w-11 h-11 rounded-xl bg-rose-100 text-rose-600 hover:bg-rose-200 active:scale-90 transition-transform ml-1"
                  title="Gỡ nhãn"
                >
                  <Trash2 size={18} />
                </button>
              </div>
            </motion.div>
          )}

          {/* Bottom Sticker Dock / Drawer */}
          <div className="bg-white/85 border border-white/80 p-3 rounded-2xl shadow-sm">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-bold text-text flex items-center gap-1.5">
                <Sparkles size={16} className="text-amber-500" />
                Khay nhãn dán của bé ({availableStickers.length} mẫu sẵn sàng)
              </span>
              <span className="text-sm text-text-light">Chạm để thả vào tranh</span>
            </div>

            <div className="flex items-center gap-3 overflow-x-auto pb-2 pt-1">
              {availableStickers.map((sticker) => (
                <motion.button
                  key={sticker.id}
                  whileHover={{ scale: 1.1, y: -4 }}
                  whileTap={{ scale: 0.9 }}
                  onClick={() => addStickerToCanvas(sticker)}
                  className="w-18 h-18 min-w-[72px] shrink-0 bg-white hover:bg-amber-50 border border-amber-100 rounded-2xl flex flex-col items-center justify-center p-1 shadow-sm transition-all group"
                >
                  <span className="text-3xl">
                    {sticker.emoji}
                  </span>
                  <span className="text-sm font-bold text-text-light truncate w-full text-center mt-0.5">
                    {sticker.name}
                  </span>
                </motion.button>
              ))}

              {/* Promo to unlock more */}
              <button
                onClick={() => {
                  playSFX("tap");
                  setActiveTab("book");
                }}
                className="h-18 min-h-[72px] px-4 shrink-0 border-2 border-dashed border-amber-300 hover:border-amber-400 rounded-2xl flex items-center gap-1.5 text-sm font-bold text-amber-700 hover:text-amber-800 transition-colors"
              >
                <span>+ Thêm nhãn mới</span>
              </button>
            </div>
          </div>
        </main>
      )}

      {/* Unlock Success Modal — mở cho đến khi bé/ba mẹ chủ động đóng */}
      <AnimatePresence>
        {showUnlockModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-black/40 backdrop-blur-xs">
            <motion.div
              initial={{ scale: 0.5, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.8, opacity: 0 }}
              className="bg-white border-2 border-amber-400 p-6 sm:p-8 rounded-3xl shadow-2xl text-center flex flex-col items-center gap-3 max-w-sm w-full"
            >
              <span className="text-6xl animate-bounce">🎉</span>
              <h3 className="text-xl sm:text-2xl font-black text-amber-600" style={{ fontFamily: "var(--font-heading)" }}>
                MỞ KHOÁ THÀNH CÔNG!
              </h3>
              <p className="text-sm text-text-light">
                Nhãn dán mới đã sẵn sàng trong Phòng Sáng Tạo!
              </p>
              <button
                onClick={() => {
                  playSFX("tap");
                  setShowUnlockModal(false);
                  setActiveTab("canvas");
                }}
                className="mt-2 px-6 min-h-[48px] rounded-2xl bg-gradient-to-r from-amber-400 to-pink-500 text-white font-bold text-sm shadow-md"
              >
                Vào Phòng Sáng Tạo 🎨
              </button>
              <button
                onClick={() => {
                  playSFX("tap");
                  setShowUnlockModal(false);
                }}
                className="min-h-[44px] px-4 text-sm font-bold text-text-light"
              >
                Đóng
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Thông báo khi chưa đủ sao */}
      <AnimatePresence>
        {needToast && (
          <motion.div
            initial={{ opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 40 }}
            className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 bg-amber-100 border-2 border-amber-400 text-amber-950 font-bold text-sm px-5 py-3 rounded-2xl shadow-xl max-w-[92vw] text-center"
          >
            ⭐ {needToast}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Save Toast Notification */}
      <AnimatePresence>
        {saveToast && (
          <motion.div
            initial={{ opacity: 0, y: 50 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 50 }}
            className="fixed bottom-6 left-1/2 -translate-x-1/2 bg-emerald-600 text-white font-bold text-sm px-5 py-3 rounded-full shadow-2xl flex items-center gap-2 z-50 border border-emerald-400"
          >
            <span>🌟</span>
            <span>Đã lưu kiệt tác của bé vào máy thành công!</span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
