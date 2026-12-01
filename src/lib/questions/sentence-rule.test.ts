import assert from "node:assert/strict";
import { test } from "node:test";
import { isHanChar, MIN_SENTENCE_HANZI, sentenceProblems, sentenceProblemText } from "./sentence-rule.ts";

test("BR19: ngưỡng 5 chữ Hán", () => {
  assert.equal(MIN_SENTENCE_HANZI, 5);
  assert.deepEqual(sentenceProblems("已经", "他已经走了"), []);
  assert.deepEqual(sentenceProblems("已经", "他已经走"), ["too_short"]);
});

test("BR19: liệt kê đủ các lỗi để báo cho học viên", () => {
  assert.deepEqual(sentenceProblems("已经", ""), ["empty"]);
  assert.deepEqual(sentenceProblems("已经", "，。"), ["empty"]);
  assert.deepEqual(sentenceProblems("已经", "ok"), ["missing_word", "not_hanzi", "too_short"]);
  assert.deepEqual(sentenceProblems("已经", "我吃饭了吗你"), ["missing_word"]);
  assert.deepEqual(sentenceProblems("已经", "我已经吃了3碗饭"), ["not_hanzi"]);
  for (const p of ["empty", "missing_word", "not_hanzi", "too_short"] as const) {
    assert.ok(sentenceProblemText(p, "已经").length > 0);
  }
  assert.match(sentenceProblemText("missing_word", "已经"), /已经/);
});

test("chữ Hán: gồm chữ cơ bản, mở rộng A/B, không gồm dấu câu, chữ Latin, số", () => {
  for (const ch of ["我", "㐀", "𠀀", "飯", "丽"]) assert.ok(isHanChar(ch), ch);
  for (const ch of ["。", "a", "Ａ", "3", "ā", "　", "々"]) assert.ok(!isHanChar(ch), ch);
});
