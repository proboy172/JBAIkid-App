"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import { useAppStore } from "@/stores/appStore";
import { useEffect, useState } from "react";
import { playSFX } from "@/utils/soundEffects";

const navItems = [
  { id: "home", href: "/", label: "Trang chủ", emoji: "🏠" },
  { id: "learn", href: "/learn", label: "Học", emoji: "📚" },
  { id: "sing", href: "/videos?tab=sing_en", label: "Hát", emoji: "🎵" },
  { id: "videos", href: "/videos?tab=edu", label: "Xem", emoji: "📺" },
  { id: "play", href: "/games", label: "Chơi", emoji: "🎮" },
];

export default function BottomNav() {
  const pathname = usePathname();
  const { lifetimeStars } = useAppStore();
  const [search, setSearch] = useState("");

  useEffect(() => {
    const syncSearch = () => setSearch(typeof window !== "undefined" ? window.location.search : "");
    syncSearch();
    window.addEventListener("popstate", syncSearch);
    return () => window.removeEventListener("popstate", syncSearch);
  }, [pathname]);

  const isSingTab = new URLSearchParams(search).get("tab")?.startsWith("sing") ?? false;
  const nextUnlockStars = lifetimeStars < 15 ? 15 : lifetimeStars < 40 ? 40 : null;

  return (
    <nav className="bottom-nav" id="bottom-nav" aria-label="Điều hướng chính">
      <div className="flex items-center justify-around px-1 sm:px-6 md:px-8 pt-2 pb-2 max-w-lg sm:max-w-2xl md:max-w-3xl lg:max-w-4xl mx-auto">
        {navItems.map((item) => {
          let isActive = false;
          if (item.id === "home") isActive = pathname === "/";
          else if (item.id === "learn") isActive = pathname.startsWith("/learn") || pathname.startsWith("/lesson");
          else if (item.id === "sing") isActive = (pathname === "/videos" && isSingTab) || pathname.startsWith("/sing");
          else if (item.id === "videos") isActive = pathname === "/videos" && !isSingTab;
          else if (item.id === "play") isActive = pathname.startsWith("/games") || pathname.startsWith("/play");

          return (
            <Link
              key={item.id}
              href={item.href}
              onClick={() => {
                playSFX("tap");
                const q = item.href.indexOf("?");
                setSearch(q >= 0 ? item.href.slice(q) : "");
              }}
              id={`nav-${item.id}`}
              title={item.id === "learn" ? (nextUnlockStars ? `Mở thêm chủ đề ở ${nextUnlockStars} ⭐` : "Đã mở mọi chủ đề") : undefined}
              className="flex flex-col items-center justify-center gap-1 min-h-[64px] min-w-[44px] py-2 px-2 sm:px-5 md:px-7 rounded-2xl sm:rounded-3xl transition-all relative group cursor-pointer select-none"
            >
              {isActive && (
                <motion.div
                  layoutId="nav-pill"
                  className="absolute inset-0 rounded-2xl sm:rounded-3xl shadow-sm sm:shadow-md border border-pink-300/50"
                  style={{
                    background: "linear-gradient(135deg, rgba(255, 107, 157, 0.2), rgba(192, 132, 252, 0.2))",
                  }}
                  transition={{ type: "spring", stiffness: 450, damping: 32 }}
                />
              )}
              <motion.span
                className="text-2xl sm:text-3xl relative z-10 block filter drop-shadow-sm"
                animate={isActive ? { scale: 1.12, y: -1 } : { scale: 1, y: 0 }}
                transition={{ type: "spring", stiffness: 500, damping: 25 }}
                aria-hidden
              >
                {item.emoji}
              </motion.span>
              <span
                className={`nav-label text-sm sm:text-base font-extrabold relative z-10 transition-colors whitespace-nowrap ${
                  isActive ? "text-primary" : "text-slate-500 group-hover:text-slate-700"
                }`}
                style={{ fontFamily: "var(--font-heading)" }}
              >
                {item.label}
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
