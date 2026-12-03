"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { ChevronRight, CircleX, Volume2 } from "lucide-react";
import { FalseFriendChip, HanVietChip } from "@/components/ios/chips";
import { Button, buttonVariants } from "@/components/ui/button";
import { TTS_UNAVAILABLE_MESSAGE, useChineseSpeech } from "@/lib/tts";
import { cn } from "@/lib/utils";
import type { WordRow } from "@/lib/words/word-input";
import { startMixedReview, startWeaknessReview, type ReviewFormState } from "../practice/actions";
import { WordDetailSheet } from "../vocab/word-detail-sheet";
import { TianZiGe } from "@/components/brand/tian-zi-ge";

type TaskBase = { key: string; badge: string; title: string; subtitle: string; action: string };
export type TodayTask =
  | (TaskBase & { kind: "link"; href: string })
  | (TaskBase & { kind: "mixed"; level: number })
  | (TaskBase & { kind: "weakness"; target: string });

// "Việc hôm nay": danh sách inset. Chỉ việc đầu tiên có nút filled, các việc sau bấm cả hàng (mũi tên).
export function TodayTasks({ tasks }: { tasks: TodayTask[] }) {
  return (
    <ul className="overflow-hidden rounded-xl border border-line-card bg-card">
      {tasks.map((task, i) => (
        <li key={task.key} className="group/row">
          {task.kind === "link" ? (
            <LinkTask task={task} primary={i === 0} />
          ) : (
            <FormTask task={task} primary={i === 0} />
          )}
        </li>
      ))}
    </ul>
  );
}

const rowClass = "flex w-full items-center gap-3 pl-4 text-left";
const interactiveRow = "outline-none transition-colors hover:bg-muted/60 focus-visible:bg-muted active:bg-muted";

function TaskContent({
  task,
  primary,
  trailing,
  error,
}: {
  task: TaskBase;
  primary: boolean;
  trailing: React.ReactNode;
  error?: string;
}) {
  return (
    <>
      <span
        lang="zh-CN"
        aria-hidden
        className={cn(
          "flex size-11 shrink-0 items-center justify-center rounded-[10px] font-hanzi text-subheadline font-semibold",
          primary ? "bg-primary text-primary-foreground" : "bg-muted text-foreground",
        )}
      >
        {task.badge}
      </span>
      <span className="flex min-h-16 flex-1 items-center gap-3 border-b border-border py-2.5 pr-4 group-last/row:border-b-0">
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="text-headline">{task.title}</span>
          <span className="text-subheadline text-muted-foreground">{task.subtitle}</span>
          {error && (
            <span role="alert" className="mt-1 flex items-center gap-1.5 text-subheadline text-destructive">
              <CircleX className="size-4 shrink-0" aria-hidden />
              {error}
            </span>
          )}
        </span>
        {trailing}
      </span>
    </>
  );
}

const chevron = <ChevronRight className="size-5 shrink-0 text-input" aria-hidden />;

function LinkTask({ task, primary }: { task: TaskBase & { href: string }; primary: boolean }) {
  if (primary) {
    return (
      <div className={rowClass}>
        <TaskContent
          task={task}
          primary
          trailing={
            <Link href={task.href} className={buttonVariants({ variant: "filled" })} aria-label={`${task.action}: ${task.title}`}>
              {task.action}
            </Link>
          }
        />
      </div>
    );
  }
  return (
    <Link href={task.href} className={cn(rowClass, interactiveRow)}>
      <TaskContent task={task} primary={false} trailing={chevron} />
    </Link>
  );
}

// Ôn tổng hợp / Ôn điểm yếu: gửi form, máy chủ tạo phiên rồi chuyển sang trang làm bài
function FormTask({
  task,
  primary,
}: {
  task: TaskBase & ({ kind: "mixed"; level: number } | { kind: "weakness"; target: string });
  primary: boolean;
}) {
  const [state, action, pending] = useActionState<ReviewFormState, FormData>(
    task.kind === "mixed" ? startMixedReview : startWeaknessReview,
    null,
  );
  const hidden =
    task.kind === "mixed" ? (
      <input type="hidden" name="level" value={task.level} />
    ) : (
      <input type="hidden" name="target" value={task.target} />
    );

  if (primary) {
    return (
      <form action={action} className={rowClass}>
        {hidden}
        <TaskContent
          task={task}
          primary
          error={state?.error}
          trailing={
            <Button type="submit" disabled={pending} aria-label={`${task.action}: ${task.title}`}>
              {pending ? "Đang tạo phiên…" : task.action}
            </Button>
          }
        />
      </form>
    );
  }
  return (
    <form action={action}>
      {hidden}
      <button type="submit" disabled={pending} className={cn(rowClass, interactiveRow, "disabled:opacity-60")}>
        <TaskContent
          task={task}
          primary={false}
          error={state?.error}
          trailing={pending ? <span className="text-subheadline text-muted-foreground">Đang tạo phiên…</span> : chevron}
        />
      </button>
    </form>
  );
}

// "Chữ của ngày": chữ lớn + lưới từ ghép; bấm một từ ghép thì mở chi tiết như ở Sổ từ.
export function CharacterOfDayCard({
  character,
  compounds,
  compoundLevelText,
  dueDates: initialDueDates,
  levelNames,
  today,
}: {
  character: WordRow;
  compounds: WordRow[];
  compoundLevelText: string;
  dueDates: Record<string, string>;
  levelNames: Record<number, string>;
  today: string;
}) {
  const [openId, setOpenId] = useState<string | null>(null);
  const [dueDates, setDueDates] = useState(initialDueDates);
  const open = compounds.find((w) => w.id === openId) ?? null;

  return (
    <section aria-labelledby="char-heading" className="flex flex-col gap-2">
      <h2 id="char-heading" className="px-1 text-title2">
        Chữ của ngày
      </h2>
      <div className="grid gap-4 rounded-[20px] border border-line-card bg-card p-5 md:grid-cols-[14rem_1fr] md:gap-6">
        <div className="flex flex-col items-center gap-2 text-center md:justify-center">
          <TianZiGe className="size-40" textClassName="text-[6rem]">
            {character.hanzi}
          </TianZiGe>
          <span className="font-hanzi text-title3 text-muted-foreground">{character.pinyin}</span>
          {character.hanViet?.trim() && <HanVietChip>{character.hanViet}</HanVietChip>}
          <p className="text-subheadline text-muted-foreground">
            {character.meaningVi} · {compounds.length} từ ghép trong {compoundLevelText}
          </p>
        </div>
        <ul aria-label={`Từ ghép có chữ ${character.hanzi}`} className="grid content-start grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5 xl:grid-cols-6">
          {compounds.map((w) => (
            <li key={w.id}>
              <button
                type="button"
                onClick={() => setOpenId(w.id)}
                aria-label={`${w.hanzi}, ${w.pinyin}${w.hanViet ? `, ${w.hanViet}` : ""}: ${w.meaningVi}. Xem chi tiết`}
                className="flex h-full min-h-11 w-full flex-col items-center gap-0.5 rounded-[14px] bg-background px-2 py-3 text-center outline-none transition-colors hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50"
              >
                <span lang="zh-CN" className="font-hanzi text-title2">
                  {w.hanzi}
                </span>
                <span className="font-hanzi text-footnote text-muted-foreground">{w.pinyin}</span>
                {w.hanViet?.trim() && <span className="text-subheadline font-semibold text-primary">{w.hanViet}</span>}
                <span className="text-footnote">{w.meaningVi}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
      <p className="px-1 text-footnote text-muted-foreground">
        Dòng màu xanh là âm Hán Việt, dòng dưới là nghĩa tiếng Việt hiện đại.
      </p>

      <WordDetailSheet
        open={open !== null}
        onOpenChange={(next) => !next && setOpenId(null)}
        word={open}
        levelName={open ? levelNames[open.levelId] : undefined}
        dueDate={open ? (dueDates[open.id] ?? null) : null}
        today={today}
        onAdded={(wordId, dueDate) => setDueDates((prev) => ({ ...prev, [wordId]: dueDate }))}
      />
    </section>
  );
}

// "Từ dễ nhầm hôm nay": một từ Hán Việt dễ nhầm nghĩa kèm ghi chú phân biệt (điểm khác biệt A)
export function FalseFriendCard({ word }: { word: WordRow }) {
  const tts = useChineseSpeech();
  return (
    <section aria-labelledby="false-friend-heading" className="flex flex-col gap-2">
      <h2 id="false-friend-heading" className="px-1 text-title2">
        Từ dễ nhầm hôm nay
      </h2>
      <div className="flex flex-col gap-4 rounded-[20px] border border-line-card bg-card p-5 sm:flex-row sm:items-center sm:gap-6">
        <div className="flex shrink-0 flex-col items-center sm:w-44">
          <span className="font-hanzi text-body text-muted-foreground">{word.pinyin}</span>
          <span lang="zh-CN" className="font-hanzi text-[4rem] leading-tight font-semibold">
            {word.hanzi}
          </span>
        </div>
        <div className="flex min-w-0 flex-1 flex-col gap-3">
          <div className="flex items-start gap-2">
            <div className="flex flex-1 flex-wrap items-center gap-2">
              {word.hanViet?.trim() && <HanVietChip>{word.hanViet}</HanVietChip>}
              <FalseFriendChip />
            </div>
            <Button
              variant="tinted"
              size="icon"
              onClick={() => tts.speak(word.hanzi)}
              disabled={!tts.available}
              aria-label={`Nghe phát âm từ ${word.hanzi}`}
              aria-describedby={tts.available ? undefined : "false-friend-tts-note"}
            >
              <Volume2 aria-hidden />
            </Button>
          </div>
          <p className="text-title3">{word.meaningVi}</p>
          {word.falseFriendNote?.trim() && (
            <p className="rounded-[14px] bg-orange-fill px-4 py-3 text-body">{word.falseFriendNote}</p>
          )}
          {!tts.available && (
            <p id="false-friend-tts-note" className="text-footnote text-muted-foreground">
              {TTS_UNAVAILABLE_MESSAGE}
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
