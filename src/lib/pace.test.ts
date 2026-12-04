// Bài test BR23 (tiến độ theo từ) và BR16 (khi nào gợi ý học bù).
import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { catchUpPlan, computePace, paceLabel, shouldShowBehindAlert } from "./pace.ts";

// Mục tiêu đặt ngày 01/11, thi 11/12: còn 40 ngày → 35 ngày học; cấp có 350 từ → 10 từ mới mỗi ngày
const goal = { goalStart: "2026-11-01", examDate: "2026-12-11", dailyMinutes: 30, totalWords: 350 };

describe("BR23: tiến độ theo từ", () => {
  test("số từ mới mỗi ngày lấy theo plan.ts; số từ dự kiến = số từ mỗi ngày × số ngày đã qua", () => {
    const pace = computePace({ ...goal, today: "2026-11-11", learnedWords: 100 });
    assert.equal(pace.newWordsPerDay, 10);
    assert.equal(pace.expectedWords, 100);
  });

  test("đúng tiến độ: bằng số dự kiến, hoặc thiếu chưa đủ một ngày", () => {
    for (const learnedWords of [100, 95, 105]) {
      const pace = computePace({ ...goal, today: "2026-11-11", learnedWords });
      assert.equal(pace.status, "on_track");
      assert.equal(pace.days, 0);
      assert.equal(paceLabel(pace), "Đúng tiến độ");
    }
  });

  test("chậm: số từ thiếu quy ra ngày, làm tròn xuống; từ 3 ngày thì gợi ý học bù", () => {
    const three = computePace({ ...goal, today: "2026-11-11", learnedWords: 70 });
    assert.deepEqual([three.status, three.days], ["behind", 3]);
    assert.equal(paceLabel(three), "Chậm 3 ngày");
    assert.equal(shouldShowBehindAlert(three), true);

    const two = computePace({ ...goal, today: "2026-11-11", learnedWords: 75 });
    assert.deepEqual([two.status, two.days], ["behind", 2]);
    assert.equal(shouldShowBehindAlert(two), false);
  });

  test("vượt: học nhiều hơn dự kiến thì hiện Vượt n ngày, không gợi ý học bù", () => {
    const pace = computePace({ ...goal, today: "2026-11-11", learnedWords: 135 });
    assert.deepEqual([pace.status, pace.days], ["ahead", 3]);
    assert.equal(paceLabel(pace), "Vượt 3 ngày");
    assert.equal(shouldShowBehindAlert(pace), false);
  });

  test("ngày đầu tiên: chưa dự kiến từ nào; đã có thẻ từ trước thì tính là vượt", () => {
    assert.equal(computePace({ ...goal, today: "2026-11-01", learnedWords: 0 }).status, "on_track");
    assert.equal(computePace({ ...goal, today: "2026-11-01", learnedWords: 0 }).expectedWords, 0);
    const early = computePace({ ...goal, today: "2026-11-01", learnedWords: 25 });
    assert.deepEqual([early.status, early.days], ["ahead", 2]);
  });

  test("đã học hết từ của cấp: số dự kiến không vượt tổng số từ nên không bị tính là chậm", () => {
    // 37 ngày × 10 từ = 370 > 350 từ của cấp
    const done = computePace({ ...goal, today: "2026-12-08", learnedWords: 350 });
    assert.equal(done.expectedWords, 350);
    assert.equal(done.status, "on_track");
    const almost = computePace({ ...goal, today: "2026-12-08", learnedWords: 330 });
    assert.deepEqual([almost.status, almost.days], ["behind", 2]);
  });

  test("cấp không có từ thì luôn bám lộ trình", () => {
    const pace = computePace({ ...goal, totalWords: 0, today: "2026-11-20", learnedWords: 0 });
    assert.deepEqual([pace.status, pace.days], ["on_track", 0]);
  });
});

describe("Tăng từ mới mỗi ngày: đủ bù số từ còn thiếu trước ngày thi", () => {
  test("số từ còn thiếu chia cho số ngày học còn lại, thời lượng đủ cho số từ đó", () => {
    // Còn 30 ngày → 25 ngày học; thiếu 350 − 70 = 280 từ → 12 từ mỗi ngày → cần 22 phút → chọn 30 phút
    const plan = catchUpPlan({ today: "2026-11-11", examDate: "2026-12-11", dailyMinutes: 15, totalWords: 350, learnedWords: 70 });
    assert.deepEqual(plan, { newWordsPerDay: 12, dailyMinutes: 30 });
  });

  test("không giảm thời lượng đang chọn; cần quá 60 phút thì chọn 60", () => {
    const keep = catchUpPlan({ today: "2026-11-11", examDate: "2026-12-11", dailyMinutes: 45, totalWords: 350, learnedWords: 70 });
    assert.equal(keep.dailyMinutes, 45);
    const max = catchUpPlan({ today: "2026-12-01", examDate: "2026-12-11", dailyMinutes: 30, totalWords: 350, learnedWords: 70 });
    assert.deepEqual(max, { newWordsPerDay: 56, dailyMinutes: 60 });
  });
});
