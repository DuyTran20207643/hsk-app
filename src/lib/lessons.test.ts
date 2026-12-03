// Kiểm tra phần chia bài tự động (BR20), gợi ý bài tiếp theo, và migration 0012
// (lưu kết quả chia bài, chạy lại không mất tiến độ, hoàn thành bài BR21) bằng PostgreSQL thật trong PGlite.
import assert from "node:assert/strict";
import { after, before, describe, test } from "node:test";
import type { PGlite } from "@electric-sql/pglite";
import {
  getNextLesson,
  MIXED_TITLE,
  partSizes,
  planLessons,
  type ExistingLesson,
  type LessonPlan,
  type LessonSummary,
  type PlanItem,
} from "./lessons.ts";
import { asUser, createTestDb, createUser } from "./test-db.ts";

const items = (prefix: string, count: number, topicId: number | null): PlanItem[] =>
  Array.from({ length: count }, (_, i) => ({ id: `${prefix}${i + 1}`, topicId }));

const TOPICS = [
  { id: 1, name: "Gia đình", sortOrder: 2 },
  { id: 2, name: "Ăn uống", sortOrder: 1 },
  { id: 3, name: "Thời tiết", sortOrder: 3 },
];

describe("BR20: chia bài theo chủ đề", () => {
  test("chủ đề 5–20 từ là một bài, tên đúng tên chủ đề, xếp theo thứ tự chủ đề", () => {
    const plan = planLessons({
      topics: TOPICS,
      words: [...items("f", 6, 1), ...items("e", 20, 2)],
      questions: [...items("qf", 2, 1), ...items("qe", 1, 2)],
    });
    assert.deepEqual(
      plan.lessons.map((l) => [l.title, l.part, l.wordIds.length, l.questionIds.length]),
      [
        ["Ăn uống", 1, 20, 1],
        ["Gia đình", 1, 6, 2],
      ],
    );
    assert.ok(plan.lessons.every((l) => l.lessonId === null));
  });

  test("chủ đề trên 20 từ chia nhiều bài, mỗi bài tối đa 15 từ, câu hỏi chia đều", () => {
    assert.deepEqual(partSizes(20), [20]);
    assert.deepEqual(partSizes(21), [11, 10]);
    assert.deepEqual(partSizes(31), [11, 10, 10]);
    assert.deepEqual(partSizes(45), [15, 15, 15]);

    const plan = planLessons({ topics: TOPICS, words: items("f", 31, 1), questions: items("q", 5, 1) });
    assert.deepEqual(
      plan.lessons.map((l) => [l.title, l.part, l.wordIds.length, l.questionIds.length]),
      [
        ["Gia đình 1", 1, 11, 2],
        ["Gia đình 2", 2, 10, 2],
        ["Gia đình 3", 3, 10, 1],
      ],
    );
    assert.ok(plan.lessons.every((l) => l.wordIds.length <= 15));
    // Không mất, không trùng từ nào
    assert.equal(new Set(plan.lessons.flatMap((l) => l.wordIds)).size, 31);
  });

  test("chủ đề dưới 5 từ và từ không có chủ đề gộp vào bài Tổng hợp, xếp cuối", () => {
    const plan = planLessons({
      topics: TOPICS,
      words: [...items("t", 4, 3), ...items("f", 5, 1), ...items("n", 2, null)],
      questions: [...items("qt", 1, 3), ...items("qn", 1, null), ...items("qf", 1, 1)],
    });
    assert.deepEqual(
      plan.lessons.map((l) => [l.title, l.topicId, l.wordIds.length, l.questionIds.length]),
      [
        ["Gia đình", 1, 5, 1],
        [MIXED_TITLE, null, 6, 2],
      ],
    );
    assert.deepEqual(plan.lessons[1].wordIds.sort(), ["n1", "n2", "t1", "t2", "t3", "t4"]);
  });

  test("không có từ thì không có bài", () => {
    assert.deepEqual(planLessons({ topics: TOPICS, words: [], questions: items("q", 3, 1) }).lessons, []);
  });

  test("chạy lại: giữ bài cũ theo chủ đề + phần, giữ tên tự đặt, thêm bài mới, ẩn bài không còn từ", () => {
    const existing: ExistingLesson[] = [
      { id: "L-fam", topicId: 1, part: 1, title: "Gia đình", sortOrder: 1, isPublished: true },
      { id: "L-food", topicId: 2, part: 1, title: "Món ăn ngon", sortOrder: 2, isPublished: true },
      { id: "L-weather", topicId: 3, part: 1, title: "Thời tiết", sortOrder: 3, isPublished: true },
    ];
    const plan = planLessons({
      topics: TOPICS,
      // Gia đình tăng lên 25 từ (thành 2 bài), Ăn uống giữ 6 từ, Thời tiết còn 2 từ (sang Tổng hợp)
      words: [...items("f", 25, 1), ...items("e", 6, 2), ...items("t", 2, 3)],
      questions: [],
    });
    const rerun = planLessons({
      topics: TOPICS,
      words: [...items("f", 25, 1), ...items("e", 6, 2), ...items("t", 2, 3)],
      questions: [],
      existing,
    });
    assert.equal(plan.hidden.length, 0);
    assert.deepEqual(
      rerun.lessons.map((l) => [l.lessonId, l.title, l.wordIds.length]),
      [
        ["L-food", "Món ăn ngon", 6], // tên quản trị viên tự đặt: giữ nguyên
        ["L-fam", "Gia đình 1", 13], // tên tự động: đổi theo số phần
        [null, "Gia đình 2", 12],
        [null, MIXED_TITLE, 2],
      ],
    );
    assert.deepEqual(rerun.hidden.map((l) => l.id), ["L-weather"]);
  });
});

describe("getNextLesson", () => {
  const lessons: LessonSummary[] = [
    { id: "c", levelId: 1, title: "Bài C", sortOrder: 3, isPublished: true },
    { id: "a", levelId: 1, title: "Bài A", sortOrder: 1, isPublished: true },
    { id: "h", levelId: 1, title: "Bài ẩn", sortOrder: 2, isPublished: false },
    { id: "b", levelId: 1, title: "Bài B", sortOrder: 2, isPublished: true },
    { id: "x", levelId: 2, title: "Bài HSK 2", sortOrder: 1, isPublished: true },
  ];

  test("bài công khai đầu tiên chưa hoàn thành ở cấp mục tiêu, kèm số thứ tự", () => {
    assert.deepEqual(getNextLesson(lessons, new Set(), 1), { lesson: lessons[1], number: 1 });
    assert.deepEqual(getNextLesson(lessons, new Set(["a"]), 1), { lesson: lessons[3], number: 2 });
    // Không khóa bài: học bỏ qua bài A vẫn được, gợi ý quay lại bài A
    assert.deepEqual(getNextLesson(lessons, new Set(["b", "c"]), 1), { lesson: lessons[1], number: 1 });
    assert.deepEqual(getNextLesson(lessons, new Set(), 2), { lesson: lessons[4], number: 1 });
  });

  test("hoàn thành hết hoặc cấp chưa có bài thì null", () => {
    assert.equal(getNextLesson(lessons, new Set(["a", "b", "c"]), 1), null);
    assert.equal(getNextLesson(lessons, new Set(), 3), null);
  });
});

// ---------------------------------------------------------------------
// Migration 0012 trên PostgreSQL thật
// ---------------------------------------------------------------------

const ADMIN = "aaaaaaaa-0000-4000-8000-000000000001";
const LEARNER = "11111111-1111-4111-8111-111111111111";
const OTHER = "22222222-2222-4222-8222-222222222222";
const LEVEL = 1;

type Json = Record<string, unknown>;
let db: PGlite;
let topicFamily: number;
let topicFood: number;
let seq = 0;

const uuid = (prefix: string) => {
  seq += 1;
  return `${prefix}-0000-4000-8000-${String(seq).padStart(12, "0")}`;
};

async function addWord(topicId: number | null) {
  const id = uuid("dddddddd");
  await db.query(
    `insert into public.words (id, hanzi, pinyin, han_viet, meaning_vi, level_id, topic_id)
     values ($1, $2, $3, '', 'nghĩa', $4, $5)`,
    [id, `字${seq}`, `zi${seq}`, LEVEL, topicId],
  );
  return id;
}

async function addQuestion(topicId: number | null) {
  const id = uuid("cccccccc");
  await db.query(
    `insert into public.questions (id, level_id, topic_id, question_type, skill, content, answer)
     values ($1, $2, $3, 'reading_match', 'reading', '{"stem":"你好","options":["a","b","c"]}', '{"index":0}')`,
    [id, LEVEL, topicId],
  );
  return id;
}

const call = <T = Json>(user: string, sql: string, params: unknown[]) =>
  asUser(db, user, async () => (await db.query<{ r: T }>(sql, params)).rows[0].r);

/** Giống trang quản trị: đọc dữ liệu hiện có, chia bài bằng planLessons rồi lưu qua hàm SQL */
async function runPlan(): Promise<LessonPlan> {
  const topics = (await db.query<{ id: number; name: string; sort_order: number | null }>(
    "select id, name, sort_order from public.topics",
  )).rows.map((t) => ({ id: t.id, name: t.name, sortOrder: t.sort_order }));
  const words = (await db.query<{ id: string; topic_id: number | null }>(
    "select id, topic_id from public.words where level_id = $1 and status = 'active' order by created_at, id",
    [LEVEL],
  )).rows.map((w) => ({ id: w.id, topicId: w.topic_id }));
  const questions = (await db.query<{ id: string; topic_id: number | null }>(
    "select id, topic_id from public.questions where level_id = $1 and status = 'active' order by id",
    [LEVEL],
  )).rows.map((q) => ({ id: q.id, topicId: q.topic_id }));
  const existing = (await db.query<{ id: string; topic_id: number | null; part: number; title: string; sort_order: number | null; is_published: boolean }>(
    "select id, topic_id, part, title, sort_order, is_published from public.lessons where level_id = $1",
    [LEVEL],
  )).rows.map((l) => ({ id: l.id, topicId: l.topic_id, part: l.part, title: l.title, sortOrder: l.sort_order, isPublished: l.is_published }));

  const plan = planLessons({ topics, words, questions, existing });
  const payload = plan.lessons.map((l) => ({
    lesson_id: l.lessonId,
    topic_id: l.topicId,
    part: l.part,
    title: l.title,
    word_ids: l.wordIds,
    question_ids: l.questionIds,
  }));
  await call(ADMIN, "select public.admin_apply_lesson_plan($1::smallint, $2::jsonb) as r", [LEVEL, JSON.stringify(payload)]);
  return plan;
}

const lessonsInDb = async () =>
  (await db.query<{ id: string; title: string; part: number; topic_id: number | null; is_published: boolean; words: number; questions: number }>(
    `select l.id, l.title, l.part, l.topic_id, l.is_published,
            count(*) filter (where li.item_type = 'word')::int as words,
            count(*) filter (where li.item_type = 'question')::int as questions
     from public.lessons l left join public.lesson_items li on li.lesson_id = l.id
     where l.level_id = $1
     group by l.id order by l.sort_order`,
    [LEVEL],
  )).rows;

describe("migration 0012: lưu bài, chạy lại, hoàn thành bài", () => {
  before(async () => {
    db = await createTestDb();
    await createUser(db, ADMIN, "admin");
    await createUser(db, LEARNER);
    await createUser(db, OTHER);
    await db.exec("delete from public.lesson_items; delete from public.lessons; delete from public.words; delete from public.questions;");
    topicFamily = (await db.query<{ id: number }>("insert into public.topics (name, sort_order) values ('Gia đình test', 1) returning id")).rows[0].id;
    topicFood = (await db.query<{ id: number }>("insert into public.topics (name, sort_order) values ('Ăn uống test', 2) returning id")).rows[0].id;
  });
  after(async () => {
    await db?.close();
  });

  let familyLesson: string;
  let familyWords: string[];

  test("chỉ quản trị viên lưu được kết quả chia bài", async () => {
    await assert.rejects(
      call(LEARNER, "select public.admin_apply_lesson_plan(1::smallint, '[]'::jsonb) as r", []),
      /quyền quản trị/,
    );
  });

  test("lần đầu: tạo bài theo chủ đề, công khai, đúng số từ / câu", async () => {
    familyWords = [];
    for (let i = 0; i < 6; i++) familyWords.push(await addWord(topicFamily));
    for (let i = 0; i < 3; i++) await addWord(topicFood); // dưới 5 từ → Tổng hợp
    await addWord(null);
    await addQuestion(topicFamily);
    await addQuestion(topicFamily);

    await runPlan();
    const rows = await lessonsInDb();
    assert.deepEqual(
      rows.map((l) => [l.title, l.words, l.questions, l.is_published]),
      [
        ["Gia đình test", 6, 2, true],
        [MIXED_TITLE, 4, 0, true],
      ],
    );
    familyLesson = rows[0].id;
  });

  test("học viên không tự ghi được tiến độ / điểm", async () => {
    await assert.rejects(
      asUser(db, LEARNER, () =>
        db.query("insert into public.lesson_progress (user_id, lesson_id, status, best_score) values ($1, $2, 'completed', 100)", [
          LEARNER,
          familyLesson,
        ]),
      ),
      /permission denied/,
    );
  });

  test("BR21: phải xem hết thẻ và làm hết câu mới hoàn thành; điểm = tỷ lệ đúng; thêm thẻ ôn ngày mai", async () => {
    await assert.rejects(call(LEARNER, "select public.complete_lesson($1, null) as r", [familyLesson]), /xem hết thẻ từ/);
    assert.equal(await call<number>(LEARNER, "select public.save_lesson_cards($1, 99) as r", [familyLesson]), 6);

    // Đã có sẵn một từ trong bộ ôn tập: không thêm trùng, không đổi ngày ôn
    await db.query("insert into public.srs_cards (user_id, word_id, due_date) values ($1, $2, '2030-01-01')", [LEARNER, familyWords[0]]);

    const attemptId = await call<string>(LEARNER, "select public.start_lesson_attempt($1) as r", [familyLesson]);
    // Mở lại thì vẫn là phiên cũ
    assert.equal(await call<string>(LEARNER, "select public.start_lesson_attempt($1) as r", [familyLesson]), attemptId);

    const attempt = (await db.query<{ question_ids: string[]; attempt_type: string; lesson_id: string }>(
      "select question_ids, attempt_type, lesson_id from public.attempts where id = $1",
      [attemptId],
    )).rows[0];
    assert.equal(attempt.attempt_type, "lesson");
    assert.equal(attempt.lesson_id, familyLesson);
    assert.equal(attempt.question_ids.length, 2);

    await call(LEARNER, "select public.submit_answer($1, $2, '{\"index\":0}'::jsonb, false) as r", [attemptId, attempt.question_ids[0]]);
    await assert.rejects(call(LEARNER, "select public.complete_lesson($1, $2) as r", [familyLesson, attemptId]), /hết câu hỏi/);
    await call(LEARNER, "select public.submit_answer($1, $2, '{\"index\":1}'::jsonb, false) as r", [attemptId, attempt.question_ids[1]]);

    // Người khác không dùng được phiên của học viên
    await call<number>(OTHER, "select public.save_lesson_cards($1, 6) as r", [familyLesson]);
    await assert.rejects(call(OTHER, "select public.complete_lesson($1, $2) as r", [familyLesson, attemptId]), /luyện tập/);

    const result = await call(LEARNER, "select public.complete_lesson($1, $2) as r", [familyLesson, attemptId]);
    assert.equal(Number(result.score), 50);
    assert.equal(result.added_cards, 5);

    const progress = (await db.query<{ status: string; best_score: string }>(
      "select status, best_score from public.lesson_progress where user_id = $1 and lesson_id = $2",
      [LEARNER, familyLesson],
    )).rows[0];
    assert.equal(progress.status, "completed");
    assert.equal(Number(progress.best_score), 50);

    const cards = (await db.query<{ word_id: string; due: string }>(
      `select word_id, due_date::text as due from public.srs_cards where user_id = $1`,
      [LEARNER],
    )).rows;
    assert.equal(cards.length, 6);
    assert.equal(cards.find((c) => c.word_id === familyWords[0])?.due, "2030-01-01");
    const tomorrow = (await db.query<{ d: string }>("select ((now() at time zone 'Asia/Ho_Chi_Minh')::date + 1)::text as d")).rows[0].d;
    assert.ok(cards.filter((c) => c.word_id !== familyWords[0]).every((c) => c.due === tomorrow));

    // Phiên đã nộp; gọi lại không thêm thẻ trùng
    const status = (await db.query<{ status: string }>("select status from public.attempts where id = $1", [attemptId])).rows[0].status;
    assert.equal(status, "submitted");
    const again = await call(LEARNER, "select public.complete_lesson($1, $2) as r", [familyLesson, attemptId]);
    assert.equal(again.added_cards, 0);
  });

  test("học lại điểm thấp hơn thì giữ điểm cao nhất", async () => {
    const attemptId = await call<string>(LEARNER, "select public.start_lesson_attempt($1) as r", [familyLesson]);
    const ids = (await db.query<{ question_ids: string[] }>("select question_ids from public.attempts where id = $1", [attemptId])).rows[0].question_ids;
    for (const id of ids) {
      await call(LEARNER, "select public.submit_answer($1, $2, '{\"index\":2}'::jsonb, false) as r", [attemptId, id]);
    }
    const result = await call(LEARNER, "select public.complete_lesson($1, $2) as r", [familyLesson, attemptId]);
    assert.equal(Number(result.score), 0);
    assert.equal(Number(result.best_score), 50);
  });

  test("chạy lại: bài cũ giữ nguyên mã và tiến độ, thêm bài mới, bài hết từ thì ẩn", async () => {
    // Gia đình tăng lên 25 từ → 2 bài; Tổng hợp mất hết từ (các từ chuyển sang chủ đề Ăn uống)
    for (let i = 0; i < 19; i++) await addWord(topicFamily);
    await db.query("update public.words set topic_id = $1 where level_id = $2 and topic_id is null", [topicFood, LEVEL]);
    for (let i = 0; i < 2; i++) await addWord(topicFood); // Ăn uống: 3 + 1 + 2 = 6 từ

    const plan = await runPlan();
    assert.equal(plan.hidden.length, 1);

    const rows = await lessonsInDb();
    assert.deepEqual(
      rows.map((l) => [l.title, l.words, l.is_published]),
      [
        ["Gia đình test 1", 13, true],
        [MIXED_TITLE, 0, false],
        ["Gia đình test 2", 12, true],
        ["Ăn uống test", 6, true],
      ],
    );
    assert.equal(rows[0].id, familyLesson);

    const progress = (await db.query<{ status: string; best_score: string }>(
      "select status, best_score from public.lesson_progress where user_id = $1 and lesson_id = $2",
      [LEARNER, familyLesson],
    )).rows[0];
    assert.equal(progress.status, "completed");
    assert.equal(Number(progress.best_score), 50);

    // Bài đã ẩn: học viên không mở được
    await assert.rejects(call(LEARNER, "select public.start_lesson_attempt($1) as r", [rows[1].id]), /Không tìm thấy bài học/);
  });
});
