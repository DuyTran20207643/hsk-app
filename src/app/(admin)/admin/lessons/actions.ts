"use server";

// Mọi thao tác của trang Quản trị bài học chạy ở máy chủ, bằng phiên đăng nhập của quản trị viên.
// Chia bài (BR20) tính lại ở máy chủ mỗi lần (không tin danh sách trình duyệt gửi lên), lưu qua hàm SQL
// admin_apply_lesson_plan (migration 0012). Đổi tên / sắp xếp / công khai dựa vào RLS lessons_admin_all.
// KHÔNG dùng service_role key.

import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/auth/session";
import { planLessons, sortLessons, type LessonPlan } from "@/lib/lessons";
import { getLevelOptions } from "@/lib/lookups";
import { createClient } from "@/lib/supabase/server";

type Supabase = Awaited<ReturnType<typeof createClient>>;

const NOT_ADMIN = "Bạn không có quyền quản trị.";
const GENERIC_ERROR = "Đã có lỗi xảy ra. Bạn vui lòng thử lại.";
const NOT_FOUND = "Không tìm thấy bài học này. Bạn tải lại trang nhé.";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function getAdminClient(): Promise<Supabase | null> {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin" || user.status !== "active") return null;
  return createClient();
}

function revalidateLessonPages() {
  revalidatePath("/admin/lessons");
  revalidatePath("/lessons", "layout");
  revalidatePath("/home");
}

async function isLevel(levelId: unknown): Promise<boolean> {
  return Number.isInteger(levelId) && (await getLevelOptions()).some((l) => l.id === levelId);
}

// Đọc dữ liệu hiện có của một cấp rồi chia bài. Không export: hàm export trong file "use server"
// đều thành Server Action gọi được từ trình duyệt.
async function buildPlan(supabase: Supabase, levelId: number): Promise<LessonPlan> {
  const [topics, words, questions, lessons] = await Promise.all([
    supabase.from("topics").select("id, name, sort_order").limit(1000),
    supabase
      .from("words")
      .select("id, topic_id")
      .eq("level_id", levelId)
      .eq("status", "active")
      .order("created_at")
      .order("id")
      .limit(5000),
    supabase
      .from("questions")
      .select("id, topic_id")
      .eq("level_id", levelId)
      .eq("status", "active")
      .order("id")
      .limit(5000),
    supabase.from("lessons").select("id, topic_id, part, title, sort_order, is_published").eq("level_id", levelId),
  ]);
  for (const result of [topics, words, questions, lessons]) if (result.error) throw result.error;

  return planLessons({
    topics: (topics.data ?? []).map((t) => ({ id: t.id, name: t.name, sortOrder: t.sort_order })),
    words: (words.data ?? []).map((w) => ({ id: w.id, topicId: w.topic_id })),
    questions: (questions.data ?? []).map((q) => ({ id: q.id, topicId: q.topic_id })),
    existing: (lessons.data ?? []).map((l) => ({
      id: l.id,
      topicId: l.topic_id,
      part: l.part,
      title: l.title,
      sortOrder: l.sort_order,
      isPublished: l.is_published,
    })),
  });
}

// ---------------------------------------------------------------------
// Tạo bài học từ chủ đề: xem trước → xác nhận
// ---------------------------------------------------------------------

export type PreviewLesson = { title: string; isNew: boolean; words: number; questions: number };
export type PreviewResult =
  | { ok: true; lessons: PreviewLesson[]; hidden: string[] }
  | { ok: false; error: string };

export async function previewLessonPlan(levelId: number): Promise<PreviewResult> {
  const supabase = await getAdminClient();
  if (!supabase) return { ok: false, error: NOT_ADMIN };
  if (!(await isLevel(levelId))) return { ok: false, error: GENERIC_ERROR };

  try {
    const plan = await buildPlan(supabase, levelId);
    return {
      ok: true,
      lessons: plan.lessons.map((l) => ({
        title: l.title,
        isNew: l.lessonId === null,
        words: l.wordIds.length,
        questions: l.questionIds.length,
      })),
      hidden: plan.hidden.filter((l) => l.isPublished).map((l) => l.title),
    };
  } catch (error) {
    console.error("[admin/lessons] Không tạo được bản xem trước:", error);
    return { ok: false, error: GENERIC_ERROR };
  }
}

export type ApplyResult = { ok: true; message: string } | { ok: false; error: string };

export async function applyLessonPlan(levelId: number): Promise<ApplyResult> {
  const supabase = await getAdminClient();
  if (!supabase) return { ok: false, error: NOT_ADMIN };
  if (!(await isLevel(levelId))) return { ok: false, error: GENERIC_ERROR };

  try {
    const plan = await buildPlan(supabase, levelId);
    const { data, error } = await supabase.rpc("admin_apply_lesson_plan", {
      p_level_id: levelId,
      p_lessons: plan.lessons.map((l) => ({
        lesson_id: l.lessonId,
        topic_id: l.topicId,
        part: l.part,
        title: l.title,
        word_ids: l.wordIds,
        question_ids: l.questionIds,
      })),
    });
    if (error) {
      if (error.code === "22023" || error.code === "42501") return { ok: false, error: error.message };
      throw error;
    }
    revalidateLessonPages();
    const counts = data as { created: number; updated: number };
    const parts = [
      counts.created > 0 ? `tạo ${counts.created} bài mới` : null,
      counts.updated > 0 ? `cập nhật ${counts.updated} bài` : null,
      plan.hidden.some((l) => l.isPublished) ? `ẩn ${plan.hidden.filter((l) => l.isPublished).length} bài không còn từ` : null,
    ].filter(Boolean);
    return { ok: true, message: parts.length > 0 ? `Đã ${parts.join(", ")}.` : "Không có bài nào thay đổi." };
  } catch (error) {
    console.error("[admin/lessons] Không lưu được kết quả chia bài:", error);
    return { ok: false, error: GENERIC_ERROR };
  }
}

// ---------------------------------------------------------------------
// Đổi tên, sắp xếp, công khai / ẩn
// ---------------------------------------------------------------------

export type SimpleResult = { ok: true } | { ok: false; error: string };

export async function renameLesson(id: string, title: string): Promise<SimpleResult> {
  const supabase = await getAdminClient();
  if (!supabase) return { ok: false, error: NOT_ADMIN };
  const clean = typeof title === "string" ? title.trim().replace(/\s+/g, " ") : "";
  if (typeof id !== "string" || !UUID.test(id)) return { ok: false, error: GENERIC_ERROR };
  if (!clean) return { ok: false, error: "Bạn nhập tên bài nhé." };
  if (clean.length > 120) return { ok: false, error: "Tên bài tối đa 120 ký tự." };

  const { data, error } = await supabase.from("lessons").update({ title: clean }).eq("id", id).select("id");
  if (error) {
    console.error("[admin/lessons] Không đổi được tên:", error);
    return { ok: false, error: GENERIC_ERROR };
  }
  if (!data?.length) return { ok: false, error: NOT_FOUND };
  revalidateLessonPages();
  return { ok: true };
}

export async function setLessonPublished(id: string, published: boolean): Promise<SimpleResult> {
  const supabase = await getAdminClient();
  if (!supabase) return { ok: false, error: NOT_ADMIN };
  if (typeof id !== "string" || !UUID.test(id) || typeof published !== "boolean") return { ok: false, error: GENERIC_ERROR };

  if (published) {
    // Bài không có từ nào thì không công khai được (học viên không có gì để học)
    const { count, error } = await supabase
      .from("lesson_items")
      .select("id", { count: "exact", head: true })
      .eq("lesson_id", id)
      .eq("item_type", "word");
    if (error) {
      console.error("[admin/lessons] Không đếm được từ của bài:", error);
      return { ok: false, error: GENERIC_ERROR };
    }
    if (!count) return { ok: false, error: "Bài này chưa có từ nào nên chưa công khai được." };
  }

  const { data, error } = await supabase.from("lessons").update({ is_published: published }).eq("id", id).select("id");
  if (error) {
    console.error("[admin/lessons] Không đổi được trạng thái:", error);
    return { ok: false, error: GENERIC_ERROR };
  }
  if (!data?.length) return { ok: false, error: NOT_FOUND };
  revalidateLessonPages();
  return { ok: true };
}

export async function moveLesson(id: string, direction: "up" | "down"): Promise<SimpleResult> {
  const supabase = await getAdminClient();
  if (!supabase) return { ok: false, error: NOT_ADMIN };
  if (typeof id !== "string" || !UUID.test(id) || (direction !== "up" && direction !== "down")) {
    return { ok: false, error: GENERIC_ERROR };
  }

  try {
    const { data: lesson } = await supabase.from("lessons").select("level_id").eq("id", id).maybeSingle();
    if (!lesson) return { ok: false, error: NOT_FOUND };

    const { data: list, error } = await supabase
      .from("lessons")
      .select("id, sort_order")
      .eq("level_id", lesson.level_id);
    if (error) throw error;

    const ordered = sortLessons((list ?? []).map((row) => ({ id: row.id as string, sortOrder: row.sort_order as number | null })));
    const ids = ordered.map((l) => l.id);
    const from = ids.indexOf(id);
    const to = direction === "up" ? from - 1 : from + 1;
    if (from < 0 || to < 0 || to >= ids.length) return { ok: true };
    [ids[from], ids[to]] = [ids[to], ids[from]];

    // Đánh số lại 1, 2, 3… cho cả cấp, chỉ ghi dòng thay đổi
    const current = new Map(ordered.map((l) => [l.id, l.sortOrder]));
    const updates = ids
      .map((lessonId, index) => ({ lessonId, sortOrder: index + 1 }))
      .filter(({ lessonId, sortOrder }) => current.get(lessonId) !== sortOrder);
    const results = await Promise.all(
      updates.map(({ lessonId, sortOrder }) => supabase.from("lessons").update({ sort_order: sortOrder }).eq("id", lessonId)),
    );
    const failed = results.find((r) => r.error);
    if (failed?.error) throw failed.error;

    revalidateLessonPages();
    return { ok: true };
  } catch (error) {
    console.error("[admin/lessons] Không sắp xếp được:", error);
    return { ok: false, error: GENERIC_ERROR };
  }
}
