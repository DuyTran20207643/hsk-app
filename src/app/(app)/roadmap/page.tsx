import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { ChevronRight, CircleCheck } from "lucide-react";
import { PageTitle } from "@/components/app-shell/page-title";
import { buttonVariants } from "@/components/ui/button";
import { getCurrentUser } from "@/lib/auth/session";
import { getNextLesson } from "@/lib/lessons";
import { loadAllLevelLessons, type LevelLessons, type RoadmapLesson } from "@/lib/lessons-data";
import { remainingByLevel as computeRemaining } from "@/lib/goal-change-data";
import { lessonsBehind } from "@/lib/pace";
import { goalPace, loadLevelWordStats } from "@/lib/pace-data";
import { daysBetween, goalSnapshot, planWeeks, todayISO, type GoalInput } from "@/lib/plan";
import { createClient } from "@/lib/supabase/server";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Kiến thức · Kim Bảng" };

// Trang Kiến thức (đường dẫn /roadmap; bố cục theo Figma "05 · Lộ trình"): thẻ tóm tắt số bài / số từ
// cần học, các bài chưa học chia đều theo tuần còn lại (plan.ts). Mục tiêu, bảng Đổi mục tiêu và
// gợi ý khi chậm lộ trình (BR16) nằm ở trang Lộ trình (/progress).
// Không khóa bài: bài tiếp theo chỉ được đánh dấu "Học tiếp".
export default function RoadmapPage() {
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
      <Suspense fallback={<div className="h-96 animate-pulse rounded-[20px] bg-card/60" aria-busy="true" aria-label="Đang tải" />}>
        <RoadmapLoader />
      </Suspense>
    </div>
  );
}

async function RoadmapLoader() {
  const user = await getCurrentUser();
  if (!user) redirect("/auth?next=/roadmap");

  const supabase = await createClient();
  const [goalResult, levelsResult, byLevel, wordStats] = await Promise.all([
    supabase
      .from("study_goals")
      .select("level_id, exam_date, daily_minutes, created_at")
      .eq("user_id", user.id)
      .eq("is_active", true)
      .maybeSingle(),
    supabase.from("hsk_levels").select("id, name, word_count").order("id"),
    loadAllLevelLessons(supabase, user.id),
    loadLevelWordStats(supabase, user.id),
  ]);
  const goal = goalResult.data;
  if (!goal && !goalResult.error) redirect("/onboarding");
  if (!goal || levelsResult.error || !byLevel || !wordStats) {
    if (levelsResult.error) console.error("[roadmap] Không tải được cấp HSK:", levelsResult.error);
    if (goalResult.error) console.error("[roadmap] Không tải được mục tiêu:", goalResult.error);
    return (
      <p role="alert" className="rounded-xl bg-red-fill px-4 py-3 text-subheadline text-destructive">
        Không tải được lộ trình. Bạn vui lòng tải lại trang.
      </p>
    );
  }

  const today = todayISO();
  const goalName = levelsResult.data.find((l) => l.id === goal.level_id)?.name ?? `HSK ${goal.level_id}`;
  const current: GoalInput = { levelId: goal.level_id, examDate: goal.exam_date, dailyMinutes: goal.daily_minutes };

  const remainingByLevel = computeRemaining(levelsResult.data, byLevel, wordStats);

  const data: LevelLessons<RoadmapLesson> = byLevel.get(goal.level_id) ?? {
    lessons: [],
    progress: new Map(),
    completedIds: new Set(),
  };
  const snapshot = goalSnapshot(current, remainingByLevel[goal.level_id] ?? { words: 0, lessons: 0 }, today);
  const pace = goalPace(goal, wordStats, today);
  const next = getNextLesson(data.lessons, data.completedIds, goal.level_id);
  const done = data.lessons.filter((l) => data.completedIds.has(l.id));
  const left = data.lessons.filter((l) => !data.completedIds.has(l.id));
  const numberOf = new Map(data.lessons.map((l, i) => [l.id, i + 1]));
  // Chậm lộ trình (BR23) thì báo số bài cần học bù; đúng hoặc vượt tiến độ thì không nhắc gì
  const behindLessons = lessonsBehind(pace, left.map((l) => l.wordCount));
  const plan = planWeeks({ today, examDate: goal.exam_date, lessonCount: left.length });
  const examPassed = snapshot.daysLeft < 0;
  const percentDone = data.lessons.length > 0 ? Math.round((done.length / data.lessons.length) * 100) : 0;
  const avgScore = average(done.map((l) => data.progress.get(l.id)?.bestScore ?? null));

  return (
    <>
      <PageTitle
        eyebrow={`${goalName} · Bài học theo lộ trình`}
        title={
          <>
            <span lang="zh-CN" className="font-hanzi">
              知识
            </span>{" "}
            Kiến thức
          </>
        }
      />

      {/* Thẻ mục tiêu */}
      <section aria-labelledby="goal-heading" className="flex flex-col gap-4 rounded-[20px] border border-line-card bg-card p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex flex-col gap-1">
            <h2 id="goal-heading" className="text-title2">
              {examPassed ? (
                `Đã qua ngày thi ${goalName}`
              ) : snapshot.daysLeft === 0 ? (
                `Hôm nay là ngày thi ${goalName}`
              ) : (
                <>
                  Còn lại <span className="text-primary tabular-nums">{snapshot.daysLeft}</span> ngày đến kỳ thi {goalName}
                </>
              )}
            </h2>
            {data.lessons.length > 0 && (
              <p className="text-subheadline text-muted-foreground">
                Để thi đỗ {goalName}, bạn cần học <span className="tabular-nums">{data.lessons.length}</span> chủ đề
              </p>
            )}
          </div>
        </div>

        {data.lessons.length > 0 && <div className="flex flex-col gap-2">
          <div className="flex items-baseline justify-between gap-3 text-subheadline">
            <span>
              Đã xong{" "}
              <span className={cn("font-semibold tabular-nums", behindLessons > 0 && "text-destructive")}>{done.length}</span> /{" "}
              {data.lessons.length} bài
            </span>
            <span className="text-muted-foreground tabular-nums">{percentDone}%</span>
          </div>
          {behindLessons > 0 && !examPassed && (
            <p className="text-footnote font-semibold text-destructive">
              Học chậm {behindLessons} bài so với lộ trình, cần học bù để đảm bảo thi đỗ
            </p>
          )}
          <div
            role="progressbar"
            aria-label={`Tiến độ bài học ${goalName}`}
            aria-valuemin={0}
            aria-valuemax={data.lessons.length}
            aria-valuenow={done.length}
            aria-valuetext={`${done.length} trên ${data.lessons.length} bài`}
            className="h-2 overflow-hidden rounded-full bg-muted"
          >
            <div className="h-full rounded-full bg-primary" style={{ width: `${percentDone}%` }} />
          </div>
          {left.length > 0 && (
            <p className="text-footnote text-muted-foreground">
              Còn {left.length} bài học với {remainingByLevel[goal.level_id]?.words ?? 0} từ
            </p>
          )}
        </div>}

        {snapshot.tooManyWords && !examPassed && (
          <p className="rounded-xl bg-orange-fill px-4 py-3 text-subheadline text-orange">
            Kế hoạch đang quá dày: {snapshot.newWordsPerDay} từ mới mỗi ngày. Bạn nên{" "}
            <Link href="/progress?goal=edit" className="font-semibold underline underline-offset-2">
              lùi ngày thi
            </Link>
            .
          </p>
        )}
      </section>

      {/* Bài học */}
      <section aria-labelledby="lessons-heading" className="flex flex-col gap-3">
        <div className="flex items-baseline justify-between gap-3 px-1">
          <h2 id="lessons-heading" className="text-title2">
            Bài học {goalName}
          </h2>
        </div>

        {data.lessons.length === 0 ? (
          <p className="rounded-[20px] border border-line-card bg-card p-6 text-center text-body text-muted-foreground">
            {goalName} chưa có bài học nào. Bạn quay lại sau nhé.
          </p>
        ) : (
          <>
            {done.length > 0 && (
              <details className="group overflow-hidden rounded-[20px] border border-line-card bg-card">
                <summary className="flex min-h-14 cursor-pointer list-none items-center gap-3 px-4 py-2 outline-none hover:bg-muted/60 focus-visible:bg-muted [&::-webkit-details-marker]:hidden">
                  <CircleCheck className="size-5 shrink-0 text-primary" aria-hidden />
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="text-headline">
                      {done.length === data.lessons.length
                        ? "Đã hoàn thành mọi bài"
                        : `${done.length} bài đã hoàn thành`}
                    </span>
                    {avgScore !== null && (
                      <span className="text-subheadline text-muted-foreground">Điểm cao nhất trung bình {avgScore}%</span>
                    )}
                  </span>
                  <ChevronRight className="size-5 shrink-0 text-input transition-transform group-open:rotate-90" aria-hidden />
                </summary>
                <LessonList lessons={done} data={data} numberOf={numberOf} nextId={next?.lesson.id} label="Các bài đã hoàn thành" />
              </details>
            )}

            {plan.weeks.map((week, i) => {
              const lessons = left.slice(week.from, week.to);
              const words = lessons.reduce((sum, l) => sum + l.wordCount, 0);
              const headingId = `week-${i}`;
              const range =
                lessons.length === 0
                  ? "Không có bài mới · ôn thẻ từ và luyện tập"
                  : `${lessonRange(lessons, numberOf)} · khoảng ${words} từ mới`;
              return (
                <div key={week.start} className="flex flex-col gap-1.5">
                  <h3 id={headingId} className="flex flex-wrap items-baseline gap-x-2 px-1 text-footnote text-muted-foreground">
                    <span className="font-semibold tracking-wide uppercase tabular-nums">
                      {shortRange(week.start, week.end)}
                      {i === 0 ? " · Tuần này" : ""}
                    </span>
                    <span>{range}</span>
                  </h3>
                  {lessons.length > 0 && (
                    <LessonList lessons={lessons} data={data} numberOf={numberOf} nextId={next?.lesson.id} labelledBy={headingId} card />
                  )}
                </div>
              );
            })}

            {plan.finalDays && (
              <div className="flex flex-col gap-1 rounded-[20px] bg-kraft px-4 py-3 text-kraft-ink">
                <p className="text-footnote font-semibold tracking-wide uppercase tabular-nums">
                  {shortRange(plan.finalDays.start, plan.finalDays.end)} · 5 ngày cuối
                </p>
                <p className="text-subheadline">Ôn tổng hợp, ôn điểm yếu, thi thử</p>
              </div>
            )}
          </>
        )}

        <p className="px-1 text-footnote text-muted-foreground">
          Bài học không bị khóa. Hệ thống gợi ý bài tiếp theo, bạn có thể học bất kỳ bài nào.
        </p>
      </section>
    </>
  );
}

function LessonList({
  lessons,
  data,
  numberOf,
  nextId,
  label,
  labelledBy,
  card = false,
}: {
  lessons: RoadmapLesson[];
  data: LevelLessons<RoadmapLesson>;
  numberOf: Map<string, number>;
  nextId: string | undefined;
  label?: string;
  labelledBy?: string;
  card?: boolean;
}) {
  return (
    <ol
      aria-label={label}
      aria-labelledby={labelledBy}
      className={cn(card ? "overflow-hidden rounded-[20px] border border-line-card bg-card" : "border-t border-border")}
    >
      {lessons.map((lesson) => {
        const n = numberOf.get(lesson.id) ?? 0;
        const progress = data.progress.get(lesson.id);
        const isNext = nextId === lesson.id;
        const completed = progress?.status === "completed";
        const seenPercent =
          progress && !completed && lesson.wordCount > 0
            ? Math.round((Math.min(progress.cardsSeen, lesson.wordCount) / lesson.wordCount) * 100)
            : null;
        const status = completed
          ? `Đã xong${progress.bestScore !== null ? ` · điểm cao nhất ${progress.bestScore}%` : ""}`
          : progress
            ? `Đang học${seenPercent !== null ? ` · đã xem ${seenPercent}% thẻ từ` : ""}`
            : "Chưa học";
        return (
          <li key={lesson.id} className={cn("group/row flex items-center", isNext && "bg-secondary")}>
            <Link
              href={`/lessons/${lesson.id}`}
              className="flex min-w-0 flex-1 items-center gap-3 pl-4 text-left outline-none transition-colors hover:bg-muted/60 focus-visible:bg-muted active:bg-muted"
            >
              <span
                aria-hidden
                className={cn(
                  "flex size-11 shrink-0 items-center justify-center rounded-[10px] text-subheadline font-semibold tabular-nums",
                  isNext ? "bg-primary text-primary-foreground" : completed ? "bg-secondary text-primary" : "bg-muted text-foreground",
                )}
              >
                {completed ? <CircleCheck className="size-5" /> : n}
              </span>
              <span className="flex min-h-16 min-w-0 flex-1 items-center gap-3 border-b border-border py-2.5 pr-4 group-last/row:border-b-0">
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="text-headline">
                    Bài {n} · {lesson.title}
                  </span>
                  <span className="text-subheadline text-muted-foreground">
                    {[lesson.topicName && lesson.topicName !== lesson.title ? lesson.topicName : null, `${lesson.wordCount} từ`, status]
                      .filter(Boolean)
                      .join(" · ")}
                  </span>
                </span>
                {!isNext && <ChevronRight className="size-5 shrink-0 text-input" aria-hidden />}
              </span>
            </Link>
            {isNext && (
              <span className="flex self-stretch items-center border-b border-border pr-4 group-last/row:border-b-0">
                <Link
                  href={`/lessons/${lesson.id}`}
                  aria-label={`Học tiếp bài ${n}: ${lesson.title}`}
                  className={buttonVariants({ variant: "filled", size: "sm" })}
                >
                  Học tiếp
                </Link>
              </span>
            )}
          </li>
        );
      })}
    </ol>
  );
}

/** "Bài 11–13" hoặc "Bài 12" */
function lessonRange(lessons: RoadmapLesson[], numberOf: Map<string, number>): string {
  const first = numberOf.get(lessons[0].id);
  const last = numberOf.get(lessons[lessons.length - 1].id);
  return first === last ? `Bài ${first}` : `Bài ${first}–${last}`;
}

/** "03–09/11", "28/11–04/12", hoặc "13/12" khi chỉ một ngày */
function shortRange(start: string, end: string): string {
  const [, sm, sd] = start.split("-");
  const [, em, ed] = end.split("-");
  if (daysBetween(start, end) <= 0) return `${ed}/${em}`;
  return sm === em ? `${sd}–${ed}/${em}` : `${sd}/${sm}–${ed}/${em}`;
}

function average(values: (number | null)[]): number | null {
  const nums = values.filter((v): v is number => v !== null);
  return nums.length === 0 ? null : Math.round(nums.reduce((s, v) => s + v, 0) / nums.length);
}
