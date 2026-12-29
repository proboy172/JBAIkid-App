"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  X,
  Volume2,
  Sparkles,
  Lock,
  Unlock,
  Heart,
  Award,
  HelpCircle,
  BookOpen,
  Shuffle,
  Play,
  Pause,
  RotateCcw,
  RotateCw,
  SkipBack,
  SkipForward,
  Search,
  Maximize2,
  Minimize2,
  ChevronDown,
  ListVideo,
} from "lucide-react";
import { EducationalVideo, educationalVideos, getRecommendedVideos } from "@/data/educationalVideos";
import { Song, songsEn, songsVi } from "@/data/songs";
import { markVideoAsUnplayable, isUnplayableVideo } from "@/utils/videoHealthManager";
import { useAppStore } from "@/stores/appStore";
import { playSFX, pauseBGMForVideo, resumeBGMAfterVideo } from "@/utils/soundEffects";
import { useSpeech } from "@/hooks/useSpeech";
import { renderAvatar } from "@/utils/avatarHelper";
import VideoEndRecommendation, { RecommendedItem } from "./VideoEndRecommendation";
import YouTubeKidsVideoDrawer from "./YouTubeKidsVideoDrawer";

interface SafeVideoModalProps {
  video: EducationalVideo;
  onClose: () => void;
  isFavorite: boolean;
  onToggleFavorite: () => void;
  onSelectVideo?: (newVideo: EducationalVideo) => void;
  randomMode?: boolean;
  /** Khi xem ở tab "Tất Cả", gợi ý cả video học lẫn bài hát */
  mixedRecommendations?: boolean;
  onSelectSong?: (newSong: Song) => void;
}

export default function SafeVideoModal({
  video,
  onClose,
  isFavorite,
  onToggleFavorite,
  onSelectVideo,
  randomMode = false,
  mixedRecommendations = false,
  onSelectSong,
}: SafeVideoModalProps) {
  const { awardDailyStars } = useAppStore();
  const { speak } = useSpeech();
  const [currentVideo, setCurrentVideo] = useState<EducationalVideo>(video);
  const [starsAwardedThisOpen, setStarsAwardedThisOpen] = useState(false);
  const [showStarToast, setShowStarToast] = useState(false);
  const [isSlowNetwork, setIsSlowNetwork] = useState(false);
  const [isLocked, setIsLocked] = useState(false);
  const [showVocabPanel, setShowVocabPanel] = useState(false);
  const [mobileTab, setMobileTab] = useState<"vocab" | "recs">("vocab");
  const [isVideoEnded, setIsVideoEnded] = useState(false);
  const [showQuickDrawer, setShowQuickDrawer] = useState(false);
  // Mặc định TẮT tự phát tiếp để trẻ không bị cuốn vào video liên tục
  const [isAutoPlayNext, setIsAutoPlayNext] = useState(false);
  const [iframeKey, setIframeKey] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [showHUD, setShowHUD] = useState(false);
  const [historyStack, setHistoryStack] = useState<string[]>([]);
  const [vocabSearch, setVocabSearch] = useState("");
  const [isAutoPlayingVocab, setIsAutoPlayingVocab] = useState(false);
  const [playbackError, setPlaybackError] = useState<string | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isMobileLandscape, setIsMobileLandscape] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [deviceType, setDeviceType] = useState<"phone" | "tablet" | "desktop">("desktop");
  const [isLandscape, setIsLandscape] = useState(false);
  const [isForceLandscape, setIsForceLandscape] = useState(false);
  const [videoScaleMode, setVideoScaleMode] = useState<"fit" | "fill">("fit");
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [parentQuiz, setParentQuiz] = useState<{ num1: number; num2: number; ans: number; options: number[] } | null>(null);
  const [supportsHover, setSupportsHover] = useState(false);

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
  const lastStateUpdateTimeRef = useRef<number>(0);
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
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const autoPlayTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const watchdogTimerRef = useRef<NodeJS.Timeout | null>(null);
  const hasPlaybackStartedRef = useRef<boolean>(false);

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

  const awardWatchStars = useCallback(() => {
    if (starsAwardedRef.current) return;
    const awarded = awardDailyStars(`video:${currentVideo.id}`, 5);
    starsAwardedRef.current = true;
    if (awarded > 0) {
      setStarsAwardedThisOpen(true);
      setShowStarToast(true);
      playSFX("star");
      speak("Chúc mừng bé! Bé được 5 sao!", "vi-VN");
      if (starToastTimerRef.current) clearTimeout(starToastTimerRef.current);
      starToastTimerRef.current = setTimeout(() => setShowStarToast(false), 3500);
    }
  }, [awardDailyStars, currentVideo.id, speak]);

  const isPhone = deviceType === "phone";
  const isTablet = deviceType === "tablet";
  const isEffectiveLandscape = isLandscape || (isPhone && isForceLandscape);
  const isFullMode = isFullscreen || isEffectiveLandscape;

  // Detect hover capability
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

  // Responsive device & orientation detection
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

      // If user physically turns device to landscape, exit force landscape mode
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

  // Toggle fullscreen mode with mobile landscape cinema support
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
      // Fallback
      if (deviceType === "phone" && !isLandscape) {
        setIsForceLandscape((prev) => !prev);
      } else {
        setIsFullscreen((prev) => !prev);
      }
    }
  }, [deviceType, isFullscreen, isLandscape]);

  // Sync state if video prop changes
  useEffect(() => {
    setCurrentVideo(video);
    setIsVideoEnded(false);
    setShowQuickDrawer(false);
    setShowHUD(false);
    setShowVocabPanel(false);
    resetPlaybackAwardState();
    setIsSlowNetwork(false);
    setIsPlaying(true);
    setPlaybackError(null);
    setCurrentTime(0);
    setDuration(0);
    hasPlaybackStartedRef.current = false;

    // Watchdog: slow network NEVER blacklists a video — gently offer a retry instead
    if (watchdogTimerRef.current) clearTimeout(watchdogTimerRef.current);
    watchdogTimerRef.current = setTimeout(() => {
      if (!hasPlaybackStartedRef.current && currentTimeRef.current === 0 && isPlayingRef.current) {
        console.warn("Watchdog detected slow video loading:", video.youtubeId);
        setIsSlowNetwork(true);
        setPlaybackError("Đang tải... thử lại");
      }
    }, 8500);

    return () => {
      if (watchdogTimerRef.current) clearTimeout(watchdogTimerRef.current);
    };
  }, [video, iframeKey, resetPlaybackAwardState]);

  // Auto pause background music when opening video, and resume when closing
  useEffect(() => {
    pauseBGMForVideo();
    return () => {
      resumeBGMAfterVideo();
    };
  }, []);

  // Lock body scroll and prevent BottomNav from showing
  useEffect(() => {
    document.body.classList.add("video-modal-open");
    return () => {
      document.body.classList.remove("video-modal-open");
      if (hudTimerRef.current) clearTimeout(hudTimerRef.current);
      if (tapTimerRef.current) clearTimeout(tapTimerRef.current);
      if (autoPlayTimeoutRef.current) clearTimeout(autoPlayTimeoutRef.current);
      if (starToastTimerRef.current) clearTimeout(starToastTimerRef.current);
      try {
        if (screen.orientation && "unlock" in screen.orientation) {
          screen.orientation.unlock();
        }
      } catch {}
    };
  }, []);

  // Synchronize playing ref and show HUD when paused
  useEffect(() => {
    isPlayingRef.current = isPlaying;
    isLockedRef.current = isLocked;
    showHUDRef.current = showHUD;
    if (!isPlaying && !isLocked && !isVideoEnded) {
      setShowHUD(true);
      if (hudTimerRef.current) clearTimeout(hudTimerRef.current);
    }
  }, [isPlaying, showHUD, isLocked, isVideoEnded]);

  // HUD Auto-Hide Timer (3.5s of inactivity - only hides while video is actively playing)
  const resetHUDTimer = useCallback(() => {
    if (hudTimerRef.current) clearTimeout(hudTimerRef.current);
    if (!isPlayingRef.current) return;
    hudTimerRef.current = setTimeout(() => {
      if (isPlayingRef.current) {
        setShowHUD(false);
      }
    }, 3500);
  }, []);

  const handleOpenHUD = useCallback(() => {
    if (isLocked || isVideoEnded) return;
    lastHUDToggleTimeRef.current = Date.now();
    setCurrentTime(currentTimeRef.current);
    setShowHUD(true);
    resetHUDTimer();
  }, [isLocked, isVideoEnded, resetHUDTimer]);

  const handleCloseHUD = useCallback(() => {
    if (Date.now() - lastHUDToggleTimeRef.current < 250) return;
    if (hudTimerRef.current) clearTimeout(hudTimerRef.current);
    setShowHUD(false);
  }, []);

  // Bulletproof Play / Pause Toggle via YouTube postMessage with race condition shield
  const togglePlayPause = useCallback((e?: React.MouseEvent | React.TouchEvent) => {
    e?.stopPropagation();
    if (!iframeRef.current?.contentWindow) return;
    playSFX("tap");
    try {
      if (navigator.vibrate) navigator.vibrate(12);
    } catch {}
    lastUserPlayToggleTimeRef.current = Date.now();
    setIsPlaying((prev) => {
      const next = !prev;
      isPlayingRef.current = next;
      // Only trust the YouTube PLAYING signal as actual playback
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
    resetHUDTimer();
  }, [resetHUDTimer]);

  const formatTime = (seconds: number) => {
    if (isNaN(seconds) || seconds < 0) return "00:00";
    const m = Math.floor(seconds / 60);
    const s = Math.floor(seconds % 60);
    return `${m < 10 ? "0" : ""}${m}:${s < 10 ? "0" : ""}${s}`;
  };

  const handleSeek = useCallback((newSeconds: number) => {
    if (!iframeRef.current?.contentWindow) return;
    try {
      iframeRef.current.contentWindow.postMessage(
        JSON.stringify({ event: "command", func: "seekTo", args: [newSeconds, true] }),
        "*"
      );
      setCurrentTime(newSeconds);
    } catch {}
    resetHUDTimer();
  }, [resetHUDTimer]);

  const handleSkipSeconds = useCallback((delta: number) => {
    playSFX("tap");
    const target = Math.max(0, Math.min(duration || 300, currentTime + delta));
    handleSeek(target);
  }, [currentTime, duration, handleSeek]);

  // Scrubber drag handlers with Pointer Events for 120Hz smooth dragging
  const handleScrubberPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    if (!scrubberTrackRef.current) return;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {}
    setIsScrubbing(true);
    const rect = scrubberTrackRef.current.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const targetTime = ratio * (duration || 300);
    setScrubTime(targetTime);
    try { if (navigator.vibrate) navigator.vibrate(8); } catch {}
  };

  const handleScrubberPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isScrubbing || !scrubberTrackRef.current) return;
    e.stopPropagation();
    const rect = scrubberTrackRef.current.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const targetTime = ratio * (duration || 300);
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
      const targetTime = ratio * (duration || 300);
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

    // Detect double-tap: within 300ms & within 50px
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
        // Double-tap left side: Rewind 10s
        handleSkipSeconds(-10);
        setDoubleTapRipple({ type: "rewind", id: Date.now() });
        try { if (navigator.vibrate) navigator.vibrate(12); } catch {}
        setTimeout(() => setDoubleTapRipple(null), 800);
        return;
      } else if (ratio > 0.62) {
        // Double-tap right side: Fast forward 10s
        handleSkipSeconds(10);
        setDoubleTapRipple({ type: "forward", id: Date.now() });
        try { if (navigator.vibrate) navigator.vibrate(12); } catch {}
        setTimeout(() => setDoubleTapRipple(null), 800);
        return;
      } else {
        // Double-tap center: Play / Pause toggle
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

  // Award 5 stars only after ~25 seconds of REAL playback, at most once per video per day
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
        awardWatchStars();
      }
    }, 1000);
    return () => clearInterval(interval);
  }, [awardWatchStars]);

  // Recommendations list (có thể trộn cả bài hát khi đang ở tab "Tất Cả")
  const buildRecommendations = useCallback((): RecommendedItem[] => {
    const videoItems: RecommendedItem[] = getRecommendedVideos(
      currentVideo,
      mixedRecommendations ? 12 : 20,
      randomMode
    ).map((v) => ({
      id: v.id,
      title: v.title,
      thumbnail: `https://img.youtube.com/vi/${v.youtubeId}/hqdefault.jpg`,
      channelOrArtist: v.channel,
      avatarOrEmoji: v.channelAvatar,
      duration: v.duration,
      categoryName: v.categoryNameVi,
    }));

    if (!mixedRecommendations) return videoItems;

    const shuffledSongs = [...songsEn, ...songsVi]
      .filter((s) => s.youtubeId && !isUnplayableVideo(s.youtubeId))
      .sort(() => Math.random() - 0.5)
      .slice(0, 10);
    const songItems: RecommendedItem[] = shuffledSongs.map((s) => ({
      id: `song:${s.id}`,
      title: s.title,
      thumbnail: `https://img.youtube.com/vi/${s.youtubeId}/hqdefault.jpg`,
      channelOrArtist: songsEn.some((en) => en.id === s.id) ? "Bài hát tiếng Anh" : "Bài hát tiếng Việt",
      avatarOrEmoji: s.emoji,
      categoryName: "🎵 Karaoke Ca Nhạc",
    }));

    // Xen kẽ để danh sách vừa có video học vừa có bài hát; item đầu tiên luôn là video
    const mixed: RecommendedItem[] = [];
    for (let i = 0; i < Math.max(videoItems.length, songItems.length); i++) {
      if (videoItems[i]) mixed.push(videoItems[i]);
      if (songItems[i]) mixed.push(songItems[i]);
    }
    return mixed.slice(0, 20);
  }, [currentVideo, randomMode, mixedRecommendations]);

  const [recommendations, setRecommendations] = useState<RecommendedItem[]>(buildRecommendations);

  useEffect(() => {
    setRecommendations(buildRecommendations());
  }, [buildRecommendations]);

  const handleRefreshRecommendations = () => {
    setRecommendations(buildRecommendations());
  };

  const handleVideoFinished = () => {
    // End-of-video award also requires genuine actual playback
    if (
      !document.hidden &&
      !isLockedRef.current &&
      Date.now() - lastPlayingSignalRef.current < 10000
    ) {
      awardWatchStars();
    }
    setIsVideoEnded(true);
    setShowHUD(false);
  };

  const handleSelectNextVideo = (nextId: string) => {
    if (nextId.startsWith("song:")) {
      const nextSong = [...songsEn, ...songsVi].find((s) => s.id === nextId.slice(5));
      if (nextSong) {
        onSelectSong?.(nextSong);
        onClose();
      }
      return;
    }
    const nextVid = educationalVideos.find((v) => v.id === nextId);
    if (nextVid) {
      setHistoryStack((prev) => [...prev, currentVideo.id]);
      setCurrentVideo(nextVid);
      setIsVideoEnded(false);
      setShowQuickDrawer(false);
      setShowHUD(false);
      setIsPlaying(true);
      setIframeKey((prev) => prev + 1);
      resetPlaybackAwardState();
        onSelectVideo?.(nextVid);
    }
  };

  const handlePreviousVideo = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    playSFX("tap");
    if (historyStack.length > 0) {
      const prevId = historyStack[historyStack.length - 1];
      setHistoryStack((prev) => prev.slice(0, -1));
      const prevVid = educationalVideos.find((v) => v.id === prevId);
      if (prevVid) {
        setCurrentVideo(prevVid);
        setIsVideoEnded(false);
        setShowQuickDrawer(false);
        setShowHUD(false);
        setIsPlaying(true);
        setIframeKey((prev) => prev + 1);
        resetPlaybackAwardState();
            onSelectVideo?.(prevVid);
        return;
      }
    }
    const fallbackPool = randomMode
      ? educationalVideos.filter((v) => v.id !== currentVideo.id && !isUnplayableVideo(v.youtubeId))
      : educationalVideos.filter(
          (v) => v.category === currentVideo.category && v.id !== currentVideo.id && !isUnplayableVideo(v.youtubeId)
        );
    if (fallbackPool.length > 0) {
      const fallbackVid = fallbackPool[Math.floor(Math.random() * fallbackPool.length)];
      handleSelectNextVideo(fallbackVid.id);
    }
  };

  const handleNextVideoShortcut = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    playSFX("tap");
    const playableRecs = recommendations.filter((r) => {
      const vid = educationalVideos.find((v) => v.id === r.id);
      return vid ? !isUnplayableVideo(vid.youtubeId) : true;
    });

    if (randomMode) {
      handleRandomSurprise();
    } else if (playableRecs.length > 0) {
      handleSelectNextVideo(playableRecs[0].id);
    } else {
      handleRandomSurprise();
    }
  };

  const handleRandomSurprise = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    playSFX("pop");
    const others = educationalVideos.filter((v) => v.id !== currentVideo.id && !isUnplayableVideo(v.youtubeId));
    if (others.length === 0) return;
    const randomVid = others[Math.floor(Math.random() * others.length)];
    setHistoryStack((prev) => [...prev, currentVideo.id]);
    setCurrentVideo(randomVid);
    setIsVideoEnded(false);
    setShowQuickDrawer(false);
    setShowHUD(false);
    setIsPlaying(true);
    setIframeKey((prev) => prev + 1);
    resetPlaybackAwardState();
    onSelectVideo?.(randomVid);
  };

  const handleReplay = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    setIsVideoEnded(false);
    setShowHUD(false);
    setIsPlaying(true);
    setIframeKey((prev) => prev + 1);
  };

  const handleRetryPlayback = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    playSFX("tap");
    setIsSlowNetwork(false);
    setPlaybackError(null);
    hasPlaybackStartedRef.current = false;
    currentTimeRef.current = 0;
    setCurrentTime(0);
    resetPlaybackAwardState();
    setIframeKey((prev) => prev + 1);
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

  const handleSpeakWord = (word: string) => {
    playSFX("tap");
    speak(word, "en-US", 0.85);
  };

  const filteredVocab = (currentVideo.keyVocab || []).filter(
    (item) =>
      item.en.toLowerCase().includes(vocabSearch.toLowerCase()) ||
      item.vi.toLowerCase().includes(vocabSearch.toLowerCase())
  );

  const handlePlayAllVocab = () => {
    if (isAutoPlayingVocab) {
      if (autoPlayTimeoutRef.current) clearTimeout(autoPlayTimeoutRef.current);
      setIsAutoPlayingVocab(false);
      return;
    }
    if (filteredVocab.length === 0) return;
    setIsAutoPlayingVocab(true);
    let idx = 0;
    const playNext = () => {
      if (idx >= filteredVocab.length) {
        setIsAutoPlayingVocab(false);
        return;
      }
      const item = filteredVocab[idx];
      playSFX("tap");
      speak(item.en, "en-US", 0.85);
      idx++;
      autoPlayTimeoutRef.current = setTimeout(playNext, 1800);
    };
    playNext();
  };

  // Continuous Handshake & Message Listener for YouTube Iframe Player
  useEffect(() => {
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

        // Player Error handling: only genuine YouTube errors blacklist a video
        if (data.event === "onError") {
          const errCode = Number(data.info);
          const isGenuineError = [100, 101, 150, 2, 5].includes(errCode);
          console.warn("YouTube player onError received:", data.info);
          actualMediaPlayingRef.current = false;
          lastPlayTickAtRef.current = 0;
          if (isGenuineError) {
            if (currentVideo.youtubeId) {
              markVideoAsUnplayable(currentVideo.youtubeId, `YouTube onError code ${errCode}`);
            }
            setIsSlowNetwork(false);
            setPlaybackError("Video tạm thời không khả dụng");
            setTimeout(() => {
              handleNextVideoShortcut();
            }, 1800);
          } else {
            setIsSlowNetwork(true);
            setPlaybackError("Đang tải... thử lại");
          }
          return;
        }

        // Player State changes
        const isRecentUserToggle = Date.now() - lastUserPlayToggleTimeRef.current < 900;

        if (data.event === "onStateChange") {
          const state = data.info;
          if (state === 1 || state === "1") {
            if (!isRecentUserToggle) setIsPlaying(true);
            setPlaybackError(null);
            setIsSlowNetwork(false);
            hasPlaybackStartedRef.current = true;
            actualMediaPlayingRef.current = true;
            lastPlayingSignalRef.current = Date.now();
            if (watchdogTimerRef.current) clearTimeout(watchdogTimerRef.current);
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
            handleVideoFinished();
          }
        }

        if (data.event === "infoDelivery" && data.info) {
          const ps = data.info.playerState;
          if (ps === 1 || ps === "1") {
            if (!isRecentUserToggle) setIsPlaying(true);
            setPlaybackError(null);
            setIsSlowNetwork(false);
            hasPlaybackStartedRef.current = true;
            actualMediaPlayingRef.current = true;
            lastPlayingSignalRef.current = Date.now();
            if (watchdogTimerRef.current) clearTimeout(watchdogTimerRef.current);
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
            handleVideoFinished();
          }

          const ct = data.info.currentTime;
          const dur = data.info.duration;
          if (typeof ct === "number") {
            const prevCt = lastInfoTimeRef.current;
            const ctDelta = prevCt === null ? 0 : ct - prevCt;
            lastInfoTimeRef.current = ct;
            // Real playback progress (infoDelivery currentTime delta) keeps the award clock alive
            if (ctDelta > 0 && ctDelta < 5 && actualMediaPlayingRef.current) {
              lastPlayingSignalRef.current = Date.now();
            } else if (ctDelta < -1) {
              lastPlayTickAtRef.current = 0;
            }
            currentTimeRef.current = ct;
            if (showHUDRef.current) {
              const now = Date.now();
              if (now - lastStateUpdateTimeRef.current > 800) {
                lastStateUpdateTimeRef.current = now;
                setCurrentTime(ct);
              }
            }
          }
          if (typeof dur === "number" && dur > 0) {
            setDuration((prev) => (prev === dur ? prev : dur));
          }
          if (typeof ct === "number" && typeof dur === "number" && dur > 5 && ct >= dur - 1.5) {
            handleVideoFinished();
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
  }, [iframeKey, currentVideo.id]);

  // Keyboard controls
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (isLocked) return;
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;

      if (e.code === "Space") {
        e.preventDefault();
        togglePlayPause();
      } else if (e.code === "ArrowLeft") {
        e.preventDefault();
        handleSkipSeconds(-10);
      } else if (e.code === "ArrowRight") {
        e.preventDefault();
        handleSkipSeconds(10);
      } else if (e.key === "f" || e.key === "F") {
        e.preventDefault();
        toggleFullscreen();
      } else if (e.code === "Escape") {
        e.preventDefault();
        if (isFullscreen) {
          toggleFullscreen();
        } else {
          handleClose();
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isLocked, togglePlayPause, handleSkipSeconds, toggleFullscreen, isFullscreen]);

  return (
    <motion.div
      ref={modalRef}
      id="safe-video-modal"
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
      {/* ----------------- DESKTOP TOP CONTROLS HEADER (Hidden in Full Mode & Mobile Portrait) ----------------- */}
      {!isFullMode && !isMobile && (
        <div
          className={`absolute top-0 left-0 right-0 z-30 flex items-center justify-between p-3 sm:p-4 bg-gradient-to-b from-black/90 via-black/50 to-transparent transition-opacity duration-300 ${
            showHUD || isLocked || playbackError ? "opacity-100 pointer-events-auto" : "opacity-90 hover:opacity-100"
          }`}
          style={{
            paddingLeft: "max(env(safe-area-inset-left, 16px), 16px)",
            paddingRight: "max(env(safe-area-inset-right, 16px), 16px)",
            paddingTop: "max(env(safe-area-inset-top, 16px), 16px)",
          }}
        >
          {/* Channel Info & Video Title */}
          <div className="flex items-center gap-3 flex-1 min-w-0 mr-4">
            <div className="flex items-center gap-1 px-2.5 py-1 rounded-xl bg-gradient-to-r from-red-600 to-rose-600 text-white shadow-md border border-red-400 shrink-0 select-none">
              <Play size={12} fill="white" className="ml-0.5" />
              <span className="text-sm font-black tracking-tight" style={{ fontFamily: "var(--font-heading)" }}>
                Kids
              </span>
            </div>

            <div className="w-10 h-10 rounded-2xl bg-white/10 backdrop-blur-md border border-white/20 flex items-center justify-center text-2xl shrink-0 shadow-inner overflow-hidden">
              {renderAvatar(currentVideo.channelAvatar, { alt: currentVideo.channel, sizeClass: "w-full h-full", textClass: "text-2xl" })}
            </div>
            <div className="min-w-0 flex-1 overflow-hidden">
              <div className="flex items-center gap-2">
                <span className="text-sm font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-white/20 text-amber-300 truncate">
                  {currentVideo.channel}
                </span>
                {currentVideo.isNew && (
                  <span className="text-sm font-black text-amber-200 px-2 py-0.5 rounded-md bg-red-600/90 border border-amber-300/80 shrink-0">
                    🔥 MỚI
                  </span>
                )}
                <span className="text-sm text-white/70">
                  {currentVideo.categoryNameVi}
                </span>
              </div>
              <h2
                className="text-white text-sm md:text-base font-bold truncate drop-shadow-md leading-tight mt-0.5"
                style={{ fontFamily: "var(--font-heading)" }}
                title={currentVideo.title}
              >
                {currentVideo.title}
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
                setShowVocabPanel(!showVocabPanel);
              }}
              className={`min-h-[44px] px-3 py-2 rounded-full border text-sm font-bold flex items-center gap-1 transition-all cursor-pointer shadow-sm ${
                showVocabPanel
                  ? "bg-amber-400 text-slate-950 border-amber-300 font-black"
                  : "bg-white/20 text-white border-white/30 hover:bg-white/30"
              }`}
            >
              <BookOpen size={14} />
              <span>{showVocabPanel ? "Ẩn Từ Vựng" : "Từ Vựng"}</span>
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
                onToggleFavorite();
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
              title="Đóng video"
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
              title="Quay lại / Đóng video"
            >
              <ChevronDown size={22} className="text-white" />
            </button>

            <div className="w-10 h-10 rounded-xl bg-white/10 border border-white/20 flex items-center justify-center text-lg shrink-0 overflow-hidden shadow-inner">
              {renderAvatar(currentVideo.channelAvatar, { alt: currentVideo.channel, sizeClass: "w-full h-full", textClass: "text-lg" })}
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <span className="text-sm font-black uppercase tracking-wider px-1.5 py-0.5 rounded bg-amber-400/20 text-amber-300 truncate max-w-[120px]">
                  {currentVideo.channel}
                </span>
                <span className="text-sm text-white/60 truncate">
                  {currentVideo.categoryNameVi}
                </span>
              </div>
              <h2 className="text-white text-sm font-bold truncate mt-0.5" title={currentVideo.title}>
                {currentVideo.title}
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
                onToggleFavorite();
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
                showVocabPanel ? "max-w-7xl" : "max-w-6xl"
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
              : showVocabPanel
              ? "w-full lg:w-3/5 xl:w-2/3 aspect-video rounded-3xl shadow-[0_15px_50px_rgba(0,0,0,0.9)] border border-white/15"
              : "w-full aspect-video rounded-3xl shadow-[0_15px_50px_rgba(0,0,0,0.9)] border border-white/15"
          }`}
        >
          {/* YouTube Embed Player */}
          <iframe
            ref={iframeRef}
            key={`${currentVideo.id}-${iframeKey}`}
            src={`https://www.youtube-nocookie.com/embed/${currentVideo.youtubeId}?autoplay=1&controls=0&rel=0&modestbranding=1&iv_load_policy=3&playsinline=1&enablejsapi=1&fs=0&disablekb=1&origin=${typeof window !== "undefined" ? encodeURIComponent(window.location.origin) : ""}`}
            title={currentVideo.title}
            sandbox="allow-scripts allow-same-origin allow-presentation"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
            className={`absolute inset-0 w-full h-full border-0 pointer-events-none transition-transform duration-300 origin-center ${
              isFullMode && videoScaleMode === "fill" ? "scale-[1.25] sm:scale-[1.18]" : "scale-100"
            }`}
            onLoad={() => {
              try {
                iframeRef.current?.contentWindow?.postMessage(
                  JSON.stringify({ event: "listening", id: 1, channel: "widget" }),
                  "*"
                );
                iframeRef.current?.contentWindow?.postMessage(
                  JSON.stringify({ event: "command", func: "addEventListener", args: ["onStateChange"] }),
                  "*"
                );
                iframeRef.current?.contentWindow?.postMessage(
                  JSON.stringify({ event: "command", func: "addEventListener", args: ["onError"] }),
                  "*"
                );
              } catch {}
            }}
          />

          {/* Unified Touch/Click Layer on Video Surface */}
          {!showQuickDrawer && !isVideoEnded && !isLocked && !playbackError && (
            <div
              id="safe-video-unified-touch-surface"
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

          {/* Floating Recommendation Quick Pill on Video Bottom-Right Corner */}
          {!showQuickDrawer && !isVideoEnded && !isLocked && !playbackError && (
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
              title="Mở danh sách video gợi ý tiếp theo"
            >
              <span className="text-base sm:text-lg animate-bounce">🎈</span>
              <span className="font-black tracking-tight" style={{ fontFamily: "var(--font-heading)" }}>
                Gợi ý ({recommendations.length})
              </span>
            </button>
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

          {/* ----------------- MOBILE / FULLSCREEN HUD CONTROLS OVERLAY ----------------- */}
          <AnimatePresence>
            {(showHUD || !isPlaying) && !isLocked && !isVideoEnded && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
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
                      title="Đóng video"
                    >
                      {isMobile && !isFullMode ? <ChevronDown size={20} /> : <X size={18} />}
                    </button>

                    <div className="min-w-0">
                      <h3 className="text-white text-sm font-extrabold truncate drop-shadow-md">
                        {currentVideo.title}
                      </h3>
                      <span className="text-sm text-amber-300 font-bold block truncate">
                        {currentVideo.channel}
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

                    {/* Screen Lock Toggle Button */}
                    <button
                      type="button"
                      onClick={toggleLock}
                      className="w-11 h-11 sm:w-12 sm:h-12 rounded-full bg-black/60 hover:bg-black/80 active:scale-90 text-white flex items-center justify-center border border-white/25 shadow-lg transition-transform cursor-pointer"
                      style={{ touchAction: "manipulation" }}
                      title="Khóa màn hình"
                    >
                      <Lock size={15} />
                    </button>

                    {/* Fullscreen Toggle Button */}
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

                {/* Center Big Controls Row: Prev, -10s, Giant Play/Pause, +10s, Next */}
                <div className="flex items-center justify-center gap-1.5 sm:gap-6 my-auto pointer-events-auto z-10">
                  <button
                    type="button"
                    onClick={handlePreviousVideo}
                    className="w-11 h-11 sm:w-14 sm:h-14 rounded-full bg-black/60 hover:bg-black/80 active:scale-90 text-white flex items-center justify-center shadow-xl border border-white/30 backdrop-blur-md cursor-pointer transition-transform"
                    style={{ touchAction: "manipulation" }}
                    title="Video trước"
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
                    title={isPlaying ? "Tạm dừng video" : "Tiếp tục phát video"}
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
                    onClick={handleNextVideoShortcut}
                    className="w-11 h-11 sm:w-14 sm:h-14 rounded-full bg-black/60 hover:bg-black/80 active:scale-90 text-white flex items-center justify-center shadow-xl border border-white/30 backdrop-blur-md cursor-pointer transition-transform"
                    style={{ touchAction: "manipulation" }}
                    title="Video tiếp"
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
                      {formatTime(duration || 300)}
                    </span>
                  </div>

                  {/* Scrubber Track with Generous Touch Area */}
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

                {/* Option A: Math Gate */}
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

          {/* Gentle Slow Network / Retry State (never blacklists the video) */}
          {isSlowNetwork && playbackError && (
            <div className="absolute inset-0 z-40 bg-black/90 backdrop-blur-md flex flex-col items-center justify-center p-6 text-center select-none">
              <div className="w-16 h-16 rounded-full bg-amber-500/20 border-2 border-amber-400 text-amber-400 flex items-center justify-center text-3xl mb-3 animate-pulse">
                ⏳
              </div>
              <h3 className="text-white text-lg sm:text-xl font-black mb-1" style={{ fontFamily: "var(--font-heading)" }}>
                Đang tải... thử lại nhé!
              </h3>
              <p className="text-slate-200 text-sm sm:text-base max-w-sm mb-4">
                Mạng hơi chậm một chút, bé chờ hoặc bấm thử lại để tiếp tục xem video này nha.
              </p>
              <div className="flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={handleRetryPlayback}
                  className="min-h-[44px] px-5 py-2.5 rounded-full bg-gradient-to-r from-amber-400 to-orange-500 text-slate-950 font-black text-sm sm:text-base shadow-lg border-2 border-amber-200 active:scale-95 transition-all cursor-pointer flex items-center gap-2"
                >
                  <RotateCcw size={18} />
                  <span>Thử lại</span>
                </button>
                <button
                  type="button"
                  onClick={handleNextVideoShortcut}
                  className="min-h-[44px] px-4 py-2.5 rounded-full bg-white/15 hover:bg-white/25 text-white font-bold text-sm sm:text-base border border-white/25 active:scale-95 transition-all cursor-pointer flex items-center gap-1.5"
                >
                  <SkipForward size={18} />
                  <span>Xem video khác</span>
                </button>
                <button
                  type="button"
                  onClick={handleClose}
                  className="min-h-[44px] px-4 py-2.5 rounded-full bg-white/10 hover:bg-white/20 text-white font-bold text-sm sm:text-base border border-white/20 active:scale-95 transition-all cursor-pointer"
                >
                  Đóng
                </button>
              </div>
            </div>
          )}

          {/* Playback Error Fallback Overlay (Handles genuine YouTube Error 100/101/150/2/5) */}
          {playbackError && !isSlowNetwork && (
            <div className="absolute inset-0 z-40 bg-black/92 backdrop-blur-md flex flex-col items-center justify-center p-6 text-center select-none">
              <div className="w-16 h-16 rounded-full bg-amber-500/20 border-2 border-amber-400 text-amber-400 flex items-center justify-center text-3xl mb-3 animate-bounce">
                🎈
              </div>
              <h3 className="text-white text-lg sm:text-xl font-black mb-1" style={{ fontFamily: "var(--font-heading)" }}>
                Video tạm thời được bảo trì
              </h3>
              <p className="text-slate-300 text-sm sm:text-base max-w-sm mb-3">
                Chủ kênh đã giới hạn hoặc cập nhật trên YouTube. Đang tự động chuyển video hấp dẫn khác cho bé...
              </p>
              {/* Animated Progress Bar */}
              <div className="w-48 h-1.5 bg-white/20 rounded-full overflow-hidden mb-4">
                <div className="h-full bg-gradient-to-r from-amber-400 to-orange-500 animate-[progress_1.8s_linear_forwards]" />
              </div>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={handleNextVideoShortcut}
                  className="min-h-[44px] px-5 py-2.5 rounded-full bg-gradient-to-r from-amber-400 to-orange-500 text-slate-950 font-black text-sm sm:text-base shadow-lg border-2 border-amber-200 active:scale-95 transition-all cursor-pointer flex items-center gap-1.5"
                >
                  <SkipForward size={18} />
                  <span>Xem video tiếp theo ngay 🚀</span>
                </button>
                <button
                  type="button"
                  onClick={handleClose}
                  className="min-h-[44px] px-4 py-2.5 rounded-full bg-white/10 hover:bg-white/20 text-white font-bold text-sm sm:text-base border border-white/20 active:scale-95 transition-all cursor-pointer"
                >
                  Đóng
                </button>
              </div>
            </div>
          )}

          {/* Nội dung chọn lọc từ YouTube: thanh gợi ý trong video */}
          <YouTubeKidsVideoDrawer
            isOpen={showQuickDrawer}
            onClose={() => setShowQuickDrawer(false)}
            recommendations={recommendations}
            onSelect={handleSelectNextVideo}
            onRefresh={handleRefreshRecommendations}
            isAutoPlayNext={isAutoPlayNext}
            onToggleAutoPlayNext={() => setIsAutoPlayNext(!isAutoPlayNext)}
            onRandomSurprise={handleRandomSurprise}
          />

          {/* In-App Recommendation End Screen Overlay */}
          <AnimatePresence>
            {isVideoEnded && (
              <VideoEndRecommendation
                currentTitle={currentVideo.title}
                recommendations={recommendations}
                onSelect={handleSelectNextVideo}
                onReplay={handleReplay}
                onClose={handleClose}
                onRefresh={handleRefreshRecommendations}
                autoNext={isAutoPlayNext}
                starsEarned={starsAwardedThisOpen ? 5 : 0}
              />
            )}
          </AnimatePresence>
        </div>

        {/* ----------------- DESKTOP VOCAB PANEL (Side Panel) ----------------- */}
        {!isFullMode && !isMobile && showVocabPanel && (
          <div className="w-full lg:w-2/5 xl:w-1/3 h-full max-h-[85vh] bg-slate-900/90 backdrop-blur-xl border border-white/15 rounded-3xl p-4 text-white shadow-2xl flex flex-col overflow-hidden">
            <div className="flex items-center justify-between pb-2.5 border-b border-white/10 shrink-0">
              <div className="flex items-center gap-2">
                <span className="text-xl">{currentVideo.categoryEmoji}</span>
                <div>
                  <span className="text-sm font-bold text-amber-300 block" style={{ fontFamily: "var(--font-heading)" }}>
                    Góc Từ Vựng & Mẹo Học
                  </span>
                  <span className="text-sm text-white/60">
                    Độ tuổi: {currentVideo.recommendedAge}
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
                  <span>{starsAwardedThisOpen ? "+5 ⭐ Đã nhận" : "+5 ⭐ Xem 25s"}</span>
                </div>
                <button
                  onClick={() => setShowVocabPanel(false)}
                  className="w-11 h-11 rounded-lg bg-white/10 hover:bg-white/20 text-white/70 hover:text-white flex items-center justify-center cursor-pointer"
                >
                  <X size={15} />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto space-y-3 pt-2.5 pr-1">
              {currentVideo.parentTip && (
                <div className="bg-amber-500/15 border border-amber-400/30 p-3 rounded-2xl">
                  <div className="flex items-center gap-1 text-sm font-bold text-amber-300 mb-1">
                    <HelpCircle size={13} />
                    <span>Mẹo cho Ba Mẹ đồng hành cùng bé:</span>
                  </div>
                  <p className="text-sm text-amber-100/90 leading-relaxed">
                    {currentVideo.parentTip}
                  </p>
                </div>
              )}

              <div>
                <div className="flex items-center justify-between mb-2 gap-2">
                  <span className="text-sm font-bold text-white/90 flex items-center gap-1.5">
                    <Sparkles size={14} className="text-yellow-400" />
                    <span>Từ vựng ({filteredVocab.length} từ):</span>
                  </span>
                  <button
                    onClick={handlePlayAllVocab}
                    className={`min-h-[44px] px-3 py-2 rounded-full text-sm font-bold flex items-center gap-1 transition-all cursor-pointer ${
                      isAutoPlayingVocab
                        ? "bg-amber-400 text-slate-950 font-black animate-pulse"
                        : "bg-white/15 hover:bg-white/25 text-white/90 border border-white/20"
                    }`}
                  >
                    <Volume2 size={16} />
                    <span>{isAutoPlayingVocab ? "Dừng đọc" : "Đọc tất cả"}</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 gap-2">
                  {filteredVocab.map((item, idx) => (
                    <button
                      key={idx}
                      onClick={() => handleSpeakWord(item.en)}
                      className="p-2.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/10 flex items-center justify-between text-left transition-all cursor-pointer"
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
                      <div className="w-9 h-9 rounded-full bg-white/10 flex items-center justify-center text-white/70">
                        <Volume2 size={14} />
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* ----------------- MOBILE PORTRAIT INTERACTIVE BOTTOM SECTION ----------------- */}
      {!isFullMode && isMobile && (
        <div className="flex-1 w-full flex flex-col min-h-0 bg-[#0A0E17] text-white overflow-hidden z-10 border-t border-white/10">
          {/* Header Row: Title, Channel, and Star Badge */}
          <div className="p-3 border-b border-white/10 shrink-0 bg-slate-900/60">
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <div className="flex items-center gap-2 min-w-0">
                <div className="w-7 h-7 rounded-xl bg-white/10 border border-white/20 flex items-center justify-center text-base shrink-0 overflow-hidden">
                  {renderAvatar(currentVideo.channelAvatar, { alt: currentVideo.channel, sizeClass: "w-full h-full", textClass: "text-base" })}
                </div>
                <span className="text-sm font-bold text-amber-300 truncate">
                  {currentVideo.channel}
                </span>
                {currentVideo.isNew && (
                  <span className="text-sm font-black text-amber-200 px-1.5 py-0.5 rounded bg-red-600 shrink-0">
                    MỚI
                  </span>
                )}
              </div>

              <div
                className={`px-2.5 py-1 rounded-full text-sm font-black flex items-center gap-1 border shrink-0 ${
                  starsAwardedThisOpen
                    ? "bg-amber-400/20 text-amber-300 border-amber-400/50"
                    : "bg-white/10 text-white/60 border-white/15"
                }`}
              >
                <Award size={16} className={starsAwardedThisOpen ? "text-amber-400" : ""} />
                <span>{starsAwardedThisOpen ? "+5 ⭐ Đã nhận" : "+5 ⭐ Xem 25s"}</span>
              </div>
            </div>

            <h2 className="text-white text-sm font-extrabold line-clamp-2 leading-snug">
              {currentVideo.title}
            </h2>
          </div>

          {/* Quick Action Pill Buttons (Horizontal Scrollable) */}
          <div className="flex items-center gap-2 px-3 py-2 overflow-x-auto no-scrollbar shrink-0 bg-slate-950/40 border-b border-white/10">
            <button
              onClick={() => {
                playSFX("tap");
                onToggleFavorite();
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
                setMobileTab("vocab");
              }}
              className={`min-h-[44px] px-3.5 py-2 rounded-full text-sm font-black flex items-center gap-1.5 border transition-all shrink-0 active:scale-95 ${
                mobileTab === "vocab"
                  ? "bg-amber-400 text-slate-950 border-amber-300 shadow-md shadow-amber-400/20"
                  : "bg-white/10 border-white/20 text-white/80"
              }`}
            >
              <BookOpen size={14} />
              <span>Từ vựng ({currentVideo.keyVocab.length})</span>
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
              <span>Gợi ý ({recommendations.length})</span>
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
            {mobileTab === "vocab" && (
              <>
                {currentVideo.parentTip && (
                  <div className="bg-amber-500/15 border border-amber-400/30 p-2.5 rounded-2xl">
                    <div className="flex items-center gap-1 text-sm font-bold text-amber-300 mb-1">
                      <HelpCircle size={13} />
                      <span>Mẹo học cho bé:</span>
                    </div>
                    <p className="text-sm text-amber-100/90 leading-relaxed">
                      {currentVideo.parentTip}
                    </p>
                  </div>
                )}

                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-bold text-white/90 flex items-center gap-1">
                      <Sparkles size={13} className="text-yellow-400" />
                      <span>Từ vựng tiếng Anh:</span>
                    </span>
                    <button
                      onClick={handlePlayAllVocab}
                      className={`min-h-[44px] px-3 py-2 rounded-full text-sm font-bold flex items-center gap-1 border ${
                        isAutoPlayingVocab
                          ? "bg-amber-400 text-slate-950 border-amber-300 font-black animate-pulse"
                          : "bg-white/10 text-white/90 border-white/20"
                      }`}
                    >
                      <Volume2 size={16} />
                      <span>{isAutoPlayingVocab ? "Dừng" : "Đọc tất cả"}</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {filteredVocab.map((item, idx) => (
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

                <div className="pt-2 border-t border-white/10">
                  <p className="text-sm text-white/60 leading-relaxed">
                    {currentVideo.description}
                  </p>
                </div>
              </>
            )}

            {mobileTab === "recs" && (
              <div className="space-y-2">
                <div className="flex items-center justify-between text-sm font-bold text-white/80 mb-2">
                  <span>Video gợi ý tiếp theo</span>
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
                  {recommendations.map((rec) => (
                    <button
                      key={rec.id}
                      onClick={() => handleSelectNextVideo(rec.id)}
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
