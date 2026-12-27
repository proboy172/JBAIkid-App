"use client";

import { ChevronDown, Lightbulb } from "lucide-react";
import { BAO_YEN_PARENT_TIPS, BAO_YEN_TEACHER_LETTER } from "@/data/baoYenReview";

export default function BaoYenParentGuide() {
  return (
    <section
      aria-label="Gợi ý cho bố mẹ"
      className="glass-card p-4 sm:p-5 mt-6 border-2 border-emerald-100 bg-gradient-to-br from-emerald-50/80 via-white/85 to-sky-50/70"
    >
      <div className="flex items-center gap-2.5">
        <span className="w-10 h-10 rounded-2xl bg-emerald-100 text-emerald-600 flex items-center justify-center shrink-0">
          <Lightbulb size={20} aria-hidden />
        </span>
        <div>
          <h2
            className="text-base sm:text-lg font-black text-slate-800"
            style={{ fontFamily: "var(--font-heading)" }}
          >
            Bố mẹ đồng hành cùng Bảo Yến
          </h2>
          <p className="text-[11px] sm:text-xs text-text-light font-semibold">
            Mỗi ngày chỉ 10–15 phút, nhẹ nhàng và vui vẻ thôi ạ!
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 mt-3">
        {BAO_YEN_PARENT_TIPS.map((tip) => (
          <div
            key={tip.title}
            className="rounded-2xl bg-white/85 border border-white/90 p-3 flex items-start gap-2.5"
          >
            <span className="text-xl shrink-0 select-none" aria-hidden>
              {tip.emoji}
            </span>
            <div>
              <p className="text-xs sm:text-sm font-extrabold text-slate-800">{tip.title}</p>
              <p className="text-[11px] sm:text-xs text-text-light font-semibold mt-0.5 leading-relaxed">
                {tip.desc}
              </p>
            </div>
          </div>
        ))}
      </div>

      {/* Thư cô giáo gửi phụ huynh */}
      <details className="group mt-3 rounded-2xl bg-white/85 border border-slate-100 overflow-hidden">
        <summary className="flex items-center justify-between gap-2 px-3 py-2.5 cursor-pointer list-none select-none">
          <span className="text-xs sm:text-sm font-extrabold text-slate-700">
            💌 Thư cô giáo gửi phụ huynh
          </span>
          <ChevronDown
            size={18}
            className="text-slate-400 transition-transform group-open:rotate-180 shrink-0"
            aria-hidden
          />
        </summary>
        <div className="px-3 pb-3 pt-0.5">
          <p className="text-[11px] sm:text-xs text-slate-600 font-medium leading-relaxed whitespace-pre-line break-words bg-slate-50/80 rounded-xl p-3 border border-slate-100">
            {BAO_YEN_TEACHER_LETTER}
          </p>
        </div>
      </details>

      {/* Mẹo nhỏ */}
      <details className="group mt-2 rounded-2xl bg-white/85 border border-slate-100 overflow-hidden">
        <summary className="flex items-center justify-between gap-2 px-3 py-2.5 cursor-pointer list-none select-none">
          <span className="text-xs sm:text-sm font-extrabold text-slate-700">
            ✏️ Mẹo nhỏ khi kèm bé nói tiếng Anh
          </span>
          <ChevronDown
            size={18}
            className="text-slate-400 transition-transform group-open:rotate-180 shrink-0"
            aria-hidden
          />
        </summary>
        <ul className="px-4 pb-3 pt-0.5 space-y-1.5 text-[11px] sm:text-xs text-slate-600 font-medium leading-relaxed list-disc">
          <li>
            Câu đầy đủ: cô ghi tắt “It a __”, khi nói mình dùng{" "}
            <span className="font-extrabold text-purple-700">“It&apos;s a __”</span> (It is a ...).
            Trước <span className="font-extrabold">alligator</span> mình nói{" "}
            <span className="font-extrabold text-purple-700">“It&apos;s an alligator”</span>.
          </li>
          <li>
            Sau <span className="font-extrabold">can</span> dùng động từ nguyên mẫu: I can hop / skip
            / sing / fish / stretch / hum (không thêm -ing).
          </li>
          <li>
            Lời chant và truyện Seagull trong trang được JBAIkid biên soạn theo đúng từ vựng, mẫu câu
            cô gửi để bé luyện thêm. Nếu cô có gửi kèm tài liệu, audio hoặc sách chính thức, bố mẹ ưu
            tiên dùng tài liệu của cô nhé!
          </li>
          <li>
            Bé chưa nhớ hết 35 từ cũng không sao ạ! Mỗi ngày luyện 5–10 từ, nghe chant và xem truyện
            là đã duy trì được thói quen tiếng Anh cho bé rồi.
          </li>
        </ul>
      </details>
    </section>
  );
}
