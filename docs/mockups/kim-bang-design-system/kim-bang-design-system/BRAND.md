# Kim Bảng (金榜) — Design System

Hệ thống thiết kế cho **Kim Bảng**, web app tự ôn thi HSK 1–3 dành cho người Việt. Bản này **thay thế hoàn toàn** design system cũ theo phong cách iOS 16 ("Ôn thi HSK – Design System"). Mọi giá trị ở đây được lấy từ hai trang đã duyệt trên canvas *Ôn thi HSK – Redesign*: **Trang giới thiệu** (chưa đăng nhập) và **Trang đăng nhập**.

Phong cách: **tranh thủy mặc trên giấy ngà**. Nền giấy, chữ mực tàu, đỏ chu sa chỉ làm điểm nhấn. Họa tiết trúc và sơn thủy để chìm phía sau. Chữ Inter cho mọi nội dung, thư pháp chỉ để trang trí.

---

## 1. Định vị thương hiệu

- **Tên:** Kim Bảng (金榜), lấy từ thành ngữ 金榜题名 ("tên trên bảng vàng", tức thi đỗ). Dòng phụ dưới logo: **ÔN THI HSK**.
- **Câu định vị:** Nền tảng tự ôn thi HSK dành riêng cho người Việt, luyện đúng cấu trúc đề thi theo từng kỹ năng Nghe, Đọc, Viết.
- **Ba trụ cột** (dùng đúng thứ tự, đánh số bằng 一 二 三):
  1. **Đúng cấu trúc đề thi:** bám dạng câu hỏi HSK thật, đề thi thử có đồng hồ.
  2. **Viết cho người Việt:** giải thích bằng tiếng Việt, kèm âm Hán Việt.
  3. **Ôn đúng lúc sắp quên:** lặp lại ngắt quãng và ôn ngẫu nhiên.
- **Tính cách:** một người thầy đồ điềm tĩnh, nghiêm túc nhưng ấm áp. Không ồn ào, không gamification, không emoji.
- **Biểu tượng:** cây **trúc** tượng trưng cho người quân tử và sự kiên trì. Trúc lớn lên **từng đốt**, như người học lên từng cấp HSK 1 → 2 → 3. Câu đối 十年寒窗 · 金榜题名 nghĩa là "mười năm đèn sách, có tên trên bảng vàng".

## 2. Giọng văn

- Xưng **"bạn"**, câu ngắn, động từ rõ. Ví dụ: "Ôn đúng đề thi, ghi tên bảng vàng.", "Ôn tiếp từ chỗ bạn dừng lại.", "Bảng vàng đang chờ tên bạn."
- Tiêu đề viết hoa chữ đầu câu, có dấu chấm khi là một câu trọn vẹn.
- Nhãn section (eyebrow) VIẾT HOA, ngắn: "VÌ SAO CHỌN KIM BẢNG", "LUYỆN THEO KỸ NĂNG", "BÊN TRONG ỨNG DỤNG", "LỘ TRÌNH".
- Nút là động từ: "Bắt đầu ôn thi", "Đăng nhập", "Tạo tài khoản", "Xem cách luyện →".
- **Không bịa số liệu.** Không viết "10.000+ học viên". Chỉ dùng số thật từ hệ thống (số từ vựng, số đề). Số chưa có thì để dạng `[số]` trong bản thiết kế.
- Số từ vựng tích lũy theo danh sách HSK 2.0: HSK 1 có 150 từ, HSK 2 có 300 từ, HSK 3 có 600 từ. Đề HSK 3 theo format HSK 3.0, áp dụng từ 13/12/2026.

## 3. Màu sắc

Một theme sáng duy nhất: **Giấy**. Xem đầy đủ trong bảng Colors. Quy tắc chính:

| Vai trò | Token | Ghi chú |
|---|---|---|
| Nền trang | `paper` #F5EFE3 | Mọi trang. Dải trầm dùng `paper-sunk`, dải nổi dùng `paper-raised`. |
| Thẻ | `paper-card` #FFFDF8 | Viền `border-card`, không đổ bóng (trừ thẻ bảng vàng dùng `shadow-float`). |
| Chữ | `ink`, `text-body`, `text-muted` | Tiêu đề dùng ink, đoạn văn dùng text-body, chữ phụ dùng text-muted. |
| Nhấn | `cinnabar` #A8322A | **Duy nhất một màu nhấn.** Nút chính, chữ "bảng vàng", dấu 通过, eyebrow, chấm chọn. Không dùng làm nền khối lớn. |
| Vàng | `gold`, `gold-paper`, `gold-ink` | Chỉ cho hình bảng vàng (vòng tròn, cuộn giấy). Không dùng cho chữ. |
| Kraft | `kraft`, `kraft-deep` | Ô kỹ năng và bậc lộ trình. Chữ trên đó dùng `kraft-ink`. |
| Nền mực | `ink` làm nền | Dải kêu gọi cuối trang và bậc HSK 3. Chữ dùng `on-ink`, `on-ink-muted`, thư pháp dùng `gold-on-ink`. |
| Họa tiết | `motif-*` | Luôn là màu ink hoặc màu giấy kèm độ mờ thấp (xem mục 6). |

**Cặp màu chưa đạt chuẩn tương phản** (giữ đúng theo bản đã duyệt và gắn cờ):
- `text-subtle` chỉ đạt 3.55:1 trên paper. Chỉ dùng cho chú thích trang trí; nội dung cần đọc dùng `text-muted`.
- `border-input` chỉ đạt 1.6:1. Nên bổ sung trạng thái focus `outline: 2px solid ink`.
- `placeholder` đạt 3.25:1, chấp nhận được cho placeholder, không dùng cho nhãn.

## 4. Chữ

- **Inter** cho toàn bộ chữ Latin và tiếng Việt, kể cả pinyin. Tải từ Google Fonts:
  `https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Noto+Sans+SC:wght@500;700&family=Ma+Shan+Zheng&display=swap`
- **Chữ Hán trong nội dung** dùng stack `cjk` (Inter đứng đầu, Noto Sans SC làm font dự phòng cho chữ Hán). Đây là font chuẩn để người học nhận đúng nét. **Không bao giờ** dùng thư pháp cho bài học hay đề thi.
- **Thư pháp Ma Shan Zheng** (`brush`) chỉ dành cho chữ trang trí: logo 金, chữ 榜, các chữ 听 读 写 trong ô kỹ năng, 金榜 và 加油 trên nền mực.
- Câu đối dọc dùng `writing-mode: vertical-rl`, letter-spacing 0.3em, hai cột cách nhau 14px. Cột đọc từ phải sang trái: 十年寒窗 đứng bên phải, 金榜题名 bên trái.
- Phiên âm pinyin đặt cạnh chữ Hán, Inter 600, khoảng 18px.

## 5. Bố cục

- Container tối đa `container-max` 1240px, căn giữa, lề hai bên `space-page-x` 72px. Padding dọc mỗi section là `space-section` 96px.
- **Hero trang giới thiệu:** hai cột, khe `space-12` 56px.
  - Cột trái: chip nhãn, tiêu đề `display`, đoạn `body-lg`, hai nút, dòng "Đã có tài khoản?". Có đệm trái 48px.
  - Cột phải: thẻ bảng vàng (thu nhỏ 0.86) và hàng chọn cấp độ.
- **Trang form (đăng nhập, đăng ký):** chia đôi màn hình.
  - Bên trái là khối thương hiệu trên nền `paper-sunk`: logo ở góc trên trái, cụm hình 榜 + cuộn bảng vàng + câu đối, tiêu đề và mô tả **căn giữa**. Trục giữa đi qua tâm cuộn bảng vàng: thêm đệm phải 80px cho cụm hình để cân với chữ 榜.
  - Bên phải là form rộng tối đa `form-max` 440px.
- **Lưới thẻ:** `repeat(auto-fit, minmax(260–300px, 1fr))`, khe `space-6`.
- Trên điện thoại các cột tự xếp chồng (flex-wrap). Không dùng media query riêng.

## 6. Họa tiết chìm (quan trọng)

Nền không để trống, nhưng họa tiết **không được làm giảm tương phản của chữ**.

- **Trúc thủy mặc** (`assets/bamboo-*.svg`): thân cong và nghiêng, chia đốt, nhỏ dần về ngọn. Lá nhọn rủ thành chùm 4–7 lá. Có hai lớp đậm nhạt (`motif-ink-front` / `motif-ink-stalk` / `motif-ink-back`).
  - Đặt sát mép trang, gốc ở đáy, phần lớn nằm ngoài khung hình.
  - Khóm ở mép trái nghiêng ra ngoài (`bamboo-lean-left.svg`, đặt `left: -220px`). Khóm ở mép phải có thể nghiêng vào trong nhưng chỉ ở vùng phía trên hoặc phía sau thẻ.
  - **Không để cành lá nằm sau tiêu đề hay đoạn văn.**
  - Svg cần `overflow: visible` để lá không bị cắt ở mép khung.
- **Sơn thủy** (`ink-landscape.svg`): núi xa và đồi gần nhạt dần như trong sương, mặt hồ phẳng có bóng núi, nét gợn sóng và hai bè tre (một người đội nón lá đứng chống sào, một người ngồi chèo). Đặt ở đáy hero, `preserveAspectRatio="xMidYMax slice"`, cao 320px (230px trong khối thương hiệu).
- **Đàn chim** (`birds.svg`): góc trên bên phải, rộng khoảng 130–160px.
- **Vòng hào quang vàng** `halo-gold`, đường kính 580px, đặt sau thẻ bảng vàng.
- Trên nền `ink` dùng `bamboo-on-ink.svg` (trúc màu giấy, `motif-paper-on-ink`).
- Chỉ dùng họa tiết ở hero, khối thương hiệu và dải cuối trang. **Các section nội dung để nền trơn.**
- **Không dùng:** rồng, đèn lồng, chữ Hán chìm cỡ lớn, hay cành cây không rõ loài.

## 7. Thành phần đặc trưng

Xem bảng Components. Tóm tắt:
- **Logo:** con dấu vuông 44px nền chu sa, bo `radius-logo`, chữ 金 thư pháp 30px màu on-cinnabar. Bên cạnh là "Kim Bảng" (Inter 700 21px) và dòng phụ "ÔN THI HSK" (12px, letter-spacing 0.08em, text-muted).
- **Dấu triện 通过:** vuông 46–52px, viền 2.5px chu sa, chữ chu sa 700, xoay −8° trong màn hình kết quả.
- **Thẻ bảng vàng:** chữ 榜 thư pháp đặt trước vòng tròn vàng và cuộn bảng vàng, câu đối dọc, chú thích phiên âm. Có hai thẻ mép hai bên gợi ý carousel.
- **Hàng chọn cấp độ:** 一 二 三 (四 五 để mờ). Cấp đang chọn có vòng tròn viền ink, chấm chu sa và nhãn "HSK n".
- **Ô điền tự 田字格:** khung viền `tan` có hai đường đứt chia bốn ô, dùng cho thẻ từ và luyện viết.
- **Số Hán 一 二 三** đánh số thẻ tính năng, màu chu sa.

## 8. Biểu tượng

Dùng icon nét (stroke 2, đầu tròn, 16–20px, `currentColor`) theo phong cách Lucide. Ví dụ: đồng hồ trong đề thi thử, con mắt ẩn/hiện mật khẩu, mũi tên quay lại. Không dùng emoji. Không có bộ icon riêng; khi cần icon mới, giữ đúng nét 2px.

## 9. Không làm

- Không dùng nhiều màu nhấn, gradient tím xanh, hay thẻ có viền màu một bên.
- Không đổ bóng cho thẻ thường.
- Không dùng thư pháp cho nội dung.
- Không đặt họa tiết sau chữ.
- Không bịa số liệu.
