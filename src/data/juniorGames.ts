import { curriculum, type VocabItem } from "@/data/vocabulary";

// ---------- Khu Vui Chơi cho trẻ 3-5 tuổi ----------
// Nội dung lấy từ chương trình mầm non chính thức + bộ từ vựng có sẵn trong app (level "Mầm Non").
// Không bịa sự thật; chỉ dùng khái niệm an toàn, quen thuộc với trẻ.

export const JUNIOR_LEVEL1_TOPIC_IDS = [
  "animals-basic",
  "colors-basic",
  "numbers-1-10",
  "fruits-basic",
  "shapes",
  "toys",
] as const;

/** Lấy các món ở Level 1 (Mầm Non) thuộc các chủ đề an toàn cho trẻ 3-5. */
export function getJuniorPool(topicIds: readonly string[] = JUNIOR_LEVEL1_TOPIC_IDS): VocabItem[] {
  const level1 = curriculum.find((l) => l.id === "level-1");
  if (!level1) return [];
  return level1.topics
    .filter((t) => topicIds.includes(t.id))
    .flatMap((t) => t.items);
}

/** Bỏ các món trùng tên tiếng Anh (ví dụ Orange = màu cam và quả cam). */
export function getUniqueJuniorPool(topicIds?: readonly string[]): VocabItem[] {
  const seen = new Set<string>();
  return getJuniorPool(topicIds).filter((v) => {
    if (seen.has(v.en)) return false;
    seen.add(v.en);
    return true;
  });
}

export function getJuniorTopicItems(topicId: string): VocabItem[] {
  for (const level of curriculum) {
    const topic = level.topics.find((t) => t.id === topicId);
    if (topic) return topic.items;
  }
  return [];
}

// ---- 3 mức chơi chung cho mọi trò ----
export const JUNIOR_LEVEL_OPTIONS = [
  { level: 1, label: "Dễ", emoji: "🌱", age: "3 tuổi", hint: "Làm quen, ít lựa chọn" },
  { level: 2, label: "Vừa", emoji: "🌼", age: "4 tuổi", hint: "Nhiều lựa chọn hơn" },
  { level: 3, label: "Thử thách", emoji: "🌟", age: "5 tuổi", hint: "Nâng cao thêm một chút" },
] as const;

export function getJuniorLevelOption(level: number) {
  return JUNIOR_LEVEL_OPTIONS.find((l) => l.level === level) ?? JUNIOR_LEVEL_OPTIONS[0];
}

// ---- Nhóm kỹ năng trên trang chủ Khu Vui Chơi ----
export type JuniorSkill = "observe" | "math" | "language";

export const JUNIOR_SKILLS: Array<{
  id: JuniorSkill;
  label: string;
  emoji: string;
  desc: string;
  color: string;
  bg: string;
}> = [
  {
    id: "observe",
    label: "Nhìn & đoán",
    emoji: "🔍",
    desc: "Rèn quan sát, so sánh, nhận biết hình – màu – con vật.",
    color: "#38BDF8",
    bg: "bg-sky-50",
  },
  {
    id: "math",
    label: "Toán vui",
    emoji: "🔢",
    desc: "Đếm, phân loại, sắp xếp và hiểu ý nghĩa con số.",
    color: "#34D399",
    bg: "bg-emerald-50",
  },
  {
    id: "language",
    label: "Nghe & hiểu",
    emoji: "💬",
    desc: "Nghe âm thanh, gọi tên cảm xúc và mở rộng vốn từ.",
    color: "#C084FC",
    bg: "bg-purple-50",
  },
];

// ---- Sắp xếp / phân loại ----
export type SortCategory = "animal" | "fruit" | "toy";

export interface SortItem {
  id: string;
  labelVi: string;
  emoji: string;
  category: SortCategory;
  photoUrl?: string;
  illustrationUrl?: string;
}

export function getSortItems(): SortItem[] {
  const animals = getJuniorTopicItems("animals-basic").map((v, i) => toSortItem(v, `a${i}`, "animal"));
  const fruits = getJuniorTopicItems("fruits-basic").map((v, i) => toSortItem(v, `f${i}`, "fruit"));
  const toys = getJuniorTopicItems("toys").map((v, i) => toSortItem(v, `t${i}`, "toy"));
  return [...animals, ...fruits, ...toys];
}

function toSortItem(v: VocabItem, id: string, category: SortCategory): SortItem {
  return {
    id,
    labelVi: v.vi,
    emoji: v.emoji,
    category,
    photoUrl: v.photoUrl,
    illustrationUrl: v.illustrationUrl,
  };
}

export const SORT_BASKETS: Array<{ key: SortCategory; labelVi: string; emoji: string; color: string }> = [
  { key: "animal", labelVi: "Động vật", emoji: "🐾", color: "#38BDF8" },
  { key: "fruit", labelVi: "Trái cây", emoji: "🍎", color: "#FB7185" },
  { key: "toy", labelVi: "Đồ chơi", emoji: "🧸", color: "#F59E0B" },
];

// ---- Đếm số ----
export const VI_NUMBER_WORDS = [
  "không", "một", "hai", "ba", "bốn", "năm", "sáu", "bảy", "tám", "chín", "mười",
];

// ---- Màu sắc: mã màu dùng cho trò "Săn màu" ----
export const COLOR_HEX: Record<string, string> = {
  "Màu đỏ": "#EF4444",
  "Màu xanh dương": "#3B82F6",
  "Màu vàng": "#FACC15",
  "Màu xanh lá": "#22C55E",
  "Màu hồng": "#EC4899",
  "Màu cam": "#F97316",
  "Màu tím": "#A855F7",
  "Màu đen": "#1F2937",
  "Màu trắng": "#F8FAFC",
  "Màu nâu": "#92400E",
};

// ---- Thẻ trò chơi ----
export interface JuniorGame {
  id: string;
  href: string;
  title: string;
  desc: string;
  emoji: string;
  color: string;
  bg: string;
  learns: string;       // Năng lực được rèn (tham chiếu chương trình mầm non)
  minutes: string;      // Thời lượng gợi ý
  age: string;          // 3-5
  skill: JuniorSkill;
  howTo: string[];
  tip: string;
  isNew?: boolean;
}

export const JUNIOR_GAMES: JuniorGame[] = [
  {
    id: "find-same",
    href: "/games/find-same",
    title: "Tìm Món Giống Nhau",
    desc: "Nhìn hình mẫu, chạm món giống hệt.",
    emoji: "🔍",
    color: "#38BDF8",
    bg: "bg-blue-50",
    learns: "Nhận biết sự giống nhau, so sánh, chú ý; khái niệm tập hợp (Mầm non).",
    minutes: "~2-3 phút",
    age: "3-5",
    skill: "observe",
    howTo: [
      "Nhìn hình mẫu ở giữa.",
      "Chạm vào món giống hệt trong các ô.",
      "Chạm “Tiếp theo” khi đã tìm đúng.",
    ],
    tip: "Cùng con gọi tên món: “Đây là quả táo”. Khen cách con quan sát.",
  },
  {
    id: "find-different",
    href: "/games/find-different",
    title: "Tìm Món Khác Biệt",
    desc: "Một món khác với các món còn lại — chạm món đó.",
    emoji: "🧐",
    color: "#C084FC",
    bg: "bg-purple-50",
    learns: "So sánh sự giống nhau & khác nhau; phân loại; chú ý chi tiết.",
    minutes: "~2-3 phút",
    age: "3-5",
    skill: "observe",
    howTo: [
      "Nhìn tất cả các ô.",
      "Tìm một món khác với các món còn lại.",
      "Chạm vào món khác biệt đó.",
    ],
    tip: "Hỏi nhẹ: “Vì sao con biết món này khác?” để con diễn đạt suy nghĩ.",
  },
  {
    id: "sort",
    href: "/games/sort",
    title: "Phân Loại Đồ Vật",
    desc: "Chạm món rồi chạm đúng giỏ: động vật, trái cây, đồ chơi.",
    emoji: "🧺",
    color: "#34D399",
    bg: "bg-emerald-50",
    learns: "Phân loại theo 1 dấu hiệu; tạo tập hợp; ngôn ngữ phân loại.",
    minutes: "~3 phút",
    age: "3-5",
    skill: "math",
    howTo: [
      "Chạm một món trong khay.",
      "Chạm giỏ đúng nhóm của món đó.",
      "Xếp hết các món để nhận sao.",
    ],
    tip: "Hỏi con: “Con vật này sống ở đâu?” rồi mới chọn giỏ.",
  },
  {
    id: "count",
    href: "/games/count",
    title: "Đếm Số 1-10",
    desc: "Chạm từng món để đếm, rồi chọn đúng con số.",
    emoji: "🔢",
    color: "#FBBF24",
    bg: "bg-amber-50",
    learns: "Đếm trên đối tượng, xếp tương ứng, hiểu nghĩa số (3-4 tuổi trong 5, 4-5 tuổi trong 10).",
    minutes: "~3 phút",
    age: "3-5",
    skill: "math",
    howTo: [
      "Chạm từng món để đếm cùng giọng đọc.",
      "Đếm hết rồi chọn con số đúng.",
      "Chạm “Đếm lại” nếu muốn đếm từ đầu.",
    ],
    tip: "Cùng con chỉ tay và đếm to: một, hai, ba… rồi mới chọn số.",
  },
  {
    id: "order",
    href: "/games/order",
    title: "Sắp Xếp Thứ Tự",
    desc: "Sắp số, kích thước và các bước sinh hoạt theo đúng thứ tự.",
    emoji: "📏",
    color: "#8B5CF6",
    bg: "bg-violet-50",
    learns: "Sắp xếp theo quy tắc, số thứ tự, so sánh; tư duy trình tự (Mầm non).",
    minutes: "~3 phút",
    age: "3-5",
    skill: "math",
    howTo: [
      "Nhìn các món đang xáo trộn.",
      "Chạm món đúng thứ tự được nhắc.",
      "Sắp hết các món để hoàn thành.",
    ],
    tip: "Với trình tự sinh hoạt, hỏi con: “Buổi sáng mình làm gì trước?”",
  },
  {
    id: "colors",
    href: "/games/colors",
    title: "Săn Màu Sắc",
    desc: "Tìm tất cả hình có màu được nhắc.",
    emoji: "🎨",
    color: "#EC4899",
    bg: "bg-pink-50",
    learns: "Nhận biết & gọi tên màu sắc cơ bản; phân loại theo màu; đếm.",
    minutes: "~2-3 phút",
    age: "3-5",
    skill: "observe",
    howTo: [
      "Nghe tên màu cần tìm.",
      "Chạm tất cả hình có màu đó.",
      "Tìm đủ rồi chạm “Tiếp theo”.",
    ],
    tip: "Chỉ quanh phòng và hỏi: “Còn gì nữa cũng màu đỏ nhỉ?”",
  },
  {
    id: "emotions",
    href: "/games/emotions",
    title: "Nhận Biết Tình Cảm",
    desc: "Nghe tình huống, chạm khuôn mặt đúng cảm xúc.",
    emoji: "😊",
    color: "#A855F7",
    bg: "bg-fuchsia-50",
    learns: "Nhận biết & diễn đạt cảm xúc; tình cảm & kỹ năng xã hội; ngôn ngữ.",
    minutes: "~3 phút",
    age: "3-5",
    skill: "language",
    howTo: [
      "Nghe tình huống ngắn.",
      "Nhìn các khuôn mặt.",
      "Chạm khuôn mặt phù hợp với cảm xúc.",
    ],
    tip: "Sau mỗi tình huống, hỏi: “Lúc đó con sẽ làm gì?” và lắng nghe con.",
  },
  {
    id: "shapes",
    href: "/games/shapes",
    title: "Nhận Biết Hình Khối",
    desc: "Tìm đúng hình tròn, vuông, tam giác…",
    emoji: "🔷",
    color: "#F43F5E",
    bg: "bg-rose-50",
    learns: "Nhận biết & gọi tên hình dạng cơ bản; mô tả; thẩm mỹ.",
    minutes: "~2-3 phút",
    age: "3-5",
    skill: "observe",
    howTo: [
      "Nhìn hình mẫu.",
      "Tìm hình giống mẫu trong các ô.",
      "Chạm “Tiếp theo” khi đã đúng.",
    ],
    tip: "Cùng con tìm đồ vật quanh nhà có hình tròn, hình vuông.",
  },
  {
    id: "memory",
    href: "/games/memory",
    title: "Lật Thẻ Nhớ",
    desc: "Lật hai thẻ, tìm cặp hình giống nhau.",
    emoji: "🃏",
    color: "#0EA5E9",
    bg: "bg-sky-50",
    learns: "Trí nhớ ngắn hạn, chú ý, xếp tương ứng 1-1; không cần đọc.",
    minutes: "~3 phút",
    age: "3-5",
    skill: "observe",
    howTo: [
      "Chạm một thẻ để lật.",
      "Lật thẻ thứ hai; nếu giống nhau thì giữ lại.",
      "Tìm hết tất cả các cặp thẻ.",
    ],
    tip: "Không nhắc con lật thẻ nào; để con tự nhớ và tự thử.",
    isNew: true,
  },
  {
    id: "shadow",
    href: "/games/shadow",
    title: "Ghép Bóng",
    desc: "Nhìn hình mẫu, tìm bóng đen có hình dáng giống hệt.",
    emoji: "🔦",
    color: "#6366F1",
    bg: "bg-indigo-50",
    learns: "Nhận biết hình dáng, suy luận, loại trừ; chuẩn bị học hình học.",
    minutes: "~2-3 phút",
    age: "3-5",
    skill: "observe",
    howTo: [
      "Nhìn hình mẫu đầy màu.",
      "Tìm bóng đen có hình dáng giống hệt.",
      "Chạm vào bóng đúng.",
    ],
    tip: "Hỏi con: “Vì sao bóng này khớp? Tai/cánh của nó ở đâu?”",
    isNew: true,
  },
  {
    id: "listen",
    href: "/games/listen",
    title: "Nghe Tiếng Đoán Con Vật",
    desc: "Chạm loa, nghe tiếng kêu rồi tìm con vật đúng.",
    emoji: "👂",
    color: "#14B8A6",
    bg: "bg-teal-50",
    learns: "Nhận biết âm thanh, liên hệ âm thanh với hình ảnh; mở rộng vốn từ.",
    minutes: "~3 phút",
    age: "3-5",
    skill: "language",
    howTo: [
      "Chạm nút loa để nghe tiếng kêu.",
      "Đoán đó là con vật nào.",
      "Chạm vào con vật đúng.",
    ],
    tip: "Bắt chước tiếng kêu cùng con; hỏi con vật đó sống ở đâu.",
    isNew: true,
  },
];

// ---- Gợi ý thêm trò chơi phù hợp trẻ 3-5 (dành cho phụ huynh/giáo viên) ----
export interface GameSuggestion {
  title: string;
  emoji: string;
  why: string;        // Căn cứ vì sao phù hợp
  note?: string;      // Gợi ý thực hiện / đã có sẵn trong app
  existingHref?: string;
}

export const JUNIOR_GAME_SUGGESTIONS: GameSuggestion[] = [
  {
    title: "Lật Thẻ Nhớ (ghép 2 tranh giống nhau)",
    emoji: "🃏",
    why: "Rèn trí nhớ ngắn hạn, chú ý; không cần đọc. Đã có trong Khu Vui Chơi.",
    existingHref: "/games/memory",
  },
  {
    title: "Nối Đôi (trái – phải)",
    emoji: "🔗",
    why: "Xếp tương ứng 1-1, khái niệm cặp; mục tiêu toán mầm non 'xếp tương ứng'.",
    note: "Ghép tranh với tranh, hoặc con vật với môi trường sống; app có 'Nối Hình' dành cho tiếng Anh.",
    existingHref: "/play/match",
  },
  {
    title: "Sắp Xếp Thứ Tự",
    emoji: "📏",
    why: "Sắp xếp theo quy tắc, so sánh kích thước/số thứ tự; tư duy trình tự.",
    note: "Đã có số 1→3; mở rộng to→nhỏ, số 1→10, 3 bước sinh hoạt.",
    existingHref: "/games/order",
  },
  {
    title: "Nhận Biết Màu Sắc",
    emoji: "🎨",
    why: "Mục tiêu mầm non 'nhận biết & gọi tên màu sắc cơ bản'.",
    note: "Chạm vật màu đỏ/xanh/vàng...; phân loại vật theo màu.",
    existingHref: "/games/colors",
  },
  {
    title: "Tìm Khác Biệt Nhanh",
    emoji: "🔎",
    why: "Chú ý, so sánh; không phạt sai; gợi ý sau 2 lần.",
    note: "Tương tự 'Tìm Món Khác Biệt' nhưng lưới lớn hơn/khó hơn từ từ.",
  },
  {
    title: "Ghép Bóng / Đối Xứng Đơn Giản",
    emoji: "🔦",
    why: "Nhận biết hình; suy luận; vận động tay nhỏ.",
    note: "Đã có trò 'Ghép Bóng' trong Khu Vui Chơi.",
    existingHref: "/games/shadow",
  },
  {
    title: "Đếm Cách 1-1 (đặt món cho mỗi người)",
    emoji: "🍽️",
    why: "Xếp tương ứng 1-1 & hiểu nghĩa số; kỹ năng sống.",
    note: "NAEYC 'cover & copy', 'give me N'; 1 món mỗi đĩa.",
  },
  {
    title: "Tập Tô Nét / Vẽ Hình",
    emoji: "✍️",
    why: "Vận động tay nhỏ, định hướng; chuẩn bị viết.",
    existingHref: "/play/tracing",
    note: "App đã có 'Tập Tô Nét'; kèm hình tròn/vuông/tam giác & tên.",
  },
  {
    title: "Nhận Biết Tình Cảm",
    emoji: "😊",
    why: "Tình cảm & kỹ năng xã hội; gọi tên cảm xúc vui/buồn/giận...",
    note: "Chạm khuôn mặt đúng cảm xúc khi nghe mô tả ngắn; cùng phụ huynh nói chuyện.",
    existingHref: "/games/emotions",
  },
  {
    title: "Âm Nhạc & Nhịp (Rhythm)",
    emoji: "🥁",
    why: "Thẩm mỹ, nhận nhịp, ngôn ngữ; vận động.",
    note: "Chạm theo nhịp, ghép tiếng động vật/đồ vật với hình; không âm thanh quá to.",
  },
];
