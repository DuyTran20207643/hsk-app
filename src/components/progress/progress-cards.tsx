import Link from "next/link";
import { ProgressBar } from "@/components/ios/progress-bar";
import { buttonVariants } from "@/components/ui/button";
import type { Pace } from "@/lib/pace";
import { paceLabel } from "@/lib/pace";
import { READINESS_STATUS_LABEL, type ReadinessStatus } from "@/lib/readiness";
import { cn } from "@/lib/utils";

// Thẻ dùng chung cho trang Tiến độ (/progress) và trang chủ: nhãn Chỉ số sẵn sàng (BR22), Luyện đề,
// Bám lộ trình (BR23), Lịch sử thi thử.

const STATUS_TONE: Record<ReadinessStatus, string> = {
  ready: "bg-secondary text-primary",
  near: "bg-kraft text-kraft-ink",
  low: "bg-orange-fill text-orange",
  no_data: "bg-muted text-muted-foreground",
};

export function ReadinessStatusChip({ status }: { status: ReadinessStatus }) {
  return (
    <span className={cn("w-fit rounded-full px-3 py-1 text-footnote font-semibold", STATUS_TONE[status])}>
      {READINESS_STATUS_LABEL[status]}
    </span>
  );
}

export type PracticeRow = {
  key: string;
  label: string;
  done: number;
  total: number;
  href: string;
};

/**
 * Trang chủ: Luyện đề. Mỗi dòng là một kỹ năng (đề luyện = 10 câu một dạng câu) hoặc đề thi thử,
 * kèm số đề đã hoàn thành / tổng số đề, và nút "Làm đề" dẫn tới đúng phần trên trang Ôn tập / Thi thử.
 */
export function PracticeOverviewCard({ rows }: { rows: PracticeRow[] | null }) {
  return (
    <section aria-labelledby="practice-overview-heading" className="flex flex-col gap-2 rounded-[20px] border border-line-card bg-card p-5">
      <h2 id="practice-overview-heading" className="text-headline">
        Luyện đề
      </h2>
      {rows ? (
        <ul className="flex flex-col">
          {rows.map((row) => (
            <li key={row.key} className="flex min-h-11 items-center gap-3 border-b border-border last:border-b-0">
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="text-body">{row.label}</span>
              </span>
              <span className="text-subheadline text-muted-foreground tabular-nums">
                {row.total > 0 ? `${row.done} / ${row.total} đề` : "Chưa có đề"}
              </span>
              <Link
                href={row.href}
                aria-label={`Làm đề: ${row.label}`}
                className={cn(buttonVariants({ variant: "plain", size: "sm" }), "-mr-[18px]")}
              >
                Làm đề
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-subheadline text-muted-foreground">Chưa tải được số đề đã làm.</p>
      )}
    </section>
  );
}

/** Bám lộ trình (BR23): Đúng tiến độ / Chậm n ngày / Vượt n ngày */
export function PaceCard({ pace, headingLevel = "h2" }: { pace: Pace | null; headingLevel?: "h2" | "h3" }) {
  const Heading = headingLevel;
  const diff = pace ? pace.expectedWords - pace.learnedWords : 0;
  return (
    <section aria-labelledby="pace-heading" className="flex flex-col gap-3 rounded-[20px] border border-line-card bg-card p-5">
      <Heading id="pace-heading" className="text-headline">
        Bám lộ trình
      </Heading>
      {pace ? (
        <>
          <span
            className={cn(
              "w-fit rounded-full px-3 py-1 text-subheadline font-semibold",
              pace.status === "behind" ? "bg-orange-fill text-orange" : "bg-secondary text-primary",
            )}
          >
            {paceLabel(pace)}
          </span>
          <p className="text-subheadline text-ink-body">
            {diff > 0
              ? `Còn ${diff} từ chưa học so với kế hoạch đến hôm nay.`
              : diff < 0
                ? `Bạn đã học trước ${-diff} từ so với kế hoạch đến hôm nay.`
                : "Số từ đã học khớp với kế hoạch đến hôm nay."}{" "}
            <span className="text-muted-foreground tabular-nums">
              ({pace.learnedWords} / {pace.expectedWords} từ)
            </span>
          </p>
        </>
      ) : (
        <p className="text-subheadline text-muted-foreground">Chưa tải được số từ đã học.</p>
      )}
      <Link href="/roadmap" className={cn(buttonVariants({ variant: "gray", size: "sm" }), "mt-auto w-fit")}>
        Xem bài học
      </Link>
    </section>
  );
}

export type MockExamResult = { id: string; title: string; date: string; score: number };

/** Lịch sử thi thử: chỉ hiện khi đã có lượt thi thử đã nộp (Sprint 5) */
export function MockExamHistory({
  results,
  maxScore,
  passScore,
}: {
  results: MockExamResult[];
  maxScore: number;
  passScore: number | null;
}) {
  if (results.length === 0) return null;
  const last = results[results.length - 1];
  const prev = results.length > 1 ? results[results.length - 2] : null;
  const change = prev ? last.score - prev.score : null;
  return (
    <section aria-labelledby="mock-heading" className="flex flex-col gap-3 rounded-[20px] border border-line-card bg-card p-5">
      <div className="flex items-baseline justify-between gap-3">
        <h2 id="mock-heading" className="text-headline">
          Điểm thi thử
        </h2>
        <Link href="/exams" className={buttonVariants({ variant: "plain", size: "sm" })}>
          Tất cả đề
        </Link>
      </div>
      <ol className="flex flex-col gap-3">
        {results.map((r) => (
          <li key={r.id} className="flex flex-col gap-1.5">
            <div className="flex items-baseline justify-between gap-3 text-subheadline">
              <span>
                {r.title} · {r.date}
              </span>
              <span className="font-semibold tabular-nums">
                {r.score} / {maxScore}
              </span>
            </div>
            <ProgressBar value={r.score} max={maxScore} label={`Điểm ${r.title}`} valueText={`${r.score} trên ${maxScore} điểm`} />
          </li>
        ))}
      </ol>
      <p className="text-footnote text-muted-foreground">
        {change !== null && (change >= 0 ? `Tăng ${change} điểm so với lần trước. ` : `Giảm ${-change} điểm so với lần trước. `)}
        {passScore !== null &&
          (last.score >= passScore
            ? `Lần gần nhất đã đạt ngưỡng ${passScore} điểm.`
            : `Cần thêm ${passScore - last.score} điểm để đạt ngưỡng ${passScore}.`)}
      </p>
    </section>
  );
}
