"use server";

// Các thao tác khi học một bài. Chạy ở máy chủ bằng phiên đăng nhập của học viên, chỉ gọi các hàm SQL
// security definer ở migration 0012 (save_lesson_cards, start_lesson_attempt, complete_lesson) và
// get_attempt (0011). Điểm bài và việc thêm thẻ ôn tập tính trong database. KHÔNG dùng service_role key.

import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/auth/session";
import { toSessionView, type SessionView } from "@/lib/practice/session";
import { createClient } from "@/lib/supabase/server";

const NOT_SIGNED_IN = "Phiên đăng nhập đã hết hạn. Bạn vui lòng đăng nhập lại.";
const GENERIC_ERROR = "Đã có lỗi xảy ra. Bạn vui lòng thử lại.";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
// Các mã lỗi mà hàm SQL đặt kèm câu thông báo tiếng Việt cho người dùng
const USER_FACING_CODES = new Set(["42501", "P0002", "22023", "55000"]);

type DbError = { code?: string; message: string };

function errorMessage(error: DbError, where: string): string {
  if (error.code && USER_FACING_CODES.has(error.code)) return error.message;
  console.error(`[lessons] ${where}:`, error);
  return GENERIC_ERROR;
}

async function learnerClient() {
  const user = await getCurrentUser();
  return user && user.status === "active" ? createClient() : null;
}

/** Lưu số thẻ từ đã xem (để thoát giữa chừng vẫn học tiếp được) */
export async function saveLessonCards(lessonId: string, cardsSeen: number): Promise<{ ok: true } | { ok: false; error: string }> {
  const supabase = await learnerClient();
  if (!supabase) return { ok: false, error: NOT_SIGNED_IN };
  if (typeof lessonId !== "string" || !UUID.test(lessonId) || !Number.isInteger(cardsSeen) || cardsSeen < 0) {
    return { ok: false, error: GENERIC_ERROR };
  }
  const { error } = await supabase.rpc("save_lesson_cards", { p_lesson_id: lessonId, p_cards_seen: cardsSeen });
  if (error) return { ok: false, error: errorMessage(error, "Không lưu được số thẻ đã xem") };
  return { ok: true };
}

export type StartPracticeResult = { ok: true; session: SessionView | null } | { ok: false; error: string };

/** Mở (hoặc tạo) phiên luyện tập của bài; bài chưa có câu hỏi thì session = null */
export async function startLessonPractice(lessonId: string): Promise<StartPracticeResult> {
  const supabase = await learnerClient();
  if (!supabase) return { ok: false, error: NOT_SIGNED_IN };
  if (typeof lessonId !== "string" || !UUID.test(lessonId)) return { ok: false, error: GENERIC_ERROR };

  const { data: attemptId, error } = await supabase.rpc("start_lesson_attempt", { p_lesson_id: lessonId });
  if (error) return { ok: false, error: errorMessage(error, "Không tạo được phiên luyện tập") };
  if (!attemptId) return { ok: true, session: null };

  const { data, error: loadError } = await supabase.rpc("get_attempt", { p_attempt_id: attemptId });
  if (loadError) return { ok: false, error: errorMessage(loadError, "Không mở được phiên luyện tập") };
  const session = toSessionView(data);
  if (!session) return { ok: false, error: GENERIC_ERROR };
  return { ok: true, session };
}

export type CompleteResult =
  | { ok: true; score: number | null; bestScore: number | null; correct: number | null; total: number | null; addedCards: number }
  | { ok: false; error: string };

const toNumber = (value: unknown) => (value === null || value === undefined ? null : Number(value));

/** BR21: hoàn thành bài (kiểm tra điều kiện, tính điểm, thêm từ vào bộ ôn tập) */
export async function completeLesson(lessonId: string, attemptId: string | null): Promise<CompleteResult> {
  const supabase = await learnerClient();
  if (!supabase) return { ok: false, error: NOT_SIGNED_IN };
  if (typeof lessonId !== "string" || !UUID.test(lessonId) || (attemptId !== null && (typeof attemptId !== "string" || !UUID.test(attemptId)))) {
    return { ok: false, error: GENERIC_ERROR };
  }

  const { data, error } = await supabase.rpc("complete_lesson", { p_lesson_id: lessonId, p_attempt_id: attemptId });
  if (error) return { ok: false, error: errorMessage(error, "Không hoàn thành được bài") };

  const row = data as Record<string, unknown>;
  revalidatePath("/home");
  revalidatePath("/lessons");
  return {
    ok: true,
    score: toNumber(row.score),
    bestScore: toNumber(row.best_score),
    correct: toNumber(row.correct),
    total: toNumber(row.total),
    addedCards: Number(row.added_cards ?? 0),
  };
}
