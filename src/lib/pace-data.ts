// Số liệu cho BR23 (src/lib/pace.ts) và khối Từ vựng theo cấp ở /progress, đọc ở máy chủ:
// tổng số từ của mỗi cấp, số từ học viên đang có trong bộ ôn tập (srs_cards) và số từ đã thuộc
// (khoảng ôn từ 21 ngày, BR06) ở mỗi cấp. Chỉ tính từ đang dùng (status = active).
import type { createClient } from "@/lib/supabase/server";
import { todayISO } from "@/lib/plan";
import { MASTERED_INTERVAL_DAYS } from "@/lib/srs";
import { computePace, type Pace } from "@/lib/pace";

type Supabase = Awaited<ReturnType<typeof createClient>>;

/** learned = có trong bộ ôn tập (gồm cả mastered); mastered = khoảng ôn từ 21 ngày */
export type LevelWordStats = Record<number, { total: number; learned: number; mastered: number }>;

/** null khi lỗi tải (đã ghi log) */
export async function loadLevelWordStats(supabase: Supabase, userId: string): Promise<LevelWordStats | null> {
  // Lọc user_id rõ ràng: quản trị viên được RLS cho đọc thẻ của mọi người
  const [wordsResult, cardsResult] = await Promise.all([
    supabase.from("words").select("level_id").eq("status", "active").limit(20000),
    supabase
      .from("srs_cards")
      .select("interval_days, words!inner(level_id, status)")
      .eq("user_id", userId)
      .eq("words.status", "active")
      .limit(20000),
  ]);
  if (wordsResult.error || cardsResult.error) {
    console.error("[pace] Không tải được số từ:", wordsResult.error ?? cardsResult.error);
    return null;
  }
  const stats: LevelWordStats = {};
  const at = (levelId: number) => (stats[levelId] ??= { total: 0, learned: 0, mastered: 0 });
  for (const row of wordsResult.data ?? []) at(row.level_id as number).total += 1;
  for (const row of cardsResult.data ?? []) {
    const word = row.words as unknown as { level_id: number } | { level_id: number }[];
    const levelId = Array.isArray(word) ? word[0]?.level_id : word.level_id;
    if (typeof levelId !== "number") continue;
    at(levelId).learned += 1;
    if (Number(row.interval_days ?? 0) >= MASTERED_INTERVAL_DAYS) at(levelId).mastered += 1;
  }
  return stats;
}

/** BR23 cho mục tiêu đang dùng; mốc là ngày tạo mục tiêu (giờ Việt Nam) */
export function goalPace(
  goal: { level_id: number; exam_date: string; daily_minutes: number; created_at: string },
  stats: Record<number, { total: number; learned: number }>,
  today: string,
): Pace {
  const level = stats[goal.level_id] ?? { total: 0, learned: 0 };
  return computePace({
    goalStart: todayISO(new Date(goal.created_at)),
    examDate: goal.exam_date,
    today,
    dailyMinutes: goal.daily_minutes,
    totalWords: level.total,
    learnedWords: level.learned,
  });
}

/**
 * Số từ mới đã học hôm nay ở cấp mục tiêu: số từ của các bài học hoàn thành từ đầu ngày (giờ Việt Nam).
 * Bảng srs_cards không lưu ngày thêm thẻ nên đếm qua bài học (BR21 thêm từ của bài vào bộ ôn tập).
 * null khi lỗi tải (đã ghi log).
 */
export async function countWordsLearnedToday(
  supabase: Supabase,
  userId: string,
  levelId: number,
  today: string,
): Promise<number | null> {
  const { data, error } = await supabase
    .from("lesson_progress")
    .select("lessons!inner(level_id, lesson_items(count))")
    .eq("user_id", userId)
    .eq("status", "completed")
    .gte("completed_at", `${today}T00:00:00+07:00`)
    .eq("lessons.level_id", levelId)
    .eq("lessons.lesson_items.item_type", "word")
    .limit(200);
  if (error) {
    console.error("[pace] Không đếm được từ học hôm nay:", error);
    return null;
  }
  let total = 0;
  for (const row of data ?? []) {
    const lesson = row.lessons as unknown as { lesson_items: { count: number }[] } | { lesson_items: { count: number }[] }[];
    const items = Array.isArray(lesson) ? lesson[0]?.lesson_items : lesson?.lesson_items;
    total += Number(items?.[0]?.count ?? 0);
  }
  return total;
}
