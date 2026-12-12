import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { Target, TriangleAlert } from "lucide-react";
import { PageTitle } from "@/components/app-shell/page-title";
import { BehindAlert } from "@/components/goal/behind-alert";
import { PracticeOverviewCard, type PracticeRow } from "@/components/progress/progress-cards";
import { buttonVariants } from "@/components/ui/button";
import { getCurrentUser } from "@/lib/auth/session";
import { pickCharacterOfDay, pickFalseFriendOfDay } from "@/lib/daily";
import { getLevelOptions, getTopicOptions } from "@/lib/lookups";
import { getNextLesson } from "@/lib/lessons";
import { loadLevelLessons } from "@/lib/lessons-data";
import { shouldShowBehindAlert, todayNewWords } from "@/lib/pace";
import { countWordsLearnedToday, goalPace } from "@/lib/pace-data";
import { loadGrammarProgress } from "@/lib/grammar-progress";
import { loadPracticeCounts } from "@/lib/practice-overview";
import { formatWeekdayVN, roadmapProgress, todayISO } from "@/lib/plan";
import { sessionLabel } from "@/lib/practice/session";
import { createClient } from "@/lib/supabase/server";
import { cn } from "@/lib/utils";
import { analyzeWeaknesses, loadAnswerRecords, percent } from "@/lib/weakness";
import { toWordRow, WORD_COLUMNS } from "@/lib/words/word-input";
import { weaknessLabel } from "../review/weakness-labels";
import { CharacterOfDayCard, FalseFriendCard, TodayTasks, type TodayTask } from "./home-widgets";

export const metadata: Metadata = { title: "Trang chủ · Kim Bảng" };

// Trang chủ (mockup docs/mockups/04-trang-chu.png). Chỉ gồm các khối đã có dữ liệu thật:
// đếm ngược, từ vựng, việc hôm nay, chữ của ngày, từ dễ nhầm hôm nay.
export default function HomePage() {
  return (
    <div className="flex flex-col gap-6">
      {/* Đọc phiên đăng nhập (cookie) nên phải nằm trong Suspense */}
      <Suspense fallback={<HomeSkeleton />}>
        <HomeLoader />
      </Suspense>
    </div>
  );
}

async function HomeLoader() {
  const user = await getCurrentUser();
  if (!user) redirect("/auth?next=/home");

  const supabase = await createClient();
  const now = new Date();
  const today = todayISO(now);

  // Mọi truy vấn chạy cùng lúc. Lọc user_id rõ ràng: quản trị viên được RLS cho đọc dữ liệu của mọi người.
  const [levels, topics, goalResult, wordsResult, cardsResult, records, inProgressResult, grammarResult] =
    await Promise.all([
      getLevelOptions(),
      getTopicOptions(),
      supabase
        .from("study_goals")
        .select("level_id, exam_date, daily_minutes, created_at")
        .eq("user_id", user.id)
        .eq("is_active", true)
        .maybeSingle(),
      // Toàn bộ từ đang dùng (HSK 1–3, vài trăm từ): đủ để đếm tổng số từ và chọn chữ của ngày
      supabase.from("words").select(WORD_COLUMNS).eq("status", "active").order("level_id").order("id").limit(5000),
      supabase
        .from("srs_cards")
        .select("word_id, due_date, words!inner(status)")
        .eq("user_id", user.id)
        .eq("words.status", "active")
        .limit(5000),
      loadAnswerRecords(supabase, user.id, now),
      supabase
        .from("attempts")
        .select("id, attempt_type, config, question_ids, answers(count)")
        .eq("user_id", user.id)
        .eq("status", "in_progress")
        .in("attempt_type", ["practice", "mixed", "weakness"])
        .is("config->>tag", null)
        .order("started_at", { ascending: false })
        .limit(1)
        .maybeSingle(),
      supabase.from("grammar_points").select("id, title").limit(1000),
    ]);
  for (const [name, result] of [
    ["mục tiêu", goalResult],
    ["từ vựng", wordsResult],
    ["thẻ từ", cardsResult],
    ["phiên đang làm", inProgressResult],
    ["ngữ pháp", grammarResult],
  ] as const) {
    if (result.error) console.error(`[home] Không tải được ${name}:`, result.error);
  }

  // Chưa có mục tiêu đang áp dụng thì đi đặt mục tiêu (không chuyển khi chỉ là lỗi tải)
  const goal = goalResult.data;
  if (!goal && !goalResult.error) redirect("/onboarding");
  if (!goal) {
    return (
      <p role="alert" className="rounded-xl bg-red-fill px-4 py-3 text-subheadline text-destructive">
        Không tải được mục tiêu ôn thi. Bạn vui lòng tải lại trang.
      </p>
    );
  }

  const levelName = (id: number) => levels.find((l) => l.id === id)?.name ?? `HSK ${id}`;
  const goalLevel = goal.level_id;
  const goalName = levelName(goalLevel);
  const [, examMonth, examDay] = goal.exam_date.split("-");
  const progress = roadmapProgress(todayISO(new Date(goal.created_at)), goal.exam_date, today);

  // Từ vựng
  const words = (wordsResult.data ?? []).map(toWordRow);
  // Đếm riêng cấp mục tiêu (giống trang Lộ trình và BR23): từ đang dùng của cấp và số từ đã có trong bộ ôn tập
  const goalWordIds = new Set(words.filter((w) => w.levelId === goalLevel).map((w) => w.id));
  const cards = cardsResult.data ?? [];
  const dueDates: Record<string, string> = {};
  for (const card of cards) dueDates[card.word_id] = card.due_date;
  const due = cards.filter((c) => c.due_date <= today).length;
  const goalCards = cards.filter((c) => goalWordIds.has(c.word_id));

  // Điểm yếu nặng nhất (cấp mục tiêu, 30 ngày qua)
  const report = records ? analyzeWeaknesses(records, goalLevel, now) : null;
  const topWeakness = report?.status === "ok" ? report.weaknesses[0] : undefined;
  const topicName = new Map(topics.map((t) => [t.id, t.name]));
  const grammarName = new Map((grammarResult.data ?? []).map((g) => [g.id, g.title]));

  // Bài tiếp theo của lộ trình (bài đầu tiên chưa hoàn thành ở cấp mục tiêu)
  const [levelLessons, practiceCounts, learnedToday, grammarProgress] = await Promise.all([
    loadLevelLessons(supabase, user.id, goalLevel),
    loadPracticeCounts(supabase, user.id, goalLevel),
    countWordsLearnedToday(supabase, user.id, goalLevel, today),
    loadGrammarProgress(supabase, user.id, goalLevel),
  ]);
  const nextLesson = levelLessons ? getNextLesson(levelLessons.lessons, levelLessons.completedIds, goalLevel) : null;
  // BR23 / BR16: chậm lộ trình từ 3 ngày thì gợi ý cách bắt kịp (giống màn Lộ trình).
  // Đếm từ dữ liệu đã tải ở trên: từ đang dùng của cấp mục tiêu, và số từ đó đang có trong bộ ôn tập.
  const pace =
    wordsResult.error || cardsResult.error
      ? null
      : goalPace(
          goal,
          { [goalLevel]: { total: goalWordIds.size, learned: goalCards.length } },
          today,
        );

  // Số từ mới còn lại hôm nay (theo lộ trình, trừ từ của các bài học hoàn thành hôm nay)
  const newWordsText =
    wordsResult.error || cardsResult.error || learnedToday === null
      ? null
      : newWordsLine(
          todayNewWords({
            today,
            examDate: goal.exam_date,
            dailyMinutes: goal.daily_minutes,
            totalWords: goalWordIds.size,
            learnedWords: goalCards.length,
            learnedToday,
          }),
          goalName,
        );

  // Luyện đề: kỹ năng dẫn tới đúng phần trên trang Ôn tập, đề thi thử dẫn tới trang Thi thử
  const practiceRows: PracticeRow[] | null = practiceCounts && [
    { key: "listening", label: "Kỹ năng nghe", ...practiceCounts.listening, href: `/review?level=${goalLevel}#skill-listening` },
    { key: "reading", label: "Kỹ năng đọc", ...practiceCounts.reading, href: `/review?level=${goalLevel}#skill-reading` },
    { key: "writing", label: "Kỹ năng viết", ...practiceCounts.writing, href: `/review?level=${goalLevel}#skill-writing` },
    { key: "exam", label: "Đề thi thử", ...practiceCounts.exam, href: "/exams" },
  ];

  // Việc hôm nay: phiên đang dở lên đầu
  const tasks: TodayTask[] = [];
  const inProgress = inProgressResult.data;
  if (inProgress) {
    const answered = (inProgress.answers as unknown as { count: number }[] | null)?.[0]?.count ?? 0;
    const configLevel = (inProgress.config as { level_id?: unknown } | null)?.level_id;
    tasks.push({
      kind: "link",
      key: "resume",
      href: `/practice/${inProgress.id}`,
      badge: "继续",
      title: "Tiếp tục bài đang làm dở",
      subtitle: [
        sessionLabel(inProgress.attempt_type, inProgress.config),
        typeof configLevel === "number" ? levelName(configLevel) : null,
        `đã làm ${answered} / ${inProgress.question_ids.length} câu`,
      ]
        .filter(Boolean)
        .join(" · "),
      action: "Tiếp tục",
    });
  }
  if (nextLesson) {
    const started = levelLessons?.progress.has(nextLesson.lesson.id) ?? false;
    tasks.push({
      kind: "link",
      key: "lesson",
      href: `/lessons/${nextLesson.lesson.id}`,
      badge: "学",
      title: `Bài ${nextLesson.number} · ${nextLesson.lesson.title}`,
      subtitle: `xuéxí · bài học ${goalName}${started ? " · đang học dở" : ""}`,
      action: started ? "Học tiếp" : "Bắt đầu",
    });
  }
  if (!cardsResult.error && due > 0) {
    tasks.push({
      kind: "link",
      key: "flashcards",
      href: "/flashcards",
      badge: "复习",
      title: `Ôn ${due} thẻ từ đến hạn`,
      subtitle: "fùxí · ôn tập ngắt quãng",
      action: "Bắt đầu",
    });
  }
  tasks.push({
    kind: "mixed",
    key: "mixed",
    level: goalLevel,
    badge: "综合",
    title: `Ôn tổng hợp ${goalName} · 30 câu`,
    subtitle: "zōnghé · trộn mọi dạng câu, không tính giờ",
    action: "Bắt đầu",
  });
  if (topWeakness) {
    const label = weaknessLabel(topWeakness.target, topicName, grammarName);
    tasks.push({
      kind: "weakness",
      key: "weakness",
      target: topWeakness.key,
      badge: "练习",
      title: `Ôn điểm yếu: ${label.name}`,
      subtitle: `liànxí · ${label.kind.toLowerCase()} · sai ${percent(topWeakness.wrongRate)}% · 10 câu`,
      action: "Bắt đầu",
    });
  }

  // Chữ của ngày, từ dễ nhầm hôm nay: giống nhau với mọi học viên cùng cấp trong cùng ngày
  const characterOfDay = pickCharacterOfDay(words, goalLevel, today);
  const falseFriend = pickFalseFriendOfDay(words, goalLevel, today);
  const levelNames = Object.fromEntries(levels.map((l) => [l.id, l.name]));
  const compoundLevels = characterOfDay ? [...new Set(characterOfDay.compounds.map((w) => w.levelId))].sort() : [];

  return (
    <>
      <PageTitle
        eyebrow={formatWeekdayVN(now)}
        title={user.displayName?.trim() ? `Chào ${user.displayName.trim()}` : "Chào bạn"}
        actions={
          <Link
            href="/progress"
            aria-label={`Mục tiêu: ${goalName}, thi ngày ${examDay}/${examMonth}. Xem lộ trình`}
            className="flex min-h-11 items-center gap-2 rounded-full bg-secondary px-4 text-subheadline font-semibold text-primary outline-none hover:opacity-80 focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            <Target className="size-5" aria-hidden />
            {goalName} · Thi ngày {examDay}/{examMonth}
          </Link>
        }
      />

      {pace && shouldShowBehindAlert(pace) && goal.exam_date >= today && (
        <BehindAlert
          daysBehind={pace.days}
          today={today}
          nextLessonHref={nextLesson ? `/lessons/${nextLesson.lesson.id}` : null}
        />
      )}

      {/* Cột trái: Kỳ thi, Luyện đề; cột phải: Kiến thức cần học kéo dài hết hai hàng */}
      <div className="grid gap-4 sm:grid-cols-2">
        <CountdownCard goalName={goalName} progress={progress} />
        <KnowledgeCard
          goalName={goalName}
          lessons={levelLessons ? { learned: levelLessons.completedIds.size, total: levelLessons.lessons.length } : null}
          words={cardsResult.error || wordsResult.error ? null : { learned: goalCards.length, total: goalWordIds.size }}
          grammar={grammarProgress}
          newWordsText={newWordsText}
        />
        <PracticeOverviewCard rows={practiceRows} />
      </div>

      <section aria-labelledby="today-heading" className="flex flex-col gap-2">
        <div className="flex items-baseline justify-between gap-3 px-1">
          <h2 id="today-heading" className="text-title2">
            Việc hôm nay
          </h2>
          <span className="text-subheadline text-muted-foreground tabular-nums">{tasks.length} việc</span>
        </div>
        <TodayTasks tasks={tasks} />
        {!records && (
          <p className="px-1 text-footnote text-muted-foreground">
            Chưa tải được kết quả luyện tập nên chưa gợi ý được điểm yếu.
          </p>
        )}
      </section>

      {characterOfDay && (
        <CharacterOfDayCard
          character={characterOfDay.character}
          compounds={characterOfDay.compounds}
          compoundLevelText={levelRangeText(compoundLevels, levelNames)}
          dueDates={dueDates}
          levelNames={levelNames}
          today={today}
        />
      )}

      {falseFriend && <FalseFriendCard word={falseFriend} />}
    </>
  );
}

/** [1, 2, 3] → "HSK 1–3"; [2] → "HSK 2" */
function levelRangeText(levelIds: number[], names: Record<number, string>): string {
  if (levelIds.length === 0) return "";
  const first = levelIds[0];
  const last = levelIds[levelIds.length - 1];
  if (first === last) return names[first] ?? `HSK ${first}`;
  return `HSK ${first}–${last}`;
}

function CountdownCard({ goalName, progress }: { goalName: string; progress: ReturnType<typeof roadmapProgress> }) {
  const { daysLeft, dayNumber, totalDays, fraction, urgent } = progress;
  return (
    <section
      aria-labelledby="countdown-heading"
      className={cn(
        "flex flex-col gap-4 rounded-[20px] p-5",
        // Còn từ 7 ngày trở xuống: nền thường để chữ số màu đỏ đọc rõ
        urgent ? "bg-card" : "bg-primary text-primary-foreground",
      )}
    >
      <div className="flex items-center justify-between gap-3">
        <h2 id="countdown-heading" className="text-headline">
          <span lang="zh-CN" className="font-hanzi">
            考试
          </span>{" "}
          · Kỳ thi {goalName}
        </h2>
        <Link
          href="/progress"
          className={
            urgent
              ? buttonVariants({ variant: "gray", size: "sm" })
              : "flex min-h-11 shrink-0 items-center rounded-[10px] bg-primary-foreground px-[18px] text-subheadline font-semibold text-primary outline-none transition-opacity hover:opacity-90 focus-visible:ring-3 focus-visible:ring-primary-foreground/60"
          }
        >
          Xem lộ trình
        </Link>
      </div>
      <p className="flex flex-wrap items-baseline gap-2">
        {daysLeft > 0 ? (
          <>
            <span className={cn("text-[3.5rem] leading-none font-bold tabular-nums", urgent && "text-destructive")}>
              {daysLeft}
            </span>
            <span className="text-title3">ngày nữa</span>
          </>
        ) : (
          <span className={cn("text-title1", urgent && "text-destructive")}>
            {daysLeft === 0 ? "Hôm nay là ngày thi" : "Đã qua ngày thi"}
          </span>
        )}
      </p>
      {urgent && (
        <p className="flex items-center gap-2 text-subheadline font-semibold text-destructive">
          <TriangleAlert className="size-5 shrink-0" aria-hidden />
          {daysLeft >= 0 ? "Sắp đến ngày thi, bạn tập trung ôn điểm yếu và thi thử nhé." : "Bạn đặt mục tiêu mới để tiếp tục ôn nhé."}
        </p>
      )}
      <div className="flex flex-col gap-2">
        <div
          role="progressbar"
          aria-label="Tiến độ lộ trình"
          aria-valuemin={1}
          aria-valuemax={totalDays}
          aria-valuenow={dayNumber}
          className={cn("h-1.5 overflow-hidden rounded-full", urgent ? "bg-muted" : "bg-primary-foreground/30")}
        >
          <div
            className={cn("h-full rounded-full", urgent ? "bg-destructive" : "bg-primary-foreground")}
            style={{ width: `${Math.round(fraction * 100)}%` }}
          />
        </div>
        <p className={cn("text-subheadline tabular-nums", urgent && "text-muted-foreground")}>
          Ngày {dayNumber} / {totalDays} của lộ trình
        </p>
      </div>
    </section>
  );
}

type Count = { learned: number; total: number } | null;

/**
 * Kiến thức cần học ở cấp mục tiêu: bài học đã hoàn thành, từ đã có trong bộ ôn tập (giống BR23),
 * điểm ngữ pháp đã làm câu hỏi (src/lib/grammar-progress.ts), mỗi phần trên tổng số của cấp.
 */
function KnowledgeCard({
  goalName,
  lessons,
  words,
  grammar,
  newWordsText,
}: {
  goalName: string;
  lessons: Count;
  words: Count;
  grammar: Count;
  /** "Hôm nay còn n từ mới chưa học"…; null khi chưa tải được */
  newWordsText: string | null;
}) {
  return (
    <section
      aria-labelledby="knowledge-heading"
      className="flex flex-col gap-5 rounded-[20px] border border-line-card bg-card p-5 sm:row-span-2"
    >
      <h2 id="knowledge-heading" className="text-headline">
        Kiến thức cần học
      </h2>
      <KnowledgeRow
        label="Bài học"
        unit="bài học cần học"
        count={lessons}
        goalName={goalName}
        href="/roadmap"
        linkLabel="Xem bài học"
      />
      <KnowledgeRow
        label="Từ vựng"
        unit="từ vựng cần học"
        count={words}
        goalName={goalName}
        href="/vocab"
        linkLabel="Mở sổ từ"
        note={newWordsText ?? "Chưa tải được số từ mới hôm nay"}
      />
      <KnowledgeRow
        label="Ngữ pháp"
        unit="điểm ngữ pháp cần học"
        count={grammar}
        goalName={goalName}
        href="/grammar"
        linkLabel="Xem ngữ pháp"
        note="Tính là đã học khi bạn đã làm câu hỏi về điểm ngữ pháp đó"
      />
    </section>
  );
}

function KnowledgeRow({
  label,
  unit,
  count,
  goalName,
  href,
  linkLabel,
  note,
}: {
  label: string;
  unit: string;
  count: Count;
  goalName: string;
  href: string;
  linkLabel: string;
  note?: string;
}) {
  const fraction = count && count.total > 0 ? Math.min(count.learned / count.total, 1) : 0;
  return (
    <div className="flex flex-col gap-2 border-t border-border pt-4 first-of-type:border-t-0 first-of-type:pt-0">
      <div className="flex items-center justify-between gap-3">
        <h3 className="text-subheadline font-semibold text-muted-foreground">{label}</h3>
        <Link href={href} className={cn(buttonVariants({ variant: "plain", size: "sm" }), "-my-2 -mr-[18px]")}>
          {linkLabel}
        </Link>
      </div>
      <p className="flex flex-wrap items-baseline gap-1.5">
        <span className="text-[2.25rem] leading-none font-bold tabular-nums">{count?.learned ?? "—"}</span>
        <span className="text-body text-muted-foreground tabular-nums">
          / {count?.total ?? "—"} {unit}
        </span>
      </p>
      <div
        role="progressbar"
        aria-label={`${label} đã học trên tổng số của ${goalName}`}
        aria-valuemin={0}
        aria-valuemax={count?.total ?? 0}
        aria-valuenow={count?.learned ?? 0}
        className="h-1.5 overflow-hidden rounded-full bg-muted"
      >
        <div className="h-full rounded-full bg-primary" style={{ width: `${Math.round(fraction * 100)}%` }} />
      </div>
      {count === null ? (
        <p className="text-subheadline text-muted-foreground">Chưa tải được số liệu</p>
      ) : count.total === 0 ? (
        <p className="text-subheadline text-muted-foreground">{goalName} chưa có {label.toLowerCase()} nào</p>
      ) : (
        note && <p className="text-subheadline text-muted-foreground tabular-nums">{note}</p>
      )}
    </div>
  );
}

/** Dòng số từ mới hôm nay trên khối Từ vựng */
function newWordsLine(state: ReturnType<typeof todayNewWords>, goalName: string): string {
  if (state.status === "learn") return `Hôm nay còn ${state.count} từ mới chưa học`;
  if (state.status === "done") return "Hôm nay bạn đã học đủ từ mới";
  if (state.status === "final_review") return "Giai đoạn ôn cuối: không học thêm từ mới";
  return `Bạn đã học hết từ ${goalName}`;
}

function HomeSkeleton() {
  return (
    <div aria-busy="true" aria-label="Đang tải" className="flex flex-col gap-6">
      <div className="h-16 w-64 animate-pulse rounded-xl bg-card/60" />
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="h-48 animate-pulse rounded-[20px] bg-card/60" />
        <div className="h-48 animate-pulse rounded-[20px] bg-card/60" />
      </div>
      <div className="h-48 animate-pulse rounded-[20px] bg-card/60" />
    </div>
  );
}
