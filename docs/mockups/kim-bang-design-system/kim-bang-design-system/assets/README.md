# Illustrations

Các hình vẽ tranh thủy mặc dùng cho họa tiết chìm và hình bảng vàng. Tất cả là SVG vector, màu đã cố định sẵn (mực `#1F1A17` hoặc giấy `#F5EFE3` kèm độ mờ thấp), nên không cần chỉnh màu khi dùng.

| File | Dùng ở đâu | Cách đặt |
|---|---|---|
| `bamboo-lean-left.svg` | Khóm trúc nghiêng sang trái | Mép trái hero (`left: -220px`, nghiêng ra ngoài) hoặc mép phải khối thương hiệu (nghiêng vào, `right: -110px`). `height: 100%`, `preserveAspectRatio="xMinYMax meet"` hoặc `xMaxYMax meet`, `overflow: visible`. |
| `bamboo-lean-right.svg` | Khóm trúc nghiêng sang phải | Mép phải nghiêng ra ngoài, hoặc mép trái nghiêng vào trong. |
| `bamboo-on-ink.svg` | Trúc màu giấy cho nền mực | Dải kêu gọi cuối trang, góc phải (`right: 3%`). |
| `ink-landscape.svg` | Núi xa, đồi gần, mặt hồ, bè tre có người chèo | Đáy hero (rộng 100%, cao 320px) hoặc đáy khối thương hiệu (cao 230px), `preserveAspectRatio="xMidYMax slice"`. |
| `birds.svg` | Đàn chim | Góc trên bên phải, rộng 130–160px. |
| `bang-scroll.svg` | Cuộn bảng vàng | Trong thẻ bảng vàng, 104×142px, phía trước vòng tròn vàng 136px. |

Quy tắc chung:
- Đặt các hình trúc và sơn thủy trong một lớp `position: absolute; inset: 0; pointer-events: none`, có `aria-hidden="true"`, nằm dưới nội dung.
- Không để cành lá nằm sau tiêu đề hay đoạn văn.
- Muốn đổi tông màu thì vẽ lại hình, không phủ filter lên.
