import { cn } from "@/lib/utils";

// Thanh tiến độ Kim Bảng: rãnh giấy trầm, phần đã đạt màu chu sa (mờ đi khi chưa đủ dữ liệu).
export function ProgressBar({
  value,
  max,
  label,
  valueText,
  muted = false,
  className,
}: {
  value: number;
  max: number;
  /** Tên thanh cho trình đọc màn hình */
  label: string;
  valueText?: string;
  muted?: boolean;
  className?: string;
}) {
  const fraction = max > 0 ? Math.min(Math.max(value / max, 0), 1) : 0;
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={Math.min(value, max)}
      aria-valuetext={valueText}
      className={cn("h-2 overflow-hidden rounded-full bg-muted", className)}
    >
      <div
        className={cn("h-full rounded-full", muted ? "bg-ink-disabled" : "bg-primary")}
        style={{ width: `${Math.round(fraction * 100)}%` }}
      />
    </div>
  );
}
