"use client";

import Link from "next/link";
import { useEffect } from "react";
import { RotateCcw, Home } from "lucide-react";

export default function AppError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("JBAIkid app error:", error);
  }, [error]);

  return (
    <div className="min-h-dvh flex flex-col items-center justify-center gap-4 bg-gradient-to-b from-sky-50 to-pink-50 px-6 text-center">
      <span className="text-6xl">🛠️</span>
      <h1
        className="text-2xl font-black text-slate-800"
        style={{ fontFamily: "var(--font-heading)" }}
      >
        Có gì đó chưa ổn rồi
      </h1>
      <p className="max-w-sm text-sm text-slate-500">
        JB-Bot đang sửa lại một chút. Ba mẹ thử tải lại trang hoặc về nhà nhé.
      </p>
      <div className="flex flex-col sm:flex-row gap-2 w-full max-w-sm">
        <button
          type="button"
          onClick={() => reset()}
          className="flex-1 rounded-2xl bg-primary px-4 py-3 text-sm font-black text-white shadow-md active:scale-95"
        >
          <RotateCcw size={16} className="inline mr-1" /> Thử lại
        </button>
        <Link
          href="/"
          className="flex-1 rounded-2xl bg-white border border-slate-200 px-4 py-3 text-sm font-black text-slate-600 shadow-sm active:scale-95"
        >
          <Home size={16} className="inline mr-1" /> Về nhà
        </Link>
      </div>
    </div>
  );
}
