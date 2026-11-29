import assert from "node:assert/strict";
import { test } from "node:test";
import { formatWeekdayVN, roadmapProgress, URGENT_DAYS_LEFT } from "./plan.ts";

test("lộ trình: ngày đầu là ngày 1, tổng số ngày từ ngày đặt mục tiêu đến ngày thi", () => {
  const p = roadmapProgress("2026-10-01", "2026-12-05", "2026-10-01");
  assert.equal(p.totalDays, 65);
  assert.equal(p.dayNumber, 1);
  assert.equal(p.daysLeft, 65);
  assert.equal(p.urgent, false);
});

test("lộ trình: giữa chặng, qua ranh giới tháng", () => {
  const p = roadmapProgress("2026-10-01", "2026-12-05", "2026-10-25");
  assert.equal(p.dayNumber, 25);
  assert.equal(p.daysLeft, 41);
  assert.ok(Math.abs(p.fraction - 25 / 65) < 1e-9);
});

test("lộ trình: từ 7 ngày trở xuống thì cảnh báo", () => {
  assert.equal(URGENT_DAYS_LEFT, 7);
  assert.equal(roadmapProgress("2026-10-01", "2026-12-05", "2026-11-27").urgent, false); // còn 8 ngày
  assert.equal(roadmapProgress("2026-10-01", "2026-12-05", "2026-11-28").urgent, true); // còn 7 ngày
});

test("lộ trình: đã qua ngày thi thì không vượt quá tổng số ngày", () => {
  const p = roadmapProgress("2026-10-01", "2026-12-05", "2026-12-10");
  assert.equal(p.dayNumber, 65);
  assert.equal(p.daysLeft, -5);
  assert.equal(p.fraction, 1);
});

test("ngày đầu trang chủ theo giờ Việt Nam", () => {
  // 17:30 giờ UTC ngày 23/11 là 00:30 ngày 24/11 ở Việt Nam
  assert.equal(formatWeekdayVN(new Date("2026-11-23T17:30:00Z")), "Thứ Ba, 24 tháng 11");
});
