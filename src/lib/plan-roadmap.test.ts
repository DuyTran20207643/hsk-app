// Bài test cho phần màn Lộ trình trong plan.ts: chia bài theo tuần, bản xem trước khi đổi mục tiêu.
// BR23 (số ngày chậm / vượt) có bài test riêng ở pace.test.ts.
import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { minutesForWords, planWeeks, previewGoalChange } from "./plan.ts";

describe("chia bài theo tuần", () => {
  test("tuần 7 ngày từ hôm nay, dừng trước 5 ngày cuối; bài chia đều, tuần đầu nhận phần dư", () => {
    // Còn 40 ngày → 35 ngày học = 5 tuần, 5 ngày cuối 08/12 → 13/12
    const plan = planWeeks({ today: "2026-11-03", examDate: "2026-12-13", lessonCount: 12 });
    assert.deepEqual(
      plan.weeks.map((w) => [w.start, w.end, w.from, w.to]),
      [
        ["2026-11-03", "2026-11-09", 0, 3],
        ["2026-11-10", "2026-11-16", 3, 6],
        ["2026-11-17", "2026-11-23", 6, 8],
        ["2026-11-24", "2026-11-30", 8, 10],
        ["2026-12-01", "2026-12-07", 10, 12],
      ],
    );
    assert.deepEqual(plan.finalDays, { start: "2026-12-08", end: "2026-12-13" });
  });

  test("tuần cuối ngắn hơn 7 ngày; ít bài hơn số tuần thì tuần cuối không có bài", () => {
    // 20 ngày → 15 ngày học → 3 tuần (7 + 7 + 1 ngày)
    const plan = planWeeks({ today: "2026-11-01", examDate: "2026-11-21", lessonCount: 2 });
    assert.deepEqual(
      plan.weeks.map((w) => [w.start, w.end, w.to - w.from]),
      [
        ["2026-11-01", "2026-11-07", 1],
        ["2026-11-08", "2026-11-14", 1],
        ["2026-11-15", "2026-11-15", 0],
      ],
    );
  });

  test("còn ít hơn 6 ngày: mọi bài dồn vào hôm nay; đã qua ngày thi thì không có tuần", () => {
    const soon = planWeeks({ today: "2026-11-01", examDate: "2026-11-04", lessonCount: 3 });
    assert.deepEqual(soon.weeks, [{ start: "2026-11-01", end: "2026-11-01", from: 0, to: 3 }]);
    assert.deepEqual(soon.finalDays, { start: "2026-11-01", end: "2026-11-04" });
    assert.deepEqual(planWeeks({ today: "2026-11-05", examDate: "2026-11-04", lessonCount: 3 }), { weeks: [], finalDays: null });
  });
});

describe("xem trước khi đổi mục tiêu", () => {
  const remainingByLevel = { 2: { words: 300, lessons: 20 }, 3: { words: 600, lessons: 40 } };
  const today = "2026-11-01";
  const before = { levelId: 2, examDate: "2026-12-06", dailyMinutes: 30 };

  test("Trước → Sau: số từ mỗi ngày, số ngày còn lại, số bài mỗi tuần", () => {
    const preview = previewGoalChange({
      before,
      after: { levelId: 2, examDate: "2027-01-05", dailyMinutes: 30 },
      remainingByLevel,
      today,
    });
    // Trước: 35 ngày → 30 ngày học → 10 từ / ngày; 5 tuần → 4 bài / tuần
    assert.deepEqual(
      [preview.before.daysLeft, preview.before.newWordsPerDay, preview.before.lessonsPerWeek, preview.before.tooManyWords],
      [35, 10, 4, false],
    );
    // Sau: 65 ngày → 60 ngày học → 5 từ / ngày; 9 tuần → 3 bài / tuần
    assert.ok(preview.after);
    assert.deepEqual([preview.after.daysLeft, preview.after.newWordsPerDay, preview.after.lessonsPerWeek], [65, 5, 3]);
    assert.equal(preview.dateError, null);
  });

  test("cảnh báo khi trên 30 từ mỗi ngày hoặc không đủ thời gian; ngày thi sai thì báo lỗi", () => {
    const dense = previewGoalChange({
      before,
      after: { levelId: 3, examDate: "2026-11-21", dailyMinutes: 30 },
      remainingByLevel,
      today,
    });
    // 600 từ / 15 ngày học = 40 từ / ngày
    assert.equal(dense.after?.newWordsPerDay, 40);
    assert.equal(dense.after?.tooManyWords, true);
    assert.equal(dense.after?.notEnoughTime, true);

    const bad = previewGoalChange({ before, after: { ...before, examDate: "2026-11-03" }, remainingByLevel, today });
    assert.equal(bad.after, null);
    assert.match(bad.dateError ?? "", /ít nhất 7 ngày/);
  });

  test("thời lượng đủ cho số từ mới", () => {
    assert.equal(minutesForWords(4), 15);
    assert.equal(minutesForWords(6), 30);
    assert.equal(minutesForWords(20), 30);
    assert.equal(minutesForWords(21), 45);
    assert.equal(minutesForWords(80), 60);
  });
});
