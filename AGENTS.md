<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- BEGIN:auto-deploy-rules -->
# QUY TẮC BẮT BUỘC: BUILD & DEPLOY WEB QUA VERCEL

Sau khi hoàn thành bất kỳ tác vụ nào (thêm tính năng, sửa bug, cập nhật dữ liệu...):
1. **Build sản xuất**: Chạy `npm run build` để kiểm tra TypeScript và xuất bản tĩnh ra thư mục `out/`.
2. **Kiểm tra**: Chạy `npx tsc --noEmit`; nếu sửa dữ liệu chạy `npm run check-data`; nếu sửa logic chạy `npm test`. Với thay đổi lớn, mở thử bằng trình duyệt các trang chính.
3. **Deploy Web chính (Vercel)**: Chạy `git add .`, `git commit -m "..."` và `git push origin main`. Vercel tự build và deploy từ nhánh `main` lên `https://kid.jbai.vn`.
4. **Không dùng Firebase**: Không chạy `firebase deploy`, không thêm cấu hình Firebase Hosting. Nếu cần bản dự phòng, dùng đúng quy trình Vercel.
5. **Báo cáo**: Xác nhận trạng thái build/deploy và cung cấp liên kết `https://kid.jbai.vn` cho người dùng.
<!-- END:auto-deploy-rules -->

<!-- BEGIN:video-management-rules -->
# QUY TẮC QUẢN LÝ VIDEO (BẮT BUỘC)

Khi thêm hoặc cập nhật video cho kho video học tập (`src/data/educationalVideos.json`) hoặc danh mục bài hát:
1. **TUYỆT ĐỐI KHÔNG THÊM VIDEO SHORT**:
   - Chỉ thêm video màn hình ngang chuẩn 16:9, thời lượng dài (tối thiểu từ 2-3 phút trở lên, tốt nhất là 5 - 60 phút).
   - Tuyệt đối không lấy video định dạng dọc (Shorts), teaser quảng cáo, trailer ngắn dưới 1 phút hoặc video có gắn thẻ `#shorts` / `#short`.
2. **KIỂM TRA KHẢ DỤNG & CHO PHÉP NHÚNG (EMBED)**:
   - Trước khi lưu bất kỳ video ID nào vào hệ thống, bắt buộc phải kiểm tra video có đang hoạt động công khai và cho phép phát trên web bên thứ ba (không bị chặn nhúng Error 101/150).
<!-- END:video-management-rules -->

