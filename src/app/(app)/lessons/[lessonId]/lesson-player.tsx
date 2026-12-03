"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useTransition } from "react";
import { ChevronLeft, CircleCheck, CircleX } from "lucide-react";
import { SealStamp } from "@/components/brand/seal-stamp";
import { PracticeSession } from "@/components/practice/practice-session";
import { Button, buttonVariants } from "@/components/ui/button";
import { FalseFriendNote, WordDetails } from "@/components/words/word-details";
import type { SessionView } from "@/lib/practice/session";
import { cn } from "@/lib/utils";
import type { WordRow } from "@/lib/words/word-input";
import { completeLesson, saveLessonCards, startLessonPractice, type CompleteResult } from "../actions";

type Props = {
  lesson: { id: string; title: string; number: number | null; levelName: string };
  words: WordRow[];
  questionCount: number;
  progress: { completed: boolean; bestScore: number | null; cardsSeen: number } | null;
  nextLesson: { id: string; title: string; number: number } | null;
};

type Stage =
  | { kind: "cards" }
  | { kind: "practice"; session: SessionView }
  | { kind: "done"; result: Extract<CompleteResult, { ok: true }> };

export function LessonPlayer({ lesson, words, questionCount, progress, nextLesson }: Props) {
  const total = words.length;
  // Đang học dở thì mở lại đúng thẻ tiếp theo; bài đã hoàn thành thì học lại từ đầu
  const [index, setIndex] = useState(() => (progress && !progress.completed ? Math.min(progress.cardsSeen, total) : 0));
  const [stage, setStage] = useState<Stage>({ kind: "cards" });
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const cardRef = useRef<HTMLDivElement>(null);
  const firstRender = useRef(true);

  // Đổi thẻ thì đưa con trỏ bàn phím về thẻ mới (người dùng trình đọc màn hình biết đã đổi)
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    cardRef.current?.focus({ preventScroll: false });
  }, [index, stage.kind]);

  const heading = lesson.number ? `Bài ${lesson.number} · ${lesson.title}` : lesson.title;

  function nextCard() {
    const seen = index + 1;
    setError(null);
    setIndex(seen);
    startTransition(async () => {
      const result = await saveLessonCards(lesson.id, seen);
      if (!result.ok) setError(result.error);
    });
  }

  function finishLesson(attemptId: string | null) {
    setError(null);
    startTransition(async () => {
      const result = await completeLesson(lesson.id, attemptId);
      if (!result.ok) setError(result.error);
      else setStage({ kind: "done", result });
    });
  }

  function goToPractice() {
    setError(null);
    startTransition(async () => {
      // Lưu lại phòng khi lần lưu thẻ cuối chưa xong (ví dụ mạng chập chờn)
      const saved = await saveLessonCards(lesson.id, total);
      if (!saved.ok) {
        setError(saved.error);
        return;
      }
      const result = await startLessonPractice(lesson.id);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      if (!result.session) {
        // Bài chưa có câu hỏi: xem hết thẻ từ là hoàn thành
        const done = await completeLesson(lesson.id, null);
        if (!done.ok) setError(done.error);
        else setStage({ kind: "done", result: done });
        return;
      }
      setStage({ kind: "practice", session: result.session });
    });
  }

  if (stage.kind === "practice") {
    const session = stage.session;
    return (
      <div className="flex flex-col gap-4">
        <StepLabel step={2} />
        {error && <ErrorBox text={error} />}
        <PracticeSession
          key={session.id}
          session={session}
          title={heading}
          backHref="/lessons"
          backLabel="Bài học"
          onAllAnswered={() => finishLesson(session.id)}
        />
        {isPending && (
          <p role="status" className="text-center text-subheadline text-muted-foreground">
            Đang tổng kết bài…
          </p>
        )}
      </div>
    );
  }

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-4">
      {/* Thanh trên: quay lại | tên bài | bộ đếm */}
      <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2">
        <Link
          href="/lessons"
          className="-ml-2 flex min-h-11 w-fit items-center gap-1 rounded-lg px-2 text-body text-primary outline-none hover:opacity-70 focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <ChevronLeft className="size-5" aria-hidden />
          Bài học
        </Link>
        <h1 className="text-center text-headline">{heading}</h1>
        {stage.kind === "cards" && index < total && (
          <p className="justify-self-end text-subheadline text-muted-foreground tabular-nums">
            <span className="sr-only">Thẻ </span>
            {index + 1} / {total}
          </p>
        )}
      </div>

      {stage.kind === "done" ? (
        <DoneScreen result={stage.result} lessonTitle={lesson.title} nextLesson={nextLesson} />
      ) : (
        <>
          <StepLabel step={1} hasPractice={questionCount > 0} />
          {total > 0 && (
            <div
              role="progressbar"
              aria-label="Tiến độ phần từ mới"
              aria-valuemin={0}
              aria-valuemax={total}
              aria-valuenow={index}
              aria-valuetext={`Đã xem ${index} trên ${total} thẻ`}
              className="h-1.5 overflow-hidden rounded-full bg-muted"
            >
              <div className="h-full rounded-full bg-primary transition-[width] duration-300" style={{ width: `${(index / total) * 100}%` }} />
            </div>
          )}

          {progress?.completed && index === 0 && (
            <p className="rounded-xl border border-line-card bg-card px-4 py-3 text-subheadline text-muted-foreground">
              Bạn đã hoàn thành bài này
              {progress.bestScore !== null && <> · điểm cao nhất {progress.bestScore}%</>}. Học lại sẽ giữ điểm cao nhất.
            </p>
          )}

          {error && <ErrorBox text={error} />}

          {index < total ? (
            <>
              <div
                ref={cardRef}
                tabIndex={-1}
                aria-label={`Thẻ ${index + 1} trên ${total}: ${words[index].hanzi}`}
                className="flex flex-col gap-4 rounded-[20px] border border-line-card bg-card p-4 outline-none sm:p-6"
              >
                <WordDetails key={words[index].id} word={words[index]} />
                <FalseFriendNote word={words[index]} />
              </div>
              <div className="flex items-center justify-between gap-2">
                <Button variant="gray" onClick={() => setIndex(index - 1)} disabled={index === 0}>
                  Thẻ trước
                </Button>
                <Button onClick={nextCard} size="lg">
                  Tiếp
                </Button>
              </div>
            </>
          ) : (
            <div
              ref={cardRef}
              tabIndex={-1}
              role="status"
              className="flex flex-col items-center gap-3 rounded-[20px] border border-line-card bg-card p-6 text-center outline-none"
            >
              <CircleCheck className="size-12 text-ink" aria-hidden />
              <h2 className="text-title2">{total > 0 ? `Bạn đã xem hết ${total} từ mới` : "Bài này chưa có từ mới"}</h2>
              <p className="text-body text-muted-foreground">
                {questionCount > 0
                  ? `Tiếp theo là ${questionCount} câu luyện tập. Làm hết các câu là hoàn thành bài.`
                  : "Bài này chưa có câu luyện tập. Bấm Hoàn thành bài để thêm các từ vào bộ ôn tập."}
              </p>
              <div className="flex flex-wrap justify-center gap-2">
                {total > 0 && (
                  <Button variant="gray" onClick={() => setIndex(total - 1)} disabled={isPending}>
                    Xem lại thẻ cuối
                  </Button>
                )}
                <Button onClick={goToPractice} disabled={isPending || total === 0}>
                  {isPending ? "Đang mở…" : questionCount > 0 ? "Sang phần luyện tập" : "Hoàn thành bài"}
                </Button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}

function StepLabel({ step, hasPractice = true }: { step: 1 | 2; hasPractice?: boolean }) {
  return (
    <ol aria-label="Các phần của bài" className="mx-auto flex w-full max-w-3xl items-center gap-2 text-footnote font-semibold tracking-wide uppercase">
      <li className={cn(step === 1 ? "text-cinnabar" : "text-muted-foreground")} aria-current={step === 1 ? "step" : undefined}>
        Phần 1 · Từ mới
      </li>
      {hasPractice && (
        <>
          <li aria-hidden className="text-muted-foreground">
            ·
          </li>
          <li className={cn(step === 2 ? "text-cinnabar" : "text-muted-foreground")} aria-current={step === 2 ? "step" : undefined}>
            Phần 2 · Luyện tập
          </li>
        </>
      )}
    </ol>
  );
}

function ErrorBox({ text }: { text: string }) {
  return (
    <p role="alert" className="mx-auto flex w-full max-w-3xl items-center gap-2 rounded-xl bg-red-fill px-4 py-3 text-subheadline text-destructive">
      <CircleX className="size-5 shrink-0" aria-hidden />
      {text}
    </p>
  );
}

function DoneScreen({
  result,
  lessonTitle,
  nextLesson,
}: {
  result: Extract<CompleteResult, { ok: true }>;
  lessonTitle: string;
  nextLesson: Props["nextLesson"];
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => ref.current?.focus(), []);

  return (
    <div
      ref={ref}
      tabIndex={-1}
      role="status"
      className="flex flex-col items-center gap-4 rounded-[20px] border border-line-card bg-card p-6 text-center outline-none sm:p-8"
    >
      <SealStamp text="完成" label="Hoàn thành" />
      <h2 className="text-title1">Bạn đã hoàn thành bài {lessonTitle}</h2>

      {result.score !== null ? (
        <div className="flex flex-col items-center gap-1">
          <p className="text-large-title tabular-nums">{result.score}%</p>
          <p className="text-body text-muted-foreground">
            Đúng {result.correct} / {result.total} câu
            {result.bestScore !== null && result.bestScore > result.score && <> · điểm cao nhất {result.bestScore}%</>}
          </p>
        </div>
      ) : (
        <p className="text-body text-muted-foreground">Bài này chưa có câu luyện tập nên không tính điểm.</p>
      )}

      <p className="text-body">
        {result.addedCards > 0
          ? `Đã thêm ${result.addedCards} từ vào bộ ôn tập, bạn ôn lại từ ngày mai.`
          : "Các từ của bài đã có sẵn trong bộ ôn tập của bạn."}
      </p>

      {nextLesson && (
        <p className="text-subheadline text-muted-foreground">
          Bài tiếp theo: Bài {nextLesson.number} · {nextLesson.title}
        </p>
      )}
      <div className="flex flex-wrap justify-center gap-2">
        <Link href="/lessons" className={buttonVariants({ variant: "gray" })}>
          Danh sách bài
        </Link>
        {nextLesson && (
          <Link
            href={`/lessons/${nextLesson.id}`}
            className={buttonVariants({ variant: "filled" })}
            aria-label={`Bài tiếp theo: Bài ${nextLesson.number} · ${nextLesson.title}`}
          >
            Bài tiếp theo
          </Link>
        )}
      </div>
    </div>
  );
}
