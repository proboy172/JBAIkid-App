"use client";

import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { ChevronLeft } from "lucide-react";

export default function BackButton({ label, href = "/" }: { label?: string; href?: string }) {
  const router = useRouter();

  return (
    <motion.button
      id="back-button"
      type="button"
      onClick={() => router.push(href)}
      className="flex items-center gap-1.5 min-h-[44px] min-w-[44px] px-3.5 py-2 rounded-2xl bg-white/60 backdrop-blur-sm border border-white/50 text-text font-semibold text-sm cursor-pointer"
      whileTap={{ scale: 0.9 }}
      whileHover={{ scale: 1.05 }}
    >
      <ChevronLeft size={22} strokeWidth={3} />
      {label && <span>{label}</span>}
    </motion.button>
  );
}
