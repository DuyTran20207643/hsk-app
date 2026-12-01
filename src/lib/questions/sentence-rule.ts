// BR19: chấm dạng "Viết – đặt câu với từ cho sẵn" (writing_sentence).
// Câu đạt khi: có chứa đúng từ cho sẵn, chỉ gồm chữ Hán và dấu câu, có ít nhất 5 chữ Hán.
// Máy không chấm được ngữ pháp hay nghĩa của câu, nên sau khi nộp học viên xem câu mẫu và tự đánh giá.
//
// BẢN SONG SINH: nhánh 'writing_sentence' trong hàm SQL public.grade_answer() (migration 0011).
// Hai bản dùng cùng các khoảng mã chữ Hán HAN_RANGES (types.ts) (không dùng \p{Script=Han}, vì Postgres không có).
// Sửa ở đây thì sửa cả hàm SQL bằng migration mới; grading.test.ts chạy chung bộ tình huống qua cả hai.
import { isHanChar } from "./types.ts";
import { normalizeForCompare } from "./validate.ts";

export { HAN_RANGES, isHanChar } from "./types.ts";

/** Số chữ Hán tối thiểu của một câu */
export const MIN_SENTENCE_HANZI = 5;

export type SentenceProblem = "empty" | "missing_word" | "not_hanzi" | "too_short";

/** Các lỗi của câu theo BR19 (mảng rỗng = đạt). Khoảng trắng và dấu câu được bỏ qua. */
export function sentenceProblems(word: string, text: string): SentenceProblem[] {
  const sentence = normalizeForCompare(text);
  if (sentence === "") return ["empty"];
  const chars = Array.from(sentence);
  const problems: SentenceProblem[] = [];
  const target = normalizeForCompare(word);
  if (target === "" || !sentence.includes(target)) problems.push("missing_word");
  if (!chars.every(isHanChar)) problems.push("not_hanzi");
  if (chars.filter(isHanChar).length < MIN_SENTENCE_HANZI) problems.push("too_short");
  return problems;
}

/** Câu trình bày lỗi bằng tiếng Việt (hiện sau khi nộp) */
export function sentenceProblemText(problem: SentenceProblem, word: string): string {
  switch (problem) {
    case "empty":
      return "Bạn chưa viết câu.";
    case "missing_word":
      return `Câu chưa có từ ${word}.`;
    case "not_hanzi":
      return "Câu chỉ được gồm chữ Hán và dấu câu (không dùng chữ cái, số hay pinyin).";
    case "too_short":
      return `Câu cần ít nhất ${MIN_SENTENCE_HANZI} chữ Hán.`;
  }
}
