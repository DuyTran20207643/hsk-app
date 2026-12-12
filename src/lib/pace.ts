// BR23 – Tiến độ học từ so với lộ trình (tính theo TỪ, không theo bài).
// Hàm thuần, không đọc database: dùng cho thẻ mục tiêu ở /roadmap, thông báo BR16 ở /progress (trang Lộ trình) và /home,
// và màn Tiến độ sau này.
//
//   Mốc tính            = ngày bắt đầu của mục tiêu đang dùng (study_goals.created_at, giờ Việt Nam)
//   Số từ mới mỗi ngày  = theo plan.ts (computeStudyPlan) với tổng số từ của cấp và số ngày từ mốc đến ngày thi
//   Số từ dự kiến       = số từ mới mỗi ngày × số ngày đã qua kể từ mốc, không vượt tổng số từ của cấp
//   Số từ thực tế       = số từ thuộc cấp mục tiêu học viên đang có trong srs_cards
//   Số ngày chậm        = (dự kiến − thực tế) ÷ số từ mới mỗi ngày, làm tròn xuống
//                         (âm thì là "Vượt n ngày", n = (thực tế − dự kiến) ÷ số từ mới mỗi ngày, làm tròn xuống)

import { computeStudyPlan, daysBetween, FINAL_REVIEW_DAYS, minutesForWords } from "./plan.ts";

/** BR16: chậm từ 3 ngày trở lên thì hiện gợi ý học bù */
export const BEHIND_ALERT_DAYS = 3;

export type PaceInput = {
  /** Ngày bắt đầu của mục tiêu, "YYYY-MM-DD" */
  goalStart: string;
  examDate: string;
  today: string;
  dailyMinutes: number;
  /** Tổng số từ của cấp mục tiêu */
  totalWords: number;
  /** Số từ của cấp mục tiêu đang có trong bộ ôn tập (srs_cards) */
  learnedWords: number;
};

export type Pace = {
  status: "on_track" | "behind" | "ahead";
  /** Số ngày chậm (status "behind") hoặc vượt (status "ahead"); 0 khi bám lộ trình */
  days: number;
  newWordsPerDay: number;
  expectedWords: number;
  learnedWords: number;
};

export function computePace(input: PaceInput): Pace {
  const { goalStart, examDate, today, dailyMinutes, totalWords, learnedWords } = input;
  const { newWordsPerDay } = computeStudyPlan({
    wordCount: totalWords,
    daysLeft: daysBetween(goalStart, examDate),
    dailyMinutes,
  });
  const elapsed = Math.max(daysBetween(goalStart, today), 0);
  const expectedWords = Math.min(newWordsPerDay * elapsed, totalWords);
  const base = { newWordsPerDay, expectedWords, learnedWords };
  if (newWordsPerDay <= 0) return { status: "on_track", days: 0, ...base };

  const diff = expectedWords - learnedWords;
  const days = Math.floor(Math.abs(diff) / newWordsPerDay);
  if (days === 0) return { status: "on_track", days: 0, ...base };
  return { status: diff > 0 ? "behind" : "ahead", days, ...base };
}

/** Nhãn tiến độ: "Đúng tiến độ" / "Chậm n ngày" / "Vượt n ngày" */
export function paceLabel(pace: Pace): string {
  if (pace.status === "behind") return `Chậm ${pace.days} ngày`;
  if (pace.status === "ahead") return `Vượt ${pace.days} ngày`;
  return "Đúng tiến độ";
}

/** BR16: có hiện gợi ý học bù không */
export function shouldShowBehindAlert(pace: Pace): boolean {
  return pace.status === "behind" && pace.days >= BEHIND_ALERT_DAYS;
}

/**
 * Nút "Tăng từ mới mỗi ngày": số từ mới mỗi ngày đủ để học hết số từ còn thiếu của cấp trước 5 ngày cuối,
 * và thời lượng mỗi ngày tương ứng (không thấp hơn thời lượng đang chọn).
 */
export function catchUpPlan(input: {
  today: string;
  examDate: string;
  dailyMinutes: number;
  totalWords: number;
  learnedWords: number;
}): { newWordsPerDay: number; dailyMinutes: number } {
  const missing = Math.max(input.totalWords - input.learnedWords, 0);
  const { newWordsPerDay } = computeStudyPlan({
    wordCount: missing,
    daysLeft: daysBetween(input.today, input.examDate),
    dailyMinutes: input.dailyMinutes,
  });
  return { newWordsPerDay, dailyMinutes: Math.max(minutesForWords(newWordsPerDay), input.dailyMinutes) };
}

export type TodayNewWords =
  /** Hôm nay còn count từ mới chưa học */
  | { status: "learn"; count: number }
  /** Hôm nay đã học đủ số từ mới */
  | { status: "done" }
  /** 5 ngày cuối trước ngày thi (hoặc đã qua ngày thi): chỉ ôn tập, không học từ mới */
  | { status: "final_review" }
  /** Đã có mọi từ của cấp trong bộ ôn tập */
  | { status: "all_learned" };

/**
 * Trang chủ: hôm nay còn bao nhiêu từ mới chưa học. Số từ mới cần học hôm nay tính như plan.ts
 * (số từ còn lại lúc đầu ngày ÷ số ngày học còn lại), trừ số từ đã học hôm nay.
 */
export function todayNewWords(input: {
  today: string;
  examDate: string;
  dailyMinutes: number;
  /** Tổng số từ của cấp mục tiêu */
  totalWords: number;
  /** Số từ của cấp đang có trong bộ ôn tập (gồm cả từ học hôm nay) */
  learnedWords: number;
  /** Số từ mới đã học hôm nay */
  learnedToday: number;
}): TodayNewWords {
  const { today, examDate, dailyMinutes, totalWords, learnedWords, learnedToday } = input;
  if (learnedWords >= totalWords) return { status: "all_learned" };
  const daysLeft = daysBetween(today, examDate);
  if (daysLeft <= FINAL_REVIEW_DAYS) return { status: "final_review" };
  const remainingAtStart = Math.max(totalWords - learnedWords + learnedToday, 0);
  const { newWordsPerDay } = computeStudyPlan({ wordCount: remainingAtStart, daysLeft, dailyMinutes });
  const count = Math.max(newWordsPerDay - learnedToday, 0);
  return count > 0 ? { status: "learn", count } : { status: "done" };
}

/**
 * Trang Kiến thức: chậm lộ trình bao nhiêu bài. BR23 tính theo từ, nên số bài chậm = số bài chưa học
 * (theo thứ tự lộ trình) cần học để bù đủ số từ còn thiếu so với dự kiến. Không chậm thì 0.
 */
export function lessonsBehind(pace: Pace, upcomingLessonWordCounts: readonly number[]): number {
  if (pace.status !== "behind") return 0;
  let missing = pace.expectedWords - pace.learnedWords;
  let count = 0;
  for (const words of upcomingLessonWordCounts) {
    if (missing <= 0) break;
    missing -= words;
    count += 1;
  }
  return count;
}
