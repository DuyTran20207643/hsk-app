"use client";

import { cn } from "@/lib/utils";

// Hàng chọn cấp độ HSK bằng số Hán 一 二 三 (BRAND.md mục 7, COMPONENTS.md LevelSelector).
// - Cấp đang chọn: vòng tròn viền mực, chữ đậm, chấm chu sa và nhãn "HSK n" bên dưới.
// - Có onChange: mỗi ô là một nút (aria-pressed), vùng bấm 46px (+ khoảng đệm đủ 44px).
// - Không có onChange: chỉ là hình minh họa (ví dụ ở trang giới thiệu).
// - showLocked: thêm 四 五 mờ (cấp chưa mở), chỉ dùng trong hình minh họa.

const NUMERALS = ["一", "二", "三", "四", "五"];

export function LevelSelector({
  value,
  levels = [1, 2, 3],
  onChange,
  showLocked = false,
  label = "Chọn cấp độ HSK",
  className,
}: {
  value: number;
  levels?: number[];
  onChange?: (level: number) => void;
  showLocked?: boolean;
  label?: string;
  className?: string;
}) {
  const interactive = Boolean(onChange);
  const locked = showLocked ? [4, 5].filter((n) => !levels.includes(n)) : [];

  return (
    <div
      role={interactive ? "group" : undefined}
      aria-label={interactive ? label : undefined}
      aria-hidden={interactive ? undefined : true}
      className={cn("flex items-start gap-[22px]", className)}
    >
      {levels.map((level) => {
        const selected = level === value;
        const circle = (
          <span
            lang="zh-CN"
            className={cn(
              "flex size-[46px] items-center justify-center rounded-full font-hanzi",
              selected
                ? "border-[1.5px] border-ink text-[21px] font-bold text-ink"
                : "text-[19px] text-ink-subtle",
              interactive && !selected && "text-ink-muted hover:bg-paper-sunk",
            )}
          >
            {NUMERALS[level - 1]}
          </span>
        );
        const content = (
          <>
            {circle}
            <span aria-hidden className={cn("size-[7px] rounded-full", selected ? "bg-cinnabar" : "bg-transparent")} />
            <span className={cn("text-caption font-medium text-ink-body", !selected && "sr-only")}>HSK {level}</span>
          </>
        );
        return interactive ? (
          <button
            key={level}
            type="button"
            aria-pressed={selected}
            onClick={() => onChange?.(level)}
            className="flex flex-col items-center gap-2 rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-ink"
          >
            {content}
          </button>
        ) : (
          <span key={level} className="flex flex-col items-center gap-2">
            {content}
          </span>
        );
      })}
      {locked.map((level) => (
        <span
          key={level}
          lang="zh-CN"
          className="flex size-[46px] items-center justify-center font-hanzi text-[19px] text-ink-disabled"
        >
          {NUMERALS[level - 1]}
        </span>
      ))}
    </div>
  );
}
