// Bài test BR22 – Chỉ số sẵn sàng.
import assert from "node:assert/strict";
import { describe, test } from "node:test";
import type { QuestionType } from "./questions/types.ts";
import { computeReadiness, readinessSkillOf, readinessStatus } from "./readiness.ts";
import type { AnswerRecord } from "./weakness.ts";

const NOW = new Date("2026-12-05T10:00:00+07:00");
const RECENT = "2026-12-01T10:00:00+07:00";

function answers(
  type: QuestionType,
  count: number,
  correct: number,
  extra: Partial<AnswerRecord> = {},
): AnswerRecord[] {
  return Array.from({ length: count }, (_, i) => ({
    answeredAt: RECENT,
    isCorrect: i < correct,
    isFlagged: false,
    selfAssessment: null,
    levelId: 3,
    questionType: type,
    topicId: null,
    grammarPointId: null,
    ...extra,
  }));
}

describe("BR22: Chỉ số sẵn sàng", () => {
  test("từ vựng và ngữ pháp tính vào Đọc", () => {
    assert.equal(readinessSkillOf("vocab_meaning"), "reading");
    assert.equal(readinessSkillOf("grammar_fill"), "reading");
    assert.equal(readinessSkillOf("listening_picture"), "listening");
    assert.equal(readinessSkillOf("writing_hanzi"), "writing");
  });

  test("đủ cả ba kỹ năng: chỉ số tổng là trung bình, so với ngưỡng 60%", () => {
    const r = computeReadiness(
      [
        ...answers("listening_picture", 10, 5), // 50%
        ...answers("reading_match", 5, 4),
        ...answers("vocab_meaning", 5, 4), // Đọc 8/10 = 80%
        ...answers("writing_hanzi", 10, 6), // 60%
      ],
      3,
      NOW,
    );
    assert.deepEqual(
      r.skills.map((s) => [s.skill, s.answered, s.percent]),
      [
        ["listening", 10, 50],
        ["reading", 10, 80],
        ["writing", 10, 60],
      ],
    );
    assert.equal(r.percent, 63);
    assert.equal(r.status, "ready");
  });

  test("câu đúng nhưng gắn cờ chưa chắc tính là sai", () => {
    const r = computeReadiness(
      [...answers("reading_match", 6, 6), ...answers("reading_match", 4, 4, { isFlagged: true })],
      3,
      NOW,
    );
    assert.equal(r.skills[1].correct, 6);
    assert.equal(r.skills[1].percent, 60);
  });

  test("dưới 10 câu: kỹ năng chưa có chỉ số, báo số câu còn thiếu", () => {
    const r = computeReadiness([...answers("listening_picture", 7, 7), ...answers("reading_match", 10, 5)], 3, NOW);
    assert.deepEqual([r.skills[0].percent, r.skills[0].missing], [null, 3]);
    assert.deepEqual([r.skills[2].percent, r.skills[2].missing], [null, 10]);
  });

  test("chỉ một kỹ năng đủ dữ liệu: chỉ số tổng bằng kỹ năng đó", () => {
    const r = computeReadiness([...answers("reading_match", 20, 10), ...answers("writing_hanzi", 9, 9)], 3, NOW);
    assert.equal(r.percent, 50);
    assert.equal(r.status, "near");
  });

  test("không kỹ năng nào đủ dữ liệu: Chưa đủ dữ liệu", () => {
    const r = computeReadiness(answers("listening_picture", 9, 9), 3, NOW);
    assert.equal(r.percent, null);
    assert.equal(r.status, "no_data");
  });

  test("bỏ câu ngoài 30 ngày, khác cấp mục tiêu, hoặc chưa chấm", () => {
    const r = computeReadiness(
      [
        ...answers("reading_match", 10, 10, { answeredAt: "2026-10-01T10:00:00+07:00" }),
        ...answers("reading_match", 10, 10, { levelId: 2 }),
        ...answers("reading_match", 10, 0, { isCorrect: null }),
      ],
      3,
      NOW,
    );
    assert.equal(r.skills[1].answered, 0);
    assert.equal(r.status, "no_data");
  });

  test("ngưỡng: 60 trở lên Sẵn sàng, 45–59 Gần đạt, dưới 45 Cần cố gắng", () => {
    assert.equal(readinessStatus(60), "ready");
    assert.equal(readinessStatus(59), "near");
    assert.equal(readinessStatus(45), "near");
    assert.equal(readinessStatus(44), "low");
  });
});
