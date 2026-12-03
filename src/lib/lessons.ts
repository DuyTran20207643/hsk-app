// Bài học theo lộ trình: chia bài tự động theo chủ đề (BR20) và gợi ý bài tiếp theo.
// Hàm thuần: không gọi database. Không import "@/…" để bài test chạy trực tiếp được.
// Việc ghi kết quả chia bài làm ở hàm SQL admin_apply_lesson_plan (migration 0012).

/** Chủ đề trên 20 từ thì chia nhiều bài */
export const SPLIT_ABOVE = 20;
/** Mỗi bài (khi chia) tối đa 15 từ */
export const MAX_WORDS_PER_LESSON = 15;
/** Chủ đề dưới 5 từ thì gộp vào bài "Tổng hợp" */
export const MIN_TOPIC_WORDS = 5;
export const MIXED_TITLE = "Tổng hợp";

export type PlanTopic = { id: number; name: string; sortOrder: number | null };
/** Từ / câu hỏi đang hoạt động của cấp, theo thứ tự muốn xếp trong bài */
export type PlanItem = { id: string; topicId: number | null };
export type ExistingLesson = {
  id: string;
  topicId: number | null;
  part: number;
  title: string;
  sortOrder: number | null;
  isPublished: boolean;
};

export type PlannedLesson = {
  /** Bài cũ khớp theo (chủ đề, phần); null là bài mới */
  lessonId: string | null;
  topicId: number | null;
  part: number;
  title: string;
  wordIds: string[];
  questionIds: string[];
};

export type LessonPlan = {
  lessons: PlannedLesson[];
  /** Bài cũ không còn từ nào: sẽ bị ẩn (không xóa) */
  hidden: ExistingLesson[];
};

/** Số từ của từng phần khi chia n từ: chia đều, mỗi phần tối đa MAX_WORDS_PER_LESSON */
export function partSizes(count: number): number[] {
  if (count <= SPLIT_ABOVE) return [count];
  const parts = Math.ceil(count / MAX_WORDS_PER_LESSON);
  const base = Math.floor(count / parts);
  return Array.from({ length: parts }, (_, i) => base + (i < count % parts ? 1 : 0));
}

/** Cắt danh sách theo các cỡ cho sẵn */
function splitBySizes<T>(list: T[], sizes: number[]): T[][] {
  const out: T[][] = [];
  let start = 0;
  for (const size of sizes) {
    out.push(list.slice(start, start + size));
    start += size;
  }
  return out;
}

/** Chia đều danh sách thành n phần (phần đầu nhiều hơn khi không chia hết) */
function splitEvenly<T>(list: T[], parts: number): T[][] {
  const base = Math.floor(list.length / parts);
  return splitBySizes(
    list,
    Array.from({ length: parts }, (_, i) => base + (i < list.length % parts ? 1 : 0)),
  );
}

export function autoTitle(name: string, part: number, partCount: number): string {
  return partCount > 1 ? `${name} ${part}` : name;
}

/** Tên do hệ thống đặt ("Gia đình", "Gia đình 2"): chạy lại thì được đổi theo; tên quản trị viên tự đặt thì giữ */
function isAutoTitle(title: string, name: string): boolean {
  if (title === name) return true;
  if (!title.startsWith(`${name} `)) return false;
  return /^[1-9][0-9]?$/.test(title.slice(name.length + 1));
}

const byTopicOrder = (a: PlanTopic, b: PlanTopic) =>
  (a.sortOrder ?? Number.MAX_SAFE_INTEGER) - (b.sortOrder ?? Number.MAX_SAFE_INTEGER) || a.id - b.id;

/**
 * BR20: mỗi bài = một chủ đề trong một cấp, gồm các từ của chủ đề và các câu hỏi cùng chủ đề.
 * - Chủ đề trên 20 từ: chia nhiều bài, mỗi bài tối đa 15 từ, tên "<Chủ đề> 1", "<Chủ đề> 2"…;
 *   câu hỏi của chủ đề chia đều cho các bài.
 * - Chủ đề dưới 5 từ và từ / câu không có chủ đề: gộp vào bài "Tổng hợp" (cũng chia khi trên 20 từ).
 * - Thứ tự: theo topics.sort_order, "Tổng hợp" cuối cùng.
 * - Chạy lại: bài cũ khớp theo (chủ đề, phần) được giữ (cập nhật từ / câu); bài cũ không còn từ nào thì ẩn.
 *
 * `words`, `questions` chỉ gồm mục đang hoạt động của đúng cấp đó; `existing` là các bài hiện có của cấp.
 */
export function planLessons(input: {
  topics: PlanTopic[];
  words: PlanItem[];
  questions: PlanItem[];
  existing?: ExistingLesson[];
}): LessonPlan {
  const wordsByTopic = new Map<number, string[]>();
  const questionsByTopic = new Map<number, string[]>();
  const mixedWords: string[] = [];
  const mixedQuestions: string[] = [];
  const topicIds = new Set(input.topics.map((t) => t.id));

  for (const w of input.words) {
    if (w.topicId !== null && topicIds.has(w.topicId)) {
      wordsByTopic.set(w.topicId, [...(wordsByTopic.get(w.topicId) ?? []), w.id]);
    } else mixedWords.push(w.id);
  }
  for (const q of input.questions) {
    if (q.topicId !== null && topicIds.has(q.topicId)) {
      questionsByTopic.set(q.topicId, [...(questionsByTopic.get(q.topicId) ?? []), q.id]);
    } else mixedQuestions.push(q.id);
  }

  // Nhóm theo chủ đề; chủ đề ít từ dồn sang "Tổng hợp"
  const groups: { topicId: number | null; name: string; words: string[]; questions: string[] }[] = [];
  for (const topic of [...input.topics].sort(byTopicOrder)) {
    const words = wordsByTopic.get(topic.id) ?? [];
    const questions = questionsByTopic.get(topic.id) ?? [];
    if (words.length >= MIN_TOPIC_WORDS) groups.push({ topicId: topic.id, name: topic.name, words, questions });
    else {
      mixedWords.push(...words);
      mixedQuestions.push(...questions);
    }
  }
  if (mixedWords.length > 0) groups.push({ topicId: null, name: MIXED_TITLE, words: mixedWords, questions: mixedQuestions });

  const existing = input.existing ?? [];
  const existingByKey = new Map(existing.map((l) => [`${l.topicId ?? "mixed"}:${l.part}`, l]));
  const used = new Set<string>();
  const lessons: PlannedLesson[] = [];

  for (const group of groups) {
    const sizes = partSizes(group.words.length);
    const wordParts = splitBySizes(group.words, sizes);
    const questionParts = splitEvenly(group.questions, sizes.length);
    sizes.forEach((_, i) => {
      const part = i + 1;
      const old = existingByKey.get(`${group.topicId ?? "mixed"}:${part}`);
      const title = autoTitle(group.name, part, sizes.length);
      if (old) used.add(old.id);
      lessons.push({
        lessonId: old?.id ?? null,
        topicId: group.topicId,
        part,
        title: old && !isAutoTitle(old.title, group.name) ? old.title : title,
        wordIds: wordParts[i],
        questionIds: questionParts[i],
      });
    });
  }

  return { lessons, hidden: existing.filter((l) => !used.has(l.id)) };
}

// ---------------------------------------------------------------------
// Gợi ý bài tiếp theo
// ---------------------------------------------------------------------

export type LessonSummary = {
  id: string;
  levelId: number;
  title: string;
  sortOrder: number | null;
  isPublished: boolean;
};

/** Thứ tự bài trong một cấp: theo sort_order, rồi theo id cho ổn định */
export function sortLessons<T extends Pick<LessonSummary, "id" | "sortOrder">>(lessons: T[]): T[] {
  return [...lessons].sort(
    (a, b) =>
      (a.sortOrder ?? Number.MAX_SAFE_INTEGER) - (b.sortOrder ?? Number.MAX_SAFE_INTEGER) || a.id.localeCompare(b.id),
  );
}

/**
 * Không khóa bài: học viên mở bài nào cũng được. "Bài tiếp theo" = bài công khai đầu tiên
 * theo thứ tự, ở cấp mục tiêu, chưa hoàn thành. `number` là số thứ tự của bài trong cấp (1, 2, 3…).
 * Hoàn thành hết thì trả null.
 */
export function getNextLesson<T extends LessonSummary>(
  lessons: T[],
  completedIds: ReadonlySet<string>,
  levelId: number,
): { lesson: T; number: number } | null {
  const ordered = sortLessons(lessons.filter((l) => l.levelId === levelId && l.isPublished));
  const index = ordered.findIndex((l) => !completedIds.has(l.id));
  return index === -1 ? null : { lesson: ordered[index], number: index + 1 };
}
