// Trang chủ, thẻ "Kiến thức cần học": số điểm ngữ pháp đã học / tổng số điểm ngữ pháp của cấp mục tiêu.
// Database không lưu riêng "đã học điểm ngữ pháp", nên một điểm ngữ pháp tính là đã học khi học viên
// đã trả lời ít nhất một câu hỏi gắn với điểm đó (mọi loại phiên, mọi thời điểm).
import type { createClient } from "@/lib/supabase/server";

type ServerClient = Awaited<ReturnType<typeof createClient>>;

/** null khi lỗi tải (đã ghi log). Lọc user_id rõ ràng: quản trị viên được RLS cho đọc bài làm của mọi người. */
export async function loadGrammarProgress(
  supabase: ServerClient,
  userId: string,
  levelId: number,
): Promise<{ learned: number; total: number } | null> {
  const [points, answers] = await Promise.all([
    // RLS chỉ cho học viên thấy điểm ngữ pháp đã công khai; lọc thêm để quản trị viên cũng thấy giống học viên
    supabase.from("grammar_points").select("id").eq("level_id", levelId).eq("is_published", true).limit(1000),
    supabase
      .from("answers")
      .select("attempts!inner(user_id), questions!inner(level_id, grammar_point_id)")
      .eq("attempts.user_id", userId)
      .eq("questions.level_id", levelId)
      .not("questions.grammar_point_id", "is", null)
      .limit(5000),
  ]);
  if (points.error || answers.error) {
    console.error("[home] Không tải được số điểm ngữ pháp:", points.error ?? answers.error);
    return null;
  }
  const ids = new Set((points.data ?? []).map((p) => p.id as number));
  const learned = new Set<number>();
  for (const row of answers.data ?? []) {
    const q = row.questions as unknown as { grammar_point_id: number | null } | { grammar_point_id: number | null }[];
    const id = Array.isArray(q) ? q[0]?.grammar_point_id : q?.grammar_point_id;
    if (id !== null && id !== undefined && ids.has(id)) learned.add(id);
  }
  return { learned: learned.size, total: ids.size };
}
