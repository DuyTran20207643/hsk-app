// Kiểm tra migration 0011 (đề HSK 3.0) bằng PostgreSQL thật chạy trong PGlite:
// dạng câu writing_sentence, tự đánh giá sau khi nộp (self_assess_answer), get_attempt trả kết quả
// tự đánh giá, câu "Chưa đúng" được xếp vào nhóm từng làm sai, HSK 2 tối đa 300 điểm.
import assert from "node:assert/strict";
import { after, before, describe, test } from "node:test";
import type { PGlite } from "@electric-sql/pglite";
import { asUser, createTestDb, createUser } from "../test-db.ts";

const LEARNER = "11111111-1111-4111-8111-111111111111";
const OTHER = "22222222-2222-4222-8222-222222222222";

type Json = Record<string, unknown>;

let db: PGlite;
let seq = 0;

async function sentenceQuestion(level = 3) {
  seq += 1;
  const id = `cccccccc-0000-4000-8000-${String(seq).padStart(12, "0")}`;
  await db.query(
    `insert into public.questions (id, level_id, question_type, skill, content, answer)
     values ($1, $2, 'writing_sentence', 'writing', '{"word":"已经","pinyin":"yǐjīng"}', '{"samples":["我已经吃饭了。"]}')`,
    [id, level],
  );
  return id;
}

async function choiceQuestion(level = 3) {
  seq += 1;
  const id = `cccccccc-0000-4000-8000-${String(seq).padStart(12, "0")}`;
  await db.query(
    `insert into public.questions (id, level_id, question_type, skill, content, answer)
     values ($1, $2, 'reading_match', 'reading', '{"stem":"你好","options":["a","b","c"]}', '{"index":0}')`,
    [id, level],
  );
  return id;
}

const call = <T = Json>(user: string, sql: string, params: unknown[]) =>
  asUser(db, user, async () => (await db.query<{ r: T }>(sql, params)).rows[0].r);

const start = (config: object, user = LEARNER) =>
  call<string>(user, "select public.start_attempt('practice', $1::jsonb) as r", [JSON.stringify(config)]);
const submit = (attemptId: string, questionId: string, response: object) =>
  call(LEARNER, "select public.submit_answer($1, $2, $3::jsonb, false) as r", [attemptId, questionId, JSON.stringify(response)]);
const assess = (attemptId: string, questionId: string, correct: boolean | null, user = LEARNER) =>
  call(user, "select public.self_assess_answer($1, $2, $3) as r", [attemptId, questionId, correct]);
const getAttempt = (attemptId: string) => call(LEARNER, "select public.get_attempt($1) as r", [attemptId]);

before(async () => {
  db = await createTestDb();
  await createUser(db, LEARNER);
  await createUser(db, OTHER);
});
after(async () => {
  await db.close();
});

describe("đặt câu với từ cho sẵn", () => {
  test("submit_answer chấm theo BR19, trả câu mẫu sau khi nộp", async () => {
    const q = await sentenceQuestion();
    const id = await start({ question_types: ["writing_sentence"], level_id: 3, count: 1 });
    const r = await submit(id, q, { text: "我已经到学校了。" });
    assert.equal(r.is_correct, true);
    assert.deepEqual(r.answer, { samples: ["我已经吃饭了。"] });
  });

  test("start_attempt nhận dạng câu writing_sentence", async () => {
    const id = await start({ question_types: ["writing_sentence"], count: 5 });
    const view = await getAttempt(id);
    assert.ok((view.questions as Json[]).every((q) => q.type === "writing_sentence"));
  });

  test("tự đánh giá: lưu kết quả, đổi ý được, không đổi điểm đã chấm", async () => {
    const q = await sentenceQuestion();
    const id = await start({ question_types: ["writing_sentence"], level_id: 3, count: 1 });
    await submit(id, q, { text: "我已经吃饭了。" });

    assert.deepEqual(await assess(id, q, false), { self_assessment: false });
    let view = await getAttempt(id);
    let result = (view.questions as Json[]).find((x) => x.id === q)!.result as Json;
    assert.equal(result.self_assessment, false);
    assert.equal(result.is_correct, true, "is_correct giữ nguyên");

    await assess(id, q, true);
    view = await getAttempt(id);
    result = (view.questions as Json[]).find((x) => x.id === q)!.result as Json;
    assert.equal(result.self_assessment, true);

    const { rows } = await db.query<{ correct_count: number | null }>("select correct_count from public.attempts where id = $1", [id]);
    assert.equal(rows[0].correct_count, null, "chưa kết thúc phiên thì chưa có điểm");
  });

  test("tự đánh giá: chưa nộp, câu không phải đặt câu, phiên của người khác thì bị từ chối", async () => {
    const q = await sentenceQuestion();
    const c = await choiceQuestion();
    const id = await start({ question_types: ["writing_sentence", "reading_match"], level_id: 3, count: 50 });
    await assert.rejects(assess(id, q, true), /nộp câu này trước/);
    await submit(id, c, { index: 0 });
    await assert.rejects(assess(id, c, true), /Chỉ câu đặt câu/);
    await submit(id, q, { text: "我已经吃饭了。" });
    await assert.rejects(assess(id, q, true, OTHER), /Không tìm thấy phiên/);
    await assert.rejects(assess(id, q, null), /Bạn hãy chọn/);
  });

  test("học viên không ghi thẳng được cột self_assessment", async () => {
    const q = await sentenceQuestion();
    const id = await start({ question_types: ["writing_sentence"], level_id: 3, count: 1 });
    await submit(id, q, { text: "我已经吃饭了。" });
    await assert.rejects(
      asUser(db, LEARNER, () => db.query("update public.answers set self_assessment = true where attempt_id = $1", [id])),
      /permission denied/,
    );
  });

  test("câu tự đánh giá Chưa đúng được xếp vào nhóm từng làm sai", async () => {
    const level = 1; // cấp riêng để không lẫn câu của các bài test khác
    const q = await sentenceQuestion(level);
    const first = await start({ question_types: ["writing_sentence"], level_id: level, count: 1 });
    await submit(first, q, { text: "我已经吃饭了。" });
    await assess(first, q, false);
    const mixed = await call<string>(LEARNER, "select public.start_attempt('mixed', $1::jsonb) as r", [
      JSON.stringify({ level_id: level, count: 1 }),
    ]);
    const { rows } = await db.query<{ config: Json }>("select config from public.attempts where id = $1", [mixed]);
    assert.deepEqual(rows[0].config.groups, { [q]: "wrong" });
  });
});

test("HSK 2 theo bản 3.0: tối đa 300 điểm, đạt từ 180", async () => {
  const { rows } = await db.query<{ max_score: number; pass_score: number }>(
    "select max_score, pass_score from public.hsk_levels where id = 2",
  );
  assert.deepEqual(rows[0], { max_score: 300, pass_score: 180 });
});
