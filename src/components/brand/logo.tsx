import Link from "next/link";
import { cn } from "@/lib/utils";

// Logo Kim Bảng: con dấu vuông chu sa chứa chữ 金 thư pháp, bên cạnh là "Kim Bảng" và dòng phụ "ÔN THI HSK".
// Có thể kèm nhãn nhỏ (ví dụ QUẢN TRỊ). Vùng bấm cao tối thiểu 44px.
export function Logo({ href, badge, className }: { href: string; badge?: string; className?: string }) {
  return (
    <Link href={href} className={cn("flex min-h-11 w-fit items-center gap-3 text-ink", className)}>
      <LogoSeal />
      <span className="flex flex-col leading-[1.15]">
        <span className="text-[21px] font-bold">Kim Bảng</span>
        <span className="text-caption tracking-[0.08em] text-ink-muted">ÔN THI HSK</span>
      </span>
      {badge && (
        <span className="rounded-md bg-paper-sunk px-1.5 py-0.5 text-caption font-semibold tracking-wide text-brown-deep uppercase">
          {badge}
        </span>
      )}
    </Link>
  );
}

// Con dấu 44×44px nền chu sa, chữ 金 thư pháp 30px (chỉ để trang trí)
export function LogoSeal({ className }: { className?: string }) {
  return (
    <span
      lang="zh-CN"
      aria-hidden
      className={cn(
        "flex size-11 shrink-0 items-center justify-center rounded-[6px] bg-cinnabar font-brush text-[30px] leading-none text-on-cinnabar",
        className,
      )}
    >
      金
    </span>
  );
}
