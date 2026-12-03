import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { ChevronRight, CircleCheck } from "lucide-react";
import { PageTitle } from "@/components/app-shell/page-title";
import { getCurrentUser } from "@/lib/auth/session";
import { getNextLesson } from "@/lib/lessons";
import { loadLevelLessons } from "@/lib/lessons-data";
import { getLevelOptions } from "@/lib/lookups";
import { createClient } from "@/lib/supabase/server";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Bài học · Kim Bảng" };

// Danh sách bài học của cấp mục tiêu. Không khóa bài: mở bài nào cũng được;
// bài tiếp theo (bài đầu tiên chưa hoàn thành) được đánh dấu "Gợi ý".
export default function LessonsPage() {
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
      <Suspense fallback={<div className="h-96 animate-pulse rounded-[20px] bg-card/60" aria-busy="true" aria-label="Đang tải" />}>
        <LessonsLoader />
      </Suspense>
    </div>
  );
}

async function LessonsLoader() {
  const user = await getCurrentUser();
  if (!user) redirect("/auth?next=/lessons");

  const supabase = await createClient();
  const { data: goal, error } = await supabase
    .from("study_goals")
    .select("level_id")
    .eq("user_id", user.id)
    .eq("is_active", true)
    .maybeSingle();
  if (!goal && !error) redirect("/onboarding");
  if (!goal) throw new Error("Không tải được mục tiêu ôn thi");

  const [levels, data] = await Promise.all([getLevelOptions(), loadLevelLessons(supabase, user.id, goal.level_id)]);
  const levelName = levels.find((l) => l.id === goal.level_id)?.name ?? `HSK ${goal.level_id}`;
  if (!data) {
    return (
      <p role="alert" className="rounded-xl bg-red-fill px-4 py-3 text-subheadline text-destructive">
        Không tải được danh sách bài học. Bạn vui lòng tải lại trang.
      </p>
    );
  }

  const next = getNextLesson(data.lessons, data.completedIds, goal.level_id);
  const done = data.lessons.filter((l) => data.completedIds.has(l.id)).length;

  return (
    <>
      <PageTitle
        eyebrow={`${levelName} · đã học ${done} / ${data.lessons.length} bài`}
        title={
          <>
            <span lang="zh-CN" className="font-hanzi">
              课程
            </span>{" "}
            Bài học
          </>
        }
      />

      {data.lessons.length === 0 ? (
        <p className="rounded-[20px] border border-line-card bg-card p-6 text-center text-body text-muted-foreground">
          {levelName} chưa có bài học nào. Bạn quay lại sau nhé.
        </p>
      ) : (
        <ol aria-label={`Các bài học ${levelName}`} className="overflow-hidden rounded-[20px] border border-line-card bg-card">
          {data.lessons.map((lesson, i) => {
            const progress = data.progress.get(lesson.id);
            const isNext = next?.lesson.id === lesson.id;
            const status =
              progress?.status === "completed"
                ? `Đã học${progress.bestScore !== null ? ` · điểm cao nhất ${progress.bestScore}%` : ""}`
                : progress
                  ? "Đang học"
                  : "Chưa học";
            return (
              <li key={lesson.id} className="group/row">
                <Link
                  href={`/lessons/${lesson.id}`}
                  className="flex w-full items-center gap-3 pl-4 text-left outline-none transition-colors hover:bg-muted/60 focus-visible:bg-muted active:bg-muted"
                >
                  <span
                    aria-hidden
                    className={cn(
                      "flex size-11 shrink-0 items-center justify-center rounded-[10px] text-subheadline font-semibold tabular-nums",
                      isNext ? "bg-primary text-primary-foreground" : "bg-muted text-foreground",
                    )}
                  >
                    {progress?.status === "completed" ? <CircleCheck className="size-5" /> : i + 1}
                  </span>
                  <span className="flex min-h-16 flex-1 items-center gap-3 border-b border-border py-2.5 pr-4 group-last/row:border-b-0">
                    <span className="flex min-w-0 flex-1 flex-col">
                      <span className="text-headline">
                        Bài {i + 1} · {lesson.title}
                      </span>
                      <span className="text-subheadline text-muted-foreground">{status}</span>
                    </span>
                    {isNext && (
                      <span className="rounded-md bg-kraft px-2 py-0.5 text-caption font-bold text-kraft-ink">Gợi ý</span>
                    )}
                    <ChevronRight className="size-5 shrink-0 text-input" aria-hidden />
                  </span>
                </Link>
              </li>
            );
          })}
        </ol>
      )}
    </>
  );
}
