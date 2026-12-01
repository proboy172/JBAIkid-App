// Nguồn học tập uy tín cho Khu Vui Chơi trẻ 3-5 tuổi.
// Nội dung trò chơi bám theo chương trình mầm non chính thức Việt Nam + nguyên tắc
// thiết kế trò chơi màn hình cho trẻ tuổi mẫu giáo được các tổ chức giáo dục tiên phong công bố.
// Không sao chép tài liệu thương mại; chỉ học hỏi & vận dụng nguyên tắc.

export interface LearningSource {
  id: string;
  title: string;      // Tên nguồn
  org: string;        // Cơ quan / tổ chức
  kind: "curriculum" | "research" | "guideline" | "repo";
  note: string;       // Áp dụng gì vào trò chơi
  url?: string;
}

export const JUNIOR_LEARNING_SOURCES: LearningSource[] = [
  {
    id: "moet-preschool-2019",
    title: "Chương trình Giáo dục mầm non 2019 (Thông tư 01/VBHN-BGDĐT, hợp nhất 2021)",
    org: "Bộ Giáo dục và Đào tạo (Việt Nam)",
    kind: "curriculum",
    note:
      "Mục tiêu trẻ 3-5 tuổi: phát triển toàn diện thể chất, nhận thức, ngôn ngữ, tình cảm, kỹ năng xã hội, thẩm mỹ; phương châm 'chơi mà học, học bằng chơi'. Nhận thức: quan sát, so sánh, phân loại, ghi nhớ có chủ đích; khái niệm sơ đẳng về toán: tập hợp, số lượng, số thứ tự & đếm (3-4 tuổi trong phạm vi 5, 4-5 tuổi phạm vi 10), xếp tương ứng, sắp xếp theo quy tắc, hình dạng, định hướng không gian; khoa học: so sánh giống nhau/khác nhau, phân loại theo 1-2 dấu hiệu; ngôn ngữ: hiểu & làm theo yêu cầu đơn giản; vận động tay nhỏ; thẩm mỹ.",
    url: "https://thuvienphapluat.vn/van-ban/Giao-duc/Van-ban-hop-nhat-01-VBHN-BGDDT-2021-Thong-tu-Chuong-trinh-Giao-duc-mam-non-472930.aspx",
  },
  {
    id: "naeyc-preschool",
    title: "What Children Learn in Preschool & Math Games for Young Children",
    org: "NAEYC (National Association for the Education of Young Children)",
    kind: "guideline",
    note:
      "Trò chơi toán phát triển tư duy số cho trẻ 3-5; hoạt động ghép cặp (matching) & phân loại (sorting); 'subitizing' nhận biết số lượng nhỏ không cần đếm; dot-card/finger games; hỏi 'cái gì giống? khác? thêm 1? bớt 1?'; trò chơi ngắn, có mục tiêu rõ, khuyến khích nói ra lý do.",
    url: "https://www.naeyc.org/resources/pubs/tyc/oct2017/play-games-learn-math-explore-numbers",
  },
  {
    id: "hirsh-pasek-four-pillars",
    title: "Putting Education in 'Educational' Apps: A Structured Screener (Four Pillars of Learning)",
    org: "Hirsh-Pasek, Zosh, Golinkoff, Gray, Robb, Kaufman (Psychological Science in the Public Interest, 2015)",
    kind: "research",
    note:
      "Ứng dụng giáo dục tốt cần 4 trụ: (1) active, (2) engaged (không phiền nhiễu), (3) meaningful (gắn đời sống, vật thật), (4) socially interactive (cùng người chơi); rõ mục tiêu học; tránh 'bells & whistles' không liên quan làm mất tập trung.",
    url: "https://www.psychologicalscience.org/publications/educational-apps.html",
  },
  {
    id: "aap-media-2016",
    title: "Media and Young Minds",
    org: "AAP Council on Communications and Media (American Academy of Pediatrics, Pediatrics 2016)",
    kind: "guideline",
    note:
      "Trẻ 2-5 tuổi: giới hạn màn hình ≤1h/ngày, chọn nội dung chất lượng, cùng con xem & chơi (co-viewing/co-playing), tránh ứng dụng nhanh nhộn, phiền nhiễu, không dùng màn hình để dỗ dành; nên nghỉ ngơi.",
  },
  {
    id: "lillard-peterson-pacing",
    title: "The Immediate Impact of Different Types of Television on Young Children's Executive Function",
    org: "Lillard & Peterson, Pediatrics 2011",
    kind: "research",
    note: "Nhịp nhanh + giả tưởng làm giảm chức năng điều hành ở trẻ 4 tuổi; trò chơi nên chậm, rõ, không rối để bảo vệ sự tập trung.",
  },
  {
    id: "fisher-clutter",
    title: "Visual Environment, Attention Allocation, and Learning in Young Children",
    org: "Fisher, Godwin & Seltman, Psychological Science 2014",
    kind: "research",
    note: "Môi trường trang trí nhiều làm trẻ học kém & sao nhãng; giữ nền gọn, ít chuyển động, chỉ nhấn mạnh đáp án.",
  },
  {
    id: "radesky-dark-patterns",
    title: "Prevalence and Characteristics of Manipulative Design in Mobile Applications Used by Children",
    org: "Radesky et al., JAMA Network Open 2022",
    kind: "research",
    note:
      "Tránh 'dark pattern': hẹn giờ, streak, thưởng ngẫu nhiên, bắt xem/không cho thoát, nhân vật buồn/quyến rũ mua hàng; thưởng cố định, cho thoát một chạm, không tự chuyển cấp, không quảng cáo.",
    url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC9206186/",
  },
  {
    id: "wcag-flash",
    title: "Understanding SC 2.3.1 Three Flashes or Below Threshold",
    org: "W3C Web Content Accessibility Guidelines (WCAG)",
    kind: "guideline",
    note: "Không nhấp nháy quá 3 lần/giây; tránh thay đổi sáng tối nhanh; an toàn về phát sáng.",
    url: "https://www.w3.org/WAI/WCAG22/Understanding/three-flashes-or-below-threshold.html",
  },
  {
    id: "nng-children-touch",
    title: "Children's Physical Development & UX",
    org: "Nielsen Norman Group",
    kind: "guideline",
    note: "Vùng chạm cho trẻ nhỏ lớn hơn người lớn (≥ ~2cm / ~128pt); ưu tiên tap; chừa lề.",
    url: "https://www.nngroup.com/articles/children-ux-physical-development/",
  },
  {
    id: "pasujki-calm",
    title: "Pasujki – calm matching game for children 2-5 + CALM_DESIGN_RESEARCH",
    org: "tobob/pasujki (GitHub, MIT)",
    kind: "repo",
    note:
      "Repo mở (MIT). Học thiết kế: không cần đọc; tap để trả lời; không hẹn giờ/streak/buzzer sai; sai thì trôi về/đến 2 lần sai thì gợi ý chỗ đúng; thưởng 1 lần/level; cho thoát 1 chạm; nhịp chậm ≤1.5s; mục tiêu 'same/colour/shape/shadow/pattern'; cùng phụ huynh chơi. Đã vận dụng nguyên tắc, không sao chép mã/nghệ thuật.",
    url: "https://github.com/tobob/pasujki",
  },
];

// Repo mã nguồn mở mở đã rà soát (để "dùng cho tiện"/học hỏi). Không vendor code để giữ app nhẹ & tránh xung đột license.
export interface ReviewedRepo {
  name: string;
  url: string;
  license?: string;
  what: string;
  applied: string;
}

export const REVIEWED_OPEN_SOURCE_REPOS: ReviewedRepo[] = [
  {
    name: "tobob/pasujki",
    url: "https://github.com/tobob/pasujki",
    license: "MIT",
    what: "Trò chơi ghép món trẻ 2-5 offline, không quảng cáo, không thu dữ liệu; nghiên cứu thiết kế 'calm'.",
    applied: "Nguyên tắc chơi không hẹn giờ, không sai buzzer, gợi ý sau 2 lần sai, thưởng cố định, vùng chạm lớn, không dark pattern.",
  },
  {
    name: "fcsonline/playland",
    url: "https://github.com/fcsonline/playland",
    what: "45 mini game 3-8 không game-over, không hẹn giờ, không phạt; emoji/CSS/SVG; âm thanh tổng hợp.",
    applied: "Không 'thua', phản hồi vui, mobile-first, vùng chạm lớn.",
  },
  {
    name: "anoff/tensaiasobi",
    url: "https://github.com/anoff/tensaiasobi",
    license: "AGPL-3.0",
    what: "Mini game mầm non/tiểu học: Number Train, Match, Shadow, Pearl Finder, Tower Sort...",
    applied: "Gợi ý trò (đếm khách/tàu, ghép, bóng/phôi, phân loại, xếp tháp); không sao chép vì AGPL.",
  },
  {
    name: "onamkrverma/okv-shape-shifters",
    url: "https://github.com/onamkrverma/okv-shape-shifters",
    what: "Kéo thả hình khối khớp hình.",
    applied: "Ý tưởng 'nhận biết hình khối'; chọn tap thay vì kéo cho trẻ 3-5.",
  },
  {
    name: "salmanrrana/wonderflip",
    url: "https://github.com/salmanrrana/wonderflip",
    what: "Game lật thẻ nhớ 3-5, offline, vanilla.",
    applied: "Trò ghép cặp tranh; app đã có 'Lật Thẻ Nhớ' riêng.",
  },
  {
    name: "yvillarreal/matching-game",
    url: "https://github.com/yvillarreal/matching-game",
    what: "Game ghép hình React PWA.",
    applied: "Khuôn 'tìm món giống nhau'.",
  },
];
