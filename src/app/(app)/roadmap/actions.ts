"use server";

// Đổi mục tiêu ôn thi từ màn Lộ trình. Chạy ở máy chủ bằng phiên đăng nhập của học viên (RLS: chỉ
// mục tiêu của chính mình). Mục tiêu cũ được đánh dấu không còn hiệu lực (giữ làm lịch sử, không xóa),
// rồi tạo bản ghi study_goals mới. Tiến độ bài học và bộ ôn tập không bị đụng tới.

import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/auth/session";
import { getLevelOptions } from "@/lib/lookups";
import { DAILY_MINUTE_OPTIONS, todayISO, validateExamDate } from "@/lib/plan";
import { createClient } from "@/lib/supabase/server";

const SAVE_ERROR = "Chưa lưu được mục tiêu. Bạn vui lòng thử lại.";

export type ChangeGoalResult = { ok: true } | { ok: false; error: string };

export async function changeStudyGoal(input: { levelId: number; examDate: string; dailyMinutes: number }): Promise<ChangeGoalResult> {
  const user = await getCurrentUser();
  if (!user || user.status !== "active") return { ok: false, error: "Phiên đăng nhập đã hết hạn. Bạn vui lòng đăng nhập lại." };

  const levelId = Number(input?.levelId);
  const dailyMinutes = Number(input?.dailyMinutes);
  const examDate = typeof input?.examDate === "string" ? input.examDate : "";

  if (!(await getLevelOptions()).some((l) => l.id === levelId)) return { ok: false, error: "Bạn hãy chọn cấp HSK mục tiêu." };
  if (!(DAILY_MINUTE_OPTIONS as readonly number[]).includes(dailyMinutes)) {
    return { ok: false, error: "Bạn hãy chọn thời gian học mỗi ngày." };
  }
  // BR01, tính theo ngày hôm nay ở máy chủ (giờ Việt Nam)
  const dateError = validateExamDate(examDate, todayISO());
  if (dateError) return { ok: false, error: dateError };

  const supabase = await createClient();

  // 1. Mục tiêu cũ không còn hiệu lực (mỗi người chỉ có một mục tiêu đang hoạt động)
  const { data: oldGoals, error: deactivateError } = await supabase
    .from("study_goals")
    .update({ is_active: false })
    .eq("user_id", user.id)
    .eq("is_active", true)
    .select("id");
  if (deactivateError) {
    console.error("[roadmap] Không tắt được mục tiêu cũ:", deactivateError);
    return { ok: false, error: SAVE_ERROR };
  }

  // 2. Mục tiêu mới
  const { error: insertError } = await supabase.from("study_goals").insert({
    user_id: user.id,
    level_id: levelId,
    exam_date: examDate,
    daily_minutes: dailyMinutes,
  });
  if (insertError) {
    console.error("[roadmap] Không lưu được mục tiêu mới:", insertError);
    // Lưu thất bại thì bật lại mục tiêu cũ, để người học không bị mất mục tiêu
    if (oldGoals?.length) {
      await supabase.from("study_goals").update({ is_active: true }).in("id", oldGoals.map((g) => g.id));
    }
    return { ok: false, error: SAVE_ERROR };
  }

  revalidatePath("/roadmap");
  revalidatePath("/progress");
  revalidatePath("/home");
  revalidatePath("/lessons");
  return { ok: true };
}
