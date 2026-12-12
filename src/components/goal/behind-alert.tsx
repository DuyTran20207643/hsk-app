"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
import { TriangleAlert, X } from "lucide-react";
import { useOptionalOpenGoalSheet, type GoalSheetMode } from "@/components/goal/goal-change";
import { Button, buttonVariants } from "@/components/ui/button";

// BR16: chậm lộ trình từ 3 ngày trở lên thì gợi ý 3 cách bắt kịp. Ẩn được đến hết ngày
// (lưu trên trình duyệt này; không lưu được thì vẫn hiện, không lỗi).
const HIDDEN_KEY = "kb-behind-alert-hidden";
const HIDDEN_EVENT = "kb-behind-alert-hidden";

function readHidden(today: string): boolean {
  try {
    return window.localStorage.getItem(HIDDEN_KEY) === today;
  } catch {
    return false;
  }
}

function subscribe(onChange: () => void) {
  window.addEventListener(HIDDEN_EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(HIDDEN_EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}

export function BehindAlert({
  daysBehind,
  today,
  nextLessonHref,
}: {
  daysBehind: number;
  /** "YYYY-MM-DD" giờ Việt Nam, để "Ẩn hôm nay" hết hiệu lực sang ngày mai */
  today: string;
  /** null khi đã học hết bài của cấp */
  nextLessonHref: string | null;
}) {
  // Máy chủ chưa biết người học đã ẩn hay chưa: coi như đã ẩn để không nhấp nháy khi tải trang
  const hidden = useSyncExternalStore(
    subscribe,
    () => readHidden(today),
    () => true,
  );
  // Trên trang Lộ trình (/progress) thì mở bảng Đổi mục tiêu tại chỗ; ở trang chủ thì sang đó rồi mở bảng
  const openSheet = useOptionalOpenGoalSheet();

  if (hidden) return null;

  function hideToday() {
    try {
      window.localStorage.setItem(HIDDEN_KEY, today);
    } catch {
      // Trình duyệt chặn lưu: chỉ ẩn được đến khi tải lại trang
    }
    window.dispatchEvent(new Event(HIDDEN_EVENT));
  }

  const choice = (mode: GoalSheetMode, label: string) =>
    openSheet ? (
      <Button variant="gray" size="sm" onClick={() => openSheet(mode)}>
        {label}
      </Button>
    ) : (
      <Link href={`/progress?goal=${mode}`} className={buttonVariants({ variant: "gray", size: "sm" })}>
        {label}
      </Link>
    );

  return (
    <section
      aria-labelledby="behind-alert-heading"
      className="flex flex-col gap-3 rounded-[20px] border border-line-card bg-orange-fill p-4 sm:p-5"
    >
      <div className="flex items-start gap-3">
        <TriangleAlert className="mt-0.5 size-5 shrink-0 text-orange" aria-hidden />
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <h2 id="behind-alert-heading" className="text-headline text-orange">
            Bạn đang chậm {daysBehind} ngày so với lộ trình
          </h2>
          <p className="text-subheadline text-ink-body">Chọn một cách để kịp ngày thi:</p>
        </div>
        <button
          type="button"
          onClick={hideToday}
          aria-label="Ẩn thông báo đến hết hôm nay"
          className="-mt-2 -mr-2 flex size-11 shrink-0 items-center justify-center rounded-full text-muted-foreground outline-none hover:bg-paper-sunk focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <X className="size-5" aria-hidden />
        </button>
      </div>
      <div className="flex flex-wrap gap-2">
        {nextLessonHref && (
          <Link href={nextLessonHref} className={buttonVariants({ variant: "filled", size: "sm" })}>
            Học bù hôm nay
          </Link>
        )}
        {choice("increase", "Tăng từ mới mỗi ngày")}
        {choice("postpone", "Lùi ngày thi")}
        <Button variant="plain" size="sm" onClick={hideToday}>
          Ẩn hôm nay
        </Button>
      </div>
    </section>
  );
}
