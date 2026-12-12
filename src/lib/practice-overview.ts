// Trang chủ, thẻ "Luyện đề": số đề đã hoàn thành / tổng số đề, theo kỹ năng Nghe, Đọc, Viết và đề thi thử.
//   - Đề luyện kỹ năng = một dạng câu của kỹ năng đó (luyện 10 câu ở trang Ôn tập). Tổng = số dạng câu
//     của kỹ năng đang có câu hỏi ở cấp mục tiêu; đã hoàn thành = dạng đã có ít nhất một phiên luyện tập
//     kết thúc (status "submitted") ở cấp mục tiêu. Từ vựng và ngữ pháp có mục riêng nên không tính ở đây.
//   - Đề thi thử: tổng = số đề đang công khai của cấp; đã hoàn thành = số đề đã nộp ít nhất một lần.
// Phần đếm là hàm thuần (không import "@/…") để viết bài test; hàm đọc database ở cuối file chạy ở máy chủ.
import type { createClient } from "@/lib/supabase/server";
import { isQuestionType, SKILL_OF_TYPE, type QuestionType } from "./questions/types.ts";

export const PRACTICE_SKILLS = ["listening", "reading", "writing"] as const;
export type PracticeSkill = (typeof PRACTICE_SKILLS)[number];

export type PracticeCounts = Record<PracticeSkill | "exam", { done: number; total: number }>;

export function countPractice(input: {
  /** Dạng câu đang có câu hỏi ở cấp mục tiêu */
  availableTypes: readonly QuestionType[];
  /** Dạng câu đã có phiên luyện tập kết thúc ở cấp mục tiêu */
  practicedTypes: readonly QuestionType[];
  examIds: readonly string[];
  submittedExamIds: readonly string[];
}): PracticeCounts {
  const available = new Set(input.availableTypes);
  const practiced = new Set(input.practicedTypes);
  const out = {} as PracticeCounts;
  for (const skill of PRACTICE_SKILLS) {
    const types = [...available].filter((t) => SKILL_OF_TYPE[t] === skill);
    out[skill] = { total: types.length, done: types.filter((t) => practiced.has(t)).length };
  }
  const exams = new Set(input.examIds);
  out.exam = { total: exams.size, done: new Set(input.submittedExamIds.filter((id) => exams.has(id))).size };
  return out;
}

type ServerClient = Awaited<ReturnType<typeof createClient>>;

/** null khi lỗi tải (đã ghi log). Lọc user_id rõ ràng: quản trị viên được RLS cho đọc bài làm của mọi người. */
export async function loadPracticeCounts(supabase: ServerClient, userId: string, levelId: number): Promise<PracticeCounts | null> {
  const [questions, practices, exams, examAttempts] = await Promise.all([
    supabase.from("questions").select("question_type").eq("status", "active").eq("level_id", levelId).limit(10000),
    supabase
      .from("attempts")
      .select("config")
      .eq("user_id", userId)
      .eq("attempt_type", "practice")
      .eq("status", "submitted")
      .eq("config->>level_id", String(levelId))
      .limit(2000),
    supabase.from("exams").select("id").eq("level_id", levelId).eq("is_published", true).limit(500),
    supabase
      .from("attempts")
      .select("exam_id")
      .eq("user_id", userId)
      .eq("attempt_type", "exam")
      .eq("status", "submitted")
      .limit(2000),
  ]);
  const error = questions.error ?? practices.error ?? exams.error ?? examAttempts.error;
  if (error) {
    console.error("[home] Không tải được số đề đã làm:", error);
    return null;
  }
  const practicedTypes: QuestionType[] = [];
  for (const row of practices.data ?? []) {
    const types = (row.config as { question_types?: unknown } | null)?.question_types;
    if (Array.isArray(types)) for (const t of types) if (isQuestionType(t)) practicedTypes.push(t);
  }
  return countPractice({
    availableTypes: (questions.data ?? []).map((q) => q.question_type).filter(isQuestionType),
    practicedTypes,
    examIds: (exams.data ?? []).map((e) => e.id as string),
    submittedExamIds: (examAttempts.data ?? []).map((a) => a.exam_id as string).filter(Boolean),
  });
}
