"use client";

import { useState, useRef, useEffect, useCallback, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  X,
  Play,
  Pause,
  RotateCcw,
  RotateCw,
  BookOpen,
  Volume2,
  Languages,
  Sparkles,
  Lock,
  Unlock,
  SkipBack,
  SkipForward,
  Heart,
  Award,
  Maximize2,
  Minimize2,
  ChevronDown,
  Music,
} from "lucide-react";
import { Song, songsEn, songsVi, getRecommendedSongs } from "@/data/songs";
import { markVideoAsUnplayable, isUnplayableVideo } from "@/utils/videoHealthManager";
import { useAppStore } from "@/stores/appStore";
import { playSFX, pauseBGMForVideo, resumeBGMAfterVideo } from "@/utils/soundEffects";
import { useSpeech } from "@/hooks/useSpeech";
import { renderAvatar } from "@/utils/avatarHelper";
import VideoEndRecommendation, { RecommendedItem } from "@/components/videos/VideoEndRecommendation";
import YouTubeKidsVideoDrawer from "@/components/videos/YouTubeKidsVideoDrawer";

interface KaraokePlayerProps {
  song: Song;
  onClose: () => void;
  isFavorite?: boolean;
  onToggleFavorite?: () => void;
  onSelectSong?: (newSong: Song) => void;
  randomMode?: boolean;
  /** Giữ gợi ý đúng kho Anh / Việt khi đang ở tab riêng */
  language?: "en" | "vi";
}

export default function KaraokePlayer({
  song,
  onClose,
  isFavorite = false,
  onToggleFavorite,
  onSelectSong,
  randomMode = false,
  language,
}: KaraokePlayerProps) {
  const { awardDailyStars } = useAppStore();
  const { speak } = useSpeech();
  const [currentSong, setCurrentSong] = useState<Song>(song);
  const [starsAwardedThisOpen, setStarsAwardedThisOpen] = useState(false);
  const [showStarToast, setShowStarToast] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [showLyricsPanel, setShowLyricsPanel] = useState(false);
  const [showTranslation, setShowTranslation] = useState(true);
  const [mobileTab, setMobileTab] = useState<"lyrics" | "recs">("lyrics");
  const [isSongEnded, setIsSongEnded] = useState(false);
  const [showQuickDrawer, setShowQuickDrawer] = useState(false);
  const [playbackError, setPlaybackError] = useState<string | null>(null);
  // Mặc định TẮT tự phát tiếp để bảo vệ trẻ
  const [isAutoPlayNext, setIsAutoPlayNext] = useState(false);
  const [iframeKey, setIframeKey] = useState(0);
  const [isLocked, setIsLocked] = useState(false);
  const [showHUD, setShowHUD] = useState(false);
  const [historyStack, setHistoryStack] = useState<string[]>([]);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isMobileLandscape, setIsMobileLandscape] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [deviceType, setDeviceType] = useState<"phone" | "tablet" | "desktop">("desktop");
  const [isLandscape, setIsLandscape] = useState(false);
  const [isForceLandscape, setIsForceLandscape] = useState(false);
  const [videoScaleMode, setVideoScaleMode] = useState<"fit" | "fill">("fit");
  const [supportsHover, setSupportsHover] = useState(false);
  const [duration, setDuration] = useState(180);
  const [parentQuiz, setParentQuiz] = useState<{ num1: number; num2: number; ans: number; options: number[] } | null>(null);

  // Touch gesture & smooth scrubbing state
  const [doubleTapRipple, setDoubleTapRipple] = useState<{
    type: "rewind" | "forward";
    id: number;
  } | null>(null);
  const [isScrubbing, setIsScrubbing] = useState(false);
  const [scrubTime, setScrubTime] = useState(0);
  const scrubberTrackRef = useRef<HTMLDivElement | null>(null);

  // Gesture handling refs
  const tapTimerRef = useRef<NodeJS.Timeout | null>(null);
  const lastTapRef = useRef<{ time: number; x: number; y: number } | null>(null);
  const lastHUDToggleTimeRef = useRef<number>(0);
  const lastUserPlayToggleTimeRef = useRef<number>(0);
  const hudTimerRef = useRef<NodeJS.Timeout | null>(null);
  const currentTimeRef = useRef<number>(0);
  const isPlayingRef = useRef<boolean>(true);
  const showHUDRef = useRef<boolean>(false);
  const isLockedRef = useRef<boolean>(false);
  const actualMediaPlayingRef = useRef<boolean>(false);
  const lastPlayingSignalRef = useRef<number>(0);
  const lastInfoTimeRef = useRef<number | null>(null);
  const actualPlaySecondsRef = useRef<number>(0);
  const lastPlayTickAtRef = useRef<number>(0);
  const starsAwardedRef = useRef<boolean>(false);
  const starToastTimerRef = useRef<NodeJS.Timeout | null>(null);
  const modalRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const activeLineRef = useRef<HTMLDivElement | null>(null);

  const resetPlaybackAwardState = useCallback(() => {
    actualMediaPlayingRef.current = false;
    lastPlayingSignalRef.current = 0;
    lastInfoTimeRef.current = null;
    actualPlaySecondsRef.current = 0;
    lastPlayTickAtRef.current = 0;
    starsAwardedRef.current = false;
    setStarsAwardedThisOpen(false);
    setShowStarToast(false);
  }, []);

  const awardSongStars = useCallback(() => {
    if (starsAwardedRef.current) return;
    const awarded = awardDailyStars(`song:${currentSong.id}`, 5);
    starsAwardedRef.current = true;
    if (awarded > 0) {
      setStarsAwardedThisOpen(true);
      setShowStarToast(true);
      playSFX("star");
      speak("Chúc mừng bé! Bé được 5 sao!", "vi-VN");
      if (starToastTimerRef.current) clearTimeout(starToastTimerRef.current);
      starToastTimerRef.current = setTimeout(() => setShowStarToast(false), 3500);
    }
  }, [awardDailyStars, currentSong.id, speak]);

  const isPhone = deviceType === "phone";
  const isTablet = deviceType === "tablet";
  const isEffectiveLandscape = isLandscape || (isPhone && isForceLandscape);
  const isFullMode = isFullscreen || isEffectiveLandscape;
  const isEnglishSong = useMemo(() => songsEn.some((s) => s.id === currentSong.id), [currentSong.id]);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const mq = window.matchMedia("(hover: hover) and (pointer: fine)");
      setSupportsHover(mq.matches);
      const updateHover = (e: MediaQueryListEvent) => setSupportsHover(e.matches);
      try {
        mq.addEventListener("change", updateHover);
        return () => mq.removeEventListener("change", updateHover);
      } catch {
        mq.addListener?.(updateHover);
        return () => mq.removeListener?.(updateHover);
      }
    }
  }, []);

  // Detect mobile & landscape orientation
  useEffect(() => {
    const handleResize = () => {
      if (typeof window === "undefined") return;
      const w = window.innerWidth;
      const h = window.innerHeight;
      const minDim = Math.min(w, h);
      const maxDim = Math.max(w, h);
      const hasTouch = "ontouchstart" in window || (navigator && navigator.maxTouchPoints > 0);

      const phone = minDim < 550;
      const tablet = minDim >= 550 && maxDim <= 1366 && hasTouch;
      const desktop = !hasTouch && w >= 1024;

      if (phone) setDeviceType("phone");
      else if (tablet) setDeviceType("tablet");
      else setDeviceType("desktop");

      const landscape = w > h;
      setIsLandscape(landscape);
      setIsMobile(phone || tablet || w < 1024);
      setIsMobileLandscape(landscape && (phone || tablet || h <= 640));

      if (landscape) {
        setIsForceLandscape(false);
      }
    };

    handleResize();
    window.addEventListener("resize", handleResize);
    window.addEventListener("orientationchange", handleResize);

    const mql = window.matchMedia("(orientation: landscape)");
    const handleMql = () => handleResize();
    try {
      mql.addEventListener("change", handleMql);
    } catch {
      mql.addListener?.(handleMql);
    }

    return () => {
      window.removeEventListener("resize", handleResize);
      window.removeEventListener("orientationchange", handleResize);
      try {
        mql.removeEventListener("change", handleMql);
      } catch {
        mql.removeListener?.(handleMql);
      }
    };
  }, []);

  // Listen to native browser Fullscreen changes
  useEffect(() => {
    const onFullscreenChange = () => {
      const isDocFull = !!(
        document.fullscreenElement ||
        (document as any).webkitFullscreenElement ||
        (document as any).mozFullScreenElement ||
        (document as any).msFullscreenElement
      );
      setIsFullscreen(isDocFull);
      if (!isDocFull && isLandscape) {
        // Kept landscape if physical
      } else if (!isDocFull) {
        setIsForceLandscape(false);
      }
    };

    document.addEventListener("fullscreenchange", onFullscreenChange);
    document.addEventListener("webkitfullscreenchange", onFullscreenChange);
    document.addEventListener("mozfullscreenchange", onFullscreenChange);
    document.addEventListener("MSFullscreenChange", onFullscreenChange);

    return () => {
      document.removeEventListener("fullscreenchange", onFullscreenChange);
      document.removeEventListener("webkitfullscreenchange", onFullscreenChange);
      document.removeEventListener("mozfullscreenchange", onFullscreenChange);
      document.removeEventListener("MSFullscreenChange", onFullscreenChange);
    };
  }, [isLandscape]);

  // Toggle fullscreen mode
  const toggleFullscreen = useCallback(async () => {
    // If on phone in portrait mode, toggle CSS force landscape cinema mode directly for seamless experience!
    if (deviceType === "phone" && !isLandscape) {
      playSFX("tap");
      setIsForceLandscape((prev) => !prev);
      return;
    }

    try {
      const isDocFull = !!(
        document.fullscreenElement ||
        (document as any).webkitFullscreenElement ||
        (document as any).mozFullScreenElement ||
        (document as any).msFullscreenElement
      );

      if (!isDocFull && !isFullscreen) {
        const elem = modalRef.current || document.documentElement;
        if (elem.requestFullscreen) {
          await elem.requestFullscreen();
        } else if ((elem as any).webkitRequestFullscreen) {
          await (elem as any).webkitRequestFullscreen();
        } else if ((elem as any).mozRequestFullScreen) {
          await (elem as any).mozRequestFullScreen();
        } else if ((elem as any).msRequestFullscreen) {
          await (elem as any).msRequestFullscreen();
        }
        setIsFullscreen(true);

        try {
          if (screen.orientation && "lock" in screen.orientation) {
            await (screen.orientation as any).lock("landscape");
          }
        } catch {}
      } else {
        if (document.exitFullscreen) {
          await document.exitFullscreen();
        } else if ((document as any).webkitExitFullscreen) {
          await (document as any).webkitExitFullscreen();
        } else if ((document as any).mozCancelFullScreen) {
          await (document as any).mozCancelFullScreen();
        } else if ((document as any).msExitFullscreen) {
          await (document as any).msExitFullscreen();
        }
        setIsFullscreen(false);
        setIsForceLandscape(false);

        try {
          if (screen.orientation && "unlock" in screen.orientation) {
            screen.orientation.unlock();
          }
        } catch {}
      }
    } catch {
      if (deviceType === "phone" && !isLandscape) {
        setIsForceLandscape((prev) => !prev);
      } else {
        setIsFullscreen((prev) => !prev);
      }
    }
  }, [deviceType, isFullscreen, isLandscape]);

  // Sync state if song prop changes
  useEffect(() => {
    setCurrentSong(song);
    setCurrentTime(0);
    setIsSongEnded(false);
    setShowQuickDrawer(false);
    setShowHUD(false);
    setShowLyricsPanel(false);
    resetPlaybackAwardState();
    setIsPlaying(true);
  }, [song, resetPlaybackAwardState]);

  // Auto pause background music when opening song, and resume when closing
  useEffect(() => {
    pauseBGMForVideo();
    return () => {
      resumeBGMAfterVideo();
    };
  }, []);

  // Lock body scroll
  useEffect(() => {
    document.body.classList.add("video-modal-open");
    return () => {
      document.body.classList.remove("video-modal-open");
      if (hudTimerRef.current) clearTimeout(hudTimerRef.current);
      if (tapTimerRef.current) clearTimeout(tapTimerRef.current);
      if (starToastTimerRef.current) clearTimeout(starToastTimerRef.current);
      try {
        if (screen.orientation && "unlock" in screen.orientation) {
          screen.orientation.unlock();
        }
      } catch {}
    };
  }, []);

  // Synchronize playing ref
  useEffect(() => {
    isPlayingRef.current = isPlaying;
    isLockedRef.current = isLocked;
    showHUDRef.current = showHUD;
    if (!isPlaying && !isLocked && !isSongEnded) {
      setShowHUD(true);
      if (hudTimerRef.current) clearTimeout(hudTimerRef.current);
    }
  }, [isPlaying, showHUD, isLocked, isSongEnded]);

  // HUD Auto-Hide Timer (3.5s)
  const resetHUDTimer = useCallback(() => {
    if (hudTimerRef.current) clearTimeout(hudTimerRef.current);
    if (!isPlayingRef.current) return;
    hudTimerRef.current = setTimeout(() => {
      if (isPlayingRef.current) {
        setShowHUD(false);
      }
    }, 3500);
  }, []);

  const handleCloseHUD = useCallback(() => {
    if (Date.now() - lastHUDToggleTimeRef.current < 250) return;
    if (hudTimerRef.current) clearTimeout(hudTimerRef.current);
    setShowHUD(false);
  }, []);

  // Play / Pause Toggle with race condition protection
  const togglePlayPause = useCallback((e?: React.MouseEvent | React.TouchEvent) => {
    e?.stopPropagation();
    playSFX("tap");
    try {
      if (navigator.vibrate) navigator.vibrate(12);
    } catch {}
    lastUserPlayToggleTimeRef.current = Date.now();

    if (currentSong.localVideo && videoRef.current) {
      if (videoRef.current.paused) {
        videoRef.current.play();
        setIsPlaying(true);
        isPlayingRef.current = true;
      } else {
        videoRef.current.pause();
        setIsPlaying(false);
        isPlayingRef.current = false;
        actualMediaPlayingRef.current = false;
        lastPlayTickAtRef.current = 0;
      }
    } else if (iframeRef.current?.contentWindow) {
      setIsPlaying((prev) => {
        const next = !prev;
        isPlayingRef.current = next;
        actualMediaPlayingRef.current = false;
        lastPlayTickAtRef.current = 0;
        if (next) lastPlayingSignalRef.current = 0;
        const cmd = next ? "playVideo" : "pauseVideo";
        try {
          iframeRef.current?.contentWindow?.postMessage(
            JSON.stringify({ event: "command", func: cmd, args: [] }),
            "*"
          );
        } catch {}
        return next;
      });
    }
    resetHUDTimer();
  }, [currentSong.localVideo, resetHUDTimer]);

  const formatTime = (seconds: number) => {
    if (isNaN(seconds) || seconds < 0) return "00:00";
    const m = Math.floor(seconds / 60);
    const s = Math.floor(seconds % 60);
    return `${m < 10 ? "0" : ""}${m}:${s < 10 ? "0" : ""}${s}`;
  };

  const handleSeek = useCallback((newSeconds: number) => {
    if (currentSong.localVideo && videoRef.current) {
      videoRef.current.currentTime = newSeconds;
      setCurrentTime(newSeconds);
    } else if (iframeRef.current?.contentWindow) {
      try {
        iframeRef.current.contentWindow.postMessage(
          JSON.stringify({ event: "command", func: "seekTo", args: [newSeconds, true] }),
          "*"
        );
        setCurrentTime(newSeconds);
      } catch {}
    }
    resetHUDTimer();
  }, [currentSong.localVideo, resetHUDTimer]);

  const handleSkipSeconds = useCallback((delta: number) => {
    playSFX("tap");
    const target = Math.max(0, Math.min(duration || 180, currentTime + delta));
    handleSeek(target);
  }, [currentTime, duration, handleSeek]);

  // Scrubber drag handlers
  const handleScrubberPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    if (!scrubberTrackRef.current) return;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {}
    setIsScrubbing(true);
    const rect = scrubberTrackRef.current.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const targetTime = ratio * (duration || 180);
    setScrubTime(targetTime);
    try { if (navigator.vibrate) navigator.vibrate(8); } catch {}
  };

  const handleScrubberPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isScrubbing || !scrubberTrackRef.current) return;
    e.stopPropagation();
    const rect = scrubberTrackRef.current.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const targetTime = ratio * (duration || 180);
    setScrubTime(targetTime);
  };

  const handleScrubberPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isScrubbing) return;
    e.stopPropagation();
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {}
    setIsScrubbing(false);
    const rect = scrubberTrackRef.current?.getBoundingClientRect();
    if (rect) {
      const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
      const targetTime = ratio * (duration || 180);
      handleSeek(targetTime);
    } else {
      handleSeek(scrubTime);
    }
    try { if (navigator.vibrate) navigator.vibrate(12); } catch {}
  };

  // Unified Bulletproof Tap & Double-Tap Detector for Video Surface
  const handleVideoSurfaceTap = (clientX: number, clientY: number, target: HTMLElement) => {
    if (isLocked) return;
    const rect = target.getBoundingClientRect();
    const now = Date.now();
    const relX = clientX - rect.left;
    const ratio = relX / rect.width;

    if (
      lastTapRef.current &&
      now - lastTapRef.current.time < 300 &&
      Math.hypot(clientX - lastTapRef.current.x, clientY - lastTapRef.current.y) < 50
    ) {
      if (tapTimerRef.current) {
        clearTimeout(tapTimerRef.current);
        tapTimerRef.current = null;
      }
      lastTapRef.current = null;

      if (ratio < 0.38) {
        handleSkipSeconds(-10);
        setDoubleTapRipple({ type: "rewind", id: Date.now() });
        try { if (navigator.vibrate) navigator.vibrate(12); } catch {}
        setTimeout(() => setDoubleTapRipple(null), 800);
        return;
      } else if (ratio > 0.62) {
        handleSkipSeconds(10);
        setDoubleTapRipple({ type: "forward", id: Date.now() });
        try { if (navigator.vibrate) navigator.vibrate(12); } catch {}
        setTimeout(() => setDoubleTapRipple(null), 800);
        return;
      } else {
        togglePlayPause();
        return;
      }
    }

    // First tap: toggle HUD with cooldown protection
    lastTapRef.current = { time: now, x: clientX, y: clientY };

    if (now - lastHUDToggleTimeRef.current > 300) {
      lastHUDToggleTimeRef.current = now;
      setShowHUD((prev) => {
        const next = !prev;
        if (next) resetHUDTimer();
        return next;
      });
    }
  };

  const generateQuiz = () => {
    const n1 = Math.floor(Math.random() * 4) + 2;
    const n2 = Math.floor(Math.random() * 4) + 2;
    const correct = n1 * n2;
    const options = [correct];
    while (options.length < 4) {
      const wrong = correct + (Math.floor(Math.random() * 7) - 3) * 2;
      if (wrong > 0 && !options.includes(wrong)) {
        options.push(wrong);
      }
    }
    options.sort(() => Math.random() - 0.5);
    return { num1: n1, num2: n2, ans: correct, options };
  };

  const toggleLock = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    if (isLocked) {
      // Khi đã khóa, chỉ Ba Mẹ trả lời đúng phép tính mới mở được
      playSFX("boop");
      return;
    }
    playSFX("tap");
    setIsLocked(true);
    setParentQuiz(generateQuiz());
    setShowHUD(false);
    setShowQuickDrawer(false);
  };

  // Award 5 stars only after ~25 seconds of REAL playback, at most once per song per day
  useEffect(() => {
    const interval = setInterval(() => {
      if (
        starsAwardedRef.current ||
        isLockedRef.current ||
        !isPlayingRef.current ||
        !actualMediaPlayingRef.current ||
        document.hidden ||
        Date.now() - lastPlayingSignalRef.current > 5000
      ) {
        lastPlayTickAtRef.current = 0;
        return;
      }
      const now = Date.now();
      if (lastPlayTickAtRef.current === 0) {
        lastPlayTickAtRef.current = now;
        return;
      }
      const delta = (now - lastPlayTickAtRef.current) / 1000;
      lastPlayTickAtRef.current = now;
      if (delta <= 0 || delta > 3) return;
      actualPlaySecondsRef.current += Math.min(delta, 1.5);
      if (actualPlaySecondsRef.current >= 25) {
        awardSongStars();
      }
    }, 1000);
    return () => clearInterval(interval);
  }, [awardSongStars]);

  // Pool of 20 song recommendations
  const [songRecommendations, setSongRecommendations] = useState<RecommendedItem[]>(() =>
    getRecommendedSongs(currentSong, 20, randomMode, language).map((s) => ({
      id: s.id,
      title: s.title,
      thumbnail: s.youtubeId
        ? `https://img.youtube.com/vi/${s.youtubeId}/hqdefault.jpg`
        : "/images/bg-kid.png",
      channelOrArtist: isEnglishSong ? "English Nursery" : "Bài Hát Thiếu Nhi",
      avatarOrEmoji: s.emoji,
      duration: "02:30",
      categoryName: "Karaoke Ca Nhạc",
    }))
  );

  useEffect(() => {
    setSongRecommendations(
      getRecommendedSongs(currentSong, 20, randomMode, language).map((s) => ({
        id: s.id,
        title: s.title,
        thumbnail: s.youtubeId
          ? `https://img.youtube.com/vi/${s.youtubeId}/hqdefault.jpg`
          : "/images/bg-kid.png",
        channelOrArtist: isEnglishSong ? "English Nursery" : "Bài Hát Thiếu Nhi",
        avatarOrEmoji: s.emoji,
        duration: "02:30",
        categoryName: "Karaoke Ca Nhạc",
      }))
    );
  }, [currentSong, randomMode, isEnglishSong, language]);

  const handleRefreshSongRecommendations = () => {
    setSongRecommendations(
      getRecommendedSongs(currentSong, 20, randomMode, language).map((s) => ({
        id: s.id,
        title: s.title,
        thumbnail: s.youtubeId
          ? `https://img.youtube.com/vi/${s.youtubeId}/hqdefault.jpg`
          : "/images/bg-kid.png",
        channelOrArtist: isEnglishSong ? "English Nursery" : "Bài Hát Thiếu Nhi",
        avatarOrEmoji: s.emoji,
        duration: "02:30",
        categoryName: "Karaoke Ca Nhạc",
      }))
    );
  };

  const handleSongFinished = () => {
    // End-of-song award also requires genuine actual playback
    if (
      !document.hidden &&
      !isLockedRef.current &&
      Date.now() - lastPlayingSignalRef.current < 10000
    ) {
      awardSongStars();
    }
    actualMediaPlayingRef.current = false;
    setIsSongEnded(true);
    setShowHUD(false);
  };

  const handleSelectNextSong = (nextId: string) => {
    const allSongs = [...songsEn, ...songsVi];
    const nextS = allSongs.find((s) => s.id === nextId);
    if (nextS) {
      setHistoryStack((prev) => [...prev, currentSong.id]);
      setCurrentSong(nextS);
      setIsSongEnded(false);
      setShowQuickDrawer(false);
      setShowHUD(false);
      setIsPlaying(true);
      setIframeKey((prev) => prev + 1);
      resetPlaybackAwardState();
        onSelectSong?.(nextS);
    }
  };

  const handlePreviousSong = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    playSFX("tap");
    if (historyStack.length > 0) {
      const prevId = historyStack[historyStack.length - 1];
      setHistoryStack((prev) => prev.slice(0, -1));
      const allSongs = [...songsEn, ...songsVi];
      const prevS = allSongs.find((s) => s.id === prevId);
      if (prevS) {
        setCurrentSong(prevS);
        setIsSongEnded(false);
        setShowQuickDrawer(false);
        setShowHUD(false);
        setIsPlaying(true);
        setIframeKey((prev) => prev + 1);
        resetPlaybackAwardState();
            onSelectSong?.(prevS);
        return;
      }
    }
    const pool = isEnglishSong ? songsEn : songsVi;
    const others = pool.filter((s) => s.id !== currentSong.id);
    if (others.length > 0) {
      const fallback = others[Math.floor(Math.random() * others.length)];
      handleSelectNextSong(fallback.id);
    }
  };

  const handleNextSongShortcut = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    playSFX("tap");
    if (randomMode) {
      handleRandomSurprise();
    } else if (songRecommendations.length > 0) {
      handleSelectNextSong(songRecommendations[0].id);
    } else {
      handleRandomSurprise();
    }
  };

  const handleRandomSurprise = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    playSFX("pop");
    const allSongs = [...songsEn, ...songsVi].filter((s) => s.id !== currentSong.id);
    if (allSongs.length === 0) return;
    const randomSong = allSongs[Math.floor(Math.random() * allSongs.length)];
    setHistoryStack((prev) => [...prev, currentSong.id]);
    setCurrentSong(randomSong);
    setIsSongEnded(false);
    setShowQuickDrawer(false);
    setShowHUD(false);
    setIsPlaying(true);
    setIframeKey((prev) => prev + 1);
    resetPlaybackAwardState();
    onSelectSong?.(randomSong);
  };

  const handleReplay = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    setIsSongEnded(false);
    setShowHUD(false);
    setIsPlaying(true);
    setIframeKey((prev) => prev + 1);
    if (videoRef.current) {
      videoRef.current.currentTime = 0;
      videoRef.current.play();
    }
  };

  const handleClose = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    if (isLocked) {
      playSFX("boop");
      return;
    }
    playSFX("tap");
    if (
      document.fullscreenElement ||
      (document as any).webkitFullscreenElement ||
      (document as any).mozFullScreenElement ||
      (document as any).msFullscreenElement
    ) {
      try {
        if (document.exitFullscreen) {
          document.exitFullscreen();
        } else if ((document as any).webkitExitFullscreen) {
          (document as any).webkitExitFullscreen();
        }
      } catch {}
    }
    try {
      if (screen.orientation && "unlock" in screen.orientation) {
        screen.orientation.unlock();
      }
    } catch {}
    setIsFullscreen(false);
    setIsForceLandscape(false);
    onClose();
  };

  const handleTimeUpdate = () => {
    if (videoRef.current) {
      const ct = videoRef.current.currentTime;
      setCurrentTime(ct);
      currentTimeRef.current = ct;
      const prevCt = lastInfoTimeRef.current;
      lastInfoTimeRef.current = ct;
      if (!videoRef.current.paused && !videoRef.current.ended) {
        actualMediaPlayingRef.current = true;
        if (prevCt === null || (ct - prevCt > 0 && ct - prevCt < 5)) {
          lastPlayingSignalRef.current = Date.now();
        }
      }
      if (videoRef.current.duration) {
        setDuration(videoRef.current.duration);
      }
    }
  };

  // YouTube postMessage handshake
  useEffect(() => {
    if (!currentSong.youtubeId) return;

    const sendHandshake = () => {
      try {
        if (iframeRef.current?.contentWindow) {
          iframeRef.current.contentWindow.postMessage(
            JSON.stringify({ event: "listening", id: 1, channel: "widget" }),
            "*"
          );
          iframeRef.current.contentWindow.postMessage(
            JSON.stringify({ event: "command", func: "addEventListener", args: ["onStateChange"] }),
            "*"
          );
          iframeRef.current.contentWindow.postMessage(
            JSON.stringify({ event: "command", func: "addEventListener", args: ["onError"] }),
            "*"
          );
        }
      } catch {}
    };

    sendHandshake();
    const interval = setInterval(sendHandshake, 1200);
    const stopTimer = setTimeout(() => clearInterval(interval), 15000);

    const handleMessage = (e: MessageEvent) => {
      try {
        let data = e.data;
        if (typeof data === "string") {
          try {
            data = JSON.parse(data);
          } catch {
            return;
          }
        }
        if (!data) return;

        // Player Error handling: only genuine YouTube errors blacklist a song
        if (data.event === "onError") {
          const errCode = Number(data.info);
          const isGenuineError = [100, 101, 150, 2, 5].includes(errCode);
          console.warn("YouTube player onError received:", data.info);
          actualMediaPlayingRef.current = false;
          lastPlayTickAtRef.current = 0;
          if (isGenuineError) {
            if (currentSong.youtubeId) {
              markVideoAsUnplayable(currentSong.youtubeId, `Karaoke YouTube onError code ${errCode}`);
            }
            setPlaybackError("Bài hát tạm thời không khả dụng");
            setTimeout(() => {
              handleNextSongShortcut();
            }, 1800);
          }
          return;
        }

        const isRecentUserToggle = Date.now() - lastUserPlayToggleTimeRef.current < 900;

        if (data.event === "onStateChange") {
          const state = data.info;
          if (state === 1 || state === "1") {
            if (!isRecentUserToggle) setIsPlaying(true);
            setPlaybackError(null);
            actualMediaPlayingRef.current = true;
            lastPlayingSignalRef.current = Date.now();
          } else if (state === 2 || state === "2") {
            if (!isRecentUserToggle) setIsPlaying(false);
            actualMediaPlayingRef.current = false;
            lastPlayTickAtRef.current = 0;
          } else if (state === 3 || state === "3") {
            actualMediaPlayingRef.current = false;
            lastPlayTickAtRef.current = 0;
          }
          if (state === 0 || state === "0") {
            actualMediaPlayingRef.current = false;
            handleSongFinished();
          }
        }

        if (data.event === "infoDelivery" && data.info) {
          const ps = data.info.playerState;
          if (ps === 1 || ps === "1") {
            if (!isRecentUserToggle) setIsPlaying(true);
            actualMediaPlayingRef.current = true;
            lastPlayingSignalRef.current = Date.now();
          } else if (ps === 2 || ps === "2") {
            if (!isRecentUserToggle) setIsPlaying(false);
            actualMediaPlayingRef.current = false;
            lastPlayTickAtRef.current = 0;
          } else if (ps === 3 || ps === "3") {
            actualMediaPlayingRef.current = false;
            lastPlayTickAtRef.current = 0;
          }
          if (ps === 0 || ps === "0") {
            actualMediaPlayingRef.current = false;
            handleSongFinished();
          }

          const ct = data.info.currentTime;
          const dur = data.info.duration;
          if (typeof ct === "number") {
            const prevCt = lastInfoTimeRef.current;
            const ctDelta = prevCt === null ? 0 : ct - prevCt;
            lastInfoTimeRef.current = ct;
            if (ctDelta > 0 && ctDelta < 5 && actualMediaPlayingRef.current) {
              lastPlayingSignalRef.current = Date.now();
            } else if (ctDelta < -1) {
              lastPlayTickAtRef.current = 0;
            }
            currentTimeRef.current = ct;
            setCurrentTime(ct);
          }
          if (typeof dur === "number" && dur > 0) {
            setDuration((prev) => (prev === dur ? prev : dur));
          }
        }
      } catch {}
    };

    window.addEventListener("message", handleMessage);
    return () => {
      clearInterval(interval);
      clearTimeout(stopTimer);
      window.removeEventListener("message", handleMessage);
    };
  }, [iframeKey, currentSong.id, currentSong.youtubeId]);

  // Synchronized active lyric index
  const activeLineIndex = useMemo(() => {
    if (!currentSong.lyrics || currentSong.lyrics.length === 0) return -1;
    let idx = -1;
    for (let i = 0; i < currentSong.lyrics.length; i++) {
      if (currentTime >= currentSong.lyrics[i].time) {
        idx = i;
      } else {
        break;
      }
    }
    return idx;
  }, [currentSong.lyrics, currentTime]);

  // Auto-scroll active lyric into view
  useEffect(() => {
    if (activeLineRef.current) {
      activeLineRef.current.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  }, [activeLineIndex]);

  const handleSpeakLine = (text: string) => {
    playSFX("tap");
    speak(text, isEnglishSong ? "en-US" : "vi-VN", 0.85);
  };

  const handleSpeakWord = (word: string) => {
    playSFX("tap");
    speak(word, isEnglishSong ? "en-US" : "vi-VN", 0.8);
  };

  return (
    <motion.div
      ref={modalRef}
      id="karaoke-player-modal"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className={`fixed inset-0 z-[1000] select-none bg-black overflow-hidden ${
        isFullMode
          ? "flex items-center justify-center bg-black"
          : isMobile
          ? "flex flex-col bg-[#07090E]"
          : "flex items-center justify-center bg-black/95"
      }`}
      style={
        isForceLandscape && !isLandscape && isPhone
          ? {
              position: "fixed",
              top: 0,
              left: "100vw",
              width: "100vh",
              height: "100vw",
              transform: "rotate(90deg)",
              transformOrigin: "top left",
              zIndex: 1000,
              overflow: "hidden",
            }
          : undefined
      }
    >
      {/* ----------------- DESKTOP TOP CONTROLS HEADER ----------------- */}
      {!isFullMode && !isMobile && (
        <div
          className={`absolute top-0 left-0 right-0 z-30 flex items-center justify-between p-3 sm:p-4 bg-gradient-to-b from-black/90 via-black/50 to-transparent transition-opacity duration-300 ${
            showHUD || isLocked ? "opacity-100 pointer-events-auto" : "opacity-90 hover:opacity-100"
          }`}
          style={{
            paddingLeft: "max(env(safe-area-inset-left, 16px), 16px)",
            paddingRight: "max(env(safe-area-inset-right, 16px), 16px)",
            paddingTop: "max(env(safe-area-inset-top, 16px), 16px)",
          }}
        >
          {/* Song Info & Emoji Avatar */}
          <div className="flex items-center gap-3 flex-1 min-w-0 mr-4">
            <div className="w-10 h-10 rounded-2xl bg-white/10 backdrop-blur-md border border-white/20 flex items-center justify-center text-2xl shrink-0 shadow-inner">
              {currentSong.emoji || "🎵"}
            </div>
            <div className="min-w-0 flex-1 overflow-hidden">
              <div className="flex items-center gap-2">
                <span className="text-sm font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-white/20 text-amber-300 truncate">
                  {isEnglishSong ? "English Nursery" : "Bài Hát Thiếu Nhi"}
                </span>
                <span className="text-sm text-white/70">Karaoke Lời Nhạc</span>
              </div>
              <h2
                className="text-white text-sm md:text-base font-bold truncate drop-shadow-md leading-tight mt-0.5"
                style={{ fontFamily: "var(--font-heading)" }}
                title={currentSong.title}
              >
                {currentSong.title}
              </h2>
            </div>
          </div>

          {/* Desktop Right Action Buttons */}
          <div className="flex items-center gap-2 shrink-0">
            <motion.button
              type="button"
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.92 }}
              onClick={handleRandomSurprise}
              className="min-h-[44px] px-3 py-2 rounded-full border border-amber-400/40 bg-gradient-to-r from-amber-400/20 to-orange-500/20 text-amber-300 hover:bg-amber-400/30 text-sm font-bold flex items-center gap-1 transition-all cursor-pointer"
            >
              <span>🎲</span>
              <span>Ngẫu nhiên</span>
            </motion.button>

            <motion.button
              whileTap={{ scale: 0.95 }}
              onClick={(e) => {
                e.stopPropagation();
                playSFX("tap");
                setShowLyricsPanel(!showLyricsPanel);
              }}
              className={`min-h-[44px] px-3 py-2 rounded-full border text-sm font-bold flex items-center gap-1 transition-all cursor-pointer shadow-sm ${
                showLyricsPanel
                  ? "bg-amber-400 text-slate-950 border-amber-300 font-black"
                  : "bg-white/20 text-white border-white/30 hover:bg-white/30"
              }`}
            >
              <Music size={14} />
              <span>{showLyricsPanel ? "Ẩn Lời Hát" : "Lời Bài Hát"}</span>
            </motion.button>

            <motion.button
              whileTap={{ scale: 0.9 }}
              onClick={(e) => {
                e.stopPropagation();
                playSFX("tap");
                toggleFullscreen();
              }}
              className="w-11 h-11 rounded-full border border-white/25 bg-white/20 text-amber-300 flex items-center justify-center hover:bg-white/30 cursor-pointer"
              title="Toàn màn hình"
            >
              {isFullMode ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
            </motion.button>

            <motion.button
              whileTap={{ scale: 0.9 }}
              onClick={(e) => {
                e.stopPropagation();
                playSFX("tap");
                onToggleFavorite?.();
              }}
              className={`w-11 h-11 rounded-full border flex items-center justify-center transition-colors cursor-pointer ${
                isFavorite
                  ? "bg-red-500/30 border-red-400 text-red-400"
                  : "bg-white/20 border-white/25 text-white/70 hover:bg-white/30"
              }`}
              title={isFavorite ? "Bỏ yêu thích" : "Yêu thích"}
            >
              <Heart size={16} fill={isFavorite ? "#F87171" : "none"} />
            </motion.button>

            <motion.button
              whileTap={{ scale: 0.9 }}
              onClick={toggleLock}
              className={`w-11 h-11 rounded-full border flex items-center justify-center transition-colors cursor-pointer ${
                isLocked
                  ? "bg-amber-500 text-slate-950 border-amber-300"
                  : "bg-white/20 border-white/25 text-white/70 hover:bg-white/30"
              }`}
              title="Khóa màn hình cho bé"
            >
              {isLocked ? <Lock size={16} /> : <Unlock size={16} />}
            </motion.button>

            <button
              onClick={handleClose}
              className="w-11 h-11 rounded-full bg-white/20 hover:bg-white/30 border border-white/30 flex items-center justify-center text-white cursor-pointer"
              title="Đóng bài hát"
            >
              <X size={18} strokeWidth={2.5} />
            </button>
          </div>
        </div>
      )}

      {/* ----------------- MOBILE PORTRAIT TOP HEADER (Native App Feel, Safe Area Inset) ----------------- */}
      {!isFullMode && isMobile && (
        <div
          className="w-full shrink-0 flex items-center justify-between px-3 py-2 bg-gradient-to-b from-black/95 via-slate-950/90 to-slate-900/80 border-b border-white/10 z-30 select-none shadow-md"
          style={{
            paddingTop: "max(env(safe-area-inset-top, 8px), 8px)",
            paddingLeft: "max(env(safe-area-inset-left, 12px), 12px)",
            paddingRight: "max(env(safe-area-inset-right, 12px), 12px)",
          }}
        >
          <div className="flex items-center gap-2.5 min-w-0 flex-1 mr-2">
            <button
              type="button"
              onClick={handleClose}
              className="w-11 h-11 rounded-full bg-white/15 hover:bg-white/25 active:scale-90 text-white flex items-center justify-center border border-white/20 shadow-md cursor-pointer shrink-0 transition-transform"
              title="Quay lại / Đóng bài hát"
            >
              <ChevronDown size={22} className="text-white" />
            </button>

            <div className="w-8 h-8 rounded-xl bg-white/10 border border-white/20 flex items-center justify-center text-lg shrink-0 overflow-hidden shadow-inner">
              {currentSong.emoji || "🎵"}
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <span className="text-sm font-black uppercase tracking-wider px-1.5 py-0.5 rounded bg-amber-400/20 text-amber-300 truncate max-w-[120px]">
                  {isEnglishSong ? "English" : "Tiếng Việt"}
                </span>
                <span className="text-sm text-white/60 truncate">
                  Karaoke Bé Hát
                </span>
              </div>
              <h2 className="text-white text-sm font-bold truncate mt-0.5" title={currentSong.title}>
                {currentSong.title}
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                playSFX("tap");
                toggleFullscreen();
              }}
              className="min-h-[44px] px-3 py-2 rounded-full bg-gradient-to-r from-amber-400/20 to-orange-500/20 border border-amber-400/40 text-amber-300 font-bold text-sm flex items-center gap-1 active:scale-95 transition-transform cursor-pointer shadow-sm"
              title="Phóng to rạp chiếu xoay ngang"
            >
              <Maximize2 size={13} />
              <span className="text-sm font-bold">Rạp chiếu</span>
            </button>

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                playSFX("tap");
                onToggleFavorite?.();
              }}
              className={`w-11 h-11 rounded-full border flex items-center justify-center transition-colors cursor-pointer ${
                isFavorite
                  ? "bg-red-500/30 border-red-400 text-red-400"
                  : "bg-white/15 border-white/20 text-white/70"
              }`}
              title={isFavorite ? "Đã thích" : "Yêu thích"}
            >
              <Heart size={14} fill={isFavorite ? "#F87171" : "none"} />
            </button>
          </div>
        </div>
      )}

      {/* ----------------- MAIN VIDEO STAGE CONTAINER ----------------- */}
      <div
        className={`w-full transition-all duration-300 ${
          isFullMode
            ? "fixed inset-0 h-full w-full flex items-center justify-center p-0 m-0 z-20 bg-black overflow-hidden"
            : isMobile
            ? "w-full aspect-video bg-black relative shrink-0 z-10 shadow-2xl flex items-center justify-center overflow-hidden"
            : `flex-1 h-full flex flex-col lg:flex-row items-center justify-center pt-16 pb-4 px-4 gap-4 z-10 ${
                showLyricsPanel ? "max-w-7xl" : "max-w-6xl"
              }`
        }`}
        style={
          isFullMode
            ? {
                paddingLeft: "env(safe-area-inset-left, 0px)",
                paddingRight: "env(safe-area-inset-right, 0px)",
                paddingTop: "env(safe-area-inset-top, 0px)",
                paddingBottom: "env(safe-area-inset-bottom, 0px)",
              }
            : undefined
        }
      >
        {/* Video Player Box: Edge-to-Edge or Perfectly Constrained 16:9 Cinema Box */}
        <div
          className={`relative overflow-hidden bg-black flex items-center justify-center safari-rounded-fix transition-all duration-300 ${
            isFullMode
              ? videoScaleMode === "fill"
                ? "w-full h-full rounded-none"
                : "h-full aspect-video max-w-full max-h-full mx-auto rounded-none shadow-[0_0_80px_rgba(0,0,0,0.9)]"
              : isMobile
              ? "w-full h-full rounded-none"
              : showLyricsPanel
              ? "w-full lg:w-3/5 xl:w-2/3 aspect-video rounded-3xl shadow-[0_15px_50px_rgba(0,0,0,0.9)] border border-white/15"
              : "w-full aspect-video rounded-3xl shadow-[0_15px_50px_rgba(0,0,0,0.9)] border border-white/15"
          }`}
        >
          {currentSong.youtubeId ? (
            <iframe
              ref={iframeRef}
              key={`${currentSong.id}-${iframeKey}`}
              src={`https://www.youtube-nocookie.com/embed/${currentSong.youtubeId}?autoplay=1&controls=0&rel=0&modestbranding=1&iv_load_policy=3&playsinline=1&enablejsapi=1&fs=0&disablekb=1&origin=${typeof window !== "undefined" ? encodeURIComponent(window.location.origin) : ""}`}
              title={currentSong.title}
              sandbox="allow-scripts allow-same-origin allow-presentation"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
              className={`absolute inset-0 w-full h-full border-0 pointer-events-none transition-transform duration-300 origin-center ${
                isFullMode && videoScaleMode === "fill" ? "scale-[1.25] sm:scale-[1.18]" : "scale-100"
              }`}
            />
          ) : currentSong.localVideo ? (
            <video
              ref={videoRef}
              key={`${currentSong.id}-${iframeKey}`}
              src={currentSong.localVideo}
              autoPlay
              playsInline
              controls={false}
              onTimeUpdate={handleTimeUpdate}
              onEnded={handleSongFinished}
              onPlay={() => {
                setIsPlaying(true);
                actualMediaPlayingRef.current = true;
                lastPlayingSignalRef.current = Date.now();
                lastInfoTimeRef.current = null;
                lastPlayTickAtRef.current = 0;
                setPlaybackError(null);
              }}
              onPause={() => {
                setIsPlaying(false);
                actualMediaPlayingRef.current = false;
                lastPlayTickAtRef.current = 0;
              }}
              className={`absolute inset-0 w-full h-full object-contain bg-black transition-transform duration-300 origin-center ${
                isFullMode && videoScaleMode === "fill" ? "scale-[1.25] sm:scale-[1.18]" : "scale-100"
              }`}
            />
          ) : null}

          {/* Unified Touch/Click Layer on Video Surface */}
          {!showQuickDrawer && !isSongEnded && !isLocked && (
            <div
              id="karaoke-video-unified-touch-surface"
              onClick={(e) => handleVideoSurfaceTap(e.clientX, e.clientY, e.currentTarget)}
              className="absolute inset-0 z-20 cursor-pointer pointer-events-auto select-none"
              style={{
                backgroundColor: "rgba(0,0,0,0.001)",
                WebkitTapHighlightColor: "transparent",
                touchAction: "manipulation",
              }}
              title="Chạm màn hình để bật/tắt điều khiển • Chạm 2 lần hai bên để tua 10 giây"
            />
          )}

          {/* Double Tap Seek Feedback Ripple */}
          <AnimatePresence>
            {doubleTapRipple && (
              <motion.div
                initial={{ opacity: 0, scale: 0.7 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.8 }}
                transition={{ duration: 0.18 }}
                className={`absolute top-1/2 -translate-y-1/2 z-40 pointer-events-none flex flex-col items-center justify-center p-3.5 sm:p-5 rounded-3xl bg-black/85 backdrop-blur-md border border-cyan-400/60 shadow-[0_0_35px_rgba(6,182,212,0.6)] text-cyan-300 select-none ${
                  doubleTapRipple.type === "rewind" ? "left-6 sm:left-14" : "right-6 sm:right-14"
                }`}
              >
                <div className="w-12 h-12 rounded-full bg-cyan-500/20 flex items-center justify-center mb-1">
                  {doubleTapRipple.type === "rewind" ? (
                    <RotateCcw size={28} className="text-cyan-400 animate-spin" />
                  ) : (
                    <RotateCw size={28} className="text-cyan-400 animate-spin" />
                  )}
                </div>
                <span className="text-lg sm:text-xl font-black tracking-tight" style={{ fontFamily: "var(--font-heading)" }}>
                  {doubleTapRipple.type === "rewind" ? "-10s" : "+10s"}
                </span>
                <span className="text-sm font-bold text-white/80">
                  {doubleTapRipple.type === "rewind" ? "Tua lùi 10s" : "Tua tới 10s"}
                </span>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Floating Recommendation Quick Pill on Video Bottom-Right Corner */}
          {!showQuickDrawer && !isSongEnded && !isLocked && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                playSFX("pop");
                setShowQuickDrawer(true);
                setShowHUD(false);
              }}
              className={`absolute right-2.5 sm:right-4 z-35 min-h-[44px] px-3 sm:px-4 py-2 rounded-full bg-gradient-to-r from-amber-400 via-orange-400 to-amber-500 hover:from-amber-300 hover:to-orange-400 active:bg-amber-300 text-slate-950 font-black text-sm flex items-center gap-1.5 shadow-[0_6px_25px_rgba(245,158,11,0.65)] border-2 border-amber-200/90 active:scale-95 transition-all select-none cursor-pointer backdrop-blur-md ${
                showHUD ? "bottom-14 sm:bottom-18" : "bottom-2.5 sm:bottom-4"
              }`}
              title="Mở danh sách bài hát gợi ý tiếp theo"
            >
              <span className="text-base sm:text-lg animate-bounce">🎈</span>
              <span className="font-black tracking-tight" style={{ fontFamily: "var(--font-heading)" }}>
                Gợi ý ({songRecommendations.length})
              </span>
            </button>
          )}

          {/* ----------------- MOBILE / FULLSCREEN HUD CONTROLS OVERLAY ----------------- */}
          <AnimatePresence>
            {(showHUD || !isPlaying) && !isLocked && !isSongEnded && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.18 }}
                onClick={(e) => {
                  const target = e.target as HTMLElement;
                  if (!target.closest("button, input, [role='button'], .no-hud-dismiss")) {
                    handleCloseHUD();
                  }
                }}
                className="absolute inset-0 z-30 bg-black/60 backdrop-blur-[2px] flex flex-col justify-between p-2.5 sm:p-4 select-none pointer-events-auto cursor-pointer"
                style={{
                  paddingLeft: "max(env(safe-area-inset-left, 12px), 12px)",
                  paddingRight: "max(env(safe-area-inset-right, 12px), 12px)",
                  paddingTop: "max(env(safe-area-inset-top, 10px), 10px)",
                  paddingBottom: "max(env(safe-area-inset-bottom, 10px), 10px)",
                }}
              >
                {/* Top Video Header Row */}
                <div className="flex items-center justify-between w-full pointer-events-auto z-10 gap-2">
                  <div className="flex items-center gap-2 min-w-0 flex-1 mr-1">
                    <button
                      type="button"
                      onClick={handleClose}
                      className="w-11 h-11 sm:w-12 sm:h-12 rounded-full bg-black/60 hover:bg-black/80 active:scale-90 text-white flex items-center justify-center border border-white/25 shadow-lg transition-transform cursor-pointer shrink-0"
                      style={{ touchAction: "manipulation" }}
                      title="Đóng bài hát"
                    >
                      {isMobile && !isFullMode ? <ChevronDown size={20} /> : <X size={18} />}
                    </button>

                    <div className="min-w-0">
                      <h3 className="text-white text-sm font-extrabold truncate drop-shadow-md">
                        {currentSong.title}
                      </h3>
                      <span className="text-sm text-amber-300 font-bold block truncate">
                        {isEnglishSong ? "English Nursery" : "Bài Hát Thiếu Nhi"}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                    {/* Fit vs Fill Mode Toggle Button (Visible in Fullscreen / Mobile Landscape) */}
                    {isFullMode && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          playSFX("tap");
                          setVideoScaleMode((prev) => (prev === "fit" ? "fill" : "fit"));
                        }}
                        className={`min-h-[44px] px-3 py-2 rounded-full border text-sm font-bold flex items-center gap-1 shadow-md transition-all active:scale-95 cursor-pointer ${
                          videoScaleMode === "fill"
                            ? "bg-gradient-to-r from-amber-400 to-orange-400 text-slate-950 border-amber-300 font-black shadow-amber-400/30"
                            : "bg-black/60 hover:bg-black/80 text-white border-white/25"
                        }`}
                        title={videoScaleMode === "fit" ? "Chuyển sang xem Tràn viền màn hình" : "Chuyển sang xem Chuẩn 16:9"}
                      >
                        {videoScaleMode === "fill" ? (
                          <>
                            <Minimize2 size={13} strokeWidth={2.5} />
                            <span>Chuẩn 16:9</span>
                          </>
                        ) : (
                          <>
                            <Maximize2 size={13} strokeWidth={2.5} />
                            <span>Tràn viền</span>
                          </>
                        )}
                      </button>
                    )}

                    {/* Rotate Back Button if in Force Landscape */}
                    {isForceLandscape && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          playSFX("tap");
                          setIsForceLandscape(false);
                        }}
                        className="min-h-[44px] px-3 py-2 rounded-full bg-cyan-500/20 text-cyan-300 border border-cyan-400/50 hover:bg-cyan-500/30 active:scale-90 text-sm font-bold flex items-center gap-1 cursor-pointer transition-transform"
                        title="Xoay lại màn hình dọc"
                      >
                        <RotateCcw size={13} />
                        <span>Xoay dọc</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={toggleLock}
                      className="w-11 h-11 sm:w-12 sm:h-12 rounded-full bg-black/60 hover:bg-black/80 active:scale-90 text-white flex items-center justify-center border border-white/25 shadow-lg transition-transform cursor-pointer"
                      style={{ touchAction: "manipulation" }}
                      title="Khóa màn hình"
                    >
                      <Lock size={15} />
                    </button>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        playSFX("tap");
                        toggleFullscreen();
                      }}
                      className="w-11 h-11 sm:w-12 sm:h-12 rounded-full bg-black/60 hover:bg-black/80 active:scale-90 text-amber-300 flex items-center justify-center border border-white/25 shadow-lg transition-transform cursor-pointer"
                      style={{ touchAction: "manipulation" }}
                      title={isFullMode ? "Thu nhỏ" : "Toàn màn hình"}
                    >
                      {isFullMode ? <Minimize2 size={16} strokeWidth={2.5} /> : <Maximize2 size={16} strokeWidth={2.5} />}
                    </button>
                  </div>
                </div>

                {/* Center Big Controls Row */}
                <div className="flex items-center justify-center gap-1.5 sm:gap-6 my-auto pointer-events-auto z-10">
                  <button
                    type="button"
                    onClick={handlePreviousSong}
                    className="w-11 h-11 sm:w-14 sm:h-14 rounded-full bg-black/60 hover:bg-black/80 active:scale-90 text-white flex items-center justify-center shadow-xl border border-white/30 backdrop-blur-md cursor-pointer transition-transform"
                    style={{ touchAction: "manipulation" }}
                    title="Bài trước"
                  >
                    <SkipBack size={18} fill="white" />
                  </button>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleSkipSeconds(-10);
                    }}
                    className="w-14 h-14 sm:w-16 sm:h-16 rounded-full bg-black/60 hover:bg-black/80 active:scale-90 text-white flex flex-col items-center justify-center border border-white/30 backdrop-blur-md cursor-pointer transition-transform"
                    style={{ touchAction: "manipulation" }}
                    title="Tua lùi 10s"
                  >
                    <RotateCcw size={15} />
                    <span className="text-sm font-black leading-none mt-0.5">-10s</span>
                  </button>

                  {/* Giant Central Play / Pause Button with Instant Visual Feedback */}
                  <button
                    type="button"
                    onClick={togglePlayPause}
                    className={`w-16 h-16 sm:w-20 sm:h-20 md:w-22 md:h-22 rounded-full flex items-center justify-center text-white border-4 border-white transition-all cursor-pointer ${
                      isPlaying
                        ? "bg-gradient-to-tr from-cyan-500 via-sky-400 to-blue-600 shadow-[0_0_35px_rgba(6,182,212,0.7)] active:scale-90"
                        : "bg-gradient-to-tr from-amber-400 via-orange-400 to-amber-500 shadow-[0_0_45px_rgba(251,191,36,0.85)] animate-pulse active:scale-90"
                    }`}
                    style={{ touchAction: "manipulation" }}
                    title={isPlaying ? "Tạm dừng bài hát" : "Tiếp tục phát bài hát"}
                  >
                    {isPlaying ? (
                      <Pause size={28} fill="white" />
                    ) : (
                      <Play size={32} fill="white" className="ml-1" />
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleSkipSeconds(10);
                    }}
                    className="w-14 h-14 sm:w-16 sm:h-16 rounded-full bg-black/60 hover:bg-black/80 active:scale-90 text-white flex flex-col items-center justify-center border border-white/30 backdrop-blur-md cursor-pointer transition-transform"
                    style={{ touchAction: "manipulation" }}
                    title="Tua tới 10s"
                  >
                    <RotateCw size={15} />
                    <span className="text-sm font-black leading-none mt-0.5">+10s</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleNextSongShortcut}
                    className="w-11 h-11 sm:w-14 sm:h-14 rounded-full bg-black/60 hover:bg-black/80 active:scale-90 text-white flex items-center justify-center shadow-xl border border-white/30 backdrop-blur-md cursor-pointer transition-transform"
                    style={{ touchAction: "manipulation" }}
                    title="Bài tiếp"
                  >
                    <SkipForward size={18} fill="white" />
                  </button>
                </div>

                {/* Bottom Scrubber & Time Bar */}
                <div className="w-full pointer-events-auto z-10 flex flex-col gap-1">
                  <div className="flex items-center justify-between text-sm font-bold text-white/90 font-mono select-none px-1">
                    <span className="px-1.5 py-0.5 rounded bg-black/70 border border-white/10">
                      {formatTime(isScrubbing ? scrubTime : currentTime)}
                    </span>
                    {isScrubbing && (
                      <span className="px-2 py-0.5 rounded-full bg-cyan-500 text-slate-950 font-black animate-pulse text-sm">
                        Đang kéo: {formatTime(scrubTime)}
                      </span>
                    )}
                    <span className="px-1.5 py-0.5 rounded bg-black/70 border border-white/10">
                      {formatTime(duration || 180)}
                    </span>
                  </div>

                  <div
                    ref={scrubberTrackRef}
                    className="relative w-full py-3 cursor-pointer flex items-center select-none"
                    style={{ touchAction: "none" }}
                    onPointerDown={handleScrubberPointerDown}
                    onPointerMove={handleScrubberPointerMove}
                    onPointerUp={handleScrubberPointerUp}
                    onPointerCancel={handleScrubberPointerUp}
                  >
                    <div className="w-full h-2.5 sm:h-3 bg-white/25 rounded-full overflow-hidden relative">
                      <div
                        className="h-full bg-gradient-to-r from-red-600 via-rose-500 to-red-500 rounded-full"
                        style={{
                          width: `${
                            duration > 0
                              ? Math.min(100, ((isScrubbing ? scrubTime : currentTime) / duration) * 100)
                              : 0
                          }%`,
                        }}
                      />
                    </div>

                    <div
                      className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-5 h-5 rounded-full bg-white shadow-xl border-2 border-red-600 flex items-center justify-center pointer-events-none"
                      style={{
                        left: `${
                          duration > 0
                            ? Math.min(100, Math.max(0, ((isScrubbing ? scrubTime : currentTime) / duration) * 100))
                            : 0
                        }%`,
                      }}
                    >
                      <div className="w-2 h-2 rounded-full bg-red-600" />
                    </div>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Parental Lock Screen Overlay */}
          {isLocked && (
            <div className="absolute inset-0 z-50 bg-black/90 flex flex-col items-center justify-center backdrop-blur-md select-none p-4">
              <motion.div
                initial={{ scale: 0.9, opacity: 0.8 }}
                animate={{ scale: 1, opacity: 1 }}
                className="bg-slate-900 border-2 border-amber-400 rounded-3xl p-5 max-w-sm w-full text-center shadow-[0_0_50px_rgba(251,191,36,0.35)] flex flex-col items-center gap-3"
              >
                <div className="w-14 h-14 rounded-full bg-gradient-to-br from-amber-400 to-orange-500 border-2 border-amber-300 flex items-center justify-center text-slate-950 shadow-inner">
                  <Lock size={26} strokeWidth={2.5} />
                </div>

                <h3 className="text-white text-base font-black" style={{ fontFamily: "var(--font-heading)" }}>
                  Màn hình đang khóa
                </h3>

                {parentQuiz && (
                  <div className="w-full bg-white/10 rounded-2xl p-3 border border-white/15 my-1">
                    <div className="text-sm font-bold text-amber-300 mb-1 flex items-center justify-center gap-1">
                      <span>🔒 Dành cho Ba Mẹ:</span>
                      <span className="text-white font-mono text-sm font-black">
                        {parentQuiz.num1} × {parentQuiz.num2} = ?
                      </span>
                    </div>
                    <div className="grid grid-cols-4 gap-1.5 mt-2">
                      {parentQuiz.options.map((opt) => (
                        <button
                          key={opt}
                          onClick={() => {
                            if (opt === parentQuiz.ans) {
                              playSFX("cheer");
                              setIsLocked(false);
                            } else {
                              playSFX("boop");
                            }
                          }}
                          className="min-h-[44px] py-2 px-2 rounded-xl bg-white/15 hover:bg-amber-400 hover:text-slate-950 text-white font-black text-sm border border-white/20 transition-all active:scale-95 cursor-pointer font-mono"
                        >
                          {opt}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <p className="text-white/80 text-sm leading-relaxed">
                  Chỉ Ba Mẹ trả lời đúng phép tính mới mở khóa được nhé.
                </p>
              </motion.div>
            </div>
          )}

          {/* Playback Error Fallback Overlay (Handles YouTube Error 101/150/Deleted) */}
          {playbackError && (
            <div className="absolute inset-0 z-40 bg-black/92 backdrop-blur-md flex flex-col items-center justify-center p-6 text-center select-none">
              <div className="w-16 h-16 rounded-full bg-purple-500/20 border-2 border-purple-400 text-purple-400 flex items-center justify-center text-3xl mb-3 animate-bounce">
                🎵
              </div>
              <h3 className="text-white text-base sm:text-lg font-black mb-1" style={{ fontFamily: "var(--font-heading)" }}>
                Bài hát tạm thời không khả dụng
              </h3>
              <p className="text-slate-300 text-sm max-w-sm mb-4">
                Chủ kênh đã giới hạn hoặc bài hát thay đổi trên YouTube. Đang tự động chuyển bài hát khác cho bé...
              </p>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={handleNextSongShortcut}
                  className="min-h-[44px] px-5 py-2.5 rounded-full bg-gradient-to-r from-purple-500 to-pink-500 text-white font-black text-sm shadow-lg border-2 border-purple-300 active:scale-95 transition-all cursor-pointer flex items-center gap-1.5"
                >
                  <SkipForward size={16} />
                  <span>Nghe bài tiếp theo</span>
                </button>
                <button
                  type="button"
                  onClick={handleClose}
                  className="min-h-[44px] px-4 py-2.5 rounded-full bg-white/10 hover:bg-white/20 text-white font-bold text-sm border border-white/20 active:scale-95 transition-all cursor-pointer"
                >
                  Đóng
                </button>
              </div>
            </div>
          )}

          {/* Nội dung chọn lọc từ YouTube: thanh gợi ý bài hát */}
          <YouTubeKidsVideoDrawer
            isOpen={showQuickDrawer}
            onClose={() => setShowQuickDrawer(false)}
            recommendations={songRecommendations}
            onSelect={handleSelectNextSong}
            onRefresh={handleRefreshSongRecommendations}
            isAutoPlayNext={isAutoPlayNext}
            onToggleAutoPlayNext={() => setIsAutoPlayNext(!isAutoPlayNext)}
            onRandomSurprise={handleRandomSurprise}
          />

          {/* In-App Recommendation End Screen Overlay */}
          <AnimatePresence>
            {isSongEnded && (
              <VideoEndRecommendation
                currentTitle={currentSong.title}
                recommendations={songRecommendations}
                onSelect={handleSelectNextSong}
                onReplay={handleReplay}
                onClose={handleClose}
                onRefresh={handleRefreshSongRecommendations}
                autoNext={isAutoPlayNext}
                starsEarned={starsAwardedThisOpen ? 5 : 0}
              />
            )}
          </AnimatePresence>
        </div>

        {/* ----------------- DESKTOP LYRICS PANEL (Side Panel) ----------------- */}
        {!isFullMode && !isMobile && showLyricsPanel && (
          <div className="w-full lg:w-2/5 xl:w-1/3 h-full max-h-[85vh] bg-slate-900/90 backdrop-blur-xl border border-white/15 rounded-3xl p-4 text-white shadow-2xl flex flex-col overflow-hidden">
            <div className="flex items-center justify-between pb-2.5 border-b border-white/10 shrink-0">
              <div className="flex items-center gap-2">
                <span className="text-xl">{currentSong.emoji || "🎵"}</span>
                <div>
                  <span className="text-sm font-bold text-amber-300 block" style={{ fontFamily: "var(--font-heading)" }}>
                    Lời Bài Hát & Học Từ
                  </span>
                  <span className="text-sm text-white/60">
                    {isEnglishSong ? "English Nursery" : "Bài Hát Thiếu Nhi"}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <div
                  className={`px-2.5 py-1 rounded-full text-sm font-black flex items-center gap-1.5 border transition-all ${
                    starsAwardedThisOpen
                      ? "bg-amber-400/20 text-amber-300 border-amber-400/50"
                      : "bg-white/10 text-white/50 border-white/15"
                  }`}
                >
                  <Award size={16} className={starsAwardedThisOpen ? "text-amber-400" : ""} />
                  <span>{starsAwardedThisOpen ? "+5 ⭐ Đã nhận" : "+5 ⭐ Nghe 25s"}</span>
                </div>
                <button
                  onClick={() => setShowLyricsPanel(false)}
                  className="w-11 h-11 rounded-lg bg-white/10 hover:bg-white/20 text-white/70 hover:text-white flex items-center justify-center cursor-pointer"
                >
                  <X size={15} />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto space-y-3 pt-2.5 pr-1">
              {currentSong.lyrics && (
                <div className="space-y-2">
                  {currentSong.lyrics.map((line, idx) => (
                    <div
                      key={idx}
                      ref={idx === activeLineIndex ? activeLineRef : undefined}
                      className={`p-3 rounded-2xl border transition-all ${
                        idx === activeLineIndex
                          ? "bg-amber-400/20 border-amber-400 shadow-md text-amber-200"
                          : "bg-white/5 border-white/10 text-white/80"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex-1">
                          <p className="text-sm font-bold leading-snug">{line.text}</p>
                          {showTranslation && line.translation && (
                            <p className="text-sm text-amber-200/70 mt-1 italic">{line.translation}</p>
                          )}
                        </div>
                        <button
                          onClick={() => handleSpeakLine(line.text)}
                          className="w-11 h-11 rounded-full bg-white/10 hover:bg-primary text-white shrink-0 flex items-center justify-center cursor-pointer"
                        >
                          <Volume2 size={13} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* ----------------- MOBILE PORTRAIT INTERACTIVE BOTTOM SECTION ----------------- */}
      {!isFullMode && isMobile && (
        <div className="flex-1 w-full flex flex-col min-h-0 bg-[#0A0E17] text-white overflow-hidden z-10 border-t border-white/10">
          {/* Header Row: Title, Category, and Star Badge */}
          <div className="p-3 border-b border-white/10 shrink-0 bg-slate-900/60">
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <div className="flex items-center gap-2 min-w-0">
                <div className="w-7 h-7 rounded-xl bg-white/10 border border-white/20 flex items-center justify-center text-base shrink-0">
                  {currentSong.emoji || "🎵"}
                </div>
                <span className="text-sm font-bold text-amber-300 truncate">
                  {isEnglishSong ? "English Nursery" : "Bài Hát Thiếu Nhi"}
                </span>
              </div>

              <div
                className={`px-2.5 py-1 rounded-full text-sm font-black flex items-center gap-1 border shrink-0 ${
                  starsAwardedThisOpen
                    ? "bg-amber-400/20 text-amber-300 border-amber-400/50"
                    : "bg-white/10 text-white/60 border-white/15"
                }`}
              >
                <Award size={16} className={starsAwardedThisOpen ? "text-amber-400" : ""} />
                <span>{starsAwardedThisOpen ? "+5 ⭐ Đã nhận" : "+5 ⭐ Nghe 25s"}</span>
              </div>
            </div>

            <h2 className="text-white text-sm font-extrabold line-clamp-2 leading-snug">
              {currentSong.title}
            </h2>
          </div>

          {/* Quick Action Pill Buttons */}
          <div className="flex items-center gap-2 px-3 py-2 overflow-x-auto no-scrollbar shrink-0 bg-slate-950/40 border-b border-white/10">
            <button
              onClick={() => {
                playSFX("tap");
                onToggleFavorite?.();
              }}
              className={`min-h-[44px] px-3 py-2 rounded-full text-sm font-bold flex items-center gap-1.5 border transition-all shrink-0 active:scale-95 ${
                isFavorite
                  ? "bg-red-500/30 border-red-400 text-red-400"
                  : "bg-white/10 border-white/20 text-white/80 hover:bg-white/15"
              }`}
            >
              <Heart size={14} fill={isFavorite ? "#F87171" : "none"} />
              <span>{isFavorite ? "Đã thích" : "Yêu thích"}</span>
            </button>

            <button
              onClick={() => {
                playSFX("tap");
                setMobileTab("lyrics");
              }}
              className={`min-h-[44px] px-3.5 py-2 rounded-full text-sm font-black flex items-center gap-1.5 border transition-all shrink-0 active:scale-95 ${
                mobileTab === "lyrics"
                  ? "bg-amber-400 text-slate-950 border-amber-300 shadow-md shadow-amber-400/20"
                  : "bg-white/10 border-white/20 text-white/80"
              }`}
            >
              <Music size={14} />
              <span>Lời bài hát ({currentSong.lyrics?.length || 0})</span>
            </button>

            <button
              onClick={() => {
                playSFX("tap");
                setShowTranslation(!showTranslation);
              }}
              className={`min-h-[44px] px-3 py-2 rounded-full text-sm font-bold flex items-center gap-1.5 border transition-all shrink-0 active:scale-95 ${
                showTranslation
                  ? "bg-amber-400/20 text-amber-300 border-amber-400/40"
                  : "bg-white/10 text-white/60 border-white/20"
              }`}
            >
              <Languages size={13} />
              <span>{showTranslation ? "Dịch: Bật" : "Dịch: Tắt"}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                playSFX("pop");
                setMobileTab("recs");
                setShowQuickDrawer(true);
              }}
              className={`min-h-[44px] px-3.5 py-2 rounded-full text-sm font-black flex items-center gap-1.5 border transition-all shrink-0 active:scale-95 cursor-pointer ${
                mobileTab === "recs" || showQuickDrawer
                  ? "bg-gradient-to-r from-amber-400 to-orange-500 text-slate-950 border-amber-300 shadow-md shadow-amber-400/30"
                  : "bg-white/10 border-white/20 text-white/80 hover:bg-white/15"
              }`}
            >
              <span>🎈</span>
              <span>Gợi ý ({songRecommendations.length})</span>
            </button>

            <button
              onClick={handleRandomSurprise}
              className="min-h-[44px] px-3 py-2 rounded-full text-sm font-bold flex items-center gap-1.5 border border-amber-400/30 bg-amber-400/10 text-amber-300 shrink-0 active:scale-95"
            >
              <span>🎲</span>
              <span>Ngẫu nhiên</span>
            </button>

            <button
              onClick={() => {
                playSFX("tap");
                toggleFullscreen();
              }}
              className="min-h-[44px] px-3.5 py-2 rounded-full text-sm font-bold flex items-center gap-1.5 border border-amber-400/40 bg-gradient-to-r from-amber-400/20 to-orange-500/20 text-amber-300 shrink-0 active:scale-95 shadow-sm"
              title="Phóng to rạp chiếu xoay ngang"
            >
              <Maximize2 size={13} />
              <span>🎬 Rạp chiếu</span>
            </button>
          </div>

          {/* Tab Content Body (Scrollable) */}
          <div className="flex-1 overflow-y-auto overscroll-contain p-3 space-y-3">
            {mobileTab === "lyrics" && (
              <>
                {/* Synchronized Lyrics */}
                {currentSong.lyrics && currentSong.lyrics.length > 0 ? (
                  <div className="space-y-2">
                    {currentSong.lyrics.map((line, idx) => (
                      <div
                        key={idx}
                        ref={idx === activeLineIndex ? activeLineRef : undefined}
                        className={`p-3 rounded-2xl border transition-all ${
                          idx === activeLineIndex
                            ? "bg-amber-400/20 border-amber-400 shadow-md text-amber-200"
                            : "bg-white/5 border-white/10 text-white/80"
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex-1 min-w-0">
                            <p
                              className={`text-sm sm:text-base font-bold leading-snug ${
                                idx === activeLineIndex ? "text-amber-300 scale-[1.01]" : "text-white"
                              }`}
                              style={{ fontFamily: "var(--font-heading)" }}
                            >
                              {line.text}
                            </p>
                            {showTranslation && line.translation && (
                              <p className="text-sm text-amber-200/75 mt-1 italic font-medium">
                                {line.translation}
                              </p>
                            )}
                          </div>
                          <button
                            onClick={() => handleSpeakLine(line.text)}
                            className="w-11 h-11 rounded-full bg-white/10 hover:bg-primary text-white shrink-0 active:scale-90 transition-all cursor-pointer flex items-center justify-center"
                          >
                            <Volume2 size={14} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8 text-white/60 text-sm">
                    Đang thưởng thức giai điệu bài hát cùng bé...
                  </div>
                )}

                {/* Vocabulary Cards */}
                {currentSong.keyVocab && currentSong.keyVocab.length > 0 && (
                  <div className="pt-3 border-t border-white/10">
                    <span className="text-sm font-bold text-white/90 flex items-center gap-1.5 mb-2">
                      <Sparkles size={14} className="text-yellow-400" />
                      <span>Từ vựng trong bài hát:</span>
                    </span>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {currentSong.keyVocab.map((item, idx) => (
                        <button
                          key={idx}
                          onClick={() => handleSpeakWord(item.en)}
                          className="p-2.5 rounded-xl bg-white/10 hover:bg-white/20 active:bg-cyan-500/20 border border-white/10 flex items-center justify-between text-left transition-all cursor-pointer"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span className="text-2xl shrink-0">{item.emoji || "✨"}</span>
                            <div className="min-w-0">
                              <span className="font-bold text-yellow-300 text-sm block leading-none">
                                {item.en}
                              </span>
                              <span className="text-sm text-white/80 mt-0.5 block truncate">
                                {item.vi}
                              </span>
                            </div>
                          </div>
                          <div className="w-9 h-9 rounded-full bg-white/10 flex items-center justify-center text-white/70 shrink-0">
                            <Volume2 size={14} />
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </>
            )}

            {mobileTab === "recs" && (
              <div className="space-y-2">
                <div className="flex items-center justify-between text-sm font-bold text-white/80 mb-2">
                  <span>Bài hát thiếu nhi gợi ý</span>
                  <label className="flex items-center gap-1.5 cursor-pointer text-sm text-amber-300">
                    <input
                      type="checkbox"
                      checked={isAutoPlayNext}
                      onChange={(e) => setIsAutoPlayNext(e.target.checked)}
                      className="rounded accent-amber-400"
                    />
                    <span>Tự động phát tiếp</span>
                  </label>
                </div>

                <div className="grid grid-cols-1 gap-2">
                  {songRecommendations.map((rec) => (
                    <button
                      key={rec.id}
                      onClick={() => handleSelectNextSong(rec.id)}
                      className="p-2 rounded-2xl bg-white/10 hover:bg-white/20 active:scale-[0.98] border border-white/10 flex items-center gap-3 text-left transition-all cursor-pointer"
                    >
                      <div className="w-24 sm:w-28 aspect-video rounded-xl overflow-hidden relative shrink-0 bg-black">
                        <img
                          src={rec.thumbnail}
                          alt={rec.title}
                          className="w-full h-full object-cover"
                          loading="lazy"
                        />
                        {rec.duration && (
                          <span className="absolute bottom-1 right-1 px-1 py-0.5 rounded bg-black/80 text-sm font-mono text-white font-bold">
                            {rec.duration}
                          </span>
                        )}
                      </div>

                      <div className="min-w-0 flex-1">
                        <h4 className="text-white text-sm font-bold line-clamp-2 leading-tight mb-1">
                          {rec.title}
                        </h4>
                        <div className="flex items-center gap-1 text-sm text-amber-300">
                          {renderAvatar(rec.avatarOrEmoji, { alt: rec.channelOrArtist, sizeClass: "w-3.5 h-3.5", textClass: "text-sm" })}
                          <span className="truncate">{rec.channelOrArtist}</span>
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Friendly +5 Stars Award Feedback */}
      <AnimatePresence>
        {showStarToast && (
          <motion.div
            initial={{ opacity: 0, y: -14, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -14, scale: 0.9 }}
            role="status"
            aria-live="polite"
            className="absolute top-20 sm:top-24 left-1/2 -translate-x-1/2 z-[60] px-5 py-3 rounded-2xl bg-gradient-to-r from-amber-400 to-orange-400 text-slate-950 font-black text-base sm:text-lg shadow-2xl border-2 border-amber-200 flex items-center gap-2 pointer-events-none select-none"
          >
            <Award size={22} strokeWidth={2.5} />
            <span>+5 ⭐ Chúc mừng bé!</span>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
