// Quy tắc tính lộ trình ôn thi (điểm khác biệt C).
// Dùng chung cho màn Đặt mục tiêu (/onboarding) và màn Lộ trình (/roadmap),
// cả ở trình duyệt lẫn máy chủ, nên không đọc database hay cookie ở đây.

/** BR01: ngày thi phải cách hôm nay từ 7 đến 365 ngày */
export const MIN_DAYS_BEFORE_EXAM = 7;
export const MAX_DAYS_BEFORE_EXAM = 365;

/** BR02: 5 ngày cuối dành cho thi thử và ôn điểm yếu, không học từ mới */
export const FINAL_REVIEW_DAYS = 5;
/** BR02: mỗi ngày có 1 bài học khoảng 10 phút, mỗi từ mới khoảng 1 phút */
export const LESSON_MINUTES = 10;
export const MINUTES_PER_NEW_WORD = 1;

export const DAILY_MINUTE_OPTIONS = [15, 30, 45, 60] as const;
export type DailyMinutes = (typeof DAILY_MINUTE_OPTIONS)[number];

/** Ngày được tính theo giờ Việt Nam */
export const APP_TIME_ZONE = "Asia/Ho_Chi_Minh";

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
const DAY_MS = 24 * 60 * 60 * 1000;

/** Hôm nay dạng "YYYY-MM-DD" theo giờ Việt Nam */
export function todayISO(now: Date = new Date()): string {
  // Định dạng en-CA cho ra đúng dạng YYYY-MM-DD
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: APP_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

/** Chuỗi có phải ngày hợp lệ dạng "YYYY-MM-DD" không (loại cả 2026-02-30) */
export function isValidISODate(value: string): boolean {
  if (!ISO_DATE.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function toUTC(dateISO: string): number {
  const [y, m, d] = dateISO.split("-").map(Number);
  return Date.UTC(y, m - 1, d);
}

/** Số ngày từ `fromISO` đến `toISO` (ví dụ hôm nay → ngày thi) */
export function daysBetween(fromISO: string, toISO: string): number {
  return Math.round((toUTC(toISO) - toUTC(fromISO)) / DAY_MS);
}

/** "2026-11-15" → "15/11/2026" (cách viết ngày quen thuộc của người Việt) */
export function formatDateVN(dateISO: string): string {
  const [y, m, d] = dateISO.split("-");
  return `${d}/${m}/${y}`;
}

/** Cộng thêm số ngày vào một ngày "YYYY-MM-DD" */
export function addDaysISO(dateISO: string, days: number): string {
  return new Date(toUTC(dateISO) + days * DAY_MS).toISOString().slice(0, 10);
}

/** BR01: kiểm tra ngày thi. Trả về câu báo lỗi tiếng Việt, hoặc null nếu hợp lệ. */
export function validateExamDate(examDate: string, today: string): string | null {
  if (!examDate) return "Bạn hãy chọn ngày thi.";
  if (!isValidISODate(examDate)) return "Ngày thi không hợp lệ.";
  const days = daysBetween(today, examDate);
  if (days < MIN_DAYS_BEFORE_EXAM) {
    return `Ngày thi cần cách hôm nay ít nhất ${MIN_DAYS_BEFORE_EXAM} ngày.`;
  }
  if (days > MAX_DAYS_BEFORE_EXAM) {
    return `Ngày thi không được xa hơn ${MAX_DAYS_BEFORE_EXAM} ngày (1 năm) kể từ hôm nay.`;
  }
  return null;
}

export type StudyPlan = {
  /** Số ngày còn lại đến ngày thi */
  daysLeft: number;
  /** Số ngày học từ mới = số ngày còn lại − 5 ngày cuối */
  studyDays: number;
  /** Số từ mới mỗi ngày = làm tròn lên(số từ của cấp ÷ số ngày học) */
  newWordsPerDay: number;
  /** Thời gian cần mỗi ngày ≈ số từ mới + 10 phút bài học */
  minutesNeeded: number;
  /** Thời gian người học đã chọn */
  dailyMinutes: number;
  /** true khi thời gian cần vượt thời gian đã chọn: "Thiếu thời gian ôn tập" */
  tooDense: boolean;
};

/** BR02: tính lộ trình đề xuất */
export function computeStudyPlan(input: {
  wordCount: number;
  daysLeft: number;
  dailyMinutes: number;
}): StudyPlan {
  const { wordCount, daysLeft, dailyMinutes } = input;
  const studyDays = Math.max(daysLeft - FINAL_REVIEW_DAYS, 1);
  const newWordsPerDay = Math.ceil(wordCount / studyDays);
  const minutesNeeded = newWordsPerDay * MINUTES_PER_NEW_WORD + LESSON_MINUTES;

  return {
    daysLeft,
    studyDays,
    newWordsPerDay,
    minutesNeeded,
    dailyMinutes,
    tooDense: minutesNeeded > dailyMinutes,
  };
}

/** Thẻ đếm ngược trên trang chủ chuyển sang cảnh báo khi còn từ 7 ngày trở xuống */
export const URGENT_DAYS_LEFT = 7;

export type RoadmapProgress = {
  /** Số ngày còn lại đến ngày thi (âm nếu đã qua ngày thi) */
  daysLeft: number;
  /** Tổng số ngày của lộ trình: từ ngày đặt mục tiêu đến ngày thi */
  totalDays: number;
  /** Hôm nay là ngày thứ mấy của lộ trình (1 … totalDays) */
  dayNumber: number;
  /** Phần lộ trình đã đi qua (0–1), dùng cho thanh tiến độ */
  fraction: number;
  urgent: boolean;
};

/** Vị trí của hôm nay trên lộ trình (ngày đặt mục tiêu → ngày thi) */
export function roadmapProgress(startISO: string, examISO: string, today: string): RoadmapProgress {
  const totalDays = Math.max(daysBetween(startISO, examISO), 1);
  const dayNumber = Math.min(Math.max(daysBetween(startISO, today) + 1, 1), totalDays);
  const daysLeft = daysBetween(today, examISO);
  return {
    daysLeft,
    totalDays,
    dayNumber,
    fraction: dayNumber / totalDays,
    urgent: daysLeft <= URGENT_DAYS_LEFT,
  };
}

/** "Thứ Ba, 24 tháng 11" theo giờ Việt Nam */
export function formatWeekdayVN(now: Date = new Date()): string {
  return new Intl.DateTimeFormat("vi-VN", {
    timeZone: APP_TIME_ZONE,
    weekday: "long",
    day: "numeric",
    month: "long",
  }).format(now);
}

// ---------------------------------------------------------------------
// Màn Lộ trình (/roadmap): chia bài theo tuần, xem trước khi đổi mục tiêu.
// Số ngày chậm / vượt (BR23) nằm ở src/lib/pace.ts
// ---------------------------------------------------------------------

/** Kế hoạch quá dày khi số từ mới mỗi ngày vượt mức này */
export const MAX_COMFORTABLE_WORDS_PER_DAY = 30;

/** Số ngày học từ mới còn lại (trước 5 ngày cuối), ít nhất 1 */
export function studyDaysLeft(today: string, examDate: string): number {
  return Math.max(daysBetween(today, examDate) - FINAL_REVIEW_DAYS, 1);
}

export type PlanWeek = {
  /** Ngày đầu / cuối của tuần, "YYYY-MM-DD" */
  start: string;
  end: string;
  /** Vị trí bài (tính từ 0, trong danh sách bài CHƯA hoàn thành) của tuần này: [from, to) */
  from: number;
  to: number;
};

export type WeekPlan = {
  weeks: PlanWeek[];
  /** 5 ngày cuối trước ngày thi: ôn tổng hợp, ôn điểm yếu, thi thử (null nếu đã qua ngày thi) */
  finalDays: { start: string; end: string } | null;
};

/**
 * Chia đều các bài chưa hoàn thành cho các tuần còn lại. Tuần tính từ hôm nay, mỗi tuần 7 ngày,
 * dừng trước 5 ngày cuối. Không đủ bài cho mọi tuần thì các tuần cuối không có bài.
 */
export function planWeeks(input: { today: string; examDate: string; lessonCount: number }): WeekPlan {
  const { today, examDate, lessonCount } = input;
  const daysLeft = daysBetween(today, examDate);
  if (daysLeft < 0) return { weeks: [], finalDays: null };

  const studyDays = Math.max(daysLeft - FINAL_REVIEW_DAYS, 0);
  const weekCount = Math.max(Math.ceil(studyDays / 7), 1);
  const base = Math.floor(lessonCount / weekCount);
  const extra = lessonCount % weekCount;

  const weeks: PlanWeek[] = [];
  let from = 0;
  for (let i = 0; i < weekCount; i++) {
    const size = base + (i < extra ? 1 : 0);
    const start = addDaysISO(today, i * 7);
    // Tuần cuối có thể ngắn hơn 7 ngày; còn dưới 6 ngày (không có ngày học) thì tuần duy nhất là hôm nay
    const end = studyDays === 0 ? today : addDaysISO(today, Math.min(i * 7 + 6, studyDays - 1));
    weeks.push({ start, end, from, to: from + size });
    from += size;
  }

  const finalStart = studyDays === 0 ? today : addDaysISO(today, studyDays);
  return { weeks, finalDays: { start: finalStart, end: examDate } };
}

/** Thời lượng nhỏ nhất (15 / 30 / 45 / 60 phút) đủ cho số từ mới mỗi ngày; không đủ thì 60 */
export function minutesForWords(newWordsPerDay: number): DailyMinutes {
  const needed = newWordsPerDay * MINUTES_PER_NEW_WORD + LESSON_MINUTES;
  return DAILY_MINUTE_OPTIONS.find((m) => m >= needed) ?? DAILY_MINUTE_OPTIONS[DAILY_MINUTE_OPTIONS.length - 1];
}

export type GoalInput = { levelId: number; examDate: string; dailyMinutes: number };
/** Phần còn phải học của một cấp: số từ, số bài chưa hoàn thành */
export type LevelRemaining = { words: number; lessons: number };

export type GoalSnapshot = {
  daysLeft: number;
  newWordsPerDay: number;
  lessonsPerWeek: number;
  minutesNeeded: number;
  /** Thời gian cần vượt thời gian đã chọn */
  notEnoughTime: boolean;
  /** Số từ mới mỗi ngày vượt 30 */
  tooManyWords: boolean;
};

/** Các con số của một mục tiêu tính từ hôm nay (dùng cho thẻ mục tiêu và bản xem trước) */
export function goalSnapshot(goal: GoalInput, remaining: LevelRemaining, today: string): GoalSnapshot {
  const daysLeft = daysBetween(today, goal.examDate);
  const plan = computeStudyPlan({ wordCount: remaining.words, daysLeft, dailyMinutes: goal.dailyMinutes });
  const weekCount = planWeeks({ today, examDate: goal.examDate, lessonCount: remaining.lessons }).weeks.length;
  return {
    daysLeft,
    newWordsPerDay: plan.newWordsPerDay,
    lessonsPerWeek: weekCount > 0 ? Math.ceil(remaining.lessons / weekCount) : remaining.lessons,
    minutesNeeded: plan.minutesNeeded,
    notEnoughTime: plan.tooDense,
    tooManyWords: plan.newWordsPerDay > MAX_COMFORTABLE_WORDS_PER_DAY,
  };
}

export type GoalChangePreview = {
  before: GoalSnapshot;
  /** null khi ngày thi mới không hợp lệ (xem dateError) */
  after: GoalSnapshot | null;
  dateError: string | null;
};

/** Bản xem trước "Trước → Sau" của bảng Đổi mục tiêu; tính lại ngay khi người học đổi giá trị */
export function previewGoalChange(input: {
  before: GoalInput;
  after: GoalInput;
  remainingByLevel: Record<number, LevelRemaining>;
  today: string;
}): GoalChangePreview {
  const { before, after, remainingByLevel, today } = input;
  const remaining = (levelId: number) => remainingByLevel[levelId] ?? { words: 0, lessons: 0 };
  const dateError = validateExamDate(after.examDate, today);
  return {
    before: goalSnapshot(before, remaining(before.levelId), today),
    after: dateError ? null : goalSnapshot(after, remaining(after.levelId), today),
    dateError,
  };
}
