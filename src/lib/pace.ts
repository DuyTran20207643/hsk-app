// BR23 – Tiến độ học từ so với lộ trình (tính theo TỪ, không theo bài).
// Hàm thuần, không đọc database: dùng cho thẻ mục tiêu ở /roadmap, thông báo BR16 ở /roadmap và /home,
// và màn Tiến độ sau này.
//
//   Mốc tính            = ngày bắt đầu của mục tiêu đang dùng (study_goals.created_at, giờ Việt Nam)
//   Số từ mới mỗi ngày  = theo plan.ts (computeStudyPlan) với tổng số từ của cấp và số ngày từ mốc đến ngày thi
//   Số từ dự kiến       = số từ mới mỗi ngày × số ngày đã qua kể từ mốc, không vượt tổng số từ của cấp
//   Số từ thực tế       = số từ thuộc cấp mục tiêu học viên đang có trong srs_cards
//   Số ngày chậm        = (dự kiến − thực tế) ÷ số từ mới mỗi ngày, làm tròn xuống
//                         (âm thì là "Vượt n ngày", n = (thực tế − dự kiến) ÷ số từ mới mỗi ngày, làm tròn xuống)

import { computeStudyPlan, daysBetween, minutesForWords } from "./plan.ts";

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
