import { BAMBOO_LEAN_LEFT, BAMBOO_LEAN_RIGHT, BAMBOO_ON_INK, type InkArt } from "./ink-art";

// Khóm trúc thủy mặc vẽ thẳng vào trang (inline SVG) với overflow visible,
// để lá vươn ra ngoài khung không bị cắt (BRAND.md mục 6). Chỉ để trang trí.
const ART: Record<"lean-left" | "lean-right" | "on-ink", InkArt> = {
  "lean-left": BAMBOO_LEAN_LEFT,
  "lean-right": BAMBOO_LEAN_RIGHT,
  "on-ink": BAMBOO_ON_INK,
};

export function InkBamboo({
  variant,
  align = "xMaxYMax",
  className,
}: {
  variant: keyof typeof ART;
  align?: "xMinYMax" | "xMaxYMax";
  className?: string;
}) {
  const art = ART[variant];
  return (
    <svg
      aria-hidden
      focusable="false"
      viewBox={art.viewBox}
      preserveAspectRatio={`${align} meet`}
      overflow="visible"
      className={className}
      // Nội dung lấy từ file SVG của design system trong dự án (ink-art.ts), không phải dữ liệu người dùng
      dangerouslySetInnerHTML={{ __html: art.markup }}
    />
  );
}
