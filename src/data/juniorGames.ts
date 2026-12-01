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

export function getJuniorTopicItems(topicId: string): VocabItem[] {
  for (const level of curriculum) {
    const topic = level.topics.find((t) => t.id === topicId);
    if (topic) return topic.items;
  }
  return [];
}

// ---- Sắp xếp / phân loại ----
export type SortCategory = "animal" | "fruit";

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
  return [...animals, ...fruits];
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
];

// ---- Đếm số ----
export const VI_NUMBER_WORDS = [
  "không", "một", "hai", "ba", "bốn", "năm", "sáu", "bảy", "tám", "chín", "mười",
];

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
  },
  {
    id: "find-different",
    href: "/games/find-different",
    title: "Tìm Món Khác Biệt",
    desc: "3 món giống nhau, 1 món khác — chạm món khác biệt.",
    emoji: "🧐",
    color: "#C084FC",
    bg: "bg-purple-50",
    learns: "So sánh sự giống nhau & khác nhau; phân loại; chú ý chi tiết.",
    minutes: "~2-3 phút",
    age: "3-5",
  },
  {
    id: "sort",
    href: "/games/sort",
    title: "Phân Loại Đồ Vật",
    desc: "Chạm món rồi chạm nhóm: Động vật hay Trái cây?",
    emoji: "🧺",
    color: "#34D399",
    bg: "bg-emerald-50",
    learns: "Phân loại theo 1 dấu hiệu; tạo tập hợp; ngôn ngữ phân loại.",
    minutes: "~3 phút",
    age: "3-5",
  },
  {
    id: "count",
    href: "/games/count",
    title: "Đếm Số 1-10",
    desc: "Đếm món rồi chạm đúng con số.",
    emoji: "🔢",
    color: "#FBBF24",
    bg: "bg-amber-50",
    learns: "Đếm trên đối tượng, xếp tương ứng, hiểu nghĩa số (3-4 tuổi trong 5, 4-5 tuổi trong 10).",
    minutes: "~3 phút",
    age: "3-5",
  },
  {
    id: "order",
    href: "/games/order",
    title: "Sắp Xếp Thứ Tự",
    desc: "Sắp xếp số từ nhỏ đến lớn 1, 2, 3...",
    emoji: "📏",
    color: "#8B5CF6",
    bg: "bg-violet-50",
    learns: "Sắp xếp theo quy tắc, số thứ tự, so sánh; tư duy trình tự (Mầm non).",
    minutes: "~3 phút",
    age: "3-5",
  },
  {
    id: "colors",
    href: "/games/colors",
    title: "Nhận Biết Màu Sắc",
    desc: "Tìm món đúng màu đỏ, xanh, vàng...",
    emoji: "🎨",
    color: "#EC4899",
    bg: "bg-pink-50",
    learns: "Nhận biết & gọi tên màu sắc cơ bản; phân loại theo màu.",
    minutes: "~2-3 phút",
    age: "3-5",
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
  },
  {
    id: "shapes",
    href: "/games/shapes",
    title: "Nhận Biết Hình Khối",
    desc: "Tìm đúng hình tròn, vuông, tam giác...",
    emoji: "🔷",
    color: "#F43F5E",
    bg: "bg-rose-50",
    learns: "Nhận biết & gọi tên hình dạng cơ bản; mô tả; thẩm mỹ.",
    minutes: "~2-3 phút",
    age: "3-5",
  },
];

// ---- Gợi ý thêm trò chơi phù hợp trẻ 3-5 (chưa nhất thiết dựng sẵn) ----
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
    why: "Rèn trí nhớ ngắn hạn, chú ý; không cần đọc. App đã có 'Lật Thẻ Nhớ' dành cho từ đã học.",
    existingHref: "/play/memory",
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
    note: "Đã có số 1→3; mở rộng to→nhỏ, số 1→10, 3 bước đi (thức dậy→ăn→đi học).",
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
    note: "Chạm hình khớp bóng; dựa repo 'Shadow' (Pasujki/tensaiasobi).",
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
