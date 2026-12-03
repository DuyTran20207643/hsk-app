import { cn } from "@/lib/utils";

// Cụm hình "bảng vàng": chữ 榜 thư pháp đặt trước vòng tròn vàng và cuộn bảng vàng, kèm câu đối dọc.
// Chỉ để trang trí (aria-hidden ở phần hình, mô tả nằm ở nơi dùng).
// - variant "card": bố cục trong thẻ bảng vàng ở trang giới thiệu (có pinyin bǎng, câu đối 16px nằm dưới hình)
// - variant "brand": khối thương hiệu trang đăng nhập (không pinyin, câu đối 18px sát cuộn giấy)

export function BangArt({ variant = "card", className }: { variant?: "card" | "brand"; className?: string }) {
  if (variant === "brand") {
    return (
      <div aria-hidden className={cn("relative flex h-[260px] items-start gap-2.5 pr-20", className)}>
        <div className="relative h-[260px] w-[270px] flex-none">
          <span className="absolute top-[46px] left-[142px] size-[136px] rounded-full bg-gold" />
          {/* eslint-disable-next-line @next/next/no-img-element -- hình SVG trang trí, không cần tối ưu ảnh */}
          <img src="/illustrations/bang-scroll.svg" alt="" width={104} height={142} className="absolute top-[76px] left-[158px]" />
          <span lang="zh-CN" className="absolute top-3.5 left-0 font-brush text-[136px] leading-none text-ink">
            榜
          </span>
        </div>
        <Couplet size="brand" className="pt-10" />
      </div>
    );
  }

  return (
    <div aria-hidden className={cn("flex flex-col", className)}>
      <div className="relative h-[250px]">
        <span className="absolute top-12 left-[150px] size-[136px] rounded-full bg-gold" />
        {/* eslint-disable-next-line @next/next/no-img-element -- hình SVG trang trí, không cần tối ưu ảnh */}
        <img src="/illustrations/bang-scroll.svg" alt="" width={104} height={142} className="absolute top-[78px] left-[176px]" />
        <span lang="zh-CN" className="absolute top-[18px] left-2 font-brush text-[136px] leading-none text-ink">
          榜
        </span>
        <span className="absolute top-3 left-[140px] text-[18px] font-semibold text-ink">bǎng</span>
      </div>
      <Couplet size="card" className="mt-1 justify-end pr-3" />
    </div>
  );
}

// Câu đối dọc, đọc từ phải sang trái: 十年寒窗 bên phải, 金榜题名 bên trái
function Couplet({ size, className }: { size: "card" | "brand"; className?: string }) {
  const text = cn(
    "font-hanzi font-medium tracking-[0.3em] text-ink-body [writing-mode:vertical-rl]",
    size === "brand" ? "text-[18px]" : "text-[16px]",
  );
  return (
    <div className={cn("flex gap-3.5", className)}>
      <span lang="zh-CN" className={text}>
        金榜题名
      </span>
      <span lang="zh-CN" className={text}>
        十年寒窗
      </span>
    </div>
  );
}
