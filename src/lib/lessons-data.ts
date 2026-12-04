// Đọc danh sách bài học của một cấp kèm tiến độ của học viên (dùng ở máy chủ).
// Quy tắc thứ tự và "bài tiếp theo" nằm ở src/lib/lessons.ts (hàm thuần, có bài test).
import { sortLessons, type LessonSummary } from "@/lib/lessons";
import type { createClient } from "@/lib/supabase/server";

type Supabase = Awaited<ReturnType<typeof createClient>>;

export type LessonProgress = {
  status: "in_progress" | "completed";
  bestScore: number | null;
  cardsSeen: number;
  completedAt: string | null;
};

export type LevelLessons<T extends LessonSummary = LessonSummary> = {
  /** Bài công khai của cấp, đã xếp theo thứ tự */
  lessons: T[];
  progress: Map<string, LessonProgress>;
  completedIds: Set<string>;
};

/** null khi lỗi tải (đã ghi log) */
export async function loadLevelLessons(supabase: Supabase, userId: string, levelId: number): Promise<LevelLessons | null> {
  // Lọc user_id và is_published rõ ràng: quản trị viên được RLS cho đọc mọi bài và tiến độ của mọi người
  const [lessonsResult, progressResult] = await Promise.all([
    supabase
      .from("lessons")
      .select("id, level_id, title, sort_order, is_published")
      .eq("level_id", levelId)
      .eq("is_published", true)
      .limit(1000),
    supabase
      .from("lesson_progress")
      .select("lesson_id, status, best_score, cards_seen, completed_at, lessons!inner(level_id)")
      .eq("user_id", userId)
      .eq("lessons.level_id", levelId)
      .limit(1000),
  ]);
  if (lessonsResult.error || progressResult.error) {
    console.error("[lessons] Không tải được danh sách bài học:", lessonsResult.error ?? progressResult.error);
    return null;
  }

  const lessons = sortLessons(
    (lessonsResult.data ?? []).map((row) => ({
      id: row.id as string,
      levelId: row.level_id as number,
      title: row.title as string,
      sortOrder: row.sort_order as number | null,
      isPublished: row.is_published as boolean,
    })),
  );
  const progress = new Map<string, LessonProgress>(
    (progressResult.data ?? []).map((row) => [
      row.lesson_id as string,
      {
        status: row.status === "completed" ? "completed" : "in_progress",
        bestScore: row.best_score === null ? null : Number(row.best_score),
        cardsSeen: Number(row.cards_seen ?? 0),
        completedAt: (row.completed_at as string | null) ?? null,
      },
    ]),
  );
  const completedIds = new Set([...progress].filter(([, p]) => p.status === "completed").map(([id]) => id));
  return { lessons, progress, completedIds };
}

export type RoadmapLesson = LessonSummary & { topicName: string | null; wordCount: number };

/**
 * Mọi bài công khai của mọi cấp kèm số từ của bài và tiến độ của học viên, chia theo cấp
 * (màn Lộ trình: danh sách bài của cấp mục tiêu, số từ còn lại của từng cấp cho bảng Đổi mục tiêu).
 * null khi lỗi tải (đã ghi log).
 */
export async function loadAllLevelLessons(
  supabase: Supabase,
  userId: string,
): Promise<Map<number, LevelLessons<RoadmapLesson>> | null> {
  const [lessonsResult, progressResult] = await Promise.all([
    supabase
      .from("lessons")
      .select("id, level_id, title, sort_order, is_published, topics(name), lesson_items(count)")
      .eq("is_published", true)
      .eq("lesson_items.item_type", "word")
      .limit(2000),
    supabase
      .from("lesson_progress")
      .select("lesson_id, status, best_score, cards_seen, completed_at")
      .eq("user_id", userId)
      .limit(2000),
  ]);
  if (lessonsResult.error || progressResult.error) {
    console.error("[lessons] Không tải được bài học cho lộ trình:", lessonsResult.error ?? progressResult.error);
    return null;
  }

  const progress = new Map<string, LessonProgress>(
    (progressResult.data ?? []).map((row) => [
      row.lesson_id as string,
      {
        status: row.status === "completed" ? "completed" : "in_progress",
        bestScore: row.best_score === null ? null : Number(row.best_score),
        cardsSeen: Number(row.cards_seen ?? 0),
        completedAt: (row.completed_at as string | null) ?? null,
      },
    ]),
  );

  const byLevel = new Map<number, LevelLessons<RoadmapLesson>>();
  for (const row of lessonsResult.data ?? []) {
    const topic = row.topics as unknown as { name: string } | { name: string }[] | null;
    const items = row.lesson_items as unknown as { count: number }[] | null;
    const lesson: RoadmapLesson = {
      id: row.id as string,
      levelId: row.level_id as number,
      title: row.title as string,
      sortOrder: row.sort_order as number | null,
      isPublished: row.is_published as boolean,
      topicName: (Array.isArray(topic) ? topic[0]?.name : topic?.name) ?? null,
      wordCount: Number(items?.[0]?.count ?? 0),
    };
    let level = byLevel.get(lesson.levelId);
    if (!level) {
      level = { lessons: [], progress: new Map(), completedIds: new Set() };
      byLevel.set(lesson.levelId, level);
    }
    level.lessons.push(lesson);
    const p = progress.get(lesson.id);
    if (p) {
      level.progress.set(lesson.id, p);
      if (p.status === "completed") level.completedIds.add(lesson.id);
    }
  }
  for (const level of byLevel.values()) level.lessons = sortLessons(level.lessons);
  return byLevel;
}
