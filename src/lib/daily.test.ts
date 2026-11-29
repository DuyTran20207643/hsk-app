import assert from "node:assert/strict";
import { test } from "node:test";
import { compoundsOf, dailyIndex, MIN_COMPOUNDS, pickCharacterOfDay, pickFalseFriendOfDay, type DailyWordLike } from "./daily.ts";

let seq = 0;
function word(hanzi: string, levelId = 1, isFalseFriend = false, pinyin = hanzi): DailyWordLike {
  seq += 1;
  return { id: `w${String(seq).padStart(3, "0")}`, hanzi, pinyin, levelId, isFalseFriend };
}

const DAYS = Array.from({ length: 40 }, (_, i) => `2026-11-${String((i % 28) + 1).padStart(2, "0")}`);

test("dailyIndex: cùng ngày cùng loại thì giống nhau, luôn nằm trong danh sách", () => {
  assert.equal(dailyIndex("2026-11-24", "char:3", 7), dailyIndex("2026-11-24", "char:3", 7));
  for (const day of DAYS) {
    const i = dailyIndex(day, "char:3", 7);
    assert.ok(i >= 0 && i < 7);
  }
  assert.equal(dailyIndex("2026-11-24", "x", 0), -1);
});

test("dailyIndex: qua nhiều ngày thì đổi lựa chọn", () => {
  const picked = new Set(DAYS.map((d) => dailyIndex(d, "char:3", 10)));
  assert.ok(picked.size >= 5, `chỉ có ${picked.size} lựa chọn khác nhau`);
});

test("từ ghép: chỉ lấy từ 2 chữ trở lên có chứa chữ đó, xếp theo cấp", () => {
  const words = [word("学"), word("大学", 2), word("学生", 1), word("学习", 1), word("好")];
  assert.deepEqual(
    compoundsOf("学", words).map((w) => w.hanzi),
    ["学习", "学生", "大学"],
  );
});

test("chữ của ngày: cần ít nhất 3 từ ghép", () => {
  assert.equal(MIN_COMPOUNDS, 3);
  const words = [word("学"), word("学生"), word("学习"), word("大学"), word("好"), word("好吃"), word("你好")];
  for (const day of DAYS) {
    const pick = pickCharacterOfDay(words, 3, day);
    assert.equal(pick?.character.hanzi, "学"); // 好 chỉ có 2 từ ghép
  }
  // Bớt một từ ghép thì không còn chữ nào đủ điều kiện
  assert.equal(pickCharacterOfDay(words.filter((w) => w.hanzi !== "学习"), 3, "2026-11-24"), null);
});

test("chữ của ngày: chữ phải thuộc HSK 1 → cấp mục tiêu, từ ghép thì cấp nào cũng tính", () => {
  const words = [word("学", 2), word("学生", 3), word("学习", 3), word("大学", 3)];
  assert.equal(pickCharacterOfDay(words, 1, "2026-11-24"), null);
  const pick = pickCharacterOfDay(words, 2, "2026-11-24");
  assert.equal(pick?.character.hanzi, "学");
  assert.equal(pick?.compounds.length, 3);
});

test("chữ của ngày: giống nhau với mọi học viên cùng cấp, không phụ thuộc thứ tự dữ liệu", () => {
  const words = [
    word("学"), word("学生"), word("学习"), word("大学"),
    word("天"), word("今天"), word("明天"), word("天气"),
    word("人"), word("中国人"), word("人们"), word("男人"),
  ];
  for (const day of DAYS) {
    const a = pickCharacterOfDay(words, 3, day);
    const b = pickCharacterOfDay([...words].reverse(), 3, day);
    assert.equal(a?.character.hanzi, b?.character.hanzi);
    assert.deepEqual(a?.compounds.map((w) => w.id), b?.compounds.map((w) => w.id));
  }
  const chars = new Set(DAYS.map((d) => pickCharacterOfDay(words, 3, d)?.character.hanzi));
  assert.equal(chars.size, 3);
});

test("chữ của ngày: chữ có hai cách đọc lấy cách đọc ở cấp thấp nhất, bỏ ký tự không phải chữ Hán", () => {
  const words = [word("了", 2, false, "liǎo"), word("了", 1, false, "le"), word("为了"), word("了解"), word("好了"), word("A"), word("A1")];
  assert.equal(pickCharacterOfDay(words, 3, "2026-11-24")?.character.pinyin, "le");
});

test("từ dễ nhầm hôm nay: chỉ từ có is_false_friend đến cấp mục tiêu", () => {
  const words = [word("表情", 3, true), word("东西", 1, true), word("你好", 1), word("新闻", 2, true)];
  for (const day of DAYS) {
    const level1 = pickFalseFriendOfDay(words, 1, day);
    assert.equal(level1?.hanzi, "东西");
    const level3 = pickFalseFriendOfDay(words, 3, day);
    assert.ok(level3?.isFalseFriend);
  }
  assert.equal(pickFalseFriendOfDay(words.filter((w) => !w.isFalseFriend), 3, "2026-11-24"), null);
  const all = new Set(DAYS.map((d) => pickFalseFriendOfDay(words, 3, d)?.hanzi));
  assert.ok(all.size >= 2);
});
