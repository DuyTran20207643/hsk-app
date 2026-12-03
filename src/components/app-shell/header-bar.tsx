// Khung thanh trên cùng: nền giấy (hơi trong), đường kẻ mảnh phía dưới.
// Bố cục: logo | giữa | phải. Trên màn hình hẹp, phần giữa xuống hàng thứ hai.
export function HeaderBar({
  center,
  right,
  logo,
}: {
  logo: React.ReactNode;
  center?: React.ReactNode;
  right?: React.ReactNode;
}) {
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-bar backdrop-blur-md">
      <div className="mx-auto grid max-w-6xl grid-cols-[1fr_auto] items-center gap-x-4 gap-y-1 px-4 py-2.5 lg:grid-cols-[1fr_auto_1fr]">
        {logo}
        {center && (
          <div className="col-span-2 row-start-2 min-w-0 lg:col-span-1 lg:col-start-2 lg:row-start-1">
            {center}
          </div>
        )}
        <div className="flex items-center gap-2 justify-self-end lg:col-start-3">{right}</div>
      </div>
    </header>
  );
}

export { Logo } from "@/components/brand/logo";
