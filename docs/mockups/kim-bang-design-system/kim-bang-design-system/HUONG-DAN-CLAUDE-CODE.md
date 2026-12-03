# Bàn giao design system Kim Bảng cho Claude Code

Đây là design system mới của web app ôn thi HSK (tên thương hiệu **Kim Bảng 金榜**). Nó **thay thế hoàn toàn** giao diện kiểu iOS 16 hiện có trong dự án.

## Đọc theo thứ tự
1. `BRAND.md` — định vị, giọng văn, quy tắc màu, chữ, bố cục, họa tiết chìm, những điều không làm.
2. `tokens.css` — toàn bộ biến CSS (màu, khoảng cách, bo góc, bóng, font). `tokens.json` là bản gốc của cùng dữ liệu.
3. `COMPONENTS.md` — 11 thành phần kèm HTML/CSS mẫu.
4. `reference/landing.html` và `reference/login.html` — hai trang đã được duyệt, mở bằng trình duyệt để xem. Đây là chuẩn đối chiếu khi dựng giao diện.
5. `assets/` — 6 hình SVG (trúc, sơn thủy, đàn chim, cuộn bảng vàng) và cách đặt từng hình.

## Yêu cầu khi áp vào dự án
- Chép `assets/*.svg` vào thư mục ảnh tĩnh của dự án (ví dụ `public/illustrations/`).
- Đưa các biến trong `tokens.css` vào hệ thống style của dự án (CSS global hoặc cấu hình Tailwind), không chép cứng mã màu vào từng component.
- Font: Inter cho mọi chữ; chữ Hán trong bài học dùng stack `--font-cjk` (Noto Sans SC); thư pháp Ma Shan Zheng **chỉ** để trang trí.
- Dựng lại trang giới thiệu (chưa đăng nhập) và trang đăng nhập khớp với hai file trong `reference/`. Giữ nguyên logic đăng nhập Supabase hiện có, chỉ thay giao diện.
- Các trang còn lại (trang chủ, sổ từ, flashcard, luyện đề, kết quả) chuyển dần sang token và component mới; giữ nguyên chức năng.
- Họa tiết trúc/sơn thủy chỉ dùng ở hero, khối thương hiệu và dải cuối trang; không đặt sau chữ.
- Không bịa số liệu: số đề, số câu lấy từ database; chỗ chưa có thì ẩn.
- Lưu ý tương phản: ô nhập liệu phải có viền focus `2px solid var(--ink)`.
