import { cn } from "@/lib/utils";

// Vòng Chỉ số sẵn sàng (BR22): phần trăm ở giữa, cung chu sa; chưa đủ dữ liệu thì vòng trống và "—".
export function ReadinessRing({ percent, size = 160, className }: { percent: number | null; size?: number; className?: string }) {
  const stroke = Math.round(size / 11);
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const filled = percent === null ? 0 : (Math.min(Math.max(percent, 0), 100) / 100) * c;
  return (
    <div className={cn("relative shrink-0", className)} style={{ width: size, height: size }}>
      <svg viewBox={`0 0 ${size} ${size}`} width={size} height={size} aria-hidden className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={stroke} className="stroke-muted" />
        {filled > 0 && (
          <circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            fill="none"
            strokeWidth={stroke}
            strokeLinecap="round"
            strokeDasharray={`${filled} ${c}`}
            className="stroke-primary"
          />
        )}
      </svg>
      <span
        className="absolute inset-0 flex items-center justify-center font-bold tabular-nums"
        style={{ fontSize: size / 4.6 }}
      >
        {percent === null ? "—" : `${percent}%`}
      </span>
    </div>
  );
}
