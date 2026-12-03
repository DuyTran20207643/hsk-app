import { Button as ButtonPrimitive } from "@base-ui/react/button"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "@/lib/utils"

// Nút Kim Bảng. Mọi cỡ đều có vùng bấm tối thiểu 44×44px.
//   filled      : nền chu sa, chữ giấy — hành động chính (mỗi màn hình chỉ một nút chính)
//   ink         : nền mực, chữ giấy — nút phụ đặc (ví dụ "Bắt đầu ôn thi" trên header)
//   tinted      : viền mực, nền trong — hành động phụ nổi bật
//   gray        : nền giấy trầm, chữ mực — hành động phụ
//   plain       : không nền, chữ nâu — như liên kết
//   destructive : nền chu sa nhạt, chữ chu sa — xóa
// Dùng cho thẻ <Link>: className={buttonVariants({ variant, size })}
const buttonVariants = cva(
  "inline-flex shrink-0 items-center justify-center gap-1.5 font-semibold whitespace-nowrap transition-opacity outline-none select-none focus-visible:ring-3 focus-visible:ring-ring/50 active:opacity-70 disabled:pointer-events-none disabled:opacity-40 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-5",
  {
    variants: {
      variant: {
        filled: "bg-primary text-primary-foreground hover:opacity-90",
        ink: "bg-ink text-paper-raised font-medium hover:opacity-90",
        tinted: "border border-ink text-ink font-medium hover:bg-paper-sunk",
        gray: "bg-muted text-foreground hover:bg-kraft",
        plain: "text-brown-deep hover:text-ink",
        destructive: "bg-red-fill text-destructive hover:opacity-80",
      },
      size: {
        // 50px: nút lớn chiếm cả chiều ngang (Tạo lộ trình, Đăng nhập…)
        lg: "min-h-[50px] rounded-xl px-5 text-headline",
        default: "min-h-11 rounded-xl px-4 text-body",
        sm: "min-h-11 rounded-[10px] px-[18px] text-subheadline",
        icon: "size-11 rounded-full",
      },
    },
    defaultVariants: {
      variant: "filled",
      size: "default",
    },
  }
)

function Button({
  className,
  variant = "filled",
  size = "default",
  ...props
}: ButtonPrimitive.Props & VariantProps<typeof buttonVariants>) {
  return (
    <ButtonPrimitive
      data-slot="button"
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
}

export { Button, buttonVariants }
