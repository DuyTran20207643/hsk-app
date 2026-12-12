// Bài test thẻ "Luyện đề" ở trang chủ.
import assert from "node:assert/strict";
import { test } from "node:test";
import { countPractice } from "./practice-overview.ts";

test("đếm dạng câu đã luyện theo kỹ năng; từ vựng, ngữ pháp không tính; đề thi thử đếm theo đề", () => {
  const counts = countPractice({
    availableTypes: ["listening_picture", "listening_long_dialogue", "reading_match", "writing_hanzi", "vocab_meaning", "listening_picture"],
    practicedTypes: ["listening_picture", "listening_picture", "vocab_meaning", "reading_fill_blank"],
    examIds: ["e1", "e2"],
    submittedExamIds: ["e1", "e1", "e9"],
  });
  assert.deepEqual(counts, {
    listening: { done: 1, total: 2 },
    reading: { done: 0, total: 1 },
    writing: { done: 0, total: 1 },
    exam: { done: 1, total: 2 },
  });
});
