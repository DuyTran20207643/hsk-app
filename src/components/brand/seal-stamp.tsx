import { cn } from "@/lib/utils";

// Dấu triện chu sa (mặc định 通过 = "đạt"), vuông 52px, viền 2.5px, xoay −8° như dấu đóng tay.
// Dùng ở màn hình kết quả. Chữ đặt dọc hai dòng.
export function SealStamp({
  text = "通过",
  label = "Đạt",
  className,
}: {
  text?: string;
  label?: string; // chữ cho trình đọc màn hình
  className?: string;
}) {
  const chars = [...text];
  return (
    <span
      role="img"
      aria-label={label}
      className={cn(
        "inline-flex size-[52px] shrink-0 -rotate-[8deg] flex-col items-center justify-center rounded-[4px] border-[2.5px] border-cinnabar font-hanzi text-[17px] leading-[1.05] font-bold text-cinnabar",
        className,
      )}
    >
      {chars.map((c, i) => (
        <span key={i} lang="zh-CN" aria-hidden>
          {c}
        </span>
      ))}
    </span>
  );
}
