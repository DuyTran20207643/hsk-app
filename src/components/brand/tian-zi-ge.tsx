import { cn } from "@/lib/utils";

// Ô điền tự 田字格: khung viền tan, hai đường đứt chia bốn ô, chữ Hán (font bài học) ở giữa.
// Dùng cho thẻ từ, chữ của ngày và luyện viết. Kích thước chỉnh bằng className (mặc định 180px).
export function TianZiGe({
  children,
  className,
  textClassName,
}: {
  children?: React.ReactNode;
  className?: string;
  textClassName?: string;
}) {
  return (
    <div className={cn("relative size-[180px] shrink-0 border-[1.5px] border-tan bg-paper-card", className)}>
      <span aria-hidden className="absolute inset-y-0 left-1/2 border-l border-dashed border-kraft-deep" />
      <span aria-hidden className="absolute inset-x-0 top-1/2 border-t border-dashed border-kraft-deep" />
      {children !== undefined && (
        <span
          lang="zh-CN"
          className={cn(
            "absolute inset-0 flex items-center justify-center font-hanzi text-[72px] leading-none text-ink",
            textClassName,
          )}
        >
          {children}
        </span>
      )}
    </div>
  );
}
