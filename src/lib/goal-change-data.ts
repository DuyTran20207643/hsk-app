// Số liệu cho bảng Đổi mục tiêu (src/components/goal/) trên trang Lộ trình (/progress):
// phần còn phải học của mỗi cấp và gợi ý điền sẵn khi chậm lộ trình (BR16, BR23).
// Hàm thuần trên dữ liệu đã tải ở máy chủ.
import type { GoalSheetMode } from "@/components/goal/goal-change";
import { catchUpPlan, type Pace } from "@/lib/pace";
import { addDaysISO, MAX_DAYS_BEFORE_EXAM, type GoalInput, type LevelRemaining } from "@/lib/plan";

type Goal = { level_id: number; exam_date: string; daily_minutes: number };
type WordStats = Record<number, { total: number; learned: number }>;

/**
 * Phần còn phải học của mỗi cấp: số từ chưa có trong bộ ôn tập (cùng cách đếm với BR23)
 * và số bài chưa hoàn thành. Cấp chưa nhập từ nào thì lấy số từ khai báo của cấp.
 */
export function remainingByLevel(
  levels: { id: number; word_count: number | null }[],
  byLevel: ReadonlyMap<number, { lessons: { id: string }[]; completedIds: ReadonlySet<string> }>,
  wordStats: WordStats,
): Record<number, LevelRemaining> {
  const out: Record<number, LevelRemaining> = {};
  for (const level of levels) {
    const data = byLevel.get(level.id);
    const words = wordStats[level.id];
    out[level.id] = {
      words: words && words.total > 0 ? Math.max(words.total - words.learned, 0) : Number(level.word_count ?? 0),
      lessons: data ? data.lessons.filter((l) => !data.completedIds.has(l.id)).length : 0,
    };
  }
  return out;
}

/** Gợi ý điền sẵn cho bảng Đổi mục tiêu khi chậm lộ trình (BR16); không chậm thì không gợi ý */
export function goalSuggestions(
  goal: Goal,
  pace: Pace,
  wordStats: WordStats,
  today: string,
): Partial<Record<GoalSheetMode, { initial: Partial<GoalInput>; hint: string }>> {
  const behind = pace.status === "behind" ? pace.days : 0;
  if (behind <= 0) return {};
  const [, examMonth, examDay] = goal.exam_date.split("-");
  const levelWords = wordStats[goal.level_id] ?? { total: 0, learned: 0 };
  const catchUp = catchUpPlan({
    today,
    examDate: goal.exam_date,
    dailyMinutes: goal.daily_minutes,
    totalWords: levelWords.total,
    learnedWords: levelWords.learned,
  });
  const postponed = addDaysISO(goal.exam_date, behind);
  const latest = addDaysISO(today, MAX_DAYS_BEFORE_EXAM);
  return {
    increase: {
      initial: { dailyMinutes: catchUp.dailyMinutes },
      hint:
        `Bạn đang chậm ${behind} ngày (thiếu ${pace.expectedWords - pace.learnedWords} từ so với dự kiến). ` +
        `Để học hết ${Math.max(levelWords.total - levelWords.learned, 0)} từ còn lại trước ngày thi ${examDay}/${examMonth}, ` +
        `mỗi ngày cần khoảng ${catchUp.newWordsPerDay} từ mới. Đã chọn sẵn ${catchUp.dailyMinutes} phút mỗi ngày.`,
    },
    postpone: {
      initial: { examDate: postponed < latest ? postponed : latest },
      hint: `Bạn đang chậm ${behind} ngày. Đã chọn sẵn ngày thi lùi lại ${behind} ngày; bạn có thể chọn ngày khác.`,
    },
  };
}
