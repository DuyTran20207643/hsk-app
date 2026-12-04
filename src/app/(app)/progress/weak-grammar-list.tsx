"use client";

import { useActionState, useState } from "react";
import { CircleX } from "lucide-react";
import { Button } from "@/components/ui/button";
import { startWeaknessReview, type ReviewFormState } from "../practice/actions";

export type WeakGrammarRow = { key: string; title: string; wrongPercent: number; answered: number };

// Ngữ pháp yếu ở trang Tiến độ: mỗi dòng một nút "Ôn ngay" mở phiên Ôn điểm yếu (10 câu).
// Trình duyệt chỉ gửi khóa điểm yếu ("grammar:12"); máy chủ tính lại điểm yếu trước khi tạo phiên.
export function WeakGrammarList({ rows }: { rows: WeakGrammarRow[] }) {
  const [state, action, pending] = useActionState<ReviewFormState, FormData>(startWeaknessReview, null);
  const [chosen, setChosen] = useState<string | null>(null);

  return (
    <form action={action} className="flex flex-col gap-2">
      <ol aria-label="Ngữ pháp sai nhiều nhất" className="overflow-hidden rounded-[20px] border border-line-card bg-card">
        {rows.map((row) => (
          <li key={row.key} className="flex flex-wrap items-center gap-3 border-b border-border px-4 py-3 last:border-b-0 sm:px-5">
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="text-headline">{row.title}</span>
              <span className="text-subheadline text-muted-foreground tabular-nums">{row.answered} câu đã làm</span>
            </span>
            <span className="text-headline text-destructive tabular-nums">sai {row.wrongPercent}%</span>
            <Button
              type="submit"
              name="target"
              value={row.key}
              variant="tinted"
              size="sm"
              disabled={pending}
              onClick={() => setChosen(row.key)}
              aria-label={`Ôn ngay: ${row.title}`}
            >
              {pending && chosen === row.key ? "Đang tạo phiên…" : "Ôn ngay"}
            </Button>
          </li>
        ))}
      </ol>
      {state?.error && (
        <p role="alert" className="flex items-center gap-2 px-1 text-subheadline text-destructive">
          <CircleX className="size-5 shrink-0" aria-hidden />
          {state.error}
        </p>
      )}
    </form>
  );
}
