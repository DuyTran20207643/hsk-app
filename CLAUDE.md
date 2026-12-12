@AGENTS.md

# Hệ thống quản trị ôn thi HSK

Đồ án tốt nghiệp: website tự ôn thi HSK cấp 1–3 dành cho người Việt. Tên thương hiệu: **Kim Bảng (金榜)**, dòng phụ dưới logo **ÔN THI HSK** (tên đề tài trong README giữ nguyên).

- Link chính thức (production): https://on-thi-hsk.vercel.app — deploy trên Vercel, tự build khi push lên `main`. Link cũ `hsk-app-sigma-five.vercel.app` tự chuyển hướng về đây; luôn dùng link chính thức khi cấu hình (ví dụ Supabase Auth → URL Configuration).

## Người làm đồ án

Sinh viên, chưa vững về lập trình. Khi làm việc:

- Giải thích mỗi bước bằng tiếng Việt đơn giản, tránh thuật ngữ khó (nếu bắt buộc dùng thì giải thích ngắn).
- Hỏi trước khi làm việc quan trọng: xóa file, đổi cấu trúc database, cài thêm thư viện lớn, push lên GitHub, thay đổi cấu hình bảo mật.

## Tác nhân (người dùng)

- **Khách**: chưa đăng nhập; xem trang giới thiệu, đăng ký / đăng nhập.
- **Học viên**: người Việt tự học; đặt mục tiêu và ngày thi, ôn từ vựng, ngữ pháp, làm đề thi thử HSK 1–3, xem kết quả và tiến độ.
- **Quản trị viên**: quản lý ngân hàng câu hỏi, đề thi, từ vựng, tài khoản học viên và thống kê.

## Ba điểm khác biệt của sản phẩm

Mọi tính năng nên phục vụ ít nhất một trong ba điểm này:

- **(A) Học từ vựng qua âm Hán Việt**: mỗi từ có âm Hán Việt để người Việt dễ nhớ; cảnh báo những từ Hán Việt dễ nhầm nghĩa (nghĩa tiếng Trung khác nghĩa quen dùng trong tiếng Việt).
- **(C) Lộ trình đếm ngược theo ngày thi và Chỉ số sẵn sàng**: lộ trình ôn tập chia theo số ngày còn lại tới ngày thi; Chỉ số sẵn sàng cho biết học viên đã sẵn sàng thi đến đâu.
- **(D) Thi thử đúng cấu trúc đề và phân tích điểm yếu**: đề thi thử theo đúng cấu trúc đề HSK thật của từng cấp; sau khi nộp bài, phân tích kỹ năng / dạng câu còn yếu.

## Cấu trúc đề thi HSK (bản 3.0, áp dụng từ 13/12/2026)

Đề thi thử theo cấu trúc HSK 3.0; từ vựng giữ nguyên như hiện có.

- **HSK 3**: Nghe 30 câu (chọn tranh `listening_picture`, hội thoại 2 lượt `listening_short_dialogue`, đoạn nói ngắn `listening_long_dialogue`) · Đọc 30 câu · Viết 10 câu (điền chữ Hán theo pinyin `writing_hanzi`, đặt câu với từ cho sẵn `writing_sentence`). Thời gian: Nghe 23 phút, Đọc 30 phút, Viết 20 phút.
- **HSK 2**: tối đa 300 điểm, đạt từ 180 (bảng `hsk_levels`, migration 0011).
- `writing_order` (sắp xếp câu) và `listening_true_false` (nghe đúng / sai) **chỉ dùng cho luyện tập**, không đưa vào đề thi thử.
- Mã dạng `listening_long_dialogue` giữ nguyên, nhãn hiển thị là "Nghe đoạn nói ngắn".
- **Đặt câu (`writing_sentence`, BR19)**: đạt khi câu có đúng từ cho sẵn, chỉ gồm chữ Hán và dấu câu, có ít nhất 5 chữ Hán. Chấm ở `src/lib/questions/sentence-rule.ts` và hàm SQL `grade_answer()` (song sinh, chung bộ test `grading-cases.ts`). Sau khi nộp, học viên xem câu mẫu và tự đánh giá (`answers.self_assessment`, ghi qua hàm `self_assess_answer()`); "Chưa đúng" tính là sai khi tìm điểm yếu nhưng không đổi điểm đã chấm.

## Design system Kim Bảng (đã duyệt)

`docs/mockups/kim-bang-design-system/kim-bang-design-system/` là chuẩn giao diện, **thay thế hoàn toàn** phong cách iOS 16 cũ. Đọc theo thứ tự: `BRAND.md` (định vị, giọng văn, màu, chữ, họa tiết, những điều không làm) → `tokens.css` → `COMPONENTS.md` → `reference/landing.html` và `reference/login.html` (hai trang chuẩn đối chiếu cho `/` và `/auth`).

Bản thiết kế mọi màn hình theo Kim Bảng nằm trong Figma (file "Finance Domain Ref", Page 1, khung 00–16b). Ảnh PNG trong `docs/mockups/` (bảng dưới) là bố cục đã duyệt trước khi đổi thương hiệu: **vẫn dùng để bám bố cục, nội dung chữ và thứ tự thành phần**, còn màu, chữ, kiểu thẻ theo Kim Bảng.

| Màn hình | Ảnh |
| --- | --- |
| 1. Giới thiệu | `01-gioi-thieu.png` |
| 2. Đăng nhập | `02-dang-nhap.png` |
| 3. Đặt mục tiêu | `03-dat-muc-tieu.png` |
| 4. Trang chủ | `04-trang-chu.png` |
| 5. Lộ trình / Đổi mục tiêu | `05a-lo-trinh.png`, `05b-doi-muc-tieu.png` |
| 6. Ôn tập | `06-on-tap.png` |
| 7. Ôn tổng hợp | `07-on-tong-hop.png` |
| 8. Thẻ từ (mặt trước / mặt sau) | `08a-the-tu-mat-truoc.png`, `08b-the-tu-mat-sau.png` |
| 9. Sổ từ | `09-so-tu.png` |
| 10. Ngữ pháp | `10-ngu-phap.png` |
| 11. Tiến độ | `11-tien-do.png` |
| 12. Danh sách đề | `12-danh-sach-de.png` |
| 13. Làm bài / Bấm nộp bài | `13a-lam-bai.png`, `13b-bam-nop-bai.png` |
| 14. Kết quả | `14-ket-qua.png` |
| 15. Xem lại | `15-xem-lai.png` |
| 16. Quản trị từ vựng / Thêm từ vựng | `16a-quan-tri-tu-vung.png`, `16b-them-tu-vung.png` |

## Stack công nghệ

- Next.js (App Router) + TypeScript, mã nguồn trong `src/`
- Tailwind CSS v4 + shadcn/ui (component trong `src/components/ui/`)
- Supabase (database PostgreSQL, đăng nhập, lưu trữ file) qua `@supabase/supabase-js` và `@supabase/ssr`
- Font (tải qua `next/font` trong `src/app/layout.tsx`): **Inter** cho mọi chữ (class `font-sans`, mặc định); chữ Hán trong bài học dùng `font-hanzi` (Inter → Noto Sans SC); thư pháp **Ma Shan Zheng** (`font-brush`) **chỉ để trang trí**: logo 金, chữ 榜, 听 读 写, 金榜, 加油. Không bao giờ dùng thư pháp cho bài học hay đề thi.

## Cấu trúc chính

- `src/app/` — các trang (mỗi thư mục là một đường dẫn URL)
- `src/components/ui/` — component shadcn/ui, thêm bằng `npx shadcn@latest add <tên>`
- `src/lib/supabase/client.ts` — Supabase client cho Client Component (trình duyệt)
- `src/lib/supabase/server.ts` — Supabase client cho Server Component / Server Action / Route Handler
- `src/lib/supabase/proxy.ts` + `src/proxy.ts` — làm mới phiên đăng nhập và bảo vệ trang ở mỗi request (Next.js 16 gọi middleware là proxy): chưa đăng nhập thì về `/auth?next=…`; tài khoản bị khóa thì đăng xuất; `/admin/*` chỉ cho quản trị viên
- `src/app/auth/` — trang đăng nhập / đăng ký, Server Actions (`actions.ts`), `callback/route.ts` nhận liên kết xác nhận email
- `src/lib/auth/session.ts` — `getCurrentUser()` (người đang đăng nhập + vai trò), `getPostLoginPath()` (chưa có mục tiêu thì về `/onboarding`)
- `src/app/(app)/` — các trang học viên (cần đăng nhập), dùng chung `AppHeader`
- `src/app/(admin)/admin/` — các trang quản trị, dùng chung `AdminHeader`; `src/app/(admin)/layout.tsx` kiểm tra vai trò ở máy chủ cho mọi trang trong đó
- `src/components/app-shell/` — `AppHeader`, `AdminHeader`, `PageTitle`, menu ảnh đại diện; thanh điều hướng: mục đang mở in đậm + vạch chu sa
- `src/components/brand/` — thành phần riêng của Kim Bảng: `Logo` (con dấu 金 + "Kim Bảng" + "ÔN THI HSK"), `SealStamp` (dấu triện 通过), `LevelSelector` (chọn cấp 一 二 三), `TianZiGe` (ô điền tự 田字格), `BangArt` (cụm hình 榜 + cuộn bảng vàng + câu đối)
- `public/illustrations/` — hình SVG sơn thủy, đàn chim, cuộn bảng vàng (đặt bằng `<img>`). Trúc thì vẽ thẳng vào trang bằng `InkBamboo` (`src/components/brand/ink-bamboo.tsx`, dữ liệu trong `ink-art.ts`) với overflow visible, vì `<img>` cắt mất lá vươn ra ngoài khung. Cách đặt xem `assets/README.md` trong design system
- `src/components/ios/` — thành phần dùng chung (tên thư mục giữ từ bản cũ, kiểu dáng đã theo Kim Bảng): `WidgetCard`, `ListGroup` / `ListRow`, `SegmentedControl`, chip `HanVietChip` / `FalseFriendChip` / `StatusChip`
- `src/components/ui/button.tsx` — nút Kim Bảng: `variant` filled (chu sa, hành động chính) / ink (nền mực) / tinted (viền mực) / gray / plain (chữ nâu) / destructive, `size` lg / default / sm / icon; dùng cho `<Link>` qua `buttonVariants()`
- `src/components/ios/sheet.tsx` (`Sheet`, `FormGroup`, `FormRow`), `switch.tsx`, `confirm-dialog.tsx` — sheet bật lên, công tắc, hộp xác nhận kiểu iOS (dựng trên Base UI)
- `src/lib/pinyin.ts` — đổi pinyin số → dấu thanh (`normalizePinyin`), pinyin trơn để tìm / so trùng (`plainPinyin`, khớp cột `words.pinyin_plain`)
- `src/lib/words/` — `word-input.ts` (kiểm tra một từ: BR12, khóa trùng BR13, giới hạn ảnh), `import.ts` (cột file Excel, đọc level / is_false_friend)
- `src/app/(admin)/admin/words/` — Quản trị từ vựng (UC12): `actions.ts` chứa mọi thao tác ghi (lưu, xóa BR14, xem trước / nhập Excel), chạy ở máy chủ bằng phiên của admin, dựa vào RLS
- Bài test: file `*.test.ts` cạnh file được test, chạy `npm test` (Node test runner, không cần thư viện). File được test phải import bằng đường dẫn tương đối kèm `.ts`, không dùng `@/`
- Thư viện `xlsx` cài từ `https://cdn.sheetjs.com/xlsx-0.20.3/xlsx-0.20.3.tgz` (KHÔNG dùng bản `xlsx` trên npm, đã cũ và có lỗi bảo mật); chỉ tải động (`import("xlsx")`) ở trình duyệt
- `src/lib/lookups.ts` — danh sách cấp HSK / chủ đề nhớ sẵn ở máy chủ (`"use cache"`, tag `lookups`); trang sửa chủ đề / cấp sau này phải gọi `updateTag("lookups")` sau khi ghi
- Proxy nhớ tạm vai trò / trạng thái tài khoản 60 giây (`src/lib/supabase/proxy.ts`) để không hỏi database mỗi lần bấm: khóa tài khoản hoặc hạ quyền có hiệu lực trong tối đa 60 giây
- `src/lib/plan.ts` — quy tắc lộ trình (BR01 ngày thi 7–365 ngày, BR02 số từ mới / thời gian mỗi ngày); dùng chung cho `/onboarding` và `/roadmap`
- Bài học theo lộ trình (migration 0012): `src/lib/lessons.ts` chia bài tự động theo chủ đề (BR20: chủ đề trên 20 từ chia bài tối đa 15 từ; dưới 5 từ và từ không chủ đề vào bài "Tổng hợp"; bài khớp theo cấp + chủ đề + `lessons.part`, chạy lại không mất tiến độ) và `getNextLesson` (không khóa bài, gợi ý bài đầu tiên chưa hoàn thành). Quản trị ở `/admin/lessons`; học viên học ở `/lessons/[lessonId]` (thẻ từ → `PracticeSession` phiên `lesson` → `complete_lesson()` BR21). Học viên không tự ghi `lesson_progress`, chỉ qua hàm SQL
- Tên trang và đường dẫn (giữ đường dẫn cũ): trang **Lộ trình** là `/progress` (mục tiêu + nút Đổi mục tiêu ở đầu trang, BehindAlert, Chỉ số sẵn sàng, Từ vựng theo cấp, Bám lộ trình, Ngữ pháp cần ôn); trang **Kiến thức** là `/roadmap` (thẻ tóm tắt "Để thi đỗ HSK n, bạn cần học b chủ đề" với b = số bài của cấp; đúng / vượt tiến độ thì không nhắc gì, chậm (BR23) thì số bài đã xong in đỏ kèm "Học chậm c bài…", c = `lessonsBehind` trong `pace.ts`: số bài chưa học kế tiếp cần học để bù đủ số từ còn thiếu; bài học chia theo tuần). Số liệu bảng Đổi mục tiêu (phần còn phải học, gợi ý khi chậm) ở `src/lib/goal-change-data.ts`; link mở sẵn bảng: `/progress?goal=increase|postpone|edit`
- Trang Kiến thức `/roadmap`: `planWeeks` (chia đều bài chưa học cho các tuần còn lại, trước 5 ngày cuối) và `previewGoalChange` (bảng Đổi mục tiêu, `src/components/goal/`) trong `src/lib/plan.ts`. BR23 tính theo TỪ, ở `src/lib/pace.ts` (`computePace`, hàm thuần, dùng lại cho màn Tiến độ; số liệu đọc bằng `src/lib/pace-data.ts`): mốc là ngày tạo mục tiêu đang dùng; số từ dự kiến = số từ mới mỗi ngày (theo `computeStudyPlan` với tổng số từ của cấp và số ngày từ mốc đến ngày thi) × số ngày đã qua, không vượt tổng số từ của cấp; số từ thực tế = số từ của cấp đang có trong `srs_cards`; số ngày chậm = (dự kiến − thực tế) ÷ số từ mới mỗi ngày, làm tròn xuống; âm thì hiện "Vượt n ngày". BR16: chậm từ 3 ngày thì hiện `BehindAlert` ở `/progress` (trang Lộ trình) và `/home` (ẩn đến hết ngày bằng localStorage). Đổi mục tiêu: mục tiêu cũ `is_active = false` (giữ lịch sử), tạo bản ghi mới; tiến độ bài và thẻ ôn giữ nguyên
- Trang Lộ trình `/progress` và trang chủ: BR22 Chỉ số sẵn sàng ở `src/lib/readiness.ts` (`computeReadiness`, hàm thuần trên `AnswerRecord` của `weakness.ts`): 3 kỹ năng Nghe / Đọc / Viết (từ vựng, ngữ pháp tính vào Đọc), câu trả lời đã chấm 30 ngày gần nhất ở cấp mục tiêu, mọi loại phiên; câu sai, đúng nhưng chưa chắc, hoặc tự đánh giá "Chưa đúng" tính là sai (`countsAsWrong`); mỗi kỹ năng cần ≥ 10 câu; chỉ số tổng = trung bình các kỹ năng đủ dữ liệu; ≥ 60% Sẵn sàng, 45–59% Gần đạt, dưới 45% Cần cố gắng. Thẻ dùng chung ở `src/components/progress/` (`ReadinessRing`, `PaceCard`, `PracticeOverviewCard`, `MockExamHistory` tự ẩn khi chưa có lượt thi thử), thanh tiến độ `src/components/ios/progress-bar.tsx`. Ngữ pháp cần ôn = điểm yếu kiểu ngữ pháp (BR10) để nút "Ôn ngay" mở được `startWeaknessReview`
- Trang chủ (dành cho người mới): thẻ Kỳ thi có nút "Xem lộ trình"; thẻ Từ vựng (nút "Mở sổ từ") hiện "Hôm nay còn n từ mới chưa học" (`todayNewWords` trong `src/lib/pace.ts`: số từ mới mỗi ngày theo lộ trình trừ số từ của các bài học hoàn thành hôm nay, `countWordsLearnedToday` trong `pace-data.ts`, vì `srs_cards` không lưu ngày thêm thẻ); thẻ Luyện đề (`src/lib/practice-overview.ts`): đề luyện kỹ năng = một dạng câu của Nghe / Đọc / Viết có câu hỏi ở cấp mục tiêu, đã hoàn thành khi có phiên luyện tập kết thúc; đề thi thử = đề công khai của cấp, đã hoàn thành khi đã nộp
- Cache Components đang bật: code đọc cookie / phiên đăng nhập phải nằm trong `<Suspense>`
- `supabase/migrations/` — các file migration SQL của database
- `docs/mockups/` — ảnh mockup 16 màn hình (bố cục) và design system Kim Bảng

## Quy tắc

### Giao diện

- Phong cách **Kim Bảng: tranh thủy mặc trên giấy ngà** (xem `BRAND.md`). Nền giấy, chữ mực, chu sa chỉ làm điểm nhấn. Ưu tiên dùng thành phần có sẵn trong `src/components/brand/`, `src/components/ios/` và `src/components/app-shell/` trước khi tự viết mới.
- Màu: chỉ dùng biến trong `globals.css`, không ghi mã màu trực tiếp. Tên theo design system: `bg-paper` / `bg-paper-raised` / `bg-paper-card` / `bg-paper-sunk`, `bg-kraft`, `text-ink` / `text-ink-body` / `text-ink-muted` (chữ "text-body" đã là cỡ chữ nên màu đoạn văn là `text-ink-body`), `border-line` / `border-line-card` / `border-line-input`, `text-cinnabar`, `bg-gold`… Tên chung cũ (`bg-card`, `bg-muted`, `text-primary`, `text-green`, `bg-red-fill`, `bg-orange-fill`…) vẫn dùng được, đã trỏ sang màu Kim Bảng.
- **Chỉ một màu nhấn: chu sa** (`cinnabar`): nút chính, eyebrow, dấu 通过, chấm chọn. Không dùng làm nền khối lớn. Vàng chỉ cho hình bảng vàng, không dùng cho chữ. **Không dùng màu xanh lá**: đúng = mực + dấu ✓, sai = chu sa + dấu ✗; "Dễ nhầm" / "Điểm yếu" = nền kraft.
- **Chỉ có giao diện sáng**, không có chế độ tối (không dùng biến thể `dark:`).
- Thẻ: nền `paper-card`, viền `border-card`, **không đổ bóng** (trừ thẻ bảng vàng dùng `shadow-float`). Ô nhập liệu có viền focus `2px solid ink` (đã đặt sẵn trong `globals.css`).
- Họa tiết trúc / sơn thủy / chim **chỉ ở hero, khối thương hiệu và dải cuối trang**, không đặt sau chữ; các section nội dung để nền trơn. Không dùng rồng, đèn lồng, chữ Hán chìm cỡ lớn.
- Chữ: dùng thang chữ `text-large-title`, `text-title1/2/3`, `text-headline`, `text-body`, `text-subheadline`, `text-footnote`, `text-caption` thay cho `text-sm`, `text-xl`… Thêm cỡ chữ mới thì phải khai báo cả trong `src/lib/utils.ts`, nếu không `cn()` sẽ xóa nhầm class màu chữ.
- Biểu tượng: lucide-react (nét 2px đã đặt sẵn). Mọi vùng bấm tối thiểu **44×44px**. Đúng / sai luôn kèm **biểu tượng và chữ**, không chỉ dùng màu (dùng `StatusChip`).
- Giao diện, thông báo lỗi, nội dung hiển thị: **toàn bộ tiếng Việt**, xưng **"bạn"** với người dùng, câu ngắn, nút là động từ. Chữ Hán đặt trong phần tử có `lang="zh-CN"` và class `font-hanzi`.
- **Không bịa số liệu** (ví dụ "10.000+ học viên"): số đề, số câu lấy từ database; chỗ chưa có thì ẩn.
- **Không dùng emoji** trong giao diện (dùng icon, ví dụ lucide, nếu cần).
- **Không có** XP, streak hay huy hiệu (không làm các cơ chế game hóa này).

### Bảo mật

- **Không bao giờ commit khóa bí mật.** Khóa thật chỉ nằm trong `.env.local` (đã bị `.gitignore` chặn). `.env.example` chỉ chứa tên biến, để trống giá trị. Trước khi commit, kiểm tra `git status` không có file `.env` nào ngoài `.env.example`.
- **Không bao giờ dùng `service_role` key trong code chạy ở trình duyệt.** Khóa này bỏ qua mọi quyền (RLS). Nếu thật sự cần, chỉ dùng trong code chạy trên máy chủ, đặt tên biến KHÔNG có tiền tố `NEXT_PUBLIC_` (ví dụ `SUPABASE_SERVICE_ROLE_KEY`), và không import vào file có `"use client"`.
- **Chấm điểm bài làm và chọn câu hỏi luôn làm ở phía máy chủ** (Server Action, Route Handler hoặc hàm trong database). Không gửi đáp án đúng xuống trình duyệt trước khi học viên nộp bài.

### Database Supabase

- Mọi bảng phải bật Row Level Security (RLS) và có policy phân quyền Khách / Học viên / Quản trị viên.
- Migration lưu trong `supabase/migrations/`, đánh số tăng dần: `0001_<mo_ta>.sql`, `0002_<mo_ta>.sql`…
- **Không sửa migration đã chạy.** Cần thay đổi thì tạo migration mới với số tiếp theo.
- **Tạo bảng / sequence mới thì phải tự GRANT** cho `anon` / `authenticated` ngay trong migration đó (xem `0007_explicit_grants.sql`): project Supabase tạo từ 30/05/2026 không còn tự cấp quyền trên bảng public. Chỉ cấp đúng quyền cần; cột nhạy cảm (đáp án, điểm, role) dùng GRANT theo cột như 0002.
- Mọi thứ của database phải nằm trong migration (bucket, policy, hàm…), không tạo tay trên giao diện Supabase, để dựng lại project mới chỉ cần chạy lần lượt các file.
- Vùng: Supabase và Vercel cùng ở Singapore (`vercel.json` → `sin1`).

### Quy trình sau mỗi nhiệm vụ

1. Chạy `npm run lint`, `npm test` và `npm run build`, sửa hết lỗi rồi mới báo xong.
2. Tóm tắt bằng tiếng Việt: đã làm gì, file nào thay đổi, người làm đồ án cần kiểm tra gì.
