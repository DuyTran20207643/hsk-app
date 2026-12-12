import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { PageTitle } from "@/components/app-shell/page-title";
import { ProgressBar } from "@/components/ios/progress-bar";
import { MockExamHistory, PaceCard, ReadinessStatusChip, type MockExamResult } from "@/components/progress/progress-cards";
import { ReadinessRing } from "@/components/progress/readiness-ring";
import { BehindAlert } from "@/components/goal/behind-alert";
import { ChangeGoalButton, GoalChangeProvider } from "@/components/goal/goal-change";
import { buttonVariants } from "@/components/ui/button";
import { getCurrentUser } from "@/lib/auth/session";
import { goalSuggestions, remainingByLevel } from "@/lib/goal-change-data";
import { getNextLesson } from "@/lib/lessons";
import { loadAllLevelLessons } from "@/lib/lessons-data";
import { shouldShowBehindAlert } from "@/lib/pace";
import { goalPace, loadLevelWordStats } from "@/lib/pace-data";
import { daysBetween, todayISO } from "@/lib/plan";
import { computeReadiness, MIN_SKILL_ANSWERS, READINESS_SKILL_LABEL, READY_PERCENT } from "@/lib/readiness";
import { createClient } from "@/lib/supabase/server";
import { cn } from "@/lib/utils";
import { analyzeWeaknesses, loadAnswerRecords, MIN_ANSWERS_FOR_ANALYSIS, percent } from "@/lib/weakness";
import { WeakGrammarList, type WeakGrammarRow } from "./weak-grammar-list";

export const metadata: Metadata = { title: "Lộ trình · Kim Bảng" };

/** Số điểm ngữ pháp yếu hiện tối đa */
const MAX_WEAK_GRAMMAR = 5;

// Trang Lộ trình (đường dẫn /progress; bố cục theo mockup docs/mockups/11-tien-do.png): mục tiêu và
// bảng Đổi mục tiêu, gợi ý khi chậm lộ trình (BR16), Chỉ số sẵn sàng (BR22), Từ vựng theo cấp,
// Bám lộ trình (BR23), Điểm thi thử (chỉ hiện khi đã thi), Ngữ pháp yếu. Mọi số liệu tính ở máy chủ.
// Danh sách bài học theo tuần ở trang Kiến thức (/roadmap).
export default function ProgressPage({ searchParams }: PageProps<"/progress">) {
  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-6">
      <Suspense fallback={<div className="h-96 animate-pulse rounded-[20px] bg-card/60" aria-busy="true" aria-label="Đang tải" />}>
        <ProgressLoader searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function ProgressLoader({ searchParams }: { searchParams: PageProps<"/progress">["searchParams"] }) {
  const user = await getCurrentUser();
  if (!user) redirect("/auth?next=/progress");

  const supabase = await createClient();
  const now = new Date();
  const today = todayISO(now);

  // Lọc user_id rõ ràng ở mọi bảng: quản trị viên được RLS cho đọc dữ liệu của mọi người
  const [params, goalResult, levelsResult, records, wordStats, examsResult, byLevel] = await Promise.all([
    searchParams,
    supabase
      .from("study_goals")
      .select("level_id, exam_date, daily_minutes, created_at")
      .eq("user_id", user.id)
      .eq("is_active", true)
      .maybeSingle(),
    supabase.from("hsk_levels").select("id, name, word_count, max_score, pass_score").order("id"),
    loadAnswerRecords(supabase, user.id, now),
    loadLevelWordStats(supabase, user.id),
    supabase
      .from("attempts")
      .select("id, submitted_at, total_score, exams!inner(title, level_id)")
      .eq("user_id", user.id)
      .eq("attempt_type", "exam")
      .eq("status", "submitted")
      .order("submitted_at", { ascending: false })
      .limit(10),
    loadAllLevelLessons(supabase, user.id),
  ]);
  const goal = goalResult.data;
  if (!goal && !goalResult.error) redirect("/onboarding");
  if (!goal || levelsResult.error) {
    console.error("[progress] Không tải được mục tiêu / cấp:", goalResult.error ?? levelsResult.error);
    return (
      <p role="alert" className="rounded-xl bg-red-fill px-4 py-3 text-subheadline text-destructive">
        Không tải được tiến độ. Bạn vui lòng tải lại trang.
      </p>
    );
  }
  if (examsResult.error) console.error("[progress] Không tải được lượt thi thử:", examsResult.error);

  const levels = levelsResult.data;
  const goalLevel = levels.find((l) => l.id === goal.level_id);
  const goalName = goalLevel?.name ?? `HSK ${goal.level_id}`;

  // BR22, BR23
  const readiness = records ? computeReadiness(records, goal.level_id, now) : null;
  const pace = wordStats ? goalPace(goal, wordStats, today) : null;
  const [, examMonth, examDay] = goal.exam_date.split("-");

  // Bảng Đổi mục tiêu và gợi ý khi chậm lộ trình (BR16). Thiếu số liệu bài / từ thì vẫn đổi được mục tiêu,
  // chỉ không có phần so sánh số bài, số từ còn lại.
  const remaining = byLevel && wordStats ? remainingByLevel(levels, byLevel, wordStats) : {};
  const suggestions = pace && wordStats ? goalSuggestions(goal, pace, wordStats, today) : {};
  const goalParam = typeof params.goal === "string" ? params.goal : undefined;
  const initialMode = goalParam === "increase" || goalParam === "postpone" || goalParam === "edit" ? goalParam : undefined;
  const behind = pace?.status === "behind" ? pace.days : 0;
  const showAlert = pace !== null && shouldShowBehindAlert(pace) && daysBetween(today, goal.exam_date) >= 0;
  const goalLessons = byLevel?.get(goal.level_id);
  const next = goalLessons ? getNextLesson(goalLessons.lessons, goalLessons.completedIds, goal.level_id) : null;

  // Ngữ pháp yếu: điểm yếu kiểu ngữ pháp (BR10) nặng nhất, để "Ôn ngay" mở được phiên Ôn điểm yếu
  const report = records ? analyzeWeaknesses(records, goal.level_id, now) : null;
  const weakGrammar = report?.status === "ok" ? report.weaknesses.filter((w) => w.target.kind === "grammar").slice(0, MAX_WEAK_GRAMMAR) : [];
  const grammarIds = weakGrammar.map((w) => w.target.value as number);
  const grammarResult = grammarIds.length
    ? await supabase.from("grammar_points").select("id, title").in("id", grammarIds)
    : { data: [] as { id: number; title: string }[], error: null };
  if (grammarResult.error) console.error("[progress] Không tải được tên ngữ pháp:", grammarResult.error);
  const grammarTitle = new Map((grammarResult.data ?? []).map((g) => [g.id, g.title]));
  const grammarRows: WeakGrammarRow[] = weakGrammar.map((w) => ({
    key: w.key,
    title: grammarTitle.get(w.target.value as number) ?? "Điểm ngữ pháp",
    wrongPercent: percent(w.wrongRate),
    answered: w.answered,
  }));

  // Thi thử của cấp mục tiêu, cũ trước mới sau
  const examResults: MockExamResult[] = (examsResult.data ?? [])
    .filter((a) => {
      const exam = a.exams as unknown as { level_id: number } | null;
      return exam?.level_id === goal.level_id && a.total_score !== null && a.submitted_at;
    })
    .reverse()
    .map((a) => {
      const exam = a.exams as unknown as { title: string };
      const [, m, d] = todayISO(new Date(a.submitted_at as string)).split("-");
      return { id: a.id, title: exam.title, date: `${d}/${m}`, score: Math.round(Number(a.total_score)) };
    });

  return (
    <GoalChangeProvider
      levels={levels.map((l) => ({ id: l.id, name: l.name }))}
      current={{ levelId: goal.level_id, examDate: goal.exam_date, dailyMinutes: goal.daily_minutes }}
      remainingByLevel={remaining}
      today={today}
      suggestions={suggestions}
      initialMode={initialMode}
    >
      <PageTitle
        eyebrow={`${goalName} · Thi ngày ${examDay}/${examMonth} · ${goal.daily_minutes} phút mỗi ngày`}
        title={
          <>
            <span lang="zh-CN" className="font-hanzi">
              计划
            </span>{" "}
            Lộ trình
          </>
        }
        subtitle="Sẵn sàng đi thi khi hoàn thành lộ trình học"
        actions={<ChangeGoalButton variant="tinted" />}
      />

      {showAlert && <BehindAlert daysBehind={behind} today={today} nextLessonHref={next ? `/lessons/${next.lesson.id}` : null} />}

      <div className="grid gap-4 lg:grid-cols-2">
        {/* Chỉ số sẵn sàng */}
        <section
          aria-labelledby="readiness-heading"
          className="flex flex-col gap-5 rounded-[20px] border border-line-card bg-card p-5 sm:flex-row sm:items-start sm:p-6"
        >
          <div className="flex flex-col items-center gap-2 sm:pt-2">
            <ReadinessRing percent={readiness?.percent ?? null} />
            {readiness && <ReadinessStatusChip status={readiness.status} />}
          </div>
          <div className="flex min-w-0 flex-1 flex-col gap-4">
            <h2 id="readiness-heading" className="text-title3">
              Chỉ số sẵn sàng
            </h2>
            {readiness ? (
              <ul className="flex flex-col gap-3.5">
                {readiness.skills.map((s) => {
                  const name = READINESS_SKILL_LABEL[s.skill];
                  const enough = s.percent !== null;
                  return (
                    <li key={s.skill} className={cn("flex flex-col gap-1.5", !enough && "text-muted-foreground")}>
                      <div className="flex items-baseline justify-between gap-3">
                        <span className="text-body">
                          {name}{" "}
                          <span className="text-footnote text-muted-foreground tabular-nums">· {s.answered} câu</span>
                        </span>
                        <span className="text-headline tabular-nums">{enough ? `${s.percent}%` : "Chưa đủ dữ liệu"}</span>
                      </div>
                      <ProgressBar
                        value={enough ? (s.percent ?? 0) : s.answered}
                        max={enough ? 100 : MIN_SKILL_ANSWERS}
                        muted={!enough}
                        label={enough ? `Tỷ lệ đúng phần ${name}` : `Số câu đã làm phần ${name}`}
                        valueText={enough ? `${s.percent}%` : `${s.answered} trên ${MIN_SKILL_ANSWERS} câu cần có`}
                      />
                      {!enough && (
                        <Link
                          href={`/review?level=${goal.level_id}#skill-${s.skill}`}
                          className={cn(buttonVariants({ variant: "plain", size: "sm" }), "-ml-[18px] w-fit")}
                        >
                          Làm thêm {s.missing} câu {name}
                        </Link>
                      )}
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p role="alert" className="text-subheadline text-destructive">
                Chưa tải được kết quả làm bài. Bạn vui lòng tải lại trang.
              </p>
            )}
            <p className="text-footnote text-muted-foreground">
              Tính trên câu trả lời 30 ngày gần nhất ở {goalName}; câu đúng nhưng đánh dấu chưa chắc tính là sai. Mỗi kỹ năng cần ít
              nhất {MIN_SKILL_ANSWERS} câu. Ngưỡng đạt {READY_PERCENT}%.
            </p>
          </div>
        </section>

        {/* Từ vựng theo cấp */}
        <section aria-labelledby="vocab-levels-heading" className="flex flex-col gap-4 rounded-[20px] border border-line-card bg-card p-5 sm:p-6">
          <h2 id="vocab-levels-heading" className="text-title3">
            Từ vựng theo cấp
          </h2>
          {wordStats ? (
            <ul className="flex flex-col gap-4">
              {levels.map((level) => {
                const s = wordStats[level.id] ?? { total: 0, learned: 0, mastered: 0 };
                const learning = Math.max(s.learned - s.mastered, 0);
                const notYet = Math.max(s.total - s.learned, 0);
                return (
                  <li key={level.id} className="flex flex-col gap-1.5">
                    <div className="flex items-baseline justify-between gap-3">
                      <span className="text-body">Từ cấp {level.name}</span>
                      <span className="text-headline tabular-nums">
                        {s.mastered} / {s.total}
                      </span>
                    </div>
                    <StackedBar mastered={s.mastered} learning={learning} total={s.total} name={level.name} />
                    <p className="text-footnote text-muted-foreground tabular-nums">
                      Đã thuộc {s.mastered} · Đang học {learning} · Chưa học {notYet}
                    </p>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p role="alert" className="text-subheadline text-destructive">
              Chưa tải được số từ. Bạn vui lòng tải lại trang.
            </p>
          )}
          <p className="mt-auto text-footnote text-muted-foreground">
            Đã thuộc: khoảng cách ôn từ 21 ngày trở lên. Đang học: đã có trong bộ ôn tập.
          </p>
        </section>

        <MockExamHistory
          results={examResults}
          maxScore={Number(goalLevel?.max_score ?? 300)}
          passScore={goalLevel?.pass_score === null || goalLevel?.pass_score === undefined ? null : Number(goalLevel.pass_score)}
        />

        <PaceCard pace={pace} />
      </div>

      {/* Ngữ pháp yếu */}
      <section aria-labelledby="weak-grammar-heading" className="flex flex-col gap-2">
        <div className="flex items-baseline justify-between gap-3 px-1">
          <h2 id="weak-grammar-heading" className="text-title2">
            Ngữ pháp cần ôn
          </h2>
          <Link href="/grammar" className={buttonVariants({ variant: "plain", size: "sm" })}>
            Ngữ pháp
          </Link>
        </div>
        {grammarRows.length > 0 ? (
          <WeakGrammarList rows={grammarRows} />
        ) : (
          <p className="rounded-[20px] border border-line-card bg-card p-5 text-subheadline text-muted-foreground">
            {!report
              ? "Chưa tải được kết quả làm bài."
              : report.status === "not_enough_data"
                ? `Bạn cần làm ít nhất ${MIN_ANSWERS_FOR_ANALYSIS} câu ${goalName} trong 30 ngày để tìm điểm yếu (đã làm ${report.answered} câu).`
                : "Chưa có điểm ngữ pháp nào sai nhiều. Bạn giữ phong độ nhé."}
          </p>
        )}
      </section>
    </GoalChangeProvider>
  );
}

/** Thanh chồng: đã thuộc (chu sa) + đang học (chu sa nhạt) trên tổng số từ của cấp */
function StackedBar({ mastered, learning, total, name }: { mastered: number; learning: number; total: number; name: string }) {
  const pct = (n: number) => (total > 0 ? `${Math.min((n / total) * 100, 100)}%` : "0%");
  return (
    <div
      role="img"
      aria-label={`${name}: đã thuộc ${mastered}, đang học ${learning}, trên tổng ${total} từ`}
      className="flex h-2 overflow-hidden rounded-full bg-muted"
    >
      <div className="h-full bg-primary" style={{ width: pct(mastered) }} />
      <div className="h-full bg-primary/35" style={{ width: pct(learning) }} />
    </div>
  );
}
