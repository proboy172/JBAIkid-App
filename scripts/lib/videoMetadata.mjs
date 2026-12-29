/**
 * Sinh mô tả, mẹo phụ huynh và từ vựng khớp nội dung cho video học tập.
 * Dùng chung cho script auto-update và script backfill dữ liệu hiện có.
 */

export const NEW_VIDEO_DAYS = 30;

/** Các cụm từ theo chủ đề → từ vựng tiếng Anh thật của video */
const KEYWORD_VOCAB = [
  // Số đếm / Toán
  { re: /numberblocks|count|counting|numbers?|123|one two three|learn to count|digits?|math|addition|subtract|plus|sum|ten|twelve| christmas.*(twelve|days)/i,
    words: [["One", "Một", "1️⃣"], ["Two", "Hai", "2️⃣"], ["Three", "Ba", "3️⃣"], ["Count", "Đếm", "🔢"], ["Number", "Con số", "🔢"]] },
  // Chữ cái / Đọc / Phonics
  { re: /alphablocks|abc|alphabet|letter|phonics|spell|reading|read|word|rhyme|syllable|sound|blend/i,
    words: [["Letter", "Chữ cái", "🔤"], ["Word", "Từ", "📝"], ["Read", "Đọc", "📖"], ["Spell", "Đánh vần", "🔤"], ["Sound", "Âm thanh", "🔊"]] },
  // Động vật
  { re: /animal|safari|zoo|dino|dinosaur|lion|tiger|elephant|monkey|bird|duck|cat|dog|fish|shark|farm|pet|bug|insect|bee|panda|bear|fox|horse|cow|pig|sheep|rabbit|frog|snake|whale|ocean|under the sea|jungle/i,
    words: [["Animal", "Động vật", "🐾"], ["Lion", "Sư tử", "🦁"], ["Monkey", "Khỉ", "🐵"], ["Bird", "Chim", "🐦"], ["Fish", "Cá", "🐟"]] },
  // Màu sắc
  { re: /color|colour|rainbow|red|blue|yellow|green|purple|orange|pink|paint/i,
    words: [["Red", "Đỏ", "🔴"], ["Blue", "Xanh dương", "🔵"], ["Yellow", "Vàng", "🟡"], ["Green", "Xanh lá", "🟢"], ["Rainbow", "Cầu vồng", "🌈"]] },
  // Hình khối
  { re: /shape|circle|square|triangle|rectangle|star|heart|geometry/i,
    words: [["Circle", "Hình tròn", "⭕"], ["Square", "Hình vuông", "🟦"], ["Triangle", "Hình tam giác", "🔺"], ["Star", "Ngôi sao", "⭐"], ["Shape", "Hình dạng", "🔷"]] },
  // Phương tiện
  { re: /vehicle|car|bus|train|truck|plane|airplane|rocket|ship|boat|bike|bicycle|wheel|transport|dig|construction/i,
    words: [["Car", "Ô tô", "🚗"], ["Bus", "Xe buýt", "🚌"], ["Train", "Tàu hỏa", "🚆"], ["Plane", "Máy bay", "✈️"], ["Boat", "Thuyền", "⛵"]] },
  // Yoga / vận động
  { re: /yoga|stretch|move|movement|dance|jump|run|exercise|workout|fitness|gym|action|energy/i,
    words: [["Stretch", "Vươn vai", "🧘"], ["Breathe", "Thở", "💨"], ["Jump", "Nhảy", "🦘"], ["Dance", "Nhảy múa", "💃"], ["Move", "Vận động", "🏃"]] },
  // Bài hát / nhạc
  { re: /song|sing|music|karaoke|melody|lullaby|nursery rhyme|christmas|holiday|festival/i,
    words: [["Sing", "Hát", "🎤"], ["Song", "Bài hát", "🎵"], ["Music", "Âm nhạc", "🎶"], ["Dance", "Nhảy múa", "💃"], ["Clap", "Vỗ tay", "👏"]] },
  // Khoa học / thiên nhiên / vũ trụ
  { re: /science|space|planet|sun|moon|star|rocket|nature|weather|rain|snow|water|plant|grow|seed|flower|tree|leaf|insect|experiment|why|how/i,
    words: [["Sun", "Mặt trời", "☀️"], ["Moon", "Mặt trăng", "🌙"], ["Water", "Nước", "💧"], ["Plant", "Cây", "🌱"], ["Sky", "Bầu trời", "🌌"]] },
  // Thói quen / kỹ năng sống
  { re: /habit|brush|teeth|wash|hand|sleep|bedtime|eat|food|fruit|vegetable|share|kind|clean|tidy|potty|dress|routine|manners|safety/i,
    words: [["Wash", "Rửa", "🧼"], ["Brush", "Chải", "🪥"], ["Eat", "Ăn", "🍽️"], ["Sleep", "Ngủ", "😴"], ["Share", "Chia sẻ", "🤝"]] },
  // Kể chuyện / cảm xúc
  { re: /story|tale|read aloud|happy|sad|emotion|feel|friend|family|mom|dad|love|adventure|magic|princess|hero/i,
    words: [["Friend", "Bạn", "👫"], ["Happy", "Vui vẻ", "😊"], ["Story", "Câu chuyện", "📖"], ["Love", "Yêu thương", "❤️"], ["Family", "Gia đình", "👨‍👩‍👧"]] },
  // Thế giới / du lịch
  { re: /world|country|city|map|travel|place|people|culture|community|helper|profession|job|school|teacher/i,
    words: [["World", "Thế giới", "🌍"], ["City", "Thành phố", "🏙️"], ["School", "Trường học", "🏫"], ["Friend", "Bạn", "👫"], ["Help", "Giúp đỡ", "🤝"]] },
];

/** Từ vựng mặc định theo category nếu tiêu đề không khớp từ khóa cụ thể */
const CATEGORY_VOCAB = {
  math: [["Count", "Đếm", "🔢"], ["Number", "Con số", "🔢"], ["More", "Thêm", "➕"], ["Less", "Ít hơn", "➖"], ["Equal", "Bằng nhau", "⚖️"]],
  phonics: [["Letter", "Chữ cái", "🔤"], ["Sound", "Âm thanh", "🔊"], ["Word", "Từ", "📝"], ["Read", "Đọc", "📖"], ["Spell", "Đánh vần", "🔤"]],
  science: [["Observe", "Quan sát", "🔍"], ["Nature", "Thiên nhiên", "🌿"], ["Water", "Nước", "💧"], ["Light", "Ánh sáng", "☀️"], ["Discover", "Khám phá", "🔬"]],
  speech: [["Listen", "Lắng nghe", "👂"], ["Speak", "Nói", "🗣️"], ["Word", "Từ", "📝"], ["Repeat", "Lặp lại", "🔁"], ["Smile", "Cười", "😊"]],
  vehicles: [["Car", "Ô tô", "🚗"], ["Bus", "Xe buýt", "🚌"], ["Train", "Tàu hỏa", "🚆"], ["Plane", "Máy bay", "✈️"], ["Wheel", "Bánh xe", "🛞"]],
  art: [["Color", "Màu sắc", "🎨"], ["Draw", "Vẽ", "✏️"], ["Paint", "Tô màu", "🖌️"], ["Create", "Sáng tạo", "✨"], ["Shape", "Hình dạng", "🔷"]],
  yoga: [["Breathe", "Thở", "💨"], ["Stretch", "Vươn vai", "🧘"], ["Balance", "Thăng bằng", "⚖️"], ["Calm", "Bình tĩnh", "😌"], ["Move", "Vận động", "🏃"]],
  story: [["Story", "Câu chuyện", "📖"], ["Listen", "Lắng nghe", "👂"], ["Friend", "Bạn", "👫"], ["Imagine", "Tưởng tượng", "💭"], ["Happy", "Vui vẻ", "😊"]],
  lifeskills: [["Wash", "Rửa", "🧼"], ["Share", "Chia sẻ", "🤝"], ["Clean", "Dọn dẹp", "🧹"], ["Kind", "Tử tế", "💖"], ["Sleep", "Ngủ", "😴"]],
  world: [["World", "Thế giới", "🌍"], ["Place", "Nơi chốn", "📍"], ["People", "Con người", "👥"], ["Explore", "Khám phá", "🧭"], ["Learn", "Học tập", "📚"]],
  safari: [["Animal", "Động vật", "🐾"], ["Wild", "Hoang dã", "🌿"], ["Lion", "Sư tử", "🦁"], ["Elephant", "Voi", "🐘"], ["Habitat", "Môi trường sống", "🌳"]],
  habits: [["Brush", "Chải", "🪥"], ["Wash", "Rửa", "🧼"], ["Eat", "Ăn", "🍎"], ["Sleep", "Ngủ", "😴"], ["Healthy", "Khỏe mạnh", "💪"]],
  movement: [["Move", "Vận động", "🏃"], ["Jump", "Nhảy", "🦘"], ["Dance", "Nhảy múa", "💃"], ["Clap", "Vỗ tay", "👏"], ["Play", "Chơi", "🧸"]],
};

const CATEGORY_DESCRIPTIONS = {
  math: "Bé cùng khám phá con số và cách đếm qua hình ảnh sinh động, giúp làm quen toán học nhẹ nhàng.",
  phonics: "Bé nghe và phân biệt Âm chữ cái, tập đánh vần và ghép âm để bắt đầu học đọc.",
  science: "Bé quan sát hiện tượng thiên nhiên và thế giới xung quanh, khơi gợi sự tò mò khám phá.",
  speech: "Bé lắng nghe phát âm rõ ràng và lặp lại từ mới để tự tin nói tiếng Anh.",
  vehicles: "Bé nhận biết các loại phương tiện quen thuộc và âm thanh của chúng trong đời sống.",
  art: "Bé tìm hiểu màu sắc, hình dạng và thỏa sức sáng tạo cùng những nét vẽ ngộ nghĩnh.",
  yoga: "Bé vươn vai, thở chậm và vận động nhẹ nhàng để cơ thể khỏe mạnh, tinh thần thư giãn.",
  story: "Bé lắng nghe câu chuyện vui, học từ mới và cảm nhận cảm xúc qua các nhân vật đáng yêu.",
  lifeskills: "Bé học các thói quen tự chăm sóc bản thân và kỹ năng sống thiết thực mỗi ngày.",
  world: "Bé mở rộng hiểu biết về thế giới, con người và nơi chốn xung quanh mình.",
  safari: "Bé gặp gỡ các loài động vật hoang dã và tìm hiểu môi trường sống của chúng.",
  habits: "Bé hình thành thói quen tốt như rửa tay, đánh răng, ăn uống khoa học và ngủ đúng giờ.",
  movement: "Bé nhảy múa, vận động theo nhịp để giải phóng năng lượng và phát triển thể chất.",
};

const CATEGORY_TIPS = {
  math: [
    "Cùng bé đếm từng đồ vật bằng ngón tay theo nhịp video để bé cảm nhận số lượng.",
    "Sau khi xem, hỏi bé 'Có nhiều hơn hay ít hơn?' với 2 nhóm đồ chơi để luyện tư duy so sánh.",
    "Đặt vài viên bi ra bàn và cùng bé cộng, trừ đơn giản theo nội dung vừa xem.",
  ],
  phonics: [
    "Cho bé lặp lại âm chữ cái chậm rõ, rồi tìm một đồ vật trong nhà bắt đầu bằng âm đó.",
    "Vỗ tay theo từng âm tiết trong từ để bé làm quen với cách ghép âm.",
    "Khen bé khi bé cố gắng phát âm, không sửa lỗi quá gắt để bé giữ hứng thú.",
  ],
  science: [
    "Sau video, cùng bé làm thí nghiệm nhỏ an toàn tại nhà để củng cố điều vừa học.",
    "Hỏi bé 'Con thấy gì? Con nghĩ sao?' để khuyến khích bé quan sát và đặt câu hỏi.",
    "Ghi lại điều bé phát hiện được bằng một bức vẽ đơn giản.",
  ],
  speech: [
    "Tắt video giữa chừng và cùng bé lặp lại từ vừa nghe, bé sẽ nhớ lâu hơn.",
    "Dùng câu ngắn, rõ ràng khi nói lại với bé và chờ bé trả lời dù chỉ bằng một từ.",
    "Khen nỗ lực nói của bé bằng cái ôm hoặc tràng pháo tay.",
  ],
  vehicles: [
    "Chỉ vào các phương tiện ngoài đường và gọi tên tiếng Anh cùng bé.",
    "Bắt chước tiếng còi xe, tiếng máy bay theo video để bé học qua vui chơi.",
    "Hỏi bé thích phương tiện nào nhất và lý do vì sao.",
  ],
  art: [
    "Chuẩn bị giấy, màu để bé tự tô thêm màu sau khi xem video.",
    "Hỏi bé tìm các đồ vật cùng màu trong phòng để gắn từ vựng với thực tế.",
    "Khen sáng tạo của bé thay vì chỉ nhìn vào nét vẽ gọn gàng.",
  ],
  yoga: [
    "Cùng bé vươn vai, thở sâu theo video để cả hai cùng thư giãn.",
    "Không ép bé tạo dáng khó; chỉ cần bé vận động nhẹ nhàng, vui vẻ là được.",
    "Chọn lúc bé tỉnh táo, có mặt phẳng an toàn và đủ chỗ để vận động.",
  ],
  story: [
    "Đọc lại câu chuyện bằng giọng nhẹ nhàng và hỏi bé về nhân vật bé thích nhất.",
    "Để bé kể lại câu chuyện theo cách của bé, dù chỉ vài câu ngắn.",
    "Dùng tranh minh họa để bé đoán xem điều gì sẽ xảy ra tiếp theo.",
  ],
  lifeskills: [
    "Biến thói quen trong video thành trò chơi nhỏ lúc rửa tay hay dọn đồ chơi.",
    "Làm mẫu trước rồi mời bé làm cùng, kiên nhẫn lặp lại mỗi ngày.",
    "Khen bé ngay khi bé tự làm được dù còn vụng về.",
  ],
  world: [
    "Mở bản đồ hoặc ảnh để chỉ vị trí vừa nhắc đến trong video cho bé xem.",
    "So sánh nơi đó với nơi bé ở để bé dễ hình dung.",
    "Kể thêm một điều thú vị về vùng đất, nghề nghiệp hoặc con người trong video.",
  ],
  safari: [
    "Bắt chước tiếng kêu và dáng đi của con vật vừa xem cùng bé.",
    "Hỏi bé con vật sống ở đâu, ăn gì để gắn từ vựng với kiến thức.",
    "Xem thêm ảnh thật của con vật để bé phân biệt hoạt hình và thực tế.",
  ],
  habits: [
    "Gắn thói quen với thời điểm cố định trong ngày như sau khi ăn hay trước khi ngủ.",
    "Dùng bài hát ngắn làm tín hiệu nhắc bé đến giờ đánh răng, rửa tay.",
    "Khen bé cụ thể: 'Con đã tự rửa tay sạch rồi!' thay vì khen chung chung.",
  ],
  movement: [
    "Dọn một khoảng trống an toàn để bé nhảy, xoay theo nhịp cùng video.",
    "Con trai hay con gái đều được vận động tự do, không cần đúng động tác.",
    "Xen kẽ vận động mạnh với uống nước, nghỉ ngơi vài phút.",
  ],
};

const FALLBACK_TIPS = [
  "Ngồi cùng bé, tạm dừng video để trò chuyện ngắn về điều bé vừa thấy.",
  "Hỏi bé một câu đơn giản về nội dung để bé luyện nghe và nói.",
  "Khuyến khích bé lặp lại từ mới trong lúc chơi đồ chơi sau khi xem.",
];

/** Hash chuỗi thành số nguyên không âm (ổn định giữa các lần chạy) */
function hashString(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function toVocabObjects(words) {
  return words.map(([en, vi, emoji]) => ({ en, vi, emoji }));
}

/** Chọn 5 từ vựng khớp tiêu đề nhất, rồi bổ sung theo category */
export function generateKeyVocab(title, category) {
  const text = (title || "");
  const matched = [];
  for (const rule of KEYWORD_VOCAB) {
    if (rule.re.test(text)) {
      for (const w of rule.words) {
        if (!matched.some((m) => m[0].toLowerCase() === w[0].toLowerCase())) {
          matched.push(w);
        }
      }
    }
  }
  const fallback = CATEGORY_VOCAB[category] || CATEGORY_VOCAB.science;
  for (const w of fallback) {
    if (matched.length >= 5) break;
    if (!matched.some((m) => m[0].toLowerCase() === w[0].toLowerCase())) {
      matched.push(w);
    }
  }
  return toVocabObjects(matched.slice(0, 5));
}

export function generateDescription(title, channel, category) {
  const intro = CATEGORY_DESCRIPTIONS[category] || "Bé cùng xem và khám phá nội dung bổ ích, phù hợp lứa tuổi mầm non.";
  return `${intro} (Kênh: ${channel})`;
}

export function generateParentTip(title, channel, category) {
  const tips = CATEGORY_TIPS[category] || FALLBACK_TIPS;
  const idx = hashString(`${channel}|${title}`) % tips.length;
  return tips[idx];
}

export function isRecentlyAdded(addedDate, now = new Date()) {
  if (!addedDate) return false;
  const added = new Date(addedDate);
  if (Number.isNaN(added.getTime())) return false;
  const diffDays = (now.getTime() - added.getTime()) / (1000 * 60 * 60 * 24);
  return diffDays >= 0 && diffDays <= NEW_VIDEO_DAYS;
}
