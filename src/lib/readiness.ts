// BR22 – Chỉ số sẵn sàng (điểm khác biệt C). Hàm thuần: nhận câu trả lời đã đọc ở máy chủ
// (loadAnswerRecords trong weakness.ts), trả kết quả. Không import "@/…" để bài test chạy trực tiếp được.
//
//   - Ba kỹ năng: Nghe, Đọc, Viết. Câu từ vựng và ngữ pháp tính vào Đọc.
//   - Câu trả lời đã chấm trong 30 ngày gần nhất, ở cấp mục tiêu, mọi loại phiên
//     (bài học, luyện tập, ôn điểm yếu, ôn tổng hợp, thi thử đã nộp).
//   - Câu đúng nhưng gắn cờ "chưa chắc" tính là sai (cùng quy tắc với điểm yếu: countsAsWrong).
//   - Kỹ năng cần ít nhất 10 câu mới có chỉ số; ít hơn là "Chưa đủ dữ liệu".
//   - Chỉ số tổng = trung bình các kỹ năng đủ dữ liệu. Ngưỡng đạt 60%:
//     từ 60% "Sẵn sàng", 45–59% "Gần đạt", dưới 45% "Cần cố gắng".

import { SKILL_OF_TYPE, type QuestionType } from "./questions/types.ts";
import { countsAsWrong, recentAnswers, type AnswerRecord } from "./weakness.ts";

export const READINESS_SKILLS = ["listening", "reading", "writing"] as const;
export type ReadinessSkill = (typeof READINESS_SKILLS)[number];

export const READINESS_SKILL_LABEL: Record<ReadinessSkill, string> = {
  listening: "Nghe",
  reading: "Đọc",
  writing: "Viết",
};

/** Mỗi kỹ năng cần từng này câu trả lời mới có chỉ số */
export const MIN_SKILL_ANSWERS = 10;
/** Ngưỡng đạt (phần trăm) */
export const READY_PERCENT = 60;
export const NEAR_PERCENT = 45;

export type ReadinessStatus = "ready" | "near" | "low" | "no_data";

export const READINESS_STATUS_LABEL: Record<ReadinessStatus, string> = {
  ready: "Sẵn sàng",
  near: "Gần đạt",
  low: "Cần cố gắng",
  no_data: "Chưa đủ dữ liệu",
};

export type SkillReadiness = {
  skill: ReadinessSkill;
  answered: number;
  correct: number;
  /** 0–100, làm tròn; null khi dưới 10 câu */
  percent: number | null;
  /** Số câu cần làm thêm để có chỉ số (0 khi đã đủ) */
  missing: number;
};

export type Readiness = {
  skills: SkillReadiness[];
  /** Chỉ số tổng 0–100; null khi không kỹ năng nào đủ dữ liệu */
  percent: number | null;
  status: ReadinessStatus;
};

/** Kỹ năng tính chỉ số của một dạng câu: từ vựng và ngữ pháp tính vào Đọc */
export function readinessSkillOf(type: QuestionType): ReadinessSkill {
  const skill = SKILL_OF_TYPE[type];
  return skill === "listening" || skill === "writing" ? skill : "reading";
}

export function readinessStatus(percent: number | null): ReadinessStatus {
  if (percent === null) return "no_data";
  if (percent >= READY_PERCENT) return "ready";
  if (percent >= NEAR_PERCENT) return "near";
  return "low";
}

export function computeReadiness(records: readonly AnswerRecord[], levelId: number, now: Date): Readiness {
  const counts = new Map<ReadinessSkill, { answered: number; correct: number }>(
    READINESS_SKILLS.map((s) => [s, { answered: 0, correct: 0 }]),
  );
  for (const record of recentAnswers(records, levelId, now)) {
    const c = counts.get(readinessSkillOf(record.questionType))!;
    c.answered += 1;
    if (!countsAsWrong(record)) c.correct += 1;
  }

  const skills = READINESS_SKILLS.map((skill): SkillReadiness => {
    const { answered, correct } = counts.get(skill)!;
    const enough = answered >= MIN_SKILL_ANSWERS;
    return {
      skill,
      answered,
      correct,
      percent: enough ? Math.round((correct / answered) * 100) : null,
      missing: enough ? 0 : MIN_SKILL_ANSWERS - answered,
    };
  });

  // Trung bình trên tỷ lệ chưa làm tròn, rồi mới làm tròn
  const rates = skills.filter((s) => s.percent !== null).map((s) => s.correct / s.answered);
  const percent = rates.length > 0 ? Math.round((rates.reduce((a, b) => a + b, 0) / rates.length) * 100) : null;
  return { skills, percent, status: readinessStatus(percent) };
}
