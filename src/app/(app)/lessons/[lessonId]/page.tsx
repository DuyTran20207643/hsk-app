import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound, redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/session";
import { getNextLesson } from "@/lib/lessons";
import { loadLevelLessons } from "@/lib/lessons-data";
import { getLevelOptions } from "@/lib/lookups";
import { createClient } from "@/lib/supabase/server";
import { toWordRow, WORD_COLUMNS, type WordRow } from "@/lib/words/word-input";
import { LessonPlayer } from "./lesson-player";

export const metadata: Metadata = { title: "Bài học · Kim Bảng" };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Học một bài theo lộ trình: Phần 1 – Từ mới (từng thẻ), Phần 2 – Luyện tập (PracticeSession),
// màn hoàn thành (điểm, số từ thêm vào bộ ôn tập, bài tiếp theo). Thoát giữa chừng thì lần sau học tiếp.
export default function LessonPage({ params }: PageProps<"/lessons/[lessonId]">) {
  return (
    <Suspense fallback={<div className="mx-auto h-96 w-full max-w-3xl animate-pulse rounded-[20px] bg-card/60" aria-busy="true" aria-label="Đang tải" />}>
      <LessonLoader params={params} />
    </Suspense>
  );
}

async function LessonLoader({ params }: Pick<PageProps<"/lessons/[lessonId]">, "params">) {
  const { lessonId } = await params;
  const user = await getCurrentUser();
  if (!user) redirect(`/auth?next=/lessons/${lessonId}`);
  if (!UUID.test(lessonId)) notFound();

  const supabase = await createClient();
  const [lessonResult, itemsResult, progressResult] = await Promise.all([
    supabase.from("lessons").select("id, title, level_id, is_published").eq("id", lessonId).eq("is_published", true).maybeSingle(),
    supabase
      .from("lesson_items")
      .select(`item_type, sort_order, words(${WORD_COLUMNS}), questions(status)`)
      .eq("lesson_id", lessonId)
      .order("sort_order")
      .limit(500),
    supabase
      .from("lesson_progress")
      .select("status, best_score, cards_seen")
      .eq("user_id", user.id)
      .eq("lesson_id", lessonId)
      .maybeSingle(),
  ]);
  for (const result of [lessonResult, itemsResult, progressResult]) {
    if (result.error) console.error("[lessons] Không tải được bài học:", result.error);
  }
  const lesson = lessonResult.data;
  if (!lesson) {
    if (lessonResult.error) throw new Error("Không tải được bài học");
    notFound();
  }

  const items = itemsResult.data ?? [];
  const words: WordRow[] = items
    .filter((i) => i.item_type === "word" && i.words)
    .map((i) => toWordRow(i.words as unknown as Parameters<typeof toWordRow>[0]))
    .filter((w) => w.status === "active");
  const questionCount = items.filter(
    (i) => i.item_type === "question" && (i.questions as unknown as { status: string } | null)?.status === "active",
  ).length;

  const [levels, levelLessons] = await Promise.all([getLevelOptions(), loadLevelLessons(supabase, user.id, lesson.level_id)]);
  const ordered = levelLessons?.lessons ?? [];
  const position = ordered.findIndex((l) => l.id === lesson.id);
  // Bài tiếp theo sau khi hoàn thành bài này (không khóa bài: gợi ý bài đầu tiên chưa hoàn thành)
  const next = levelLessons
    ? getNextLesson(ordered, new Set([...levelLessons.completedIds, lesson.id]), lesson.level_id)
    : null;

  const progress = progressResult.data;
  return (
    <LessonPlayer
      key={lesson.id}
      lesson={{
        id: lesson.id,
        title: lesson.title,
        number: position === -1 ? null : position + 1,
        levelName: levels.find((l) => l.id === lesson.level_id)?.name ?? `HSK ${lesson.level_id}`,
      }}
      words={words}
      questionCount={questionCount}
      progress={
        progress
          ? {
              completed: progress.status === "completed",
              bestScore: progress.best_score === null ? null : Number(progress.best_score),
              cardsSeen: Number(progress.cards_seen ?? 0),
            }
          : null
      }
      nextLesson={next ? { id: next.lesson.id, title: next.lesson.title, number: next.number } : null}
    />
  );
}
