"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { ArrowRight, CircleX, TriangleAlert } from "lucide-react";
import { changeStudyGoal } from "@/app/(app)/roadmap/actions";
import { SegmentedControl } from "@/components/ios/segmented-control";
import { FormGroup, Sheet } from "@/components/ios/sheet";
import { Button } from "@/components/ui/button";
import type { LookupOption } from "@/lib/lookups";
import {
  addDaysISO,
  DAILY_MINUTE_OPTIONS,
  MAX_COMFORTABLE_WORDS_PER_DAY,
  MAX_DAYS_BEFORE_EXAM,
  MIN_DAYS_BEFORE_EXAM,
  previewGoalChange,
  type GoalInput,
  type GoalSnapshot,
  type LevelRemaining,
} from "@/lib/plan";
import { cn } from "@/lib/utils";

const MINUTE_OPTIONS = DAILY_MINUTE_OPTIONS.map((m) => ({ value: String(m), label: `${m} phút` }));

export type GoalSheetProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  levels: LookupOption[];
  current: GoalInput;
  /** Giá trị điền sẵn (gợi ý khi chậm tiến độ); thiếu thì lấy mục tiêu hiện tại */
  initial?: Partial<GoalInput>;
  /** Dòng giải thích ở đầu bảng, ví dụ lý do điền sẵn */
  hint?: string;
  remainingByLevel: Record<number, LevelRemaining>;
  today: string;
};

// Bảng Đổi mục tiêu: sửa cấp, ngày thi, thời lượng mỗi ngày; xem trước "Trước → Sau" tính ngay bằng plan.ts.
// Lưu: mục tiêu cũ thành lịch sử, tạo mục tiêu mới; tiến độ bài học và bộ ôn tập giữ nguyên.
export function GoalSheet(props: GoalSheetProps) {
  // Mỗi lần mở là một form mới với giá trị điền sẵn
  return props.open ? <GoalSheetForm {...props} /> : <Sheet open={false} onOpenChange={props.onOpenChange} title="Đổi mục tiêu">{null}</Sheet>;
}

function GoalSheetForm({ open, onOpenChange, levels, current, initial, hint, remainingByLevel, today }: GoalSheetProps) {
  const router = useRouter();
  const [levelId, setLevelId] = useState(initial?.levelId ?? current.levelId);
  const [examDate, setExamDate] = useState(initial?.examDate ?? current.examDate);
  const [dailyMinutes, setDailyMinutes] = useState(initial?.dailyMinutes ?? current.dailyMinutes);
  const [error, setError] = useState<string | null>(null);
  const [isSaving, startSaving] = useTransition();

  const after: GoalInput = { levelId, examDate, dailyMinutes };
  const preview = previewGoalChange({ before: current, after, remainingByLevel, today });
  const unchanged = levelId === current.levelId && examDate === current.examDate && dailyMinutes === current.dailyMinutes;
  const levelName = (id: number) => levels.find((l) => l.id === id)?.name ?? `HSK ${id}`;

  function save() {
    setError(null);
    startSaving(async () => {
      const result = await changeStudyGoal(after);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      onOpenChange(false);
      router.refresh();
    });
  }

  return (
    <Sheet
      open={open}
      onOpenChange={(next) => !isSaving && onOpenChange(next)}
      title="Đổi mục tiêu"
      description="Sửa cấp HSK, ngày thi, thời gian học mỗi ngày và xem lộ trình thay đổi thế nào"
      action={
        <Button size="sm" onClick={save} disabled={isSaving || unchanged || preview.after === null}>
          {isSaving ? "Đang lưu…" : "Lưu"}
        </Button>
      }
    >
      <div className="flex flex-col gap-5">
        {hint && <p className="rounded-xl bg-kraft px-4 py-3 text-subheadline text-kraft-ink">{hint}</p>}

        <section className="flex flex-col gap-1.5">
          <h3 className="px-1 text-footnote font-semibold tracking-wide text-muted-foreground uppercase">Cấp HSK</h3>
          <SegmentedControl
            label="Cấp HSK"
            options={levels.map((l) => ({ value: String(l.id), label: l.name }))}
            value={String(levelId)}
            onChange={(v) => setLevelId(Number(v))}
          />
        </section>

        <FormGroup
          footer={
            preview.dateError ? (
              <span role="alert" className="text-destructive">
                {preview.dateError}
              </span>
            ) : (
              `Ngày thi cần cách hôm nay từ ${MIN_DAYS_BEFORE_EXAM} đến ${MAX_DAYS_BEFORE_EXAM} ngày.`
            )
          }
        >
          <div className="flex min-h-11 flex-wrap items-center justify-between gap-3 px-4 py-2">
            <label htmlFor="goal-exam-date" className="text-headline">
              Ngày thi
            </label>
            <input
              id="goal-exam-date"
              type="date"
              required
              min={addDaysISO(today, MIN_DAYS_BEFORE_EXAM)}
              max={addDaysISO(today, MAX_DAYS_BEFORE_EXAM)}
              value={examDate}
              onChange={(e) => setExamDate(e.target.value)}
              aria-invalid={Boolean(preview.dateError)}
              className="min-h-11 rounded-lg bg-muted px-3 text-body text-primary outline-none focus-visible:ring-3 focus-visible:ring-ring/50 aria-invalid:text-destructive"
            />
          </div>
        </FormGroup>

        <section className="flex flex-col gap-1.5">
          <h3 className="px-1 text-footnote font-semibold tracking-wide text-muted-foreground uppercase">Thời gian học mỗi ngày</h3>
          <SegmentedControl
            label="Thời gian học mỗi ngày"
            options={MINUTE_OPTIONS}
            value={String(dailyMinutes)}
            onChange={(v) => setDailyMinutes(Number(v))}
          />
        </section>

        <section aria-labelledby="goal-preview-heading" aria-live="polite" className="flex flex-col gap-1.5">
          <h3 id="goal-preview-heading" className="px-1 text-footnote font-semibold tracking-wide text-muted-foreground uppercase">
            Trước → Sau
          </h3>
          <table className="w-full overflow-hidden rounded-xl border border-line-card bg-card text-left">
            <caption className="sr-only">Lộ trình trước và sau khi đổi mục tiêu</caption>
            <thead className="sr-only">
              <tr>
                <th scope="col">Chỉ số</th>
                <th scope="col">Trước ({levelName(current.levelId)})</th>
                <th scope="col">Sau ({levelName(levelId)})</th>
              </tr>
            </thead>
            <tbody>
              <PreviewRow label="Từ mới mỗi ngày" pick={(s) => `${s.newWordsPerDay} từ`} before={preview.before} after={preview.after} warn={preview.after?.tooManyWords} />
              <PreviewRow label="Số ngày còn lại" pick={(s) => `${s.daysLeft} ngày`} before={preview.before} after={preview.after} />
              <PreviewRow label="Bài học mỗi tuần" pick={(s) => `${s.lessonsPerWeek} bài`} before={preview.before} after={preview.after} />
              <PreviewRow label="Thời gian cần mỗi ngày" pick={(s) => `~ ${s.minutesNeeded} phút`} before={preview.before} after={preview.after} warn={preview.after?.notEnoughTime} />
            </tbody>
          </table>
        </section>

        {preview.after?.tooManyWords && (
          <Warning>
            Kế hoạch quá dày: {preview.after.newWordsPerDay} từ mới mỗi ngày (trên {MAX_COMFORTABLE_WORDS_PER_DAY} từ). Bạn nên lùi ngày thi
            hoặc chọn cấp thấp hơn.
          </Warning>
        )}
        {preview.after && !preview.after.tooManyWords && preview.after.notEnoughTime && (
          <Warning>
            Cần khoảng {preview.after.minutesNeeded} phút mỗi ngày, nhiều hơn {dailyMinutes} phút bạn chọn. Bạn nên tăng thời gian học hoặc lùi
            ngày thi.
          </Warning>
        )}

        <p className="px-1 text-footnote text-muted-foreground">
          Mục tiêu cũ được giữ lại làm lịch sử. Tiến độ bài học và bộ ôn tập của bạn giữ nguyên.
        </p>

        {error && (
          <p role="alert" className="flex items-center gap-2 rounded-xl bg-red-fill px-4 py-3 text-subheadline text-destructive">
            <CircleX className="size-5 shrink-0" aria-hidden />
            {error}
          </p>
        )}
      </div>
    </Sheet>
  );
}

function PreviewRow({
  label,
  pick,
  before,
  after,
  warn,
}: {
  label: string;
  pick: (s: GoalSnapshot) => string;
  before: GoalSnapshot;
  after: GoalSnapshot | null;
  warn?: boolean;
}) {
  const b = pick(before);
  const a = after ? pick(after) : "–";
  return (
    <tr className="border-b border-border last:border-b-0">
      <th scope="row" className="px-4 py-3 text-body font-normal">
        {label}
      </th>
      <td className="px-2 py-3 text-right text-body text-muted-foreground tabular-nums whitespace-nowrap">{b}</td>
      <td className="w-6 px-0 text-center text-muted-foreground" aria-hidden>
        <ArrowRight className="inline size-4" />
      </td>
      <td
        className={cn(
          "px-4 py-3 text-right text-body font-semibold tabular-nums whitespace-nowrap",
          warn && "text-destructive",
          a !== b && !warn && "text-ink",
        )}
      >
        {warn && <TriangleAlert className="mr-1 inline size-4 align-[-2px]" aria-label="Cảnh báo" />}
        {a}
      </td>
    </tr>
  );
}

function Warning({ children }: { children: React.ReactNode }) {
  return (
    <div role="status" className="flex gap-2 rounded-xl bg-orange-fill px-4 py-3 text-subheadline text-orange">
      <TriangleAlert className="mt-0.5 size-5 shrink-0" aria-hidden />
      <p>{children}</p>
    </div>
  );
}
