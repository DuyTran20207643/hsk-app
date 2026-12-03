import { cn } from "@/lib/utils";

// Thẻ nội dung Kim Bảng: nền paper-card, viền border-card, bo 20px, không đổ bóng.
export function WidgetCard({ className, ...props }: React.ComponentProps<"div">) {
  return <div className={cn("rounded-[20px] border border-line-card bg-card p-5", className)} {...props} />;
}
