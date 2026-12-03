import type { Metadata, Viewport } from "next";
import { Inter, Ma_Shan_Zheng, Noto_Sans_SC } from "next/font/google";
import "./globals.css";

// Font của design system Kim Bảng (xem --font-sans / --font-hanzi / --font-brush trong globals.css)

// Inter: mọi chữ Latin, tiếng Việt và pinyin
const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin", "vietnamese"],
});

// Noto Sans SC: chữ Hán trong bài học. Google Fonts tự chia nhỏ file theo dải ký tự,
// trình duyệt chỉ tải phần chứa chữ thực sự xuất hiện.
const notoSansSC = Noto_Sans_SC({
  variable: "--font-noto-sans-sc",
  weight: "variable",
  preload: false,
});

// Ma Shan Zheng: thư pháp CHỈ để trang trí (logo 金, chữ 榜, 听 读 写, 金榜, 加油).
// Không bao giờ dùng cho bài học hay đề thi.
const maShanZheng = Ma_Shan_Zheng({
  variable: "--font-ma-shan-zheng",
  weight: "400",
  preload: false,
});

export const metadata: Metadata = {
  title: "Kim Bảng · Ôn thi HSK",
  description: "Kim Bảng (金榜): nền tảng tự ôn thi HSK 1–3 dành riêng cho người Việt",
};

// Chỉ có một giao diện sáng (nền giấy), không có chế độ tối
export const viewport: Viewport = {
  themeColor: "#f5efe3",
  colorScheme: "light",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="vi"
      className={`${inter.variable} ${notoSansSC.variable} ${maShanZheng.variable} h-full`}
    >
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
