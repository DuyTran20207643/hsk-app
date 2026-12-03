# Thành phần (components)

Mỗi mục gồm hướng dẫn và đoạn HTML/CSS mẫu đang hiện trong design system. Đoạn mẫu dùng biến CSS trong `tokens.css`.

## AnswerOption
Lựa chọn đáp án trong bài luyện và đề thi thử.

- Mặc định: viền 1px `border-card`, bo `radius-sm`, padding 10px 14px, chữ `body`.
- Đang chọn: viền 1.5px `ink`, nền `paper-sunk`, chữ 500.
- Câu hỏi chữ Hán phía trên dùng `hanzi-lesson`, không dùng thư pháp.
- Dùng radio thật (role radiogroup) khi triển khai.

```html
<div style="padding:20px;max-width:380px;display:flex;flex-direction:column;gap:10px"><p lang="zh" style="margin:0 0 6px;font-family:var(--font-cjk);font-size:22px;line-height:1.6">他今天的表情看起来很高兴。</p><span class="op on">A. Anh ấy hôm nay trông rất vui</span><span class="op">B. Anh ấy hôm nay rất bận</span><span class="op">C. Anh ấy hôm nay không đến</span></div>
```

```css
body{margin:0;background:var(--paper);color:var(--ink);font-family:var(--font-sans)} .row{display:flex;flex-wrap:wrap;gap:16px;align-items:center;padding:20px}.op{border:1px solid var(--border-card);border-radius:var(--radius-sm);padding:10px 14px}.on{border:1.5px solid var(--ink);background:var(--paper-sunk);font-weight:500}
```

## BangCard
Thẻ "bảng vàng" ở hero: chữ 榜 thư pháp đặt trước vòng tròn vàng và cuộn bảng vàng, kèm câu đối dọc.

- Thẻ 340×500px, nền `paper-card`, bo `radius-2xl`, bóng `shadow-float`, padding `space-7`. Trên trang giới thiệu, thẻ được thu nhỏ `scale(0.86)`.
- Hàng đầu: "03 / 03" và "HSK 3", 13px `text-subtle`.
- Hình: vòng tròn `gold` 136px; cuộn giấy (asset `bang-scroll.svg`, 104×142) có trục `ink`, giấy `gold-paper`, nhãn chu sa và hàng tên `gold-ink`; chữ 榜 `brush-hero` màu `ink`; pinyin "bǎng" Inter 600 18px.
- Câu đối 金榜题名 · 十年寒窗 viết dọc, căn phải. Chú thích cuối thẻ "jīnbǎng tímíng · tên trên bảng vàng".
- Hai thẻ mép 56×412px (`paper-raised`, viền `border`, bo `radius-xl`) đặt hai bên, gợi ý carousel. Phía sau có vòng `halo-gold` 580px.
- Trong khối thương hiệu (trang đăng nhập): chỉ dùng phần hình (không thẻ, không pinyin), vòng vàng đồng tâm với cuộn giấy, câu đối sát cuộn giấy (khe 10px).

```html
<div style="padding:20px;display:flex;justify-content:center"><div class="card"><div class="top"><span>03 / 03</span><span>HSK 3</span></div><div class="art"><div class="sun"></div><svg viewBox="0 0 110 150" width="104" height="142" style="position:absolute;left:176px;top:78px" aria-hidden="true"><rect x="0" y="4" width="110" height="10" rx="5" fill="var(--ink)"></rect><rect x="10" y="14" width="90" height="122" fill="var(--gold-paper)"></rect><rect x="40" y="22" width="30" height="14" rx="2" fill="var(--cinnabar)"></rect><g stroke="var(--gold-ink)" stroke-width="3" stroke-linecap="round" stroke-dasharray="6 6"><path d="M24 48 V126 M37 48 V118 M50 48 V126 M63 48 V110 M76 48 V126 M89 48 V120"></path></g><rect x="0" y="136" width="110" height="10" rx="5" fill="var(--ink)"></rect></svg><span lang="zh" class="bang">榜</span><span class="py">bǎng</span></div><div class="couplet"><span lang="zh">金榜题名</span><span lang="zh">十年寒窗</span></div><div class="cap">jīnbǎng tímíng · tên trên bảng vàng</div></div></div>
```

```css
body{margin:0;background:var(--paper);color:var(--ink);font-family:var(--font-sans)} .row{display:flex;flex-wrap:wrap;gap:16px;align-items:center;padding:20px}.card{position:relative;width:340px;height:500px;box-sizing:border-box;padding:var(--space-7);border-radius:var(--radius-2xl);background:var(--paper-card);box-shadow:var(--shadow-float);display:flex;flex-direction:column}.top{display:flex;justify-content:space-between;font-size:13px;color:var(--text-subtle);letter-spacing:.04em}.art{position:relative;height:250px;margin-top:18px}.sun{position:absolute;left:150px;top:48px;width:136px;height:136px;border-radius:50%;background:var(--gold)}.bang{position:absolute;left:8px;top:18px;font-family:var(--font-brush);font-size:136px;line-height:1}.py{position:absolute;left:140px;top:12px;font-weight:600;font-size:18px}.couplet{display:flex;justify-content:flex-end;gap:14px;padding-right:12px;margin-top:4px}.couplet span{writing-mode:vertical-rl;font-family:var(--font-cjk);font-weight:500;font-size:16px;letter-spacing:.3em;color:var(--text-body)}.cap{margin-top:auto;text-align:center;font-size:13px;color:var(--text-subtle)}
```

## Button
Bốn kiểu nút: chính (chu sa), phụ đặc (mực), viền mực và nút chữ.

- **Chính** (`cinnabar`, chữ `on-cinnabar`): hành động quan trọng nhất của màn hình, ví dụ "Bắt đầu ôn thi", "Đăng nhập". Mỗi màn hình chỉ một nút chính.
- **Phụ đặc** (`ink`, chữ `paper-raised`): CTA trên header.
- **Viền** (viền 1px `ink`): "Đăng nhập" trên header.
- **Chữ**: "Xem cách luyện →".
- Kích thước: padding 13px 24px, chữ `button`, bo `radius-md`. Nút trên header: padding 10px 18px, bo `radius-sm`, weight 500. Nút submit trong form: cao 54px, rộng hết khối.

```html
<div class="row"><a class="b primary" href="#">Bắt đầu ôn thi</a><a class="b solid" href="#">Bắt đầu ôn thi</a><a class="b outline" href="#">Đăng nhập</a><a class="b text" href="#">Xem cách luyện →</a></div>
```

```css
body{margin:0;background:var(--paper);color:var(--ink);font-family:var(--font-sans)} .row{display:flex;flex-wrap:wrap;gap:16px;align-items:center;padding:20px}.b{text-decoration:none;font-weight:600;font-size:16px;border-radius:var(--radius-md);padding:13px 24px;display:inline-block}.primary{background:var(--cinnabar);color:var(--on-cinnabar)}.solid{background:var(--ink);color:var(--paper-raised);border-radius:var(--radius-sm);padding:10px 18px;font-weight:500}.outline{border:1px solid var(--ink);color:var(--ink);border-radius:var(--radius-sm);padding:10px 18px;font-weight:500}.text{color:var(--ink);font-weight:500;padding:13px 18px}
```

## Eyebrow
Nhãn nhỏ viết hoa đặt trên tiêu đề section, màu chu sa và có gạch chân.

- Kiểu chữ `eyebrow` (14px, 600, letter-spacing 0.1em), màu `cinnabar`.
- Gạch chân: `text-decoration: underline; text-decoration-thickness: 2px; text-underline-offset: 6px`. Khoảng cách này giúp đường gạch không dính vào dấu tiếng Việt.
- Dưới eyebrow là tiêu đề `heading-2`, cách nhau `space-3`.

```html
<div style="padding:20px;display:flex;flex-direction:column;gap:12px;max-width:640px"><span class="eb">BÊN TRONG ỨNG DỤNG</span><h2 style="margin:0;font-weight:700;font-size:34px;line-height:1.2">Mọi thứ bạn cần cho một kỳ thi</h2></div>
```

```css
body{margin:0;background:var(--paper);color:var(--ink);font-family:var(--font-sans)} .row{display:flex;flex-wrap:wrap;gap:16px;align-items:center;padding:20px}.eb{font-size:14px;letter-spacing:.1em;color:var(--cinnabar);font-weight:600;text-decoration:underline;text-decoration-thickness:2px;text-underline-offset:6px}
```

## FeatureCard
Thẻ trình bày một điểm khác biệt, đánh số bằng chữ Hán 一 二 三 màu chu sa.

- Nền `paper`, viền 1px `border`, bo `radius-lg`, padding `space-8`, khe `space-4` (14px).
- Số Hán: `hanzi-numeral` 48px, 700, `cinnabar`, aria-hidden.
- Tiêu đề `heading-3`, mô tả `body` màu `text-body`.
- Đặt trên dải `paper-raised` có viền trên và dưới `border`.

```html
<div style="padding:20px;background:var(--paper-raised);max-width:360px"><div class="fc"><span lang="zh" aria-hidden="true" class="num">一</span><h3>Đúng cấu trúc đề thi</h3><p>Mỗi phần luyện bám sát dạng câu hỏi trong đề HSK thật. Đề thi thử có đồng hồ đếm ngược.</p></div></div>
```

```css
body{margin:0;background:var(--paper);color:var(--ink);font-family:var(--font-sans)} .row{display:flex;flex-wrap:wrap;gap:16px;align-items:center;padding:20px}.fc{display:flex;flex-direction:column;gap:14px;padding:32px;border:1px solid var(--border);border-radius:var(--radius-lg);background:var(--paper)}.num{font-family:var(--font-cjk);font-weight:700;font-size:48px;line-height:1;color:var(--cinnabar)}h3{margin:0;font-weight:600;font-size:22px}p{margin:0;color:var(--text-body);line-height:1.6}
```

## Flashcard
Thẻ từ: chữ Hán đặt trong ô điền tự 田字格, bên dưới là pinyin, âm Hán Việt và nghĩa.

- Thẻ: nền `paper-card`, viền `border-card`, bo `radius-xl`, padding `space-7`. Góc trên phải có tag cấp độ (pill, nền `paper-sunk`, chữ `brown-deep` 13px).
- Ô điền tự 180×180px: viền 1.5px `tan`, hai đường đứt 1px `kraft-deep` chia bốn ô, chữ `hanzi-card` 72px màu `ink`.
- Pinyin 18px `text-body`. Âm Hán Việt là chip viền 1px `cinnabar`, chữ 13px `cinnabar`, bo 6px. Nghĩa tiếng Việt in đậm 600.

```html
<div style="padding:20px;max-width:340px"><div class="fl"><div style="display:flex;justify-content:space-between;align-items:center"><span style="font-weight:600">Thẻ từ</span><span class="tag">HSK 3</span></div><div class="grid"><i class="v"></i><i class="h"></i><span lang="zh">表情</span></div><div style="display:flex;flex-direction:column;align-items:center;gap:6px"><span style="font-size:18px;color:var(--text-body)">biǎoqíng</span><span style="display:flex;gap:8px;align-items:center"><span class="hv">biểu tình</span><b>nét mặt</b></span></div></div></div>
```

```css
body{margin:0;background:var(--paper);color:var(--ink);font-family:var(--font-sans)} .row{display:flex;flex-wrap:wrap;gap:16px;align-items:center;padding:20px}.fl{display:flex;flex-direction:column;gap:20px;padding:28px;border-radius:var(--radius-xl);background:var(--paper-card);border:1px solid var(--border-card)}.tag{font-size:13px;color:var(--brown-deep);background:var(--paper-sunk);border-radius:var(--radius-pill);padding:4px 12px}.grid{align-self:center;width:180px;height:180px;position:relative;border:1.5px solid var(--tan)}.grid .v{position:absolute;left:50%;top:0;bottom:0;border-left:1px dashed var(--kraft-deep)}.grid .h{position:absolute;top:50%;left:0;right:0;border-top:1px dashed var(--kraft-deep)}.grid span{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-family:var(--font-cjk);font-size:72px;line-height:1}.hv{font-size:13px;color:var(--cinnabar);border:1px solid var(--cinnabar);border-radius:6px;padding:2px 8px}b{font-weight:600}
```

## LevelSelector
Hàng chọn cấp độ HSK bằng số Hán 一 二 三, lấy cảm hứng từ hàng chọn giờ âm lịch.

- Mỗi ô 46–52px, chữ `cjk` 19–22px. Cấp chưa chọn: `text-subtle`. Cấp chưa mở: `text-disabled`.
- Cấp đang chọn: vòng tròn viền 1.5px `ink`, chữ 700 `ink`. Bên dưới có chấm 7px `cinnabar` và nhãn "HSK n" (12px, 500, `text-body`).
- Khe giữa các ô 22–30px.
- Khi dùng thật, mỗi ô là một nút có aria-pressed. Hiện app chỉ có HSK 1–3; 四 五 chỉ xuất hiện trong hình minh họa ở hero.

```html
<div class="row" style="align-items:flex-start;gap:22px"><span lang="zh" class="lv">一</span><span lang="zh" class="lv">二</span><span style="display:flex;flex-direction:column;align-items:center;gap:8px"><span lang="zh" class="lv on">三</span><span class="dot"></span><span style="font-size:12px;font-weight:500;color:var(--text-body)">HSK 3</span></span><span lang="zh" class="lv off">四</span><span lang="zh" class="lv off">五</span></div>
```

```css
body{margin:0;background:var(--paper);color:var(--ink);font-family:var(--font-sans)} .row{display:flex;flex-wrap:wrap;gap:16px;align-items:center;padding:20px}.lv{width:46px;height:46px;box-sizing:border-box;display:flex;align-items:center;justify-content:center;font-family:var(--font-cjk);font-size:19px;color:var(--text-subtle)}.on{border:1.5px solid var(--ink);border-radius:50%;font-weight:700;font-size:21px;color:var(--ink)}.off{color:var(--text-disabled)}.dot{width:7px;height:7px;border-radius:50%;background:var(--cinnabar)}
```

## Logo
Con dấu vuông chu sa chứa chữ 金 thư pháp, đi kèm chữ "Kim Bảng" và dòng phụ "ÔN THI HSK".

- Con dấu: 44×44px, nền `cinnabar`, bo `radius-logo`, chữ 金 dùng `brush-logo` màu `on-cinnabar`.
- Chữ "Kim Bảng": Inter 700 21px `ink`. Dòng phụ: 12px, letter-spacing 0.08em, `text-muted`.
- Khoảng cách con dấu ↔ chữ: `space-3`.
- Logo là một liên kết về trang giới thiệu. Không có file ảnh logo: con dấu được dựng bằng HTML/CSS với font Ma Shan Zheng.

```html
<div class="row"><a class="logo" href="#"><span class="seal">金</span><span class="words"><span class="name">Kim Bảng</span><span class="sub">ÔN THI HSK</span></span></a></div>
```

```css
body{margin:0;background:var(--paper);color:var(--ink);font-family:var(--font-sans)} .row{display:flex;flex-wrap:wrap;gap:16px;align-items:center;padding:20px}.logo{display:flex;align-items:center;gap:var(--space-3);text-decoration:none;color:var(--ink)}.seal{width:44px;height:44px;border-radius:var(--radius-logo);background:var(--cinnabar);color:var(--on-cinnabar);display:flex;align-items:center;justify-content:center;font-family:var(--font-brush);font-size:30px;line-height:1}.words{display:flex;flex-direction:column;line-height:1.15}.name{font-weight:700;font-size:21px}.sub{font-size:12px;letter-spacing:.08em;color:var(--text-muted)}
```

## SealStamp
Dấu triện 通过 ("đạt") màu chu sa, đóng lên kết quả đề thi khi người học đạt.

- Vuông 46–52px, viền 2.5px `cinnabar`, bo `radius-seal`, hai chữ 通 và 过 xếp dọc, 700, 15–17px, màu `cinnabar`, nền trong suốt.
- Trong màn hình kết quả, xoay −8° để giống dấu đóng tay.
- Chỉ dùng cho trạng thái đạt. Không dùng làm trang trí ở nơi khác ngoài hero và khối thương hiệu.

```html
<div class="row"><span lang="zh" class="seal">通<br>过</span><span lang="zh" class="seal" style="width:52px;height:52px;font-size:17px;transform:rotate(-8deg)">通<br>过</span></div>
```

```css
body{margin:0;background:var(--paper);color:var(--ink);font-family:var(--font-sans)} .row{display:flex;flex-wrap:wrap;gap:16px;align-items:center;padding:20px}.seal{width:46px;height:46px;border:2.5px solid var(--cinnabar);color:var(--cinnabar);border-radius:var(--radius-seal);display:flex;align-items:center;justify-content:center;font-family:var(--font-cjk);font-weight:700;font-size:15px;line-height:1.05;text-align:center;box-sizing:border-box}
```

## SkillTile
Ô kỹ năng Nghe 听 / Đọc 读 / Viết 写 trên nền kraft.

- Nền `kraft`, bo `radius-xl`, padding `space-8`, khe nội dung `space-5`.
- Vòng tròn mực 88px (`ink`) chứa chữ thư pháp `brush-tile` màu `on-ink`.
- Tiêu đề 26px 600 `ink`, kèm pinyin 18px `kraft-ink-muted`. Mô tả `body` màu `kraft-ink`.
- Ba ô xếp lưới `minmax(280px, 1fr)`, khe `space-6`.

```html
<div style="padding:20px;max-width:340px"><div class="tile"><span lang="zh" class="mk">听</span><div style="display:flex;flex-direction:column;gap:8px"><h3>Nghe <span lang="zh" class="py">tīng</span></h3><p>Nghe hội thoại ngắn và chọn đáp án đúng, có thể nghe lại từng câu khi luyện.</p></div></div></div>
```

```css
body{margin:0;background:var(--paper);color:var(--ink);font-family:var(--font-sans)} .row{display:flex;flex-wrap:wrap;gap:16px;align-items:center;padding:20px}.tile{display:flex;flex-direction:column;gap:20px;padding:32px;border-radius:var(--radius-xl);background:var(--kraft)}.mk{width:88px;height:88px;border-radius:50%;background:var(--ink);color:var(--on-ink);display:flex;align-items:center;justify-content:center;font-family:var(--font-brush);font-size:52px;line-height:1}h3{margin:0;font-weight:600;font-size:26px}.py{font-family:var(--font-cjk);font-size:18px;color:var(--kraft-ink-muted);font-weight:400}p{margin:0;color:var(--kraft-ink);line-height:1.6}
```

## TextField
Ô nhập liệu có nhãn ở trên, nền `paper-card`, bo `radius-md`.

- Cao 52px, padding ngang 16px, viền 1px `border-input`, chữ 16px `ink`, placeholder màu `placeholder`.
- Nhãn: 15px, weight 500, cách ô `space-2`. Link phụ (ví dụ "Quên mật khẩu?") căn phải cùng hàng với nhãn, 14px, weight 500, màu `brown-deep`.
- Focus: `outline: 2px solid ink; outline-offset: 1px` (viền mặc định chưa đạt 3:1 nên outline là bắt buộc).
- Ô mật khẩu có nút con mắt 44×44 ở mép phải để ẩn/hiện mật khẩu, kèm aria-label "Hiện mật khẩu" / "Ẩn mật khẩu".

```html
<div style="padding:20px;max-width:440px;display:flex;flex-direction:column;gap:20px"><div class="f"><label for="e">Email</label><input id="e" type="email" placeholder="ban@email.com"></div><div class="f"><div style="display:flex;justify-content:space-between;align-items:baseline"><label for="p">Mật khẩu</label><a href="#">Quên mật khẩu?</a></div><div style="position:relative"><input id="p" type="password" value="matkhau" style="padding-right:56px"><button type="button" aria-label="Hiện mật khẩu" class="eye"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.5 12S6 5 12 5s9.5 7 9.5 7-3.5 7-9.5 7S2.5 12 2.5 12z"></path><circle cx="12" cy="12" r="3"></circle></svg></button></div></div></div>
```

```css
body{margin:0;background:var(--paper);color:var(--ink);font-family:var(--font-sans)} .row{display:flex;flex-wrap:wrap;gap:16px;align-items:center;padding:20px}.f{display:flex;flex-direction:column;gap:var(--space-2)}label{font-size:15px;font-weight:500}a{font-size:14px;font-weight:500;color:var(--brown-deep)}input{width:100%;height:52px;box-sizing:border-box;padding:0 16px;border:1px solid var(--border-input);border-radius:var(--radius-md);background:var(--paper-card);font-family:inherit;font-size:16px;color:var(--ink)}input::placeholder{color:var(--placeholder)}input:focus{outline:2px solid var(--ink);outline-offset:1px}.eye{position:absolute;right:4px;top:4px;width:44px;height:44px;border:none;background:none;color:var(--text-muted);display:flex;align-items:center;justify-content:center;border-radius:10px;cursor:pointer}
```
