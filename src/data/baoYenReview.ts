// Nội dung ôn tập theo thư cô giáo gửi phụ huynh cho bé Bảo Yến:
// Chủ đề "Animals – Thế giới động vật" (35 từ vựng, 4 mẫu câu, chant, 2 truyện, 3 trò chơi).

export type BaoYenWordGroupId = "greetings" | "nature" | "actions" | "animals";

export interface BaoYenWordGroup {
  id: BaoYenWordGroupId;
  label: string;
  emoji: string;
  accent: string;
  soft: string;
}

export interface BaoYenVocabItem {
  id: string;
  en: string;
  vi: string;
  emoji: string;
  group: BaoYenWordGroupId;
  photoUrl?: string;
  soundSrc?: string;
  soundType?: string;
}

export interface BaoYenSentenceExample {
  a: string;
  aVi: string;
  emoji: string;
}

export interface BaoYenSentencePattern {
  id: string;
  emoji: string;
  accent: string;
  soft: string;
  question: string;
  frame: string;
  meaningVi: string;
  tip?: string;
  examples: BaoYenSentenceExample[];
}

export interface BaoYenChantLine {
  id: string;
  en: string;
  vi: string;
  emoji: string;
  wordId?: string;
}

export interface BaoYenFriendAnimal {
  key: string;
  wordId: string;
  label: string;
  article: "a" | "an";
  emoji: string;
}

export interface BaoYenStorySlide {
  scene: string[];
  bg: string;
  en: string[];
  vi: string;
}

export interface BaoYenExternalGame {
  id: string;
  title: string;
  source: string;
  emoji: string;
  desc: string;
  url: string;
  accent: string;
  soft: string;
}

export interface BaoYenParentTip {
  emoji: string;
  title: string;
  desc: string;
}

export const BAO_YEN_WORD_GROUPS: BaoYenWordGroup[] = [
  { id: "greetings", label: "Chào hỏi", emoji: "👋", accent: "#0284C7", soft: "#E0F2FE" },
  { id: "nature", label: "Thiên nhiên", emoji: "🏖️", accent: "#0D9488", soft: "#CCFBF1" },
  { id: "actions", label: "Hành động", emoji: "🤸", accent: "#D97706", soft: "#FEF3C7" },
  { id: "animals", label: "Động vật", emoji: "🦁", accent: "#7C3AED", soft: "#EDE9FE" },
];

// Giữ đúng thứ tự và chính tả danh sách từ vựng cô giáo gửi.
export const BAO_YEN_VOCAB: BaoYenVocabItem[] = [
  { id: "hello", en: "Hello", vi: "Xin chào", emoji: "🙋", group: "greetings" },
  { id: "bye", en: "Bye", vi: "Tạm biệt", emoji: "👋", group: "greetings" },
  { id: "help-us", en: "help us", vi: "Giúp chúng tôi", emoji: "🤝", group: "greetings" },
  { id: "clean-up", en: "clean-up", vi: "Dọn dẹp", emoji: "🧹", group: "greetings" },
  {
    id: "beach",
    en: "beach",
    vi: "Bãi biển",
    emoji: "🏖️",
    group: "nature",
    photoUrl: "/images/vocab/real/beach.webp",
  },
  {
    id: "bear",
    en: "bear",
    vi: "Con gấu",
    emoji: "🐻",
    group: "nature",
    photoUrl: "/images/vocab/real/bear.webp",
    soundType: "lion",
  },
  { id: "seagull", en: "seagull", vi: "Chim hải âu", emoji: "🐦", group: "nature" },
  {
    id: "mountain",
    en: "mountain",
    vi: "Ngọn núi",
    emoji: "⛰️",
    group: "nature",
    photoUrl: "/images/vocab/real/mountain.webp",
  },
  { id: "fishing", en: "fishing", vi: "Câu cá", emoji: "🎣", group: "nature" },
  { id: "honey", en: "honey", vi: "Mật ong", emoji: "🍯", group: "nature" },
  { id: "yawning", en: "yawning", vi: "Đang ngáp", emoji: "🥱", group: "actions" },
  { id: "scratching", en: "scratching", vi: "Đang gãi", emoji: "🤚", group: "actions" },
  { id: "sniffing", en: "sniffing", vi: "Đang ngửi", emoji: "👃", group: "actions" },
  { id: "stretching", en: "stretching", vi: "Đang vươn vai", emoji: "🙆", group: "actions" },
  { id: "itching", en: "itching", vi: "Đang thấy ngứa", emoji: "😖", group: "actions" },
  { id: "stuffing", en: "stuffing", vi: "Đang nhồi", emoji: "🧸", group: "actions" },
  { id: "sticking", en: "sticking", vi: "Đang dán", emoji: "🩹", group: "actions" },
  { id: "picking", en: "picking", vi: "Đang hái / nhặt", emoji: "🍎", group: "actions" },
  { id: "licking", en: "licking", vi: "Đang liếm", emoji: "👅", group: "actions" },
  { id: "hopping", en: "hopping", vi: "Đang nhảy lò cò", emoji: "🐇", group: "actions" },
  { id: "skipping", en: "skipping", vi: "Đang nhảy chân sáo", emoji: "🤸", group: "actions" },
  { id: "humming", en: "humming", vi: "Đang ngân nga", emoji: "🎶", group: "actions" },
  {
    id: "singing",
    en: "singing",
    vi: "Đang hát",
    emoji: "🎤",
    group: "actions",
    photoUrl: "/images/vocab/real/singing.webp",
  },
  { id: "mouse", en: "mouse", vi: "Con chuột", emoji: "🐭", group: "animals" },
  {
    id: "horse",
    en: "horse",
    vi: "Con ngựa",
    emoji: "🐴",
    group: "animals",
    photoUrl: "/images/vocab/real/horse.webp",
    soundSrc: "/sounds/horse.mp3",
    soundType: "horse",
  },
  { id: "alligator", en: "alligator", vi: "Con cá sấu", emoji: "🐊", group: "animals" },
  {
    id: "lion",
    en: "lion",
    vi: "Con sư tử",
    emoji: "🦁",
    group: "animals",
    photoUrl: "/images/vocab/real/lion.webp",
    soundSrc: "/sounds/lion.mp3",
    soundType: "lion",
  },
  { id: "hippo", en: "hippo", vi: "Con hà mã", emoji: "🦛", group: "animals" },
  { id: "seal", en: "seal", vi: "Con hải cẩu", emoji: "🦭", group: "animals" },
  {
    id: "monkey",
    en: "monkey",
    vi: "Con khỉ",
    emoji: "🐒",
    group: "animals",
    photoUrl: "/images/vocab/real/monkey.webp",
    soundSrc: "/sounds/monkey.mp3",
    soundType: "monkey",
  },
  { id: "peacock", en: "peacock", vi: "Con công", emoji: "🦚", group: "animals" },
  { id: "fox", en: "fox", vi: "Con cáo", emoji: "🦊", group: "animals" },
  { id: "kangaroo", en: "kangaroo", vi: "Con chuột túi", emoji: "🦘", group: "animals" },
  {
    id: "giraffe",
    en: "giraffe",
    vi: "Con hươu cao cổ",
    emoji: "🦒",
    group: "animals",
    photoUrl: "/images/vocab/real/giraffe.webp",
  },
  {
    id: "snake",
    en: "snake",
    vi: "Con rắn",
    emoji: "🐍",
    group: "animals",
    photoUrl: "/images/vocab/real/snake.webp",
    soundSrc: "/sounds/snake.mp3",
    soundType: "snake",
  },
];

export const BAO_YEN_TOTAL_WORDS = BAO_YEN_VOCAB.length;

export const BAO_YEN_SENTENCE_PATTERNS: BaoYenSentencePattern[] = [
  {
    id: "help",
    emoji: "🤝",
    accent: "#0284C7",
    soft: "#E0F2FE",
    question: "How can we help?",
    frame: "We can ___ .",
    meaningVi: "Chúng ta có thể giúp gì? — Chúng ta có thể ___ .",
    examples: [
      { a: "We can clean up.", aVi: "Chúng ta có thể dọn dẹp.", emoji: "🧹" },
      { a: "We can help the seagull.", aVi: "Chúng ta có thể giúp chú hải âu.", emoji: "🐦" },
      { a: "We can pick up the trash.", aVi: "Chúng ta có thể nhặt rác.", emoji: "🗑️" },
    ],
  },
  {
    id: "can-do",
    emoji: "🙌",
    accent: "#D97706",
    soft: "#FEF3C7",
    question: "What can you do?",
    frame: "I can ___ .",
    meaningVi: "Bạn có thể làm gì? — Tớ có thể ___ .",
    tip: "Sau “can” mình dùng động từ nguyên mẫu: hop, skip, sing, fish, stretch... (không thêm -ing).",
    examples: [
      { a: "I can hop.", aVi: "Tớ có thể nhảy lò cò.", emoji: "🐇" },
      { a: "I can skip.", aVi: "Tớ có thể nhảy chân sáo.", emoji: "🤸" },
      { a: "I can sing.", aVi: "Tớ có thể hát.", emoji: "🎤" },
      { a: "I can fish.", aVi: "Tớ có thể câu cá.", emoji: "🎣" },
    ],
  },
  {
    id: "what-animal",
    emoji: "🔎",
    accent: "#7C3AED",
    soft: "#EDE9FE",
    question: "What animal is it?",
    frame: "It's a ___ .",
    meaningVi: "Đó là con vật gì? — Đó là một con ___ .",
    tip: "Cô ghi tắt “It a __”, câu đầy đủ là “It's a __” (It is a ...). Với alligator, mình nói “It's an alligator” nhé!",
    examples: [
      { a: "It's a bear.", aVi: "Đó là con gấu.", emoji: "🐻" },
      { a: "It's a seagull.", aVi: "Đó là con chim hải âu.", emoji: "🐦" },
      { a: "It's an alligator.", aVi: "Đó là con cá sấu.", emoji: "🐊" },
      { a: "It's a kangaroo.", aVi: "Đó là con chuột túi.", emoji: "🦘" },
    ],
  },
  {
    id: "friend",
    emoji: "💛",
    accent: "#DB2777",
    soft: "#FCE7F3",
    question: "Do you want to be my friend?",
    frame: "Yes! / No!",
    meaningVi: "Bạn có muốn làm bạn với tớ không? — Có chứ! / Không nhé!",
    examples: [
      { a: "Yes!", aVi: "Có chứ!", emoji: "😊" },
      { a: "No!", aVi: "Không nhé!", emoji: "🙅" },
    ],
  },
];

// Lời chant luyện tập biên soạn theo 13 từ hành động trong danh sách của trường
// (không phải lời gốc của bài chant chính thức).
export const BAO_YEN_CHANT_LINES: BaoYenChantLine[] = [
  { id: "chant-intro", en: "Scratch and sniff, bear!", vi: "Gãi và ngửi nào, chú gấu!", emoji: "🐻👃" },
  { id: "chant-hello", en: "Hello, bear! Hello!", vi: "Xin chào, chú gấu! Xin chào!", emoji: "🙋🐻", wordId: "hello" },
  { id: "chant-yawning", en: "I'm yawning.", vi: "Tớ đang ngáp.", emoji: "🥱", wordId: "yawning" },
  { id: "chant-stretching", en: "I'm stretching.", vi: "Tớ đang vươn vai.", emoji: "🙆", wordId: "stretching" },
  { id: "chant-scratching", en: "I'm scratching.", vi: "Tớ đang gãi.", emoji: "🤚", wordId: "scratching" },
  { id: "chant-sniffing", en: "I'm sniffing. Sniff, sniff, sniff!", vi: "Tớ đang ngửi. Ngửi, ngửi, ngửi!", emoji: "👃", wordId: "sniffing" },
  { id: "chant-itching", en: "I'm itching.", vi: "Tớ đang thấy ngứa.", emoji: "😖", wordId: "itching" },
  { id: "chant-stuffing", en: "I'm stuffing.", vi: "Tớ đang nhồi.", emoji: "🧸", wordId: "stuffing" },
  { id: "chant-sticking", en: "I'm sticking.", vi: "Tớ đang dán.", emoji: "🩹", wordId: "sticking" },
  { id: "chant-picking", en: "I'm picking.", vi: "Tớ đang hái (nhặt).", emoji: "🍎", wordId: "picking" },
  { id: "chant-licking", en: "I'm licking. Yum, yum, yum!", vi: "Tớ đang liếm. Ngon quá!", emoji: "👅", wordId: "licking" },
  { id: "chant-hopping", en: "I'm hopping. Hop, hop, hop!", vi: "Tớ đang nhảy lò cò. Nhảy, nhảy, nhảy!", emoji: "🐇", wordId: "hopping" },
  { id: "chant-skipping", en: "I'm skipping. Skip, skip, skip!", vi: "Tớ đang nhảy chân sáo. Nhảy, nhảy, nhảy!", emoji: "🤸", wordId: "skipping" },
  { id: "chant-humming", en: "I'm humming. Hmm, hmm, hmm!", vi: "Tớ đang ngân nga. Hừm, hừm, hừm!", emoji: "🎶", wordId: "humming" },
  { id: "chant-singing", en: "I'm singing. La, la, la!", vi: "Tớ đang hát. La, la, la!", emoji: "🎤", wordId: "singing" },
  { id: "chant-bye", en: "Bye-bye, bear! Bye!", vi: "Tạm biệt, chú gấu! Tạm biệt!", emoji: "👋🐻", wordId: "bye" },
];

export const BAO_YEN_FRIEND_STORY = {
  id: "friend",
  title: "Do you want to be my friend?",
  youtubeId: "9h_q_uIqqDY",
  duration: "5:05",
  description:
    "Câu chuyện tranh của Eric Carle về chú chuột nhỏ đi tìm một người bạn. Chú lần lượt hỏi các bạn động vật: “Do you want to be my friend?”.",
  tip: "Bố mẹ vừa mở video vừa chỉ vào từng con vật và hỏi bé: “What animal is it?” – Bảo Yến trả lời “It's a ...”. Chạm vào từng con vật bên dưới để nghe câu mẫu nhé!",
  animals: [
    { key: "mouse-first", wordId: "mouse", label: "mouse", article: "a", emoji: "🐭" },
    { key: "horse", wordId: "horse", label: "horse", article: "a", emoji: "🐴" },
    { key: "alligator", wordId: "alligator", label: "alligator", article: "an", emoji: "🐊" },
    { key: "lion", wordId: "lion", label: "lion", article: "a", emoji: "🦁" },
    { key: "hippo", wordId: "hippo", label: "hippo", article: "a", emoji: "🦛" },
    { key: "seal", wordId: "seal", label: "seal", article: "a", emoji: "🦭" },
    { key: "monkey", wordId: "monkey", label: "monkey", article: "a", emoji: "🐒" },
    { key: "peacock", wordId: "peacock", label: "peacock", article: "a", emoji: "🦚" },
    { key: "fox", wordId: "fox", label: "fox", article: "a", emoji: "🦊" },
    { key: "kangaroo", wordId: "kangaroo", label: "kangaroo", article: "a", emoji: "🦘" },
    { key: "giraffe", wordId: "giraffe", label: "giraffe", article: "a", emoji: "🦒" },
  ] satisfies BaoYenFriendAnimal[],
};

// Truyện "Seagull" luyện đọc tương tác: lời truyện do JBAIkid biên soạn theo đúng
// từ vựng và mẫu câu của trường (không phải nguyên văn sách gốc).
export const BAO_YEN_SEAGULL_STORY = {
  id: "seagull",
  title: "Seagull",
  subtitle: "Truyện luyện đọc tương tác • 8 trang",
  note: "Sách gốc “Seagull” (Cambridge Reading Adventures) không có video đọc mẫu công khai, nên cô trò mình luyện đọc bằng truyện ngắn dưới đây với đúng từ vựng cô giao nhé!",
  slides: [
    {
      scene: ["🏖️", "🐦"],
      bg: "linear-gradient(160deg, #E0F2FE 0%, #FEF9C3 100%)",
      en: ["Look! It's a seagull.", "It's on the beach."],
      vi: "Nhìn kìa! Một chú hải âu. Chú đang ở trên bãi biển.",
    },
    {
      scene: ["🐦", "🗑️", "🍂"],
      bg: "linear-gradient(160deg, #E2E8F0 0%, #F1F5F9 100%)",
      en: ["Oh no! The seagull is dirty."],
      vi: "Ôi không! Chú hải âu bị bẩn rồi.",
    },
    {
      scene: ["🤔", "🐦", "❓"],
      bg: "linear-gradient(160deg, #FEF3C7 0%, #E0F2FE 100%)",
      en: ["How can we help?"],
      vi: "Chúng ta có thể giúp gì nào?",
    },
    {
      scene: ["🧹", "🧼", "✨"],
      bg: "linear-gradient(160deg, #D1FAE5 0%, #E0F2FE 100%)",
      en: ["We can clean up!"],
      vi: "Chúng ta có thể dọn dẹp!",
    },
    {
      scene: ["🗑️", "🧺", "✨"],
      bg: "linear-gradient(160deg, #DCFCE7 0%, #FEF9C3 100%)",
      en: ["We pick up the trash.", "We clean the beach."],
      vi: "Chúng ta nhặt rác. Chúng ta dọn sạch bãi biển.",
    },
    {
      scene: ["🐦", "✨", "🏖️"],
      bg: "linear-gradient(160deg, #E0F2FE 0%, #FCE7F3 100%)",
      en: ["Look! The seagull is clean now."],
      vi: "Nhìn kìa! Chú hải âu giờ đã sạch rồi.",
    },
    {
      scene: ["🐦", "💛", "🤝"],
      bg: "linear-gradient(160deg, #FCE7F3 0%, #FEF3C7 100%)",
      en: ["Do you want to be my friend?", "Yes! Let's be friends."],
      vi: "Bạn có muốn làm bạn với tớ không? Có chứ! Chúng mình làm bạn nhé!",
    },
    {
      scene: ["👋", "🐦", "🌊"],
      bg: "linear-gradient(160deg, #E0F2FE 0%, #CCFBF1 100%)",
      en: ["Bye-bye, seagull!", "See you at the beach!"],
      vi: "Tạm biệt hải âu! Hẹn gặp lại ở bãi biển nhé!",
    },
  ] satisfies BaoYenStorySlide[],
};

// 3 trò chơi cô giáo gửi kèm trong thư.
export const BAO_YEN_EXTERNAL_GAMES: BaoYenExternalGame[] = [
  {
    id: "wordwall-seagull",
    title: "Seagull Matching",
    source: "Wordwall",
    emoji: "🐦",
    desc: "Ghép hình và từ vựng chủ đề Seagull trên bãi biển.",
    url: "https://wordwall.net/resource/105637136/seagull-matching",
    accent: "#0284C7",
    soft: "#E0F2FE",
  },
  {
    id: "tinytap-jungle",
    title: "Down in the Jungle",
    source: "TinyTap",
    emoji: "🌴",
    desc: "Vào rừng xanh khám phá các bạn động vật qua trò chơi tương tác.",
    url: "https://www.tinytap.com/activities/g31f4/play/down-in-the-jungle",
    accent: "#16A34A",
    soft: "#DCFCE7",
  },
  {
    id: "wordwall-3",
    title: "Wordwall – Trò chơi luyện tập",
    source: "Wordwall",
    emoji: "🧩",
    desc: "Trò chơi từ vựng thứ 3 cô gửi kèm để bé ôn luyện thêm.",
    url: "https://wordwall.net/resource/107171950?wwmethod=link&wwref=kokcc15sgo5tirmr3agw",
    accent: "#7C3AED",
    soft: "#EDE9FE",
  },
];

export const BAO_YEN_PARENT_TIPS: BaoYenParentTip[] = [
  {
    emoji: "🎵",
    title: "Nghe nhạc & chant",
    desc: "Mở bài chant “Scratch and Sniff Bear”, bé vừa nghe vừa làm động tác theo từng câu.",
  },
  {
    emoji: "📖",
    title: "Xem video câu chuyện",
    desc: "Xem “Do you want to be my friend?” và luyện đọc truyện “Seagull” cùng bé.",
  },
  {
    emoji: "🗣️",
    title: "Gọi tên hình ảnh",
    desc: "Chỉ vào tranh và hỏi “What animal is it?” – bé đáp “It's a ...”. Chạm thẻ từ để nghe phát âm.",
  },
  {
    emoji: "🤸",
    title: "Bắt chước hành động",
    desc: "Vừa nói “I'm hopping!” vừa nhảy lò cò, “I'm yawning!” vừa ngáp thật to cho bé bắt chước.",
  },
];

export const BAO_YEN_TEACHER_LETTER = `Kính gửi Quý Phụ huynh, 🥰
Để hỗ trợ các con củng cố kiến thức và duy trì thói quen tiếp xúc với tiếng Anh trong kỳ nghỉ dài, cô gửi Ba Mẹ nội dung ôn tập chủ đề “Animals – Thế giới động vật”, bao gồm:
🐾 Vocabulary: Hello, Bye, help us, clean-up, beach, bear, seagull, mountain, fishing, honey, yawning, scratching, sniffing, stretching, itching, stuffing, sticking, picking, licking, hopping, skipping, humming, singing, mouse, horse, alligator, lion, hippo, seal, monkey, peacock, fox, kangaroo, giraffe, snake.
💬 Sentence Structures:
•  How can we help? We can _
•  What can you do? I can _
•  What animal is it? It a __
•  Do you want to be my friend? Yes! / No!
🎵 Songs: Scratch and Sniff Bear chant
📚 Stories: Hai câu chuyện "Do you want to be my friend?" và “Seagull”.
🎯Game:
https://wordwall.net/resource/105637136/seagull-matching
https://www.tinytap.com/activities/g31f4/play/down-in-the-jungle
https://wordwall.net/resource/107171950?wwmethod=link&wwref=kokcc15sgo5tirmr3agw
Ba Mẹ có thể đồng hành cùng con thông qua việc nghe nhạc, xem video câu chuyện, gọi tên hình ảnh và bắt chước các hành động bằng tiếng Anh. Mỗi ngày, chỉ cần dành một chút thời gian ôn tập nhẹ nhàng thông qua các hoạt động vui chơi để giúp con ghi nhớ kiến thức một cách tự nhiên và duy trì niềm yêu thích với tiếng Anh.
Kính chúc các con và gia đình có một kỳ nghỉ thật vui vẻ, ấm áp và nhiều khoảnh khắc đáng nhớ! ❤️`;
