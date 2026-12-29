<div align="center">
  <img src="https://raw.githubusercontent.com/proboy172/JBAIkid-App/main/public/app_icon.png" width="120" alt="JBAIkid Logo" />
  <h1>🌟 JBAIkid - Học Hay, Vui Sáng Tạo 🌟</h1>
  <p><strong>Nền tảng Học tập & Giải trí Tiếng Anh An Toàn Tuyệt Đối cho Trẻ Em (Web App / PWA)</strong></p>

  [![Next.js](https://img.shields.io/badge/Next.js-16-black?logo=next.js)](https://nextjs.org/)
  [![React](https://img.shields.io/badge/React-19-blue?logo=react)](https://react.dev/)
  [![TailwindCSS](https://img.shields.io/badge/TailwindCSS-v4-38bdf8?logo=tailwindcss)](https://tailwindcss.com/)
  [![Kid-Safe](https://img.shields.io/badge/Safety-Kid--Safe%20%7C%20No%20Ads-green)](#)
  [![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
</div>

---

## 📌 Giới Thiệu (About JBAIkid)

**JBAIkid** là nền tảng Web App giáo dục – giải trí tương tác được thiết kế riêng cho trẻ mầm non và tiểu học. Ứng dụng chạy trực tiếp trên trình duyệt Web (hỗ trợ cài đặt PWA trên máy tính bảng, iPad, máy tính và điện thoại), mang đến môi trường học tập **an toàn, không quảng cáo (Ad-Free)**.

> **Quyền riêng tư**: Dữ liệu tiến độ học tập được lưu trên thiết bị của bé (localStorage / Capacitor Preferences); bản sao lưu phụ huynh **không bao gồm khóa API**. Ứng dụng có thể tải Google Analytics (đếm lượt xem trang, không thu dữ liệu cá nhân của trẻ) **chỉ khi** biến môi trường `NEXT_PUBLIC_GA_ID` được phụ huynh/quản trị viên cấu hình. Khi phụ huynh nhập khóa API cho Cô giáo AI, nội dung hội thoại và giọng nói có thể được gửi tới Gemini / OpenAI / ElevenLabs để xử lý.

---

## 🚀 Tính Năng Nổi Bật (Key Features)

### 📚 Kho Video Giáo Dục Chọn Lọc (665 Video)
- Tuyển tập 665 video màn hình ngang dài (tối thiểu 2 phút, không dùng video Shorts) từ các kênh giáo dục trẻ em hàng đầu (Danny Go!, Ms Rachel, Numberblocks, Alphablocks, Super Simple, SciShow Kids, PBS KIDS...).
- Phân loại rõ ràng: **Tiếng Anh, Toán tư duy, Khoa học & Tự nhiên, Bài hát thiếu nhi, Kỹ năng sống**.
- Toàn bộ video được kiểm tra kỹ thuật (thời lượng, khả năng nhúng, video lỗi) trước khi đưa vào kho; phát qua `youtube-nocookie.com`, chỉ thưởng sao khi bé thực sự xem.

### 🎵 Trình Phát Video Bài Hát & Học Từ Vựng
- 84 bài hát song ngữ Anh - Việt quen thuộc cho bé.
- Khung hiển thị **Từ vựng trọng tâm** kèm phát âm chuẩn bản ngữ qua Web Speech Audio.
- Bảng phụ đề và lời dịch song ngữ trực quan cho phụ huynh cùng học với bé, giữ khung hình video sạch sẽ và rõ nét.

### 🗣️ Học Tương Tác & Luyện Phát Âm
- **Cô giáo AI (AI Teacher)**: Trò chuyện và giải đáp thắc mắc của bé bằng giọng đọc thân thiện.
- **Cuộc gọi Chú Cảnh Sát (Police Call)**: Tình huống rèn luyện kỹ năng an toàn và thói quen tốt.
- **Thẻ Flashcards**: Học từ vựng theo chủ đề với hình ảnh minh họa sinh động và chấm điểm phát âm.

### 🎮 Trạm Game Tư Duy (Minigames)
- **Lật Thẻ Nhớ (Memory Game)**: Rèn luyện trí nhớ thị giác.
- **Nghe & Chọn (Quiz Game)**: Luyện nghe nhận biết từ vựng.
- **Nối Hình (Match Game)**: Rèn phản xạ ghép cặp từ và hình ảnh.

### 🎠 Khu Vui Chơi cho bé 3-5 tuổi (`/games`, trang riêng trong nav)
Khu vực trò chơi nhẹ nhàng, **không cần đọc, không hẹn giờ, không phạt sai**, giọng đọc tiếng Việt, vùng chạm lớn, thưởng cố định, không quảng cáo/thu dữ liệu; thiết kế tham khảo nguyên tắc "calm" & chương trình mầm non.
- **Tìm Món Giống Nhau**: chạm món giống hệt hình mẫu (nhận biết sự giống nhau/so sánh).
- **Tìm Món Khác Biệt**: 3 món giống nhau + 1 món khác.
- **Phân Loại Đồ Vật**: phân loại Động vật/Trái cây (1 dấu hiệu).
- **Đếm Số 1-10**: đếm món → chạm đúng số (xếp tương ứng, hiểu nghĩa số; 3-4 tuổi trong 5, 4-5 tuổi trong 10).
- **Sắp Xếp Thứ Tự**: sắp xếp số từ nhỏ đến lớn 1,2,3 (sắp xếp theo quy tắc/số thứ tự).
- **Nhận Biết Màu Sắc**: tìm món đúng màu (màu sắc cơ bản).
- **Nhận Biết Tình Cảm**: nghe tình huống → chạm khuôn mặt đúng cảm xúc (tình cảm & kỹ năng xã hội).
- **Nhận Biết Hình Khối**: hình tròn/vuông/tam giác... 
- Trang riêng trong nav **🎠 Vui Chơi** (`/games`), tách khỏi **Góc Trò Chơi** `/play`.
- **Gợi ý thêm trò chơi** + **Nguồn học tập uy tín** + **repo mở đã rà soát**.
- Sai không bị phạt; sau 2 lần sai gợi ý chỗ đúng; không tự chuyển cấp; cho thoát 1 chạm; không streak/timer/thưởng ngẫu nhiên.
- **Nguồn**: Chương trình Giáo dục mầm non 2019 (Thông tư 01/VBHN-BGDĐT, Bộ GD&ĐT VN); NAEYC; AAP 2016; Hirsh-Pasek 2015; Lillard & Peterson 2011; Fisher 2014; Radesky 2022; WCAG 2.3.1; NN/g; repo mở MIT `tobob/pasujki`...

### 🎁 Cửa Hàng Nhãn Dán (Sticker Store)
- Bé tích lũy "Sao Thưởng" qua mỗi bài học, video và trò chơi để đổi các nhãn dán sticker ngộ nghĩnh.
- Lưu trữ dữ liệu học tập an toàn trên trình duyệt qua Local Storage / Preferences.

### 🧠 Buổi Học 10 Phút Có Thiết Kế Sư Phạm
- Mỗi buổi 8–10 phút, tối đa **3 từ mới + 3 từ ôn**, phù hợp khả năng chú ý của trẻ 3–5 tuổi.
- Trình tự cố định, dễ đoán: **nhìn & nghe → nói theo → chọn hình → ôn tập → kết thúc nhẹ nhàng**.
- Học qua nhiều giác quan (hình ảnh, phát âm, câu ví dụ, thao tác chọn), không đọc chữ dài.
- Ôn tập ngắt quãng theo SRS; sai không bị phạt, sau 2 lần sẽ gợi ý đáp án đúng.
- Không có đồng hồ đếm ngược, không tự động lặp vô hạn; trẻ được nghỉ hoặc thoát bất cứ lúc nào.

### 🏠 Trải Nghiệm Đơn Giản Cho Bé 3–5 Tuổi
- Trang chủ chỉ có **4 lựa chọn lớn**: Học / Hát / Xem / Chơi; các mục Ôn tập, Sáng tạo, Truyện thiếu nhi và Khu phụ huynh nằm ở hàng phụ.
- **2 loại sao**: `Tổng sao đã kiếm` (không bao giờ giảm, dùng để mở khóa cấp độ & thành tích) và `Sao có thể tiêu` (dùng đổi nhãn dán). Tiêu sao không làm khóa lại bài đã mở.
- Ôn tập ngắt quãng (SRS) phân biệt từ cùng tên ở các chủ đề khác nhau (ví dụ "Orange" màu cam vs trái cam), có nút "Kiểm tra lại" ôn lại ngay không bị lặp thưởng.
- Khu Phụ huynh (`/parent`): xem thời gian học, giới hạn màn hình, sao lưu/khôi phục (không xuất khóa API), liên kết tới Cô giáo AI & Cuộc gọi Chú Cảnh Sát, xác nhận phụ huynh bằng phép tính (không có đường tắt giữ nút).

---

## 🛠️ Ngăn Xếp Công Nghệ (Tech Stack)

- **Core Framework:** Next.js 16 (App Router, Static Export `output: "export"`).
- **UI & Animation:** React 19, TailwindCSS, Framer Motion, Lucide Icons.
- **Audio & Speech:** Web Speech API, Web Audio Context Singleton.
- **Deployment Target:** Vercel (web chính `kid.jbai.vn`); PWA.
- **Data Pipeline:** Node.js / Python kiểm định chất lượng nội dung và định dạng JSON tĩnh tối ưu bộ nhớ.

---

## 💻 Hướng Dẫn Cài Đặt & Phát Triển (Development)

### 1. Cài đặt thư viện:
```bash
npm install
```

### 2. Khởi chạy môi trường phát triển (Development Server):
```bash
npm run dev
```
Truy cập ứng dụng tại `http://localhost:3000`.

### 3. Đóng gói bản chạy sản xuất (Production Static Build):
```bash
npm run build
```
Toàn bộ mã nguồn tĩnh được xuất ra thư mục `/out`, sẵn sàng deploy lên Vercel hoặc bất kỳ nền tảng Web Hosting tĩnh nào (Netlify, Nginx, GitHub Pages).

### 4. Kiểm tra dữ liệu và test:
```bash
npm run check-data
npm test
```
`check-data` kiểm tra video/bài hát/ảnh có đủ file và đúng định dạng; `test` chạy các bài test cho ngày giờ địa phương và buổi học 10 phút.

---

## 🏗️ Cấu Trúc Thư Mục (Project Structure)

- `src/app/`: Các trang giao diện (Trang chủ, Videos giáo dục, Video bài hát, AI Teacher, Minigames, Sticker Store).
- `src/components/`: Các thành phần giao diện tái sử dụng (SafeVideoModal, KaraokePlayer, Audio Controls, Navigation).
- `src/data/`: Cơ sở dữ liệu tĩnh đã được làm sạch và chuẩn hóa (`educationalVideos.json`, `songs-en.json`, `songs-vi.json`, `flashcards.ts`).
- `src/hooks/`: Các React hooks tối ưu (`useSpeechRecognition`, `useAudio`).
- `src/utils/`: Tiện ích âm thanh singleton và bộ phát audio an toàn.
- `public/`: Tài nguyên tĩnh, biểu tượng, hình ảnh minh họa cho bé.

---
*Phát triển với tình yêu thương và cam kết an toàn cho trẻ nhỏ ❤️*
