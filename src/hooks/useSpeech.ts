"use client";
import { useCallback, useEffect, useRef, useState } from "react";

// Safari WebKit Bug 174066: Garbage collector clears utterances mid-speech if not held in a global/module reference
const activeUtterances = new Set<SpeechSynthesisUtterance>();

// Global flag to track if Safari speech engine has been unlocked
let isSafariSpeechUnlocked = false;

function unlockSafariSpeech() {
  if (isSafariSpeechUnlocked || typeof window === "undefined" || !window.speechSynthesis) return;
  try {
    const silent = new SpeechSynthesisUtterance("");
    silent.volume = 0;
    silent.rate = 1;
    activeUtterances.add(silent);
    silent.onend = () => activeUtterances.delete(silent);
    silent.onerror = () => activeUtterances.delete(silent);
    window.speechSynthesis.speak(silent);
    isSafariSpeechUnlocked = true;
  } catch (e) {
    // Ignore unlock errors
  }
}

export function useSpeech() {
  const synthRef = useRef<SpeechSynthesis | null>(null);
  const currentUtteranceRef = useRef<SpeechSynthesisUtterance | null>(null);
  // Khi một câu mới bắt đầu (hoặc bị hủy), resolve câu trước để chuỗi phát âm không bị treo.
  const currentSettleRef = useRef<((cancelled: boolean) => void) | null>(null);
  const [voicesLoaded, setVoicesLoaded] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;

    synthRef.current = window.speechSynthesis;

    const loadVoices = () => {
      if (!window.speechSynthesis) return;
      const voices = window.speechSynthesis.getVoices();
      if (voices && voices.length > 0) {
        setVoicesLoaded(true);
      }
    };

    loadVoices();

    if (window.speechSynthesis.onvoiceschanged !== undefined) {
      window.speechSynthesis.onvoiceschanged = loadVoices;
    }

    // Safari iOS & Android WebView reload fallback: Poll briefly for voices
    const timer1 = setTimeout(loadVoices, 250);
    const timer2 = setTimeout(loadVoices, 1000);
    const timer3 = setTimeout(loadVoices, 2500);

    // Auto unlock Safari speech engine on first user interaction
    const handleFirstTouch = () => {
      unlockSafariSpeech();
      window.removeEventListener("touchstart", handleFirstTouch, true);
      window.removeEventListener("pointerdown", handleFirstTouch, true);
    };

    window.addEventListener("touchstart", handleFirstTouch, { capture: true, once: true, passive: true });
    window.addEventListener("pointerdown", handleFirstTouch, { capture: true, once: true, passive: true });

    return () => {
      clearTimeout(timer1);
      clearTimeout(timer2);
      clearTimeout(timer3);
      window.removeEventListener("touchstart", handleFirstTouch, true);
      window.removeEventListener("pointerdown", handleFirstTouch, true);
    };
  }, []);

  /**
   * Đọc văn bản bằng giọng nói. Trả về Promise.resolve khi đọc xong (hoặc khi bị câu mới hủy),
   * và gọi onEnd khi đọc xong tự nhiên — giúp phát từng âm tiết liên tiếp không bị cắt ngang.
   * Giữ nguyên chữ ký cũ để mọi nơi gọi speak(text, lang, rate) vẫn hoạt động.
   */
  const speak = useCallback(
    (
      text: string,
      lang: "en-US" | "vi-VN" = "en-US",
      customRate?: number,
      onEnd?: () => void
    ): Promise<void> => {
      return new Promise((resolve) => {
        if (typeof window === "undefined") {
          onEnd?.();
          resolve();
          return;
        }
        if (!synthRef.current) synthRef.current = window.speechSynthesis;
        const synth = synthRef.current;
        if (!synth) {
          onEnd?.();
          resolve();
          return;
        }

        // Safari Fix: Resume synth if paused or stuck
        if (synth.paused) {
          try {
            synth.resume();
          } catch (e) {}
        }

        // Force voice refresh if none loaded
        let voices = synth.getVoices();
        if (!voices || voices.length === 0) {
          try {
            voices = synth.getVoices();
          } catch (e) {}
        }

        // Giải phóng câu trước trước khi hủy để các lệnh await không bị treo
        const settlePrevious = currentSettleRef.current;
        currentSettleRef.current = null;
        if (settlePrevious) settlePrevious(true);

        // Cancel current speech safely
        try {
          synth.cancel();
        } catch (e) {}

        // Cleanup previous utterance reference
        if (currentUtteranceRef.current) {
          activeUtterances.delete(currentUtteranceRef.current);
          currentUtteranceRef.current = null;
        }

        const utterance = new SpeechSynthesisUtterance(text);
        utterance.lang = lang;
        utterance.rate = customRate !== undefined ? customRate : (lang === "en-US" ? 0.82 : 0.72);
        utterance.pitch = 1.05;

        // Safari WebKit Fix: Keep strong reference in Set to prevent Garbage Collection mid-speech
        activeUtterances.add(utterance);
        currentUtteranceRef.current = utterance;

        let settled = false;
        let safetyTimer: ReturnType<typeof setTimeout> | null = null;
        const cleanup = (cancelled: boolean) => {
          if (settled) return;
          settled = true;
          if (safetyTimer) clearTimeout(safetyTimer);
          activeUtterances.delete(utterance);
          if (currentUtteranceRef.current === utterance) {
            currentUtteranceRef.current = null;
            currentSettleRef.current = null;
          }
          if (!cancelled) onEnd?.();
          resolve();
        };

        currentSettleRef.current = cleanup;

        utterance.onend = () => cleanup(false);
        utterance.onerror = (e) => {
          console.warn("SpeechSynthesis error:", e);
          cleanup(false);
        };

    // Voice selection with Safari (Apple Siri / Linh / Mai / Samantha / Alex) priority
    let match: SpeechSynthesisVoice | undefined;

    if (voices && voices.length > 0) {
      if (lang === "vi-VN") {
        const viVoices = voices.filter((v) => {
          const l = v.lang.toLowerCase().replace("_", "-");
          return l.startsWith("vi");
        });
        if (viVoices.length > 0) {
          // Priority: Apple iOS native (Linh, Mai, Siri) -> Google / Natural -> any Vietnamese
          match =
            viVoices.find((v) => {
              const name = v.name.toLowerCase();
              return name.includes("linh") || name.includes("mai") || name.includes("siri") || name.includes("apple");
            }) ||
            viVoices.find((v) => {
              const name = v.name.toLowerCase();
              return name.includes("google") || name.includes("natural") || name.includes("hoai");
            }) ||
            viVoices[0];
        }
      } else if (lang === "en-US") {
        const enVoices = voices.filter((v) => {
          const l = v.lang.toLowerCase().replace("_", "-");
          return l.startsWith("en");
        });
        if (enVoices.length > 0) {
          // Priority: Apple iOS native (Samantha, Alex, Siri, Daniel) -> Google / Natural -> any English
          match =
            enVoices.find((v) => {
              const name = v.name.toLowerCase();
              return (
                name.includes("samantha") ||
                name.includes("alex") ||
                name.includes("siri") ||
                name.includes("daniel") ||
                name.includes("karen")
              );
            }) ||
            enVoices.find((v) => {
              const name = v.name.toLowerCase();
              return name.includes("google") || name.includes("natural");
            }) ||
            enVoices.find((v) => v.lang.toLowerCase().replace("_", "-") === "en-us") ||
            enVoices[0];
        }
      }
    }

    if (match) {
      utterance.voice = match;
    }

        try {
          synth.speak(utterance);
          // Phòng trường hợp trình duyệt không bắn onend (lỗi phổ biến của SpeechSynthesis)
          const estimatedMs = Math.min(12000, Math.max(1200, (text.length * 260) / utterance.rate));
          safetyTimer = setTimeout(() => cleanup(false), estimatedMs);
        } catch (e) {
          cleanup(false);
        }
      });
    },
    []
  );

  return { speak, voicesLoaded };
}

