// Chọn "Chữ của ngày" và "Từ dễ nhầm hôm nay" cho trang chủ (điểm khác biệt A).
// Hàm thuần, không đọc database: cùng ngày, cùng cấp mục tiêu thì mọi học viên thấy giống nhau,
// sang ngày mới thì đổi. Không import "@/…" để bài test chạy trực tiếp được.

/** Chữ của ngày phải xuất hiện trong ít nhất 3 từ ghép */
export const MIN_COMPOUNDS = 3;

/** Phần của một từ mà các hàm ở đây cần */
export type DailyWordLike = {
  id: string;
  hanzi: string;
  pinyin: string;
  levelId: number;
  isFalseFriend: boolean;
};

const HAN = /^\p{Script=Han}$/u;

/** Số nguyên không âm suy ra từ một chuỗi (băm FNV-1a 32 bit), luôn giống nhau với cùng chuỗi */
export function hashString(value: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < value.length; i++) {
    hash ^= value.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

/** Vị trí chọn trong danh sách n phần tử cho một ngày (và một "loại" để hai khối không trùng nhịp) */
export function dailyIndex(today: string, salt: string, n: number): number {
  return n > 0 ? hashString(`${today}|${salt}`) % n : -1;
}

// So sánh theo mã ký tự (không theo ngôn ngữ) để thứ tự giống nhau trên mọi máy chủ
function compareText(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

function byLevelThenHanzi<W extends DailyWordLike>(a: W, b: W): number {
  return a.levelId - b.levelId || compareText(a.hanzi, b.hanzi) || compareText(a.pinyin, b.pinyin) || compareText(a.id, b.id);
}

/** Các từ ghép (từ 2 chữ trở lên) có chứa chữ này, xếp theo cấp rồi chữ Hán */
export function compoundsOf<W extends DailyWordLike>(char: string, words: readonly W[]): W[] {
  return words.filter((w) => w.hanzi !== char && Array.from(w.hanzi).length >= 2 && w.hanzi.includes(char)).sort(byLevelThenHanzi);
}

export type CharacterOfDay<W> = {
  /** Từ một chữ ứng với chữ của ngày (có pinyin, âm Hán Việt, nghĩa) */
  character: W;
  compounds: W[];
};

/**
 * Chữ của ngày: một chữ Hán đứng riêng thành từ thuộc HSK 1 → cấp mục tiêu, có trong ít nhất
 * 3 từ ghép của bảng words (mọi cấp). Trả về null nếu không có chữ nào đủ điều kiện.
 */
export function pickCharacterOfDay<W extends DailyWordLike>(
  words: readonly W[],
  levelId: number,
  today: string,
): CharacterOfDay<W> | null {
  // Một chữ có thể có nhiều cách đọc (ví dụ 了 le / liǎo): lấy cách đọc ở cấp thấp nhất làm đại diện
  const singles = new Map<string, W>();
  for (const w of [...words].sort(byLevelThenHanzi)) {
    if (w.levelId > levelId || !HAN.test(w.hanzi) || singles.has(w.hanzi)) continue;
    singles.set(w.hanzi, w);
  }

  const candidates: CharacterOfDay<W>[] = [];
  for (const [char, character] of [...singles].sort(([a], [b]) => compareText(a, b))) {
    const compounds = compoundsOf(char, words);
    if (compounds.length >= MIN_COMPOUNDS) candidates.push({ character, compounds });
  }
  return candidates[dailyIndex(today, `char:${levelId}`, candidates.length)] ?? null;
}

/** Từ dễ nhầm hôm nay: một từ có is_false_friend thuộc HSK 1 → cấp mục tiêu, hoặc null nếu không có */
export function pickFalseFriendOfDay<W extends DailyWordLike>(words: readonly W[], levelId: number, today: string): W | null {
  const candidates = words.filter((w) => w.isFalseFriend && w.levelId <= levelId).sort(byLevelThenHanzi);
  return candidates[dailyIndex(today, `false-friend:${levelId}`, candidates.length)] ?? null;
}
