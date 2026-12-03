"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useOptimistic, useState, useTransition } from "react";
import { ChevronDown, ChevronUp, CircleCheck, CircleX, Sparkles } from "lucide-react";
import { PageTitle } from "@/components/app-shell/page-title";
import { segmentItemClass, segmentTrackClass } from "@/components/ios/segment-styles";
import { Sheet } from "@/components/ios/sheet";
import { Switch } from "@/components/ios/switch";
import { Button, buttonVariants } from "@/components/ui/button";
import type { LookupOption } from "@/lib/lookups";
import { cn } from "@/lib/utils";
import {
  applyLessonPlan,
  moveLesson,
  previewLessonPlan,
  renameLesson,
  setLessonPublished,
  type PreviewLesson,
} from "./actions";

export type AdminLesson = {
  id: string;
  title: string;
  /** null = bài "Tổng hợp" */
  topicName: string | null;
  sortOrder: number | null;
  isPublished: boolean;
  words: number;
  questions: number;
};

type Notice = { tone: "success" | "error"; text: string };
type Preview = { lessons: PreviewLesson[]; hidden: string[] };

type Props = { levels: LookupOption[]; levelId: number; lessons: AdminLesson[]; loadError: boolean };

export function LessonsManager({ levels, levelId, lessons, loadError }: Props) {
  const router = useRouter();
  const [isNavigating, startNavigation] = useTransition();
  const [isWorking, startWorking] = useTransition();
  const [shownLevel, setShownLevel] = useOptimistic(levelId);
  const [shownLessons, updateLessons] = useOptimistic(
    lessons,
    (list, change: { id: string; direction: "up" | "down" } | { id: string; published: boolean }) => {
      if ("published" in change) return list.map((l) => (l.id === change.id ? { ...l, isPublished: change.published } : l));
      const next = [...list];
      const from = next.findIndex((l) => l.id === change.id);
      const to = change.direction === "up" ? from - 1 : from + 1;
      if (from < 0 || to < 0 || to >= next.length) return list;
      [next[from], next[to]] = [next[to], next[from]];
      return next;
    },
  );
  const [notice, setNotice] = useState<Notice | null>(null);
  const [preview, setPreview] = useState<Preview | null>(null);
  const [renaming, setRenaming] = useState<{ id: string; title: string; error?: string } | null>(null);

  const levelName = new Map(levels.map((l) => [l.id, l.name]));
  const currentLevelName = levelName.get(levelId) ?? "";

  function chooseLevel(id: number) {
    setNotice(null);
    startNavigation(() => {
      setShownLevel(id);
      router.replace(`/admin/lessons?level=${id}`, { scroll: false });
    });
  }

  function openPreview() {
    setNotice(null);
    startWorking(async () => {
      const result = await previewLessonPlan(levelId);
      if (!result.ok) setNotice({ tone: "error", text: result.error });
      else setPreview({ lessons: result.lessons, hidden: result.hidden });
    });
  }

  function confirmPlan() {
    startWorking(async () => {
      const result = await applyLessonPlan(levelId);
      setPreview(null);
      setNotice(result.ok ? { tone: "success", text: result.message } : { tone: "error", text: result.error });
      if (result.ok) router.refresh();
    });
  }

  function move(id: string, direction: "up" | "down") {
    startWorking(async () => {
      updateLessons({ id, direction });
      const result = await moveLesson(id, direction);
      if (!result.ok) setNotice({ tone: "error", text: result.error });
    });
  }

  function togglePublished(id: string, published: boolean) {
    startWorking(async () => {
      updateLessons({ id, published });
      const result = await setLessonPublished(id, published);
      if (!result.ok) setNotice({ tone: "error", text: result.error });
    });
  }

  function saveTitle() {
    if (!renaming) return;
    const { id, title } = renaming;
    startWorking(async () => {
      const result = await renameLesson(id, title);
      if (!result.ok) setRenaming({ id, title, error: result.error });
      else {
        setRenaming(null);
        router.refresh();
      }
    });
  }

  const totalWords = preview?.lessons.reduce((sum, l) => sum + l.words, 0) ?? 0;
  const totalQuestions = preview?.lessons.reduce((sum, l) => sum + l.questions, 0) ?? 0;

  return (
    <div className="flex flex-col gap-6">
      <PageTitle
        eyebrow={`${lessons.length} bài học · ${currentLevelName}`}
        title={
          <>
            <span lang="zh-CN" className="font-hanzi">
              课程
            </span>{" "}
            Bài học
          </>
        }
        actions={
          <Button onClick={openPreview} disabled={isWorking || isNavigating}>
            <Sparkles className="size-5" aria-hidden />
            Tạo bài học từ chủ đề
          </Button>
        }
      />

      {notice && (
        <div
          role="status"
          className={cn(
            "flex items-center gap-2 rounded-xl py-1 pr-1 pl-4",
            notice.tone === "success" ? "bg-paper-sunk text-ink" : "bg-red-fill text-destructive",
          )}
        >
          {notice.tone === "success" ? (
            <CircleCheck className="size-5 shrink-0" aria-hidden />
          ) : (
            <CircleX className="size-5 shrink-0" aria-hidden />
          )}
          <p className="flex-1 text-subheadline font-semibold">{notice.text}</p>
          <Button variant="plain" size="sm" onClick={() => setNotice(null)} className="text-current">
            Đóng
          </Button>
        </div>
      )}

      <div role="radiogroup" aria-label="Chọn cấp" className={cn(segmentTrackClass, "w-fit")}>
        {levels.map((level) => (
          <button
            key={level.id}
            type="button"
            role="radio"
            aria-checked={shownLevel === level.id}
            onClick={() => chooseLevel(level.id)}
            className={cn(segmentItemClass(shownLevel === level.id), "px-5")}
          >
            {level.name}
          </button>
        ))}
      </div>

      <div
        className={cn("relative overflow-x-auto rounded-[20px] border border-line-card bg-card transition-opacity", isNavigating && "opacity-60")}
        aria-busy={isNavigating}
      >
        <table className="w-full min-w-[820px] border-collapse text-left">
          <caption className="sr-only">Danh sách bài học {currentLevelName}</caption>
          <thead>
            <tr className="border-b border-border text-footnote font-semibold tracking-wide text-muted-foreground uppercase">
              <th scope="col" className="w-28 px-4 py-3">Thứ tự</th>
              <th scope="col" className="px-4 py-3">Tên bài</th>
              <th scope="col" className="px-4 py-3">Chủ đề</th>
              <th scope="col" className="px-4 py-3 text-right whitespace-nowrap">Từ</th>
              <th scope="col" className="px-4 py-3 text-right whitespace-nowrap">Câu hỏi</th>
              <th scope="col" className="px-4 py-3">Công khai</th>
            </tr>
          </thead>
          <tbody>
            {shownLessons.map((lesson, index) => {
              const isRenaming = renaming?.id === lesson.id;
              return (
                <tr key={lesson.id} className="border-b border-border last:border-b-0">
                  <td className="px-2 py-1">
                    <div className="flex items-center">
                      <span className="w-8 text-center text-body text-muted-foreground tabular-nums">{index + 1}</span>
                      <Button
                        variant="plain"
                        size="icon"
                        disabled={index === 0 || isWorking}
                        onClick={() => move(lesson.id, "up")}
                        aria-label={`Đưa "${lesson.title}" lên trên`}
                      >
                        <ChevronUp aria-hidden />
                      </Button>
                      <Button
                        variant="plain"
                        size="icon"
                        disabled={index === shownLessons.length - 1 || isWorking}
                        onClick={() => move(lesson.id, "down")}
                        aria-label={`Đưa "${lesson.title}" xuống dưới`}
                      >
                        <ChevronDown aria-hidden />
                      </Button>
                    </div>
                  </td>
                  <td className="px-4 py-2">
                    {isRenaming ? (
                      <form
                        className="flex flex-col gap-1"
                        onSubmit={(e) => {
                          e.preventDefault();
                          saveTitle();
                        }}
                      >
                        <div className="flex items-center gap-2">
                          <input
                            autoFocus
                            value={renaming.title}
                            onChange={(e) => setRenaming({ id: lesson.id, title: e.target.value })}
                            onKeyDown={(e) => e.key === "Escape" && setRenaming(null)}
                            maxLength={120}
                            aria-label="Tên bài mới"
                            aria-invalid={Boolean(renaming.error)}
                            aria-describedby={renaming.error ? `rename-error-${lesson.id}` : undefined}
                            className="min-h-11 flex-1 rounded-[10px] border border-line-input bg-paper-raised px-3 text-body"
                          />
                          <Button type="submit" size="sm" disabled={isWorking}>
                            Lưu
                          </Button>
                          <Button type="button" variant="plain" size="sm" onClick={() => setRenaming(null)}>
                            Hủy
                          </Button>
                        </div>
                        {renaming.error && (
                          <p id={`rename-error-${lesson.id}`} role="alert" className="text-footnote text-destructive">
                            {renaming.error}
                          </p>
                        )}
                      </form>
                    ) : (
                      <div className="flex items-center gap-2">
                        <span className="text-body font-semibold">{lesson.title}</span>
                        <Button
                          variant="plain"
                          size="sm"
                          className="font-normal"
                          onClick={() => setRenaming({ id: lesson.id, title: lesson.title })}
                          aria-label={`Đổi tên "${lesson.title}"`}
                        >
                          Đổi tên
                        </Button>
                        {lesson.isPublished && lesson.words > 0 && (
                          <Link
                            href={`/lessons/${lesson.id}`}
                            target="_blank"
                            className={cn(buttonVariants({ variant: "plain", size: "sm" }), "font-normal")}
                            aria-label={`Xem bài "${lesson.title}" như học viên (mở tab mới)`}
                          >
                            Xem
                          </Link>
                        )}
                      </div>
                    )}
                  </td>
                  <td className="px-4 py-3 text-body text-muted-foreground">{lesson.topicName ?? "Tổng hợp nhiều chủ đề"}</td>
                  <td className="px-4 py-3 text-right text-body tabular-nums">{lesson.words}</td>
                  <td className="px-4 py-3 text-right text-body tabular-nums">{lesson.questions}</td>
                  <td className="px-2 py-1">
                    <div className="flex items-center gap-1">
                      <Switch
                        checked={lesson.isPublished}
                        onCheckedChange={(checked) => togglePublished(lesson.id, checked)}
                        disabled={isWorking}
                        aria-label={`Công khai "${lesson.title}"`}
                      />
                      <span className={cn("text-subheadline", !lesson.isPublished && "text-muted-foreground")}>
                        {lesson.isPublished ? "Công khai" : "Ẩn"}
                      </span>
                    </div>
                  </td>
                </tr>
              );
            })}
            {shownLessons.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-12 text-center text-body text-muted-foreground">
                  {loadError
                    ? "Không tải được danh sách bài học. Bạn vui lòng tải lại trang."
                    : `${currentLevelName || "Cấp này"} chưa có bài học nào. Bạn bấm Tạo bài học từ chủ đề để bắt đầu.`}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <p className="text-footnote text-muted-foreground">
        Mỗi bài là một chủ đề của cấp: các từ đang dùng của chủ đề và các câu hỏi cùng chủ đề. Chủ đề trên 20 từ được chia thành nhiều
        bài (mỗi bài tối đa 15 từ); chủ đề dưới 5 từ và từ chưa có chủ đề gộp vào bài Tổng hợp. Tạo lại khi đã có bài thì bài cũ và
        tiến độ của học viên được giữ nguyên, chỉ cập nhật danh sách từ / câu; bài không còn từ nào sẽ bị ẩn.
      </p>

      <Sheet
        open={preview !== null}
        onOpenChange={(open) => !open && !isWorking && setPreview(null)}
        title="Xem trước bài học"
        description={`Kết quả chia bài ${currentLevelName} trước khi lưu`}
        action={
          <Button size="sm" onClick={confirmPlan} disabled={isWorking || !preview || preview.lessons.length === 0}>
            {isWorking ? "Đang lưu…" : "Xác nhận"}
          </Button>
        }
      >
        {preview && (
          <div className="flex flex-col gap-4">
            {preview.lessons.length === 0 ? (
              <p className="text-body text-muted-foreground">
                {currentLevelName} chưa có từ vựng đang dùng nào, nên chưa tạo được bài học.
              </p>
            ) : (
              <>
                <p className="text-body">
                  {currentLevelName}: <strong>{preview.lessons.length} bài</strong>, {totalWords} từ, {totalQuestions} câu hỏi.
                </p>
                <ol aria-label="Các bài sẽ có" className="overflow-hidden rounded-xl border border-line-card bg-card">
                  {preview.lessons.map((lesson, i) => (
                    <li key={i} className="flex min-h-12 items-center gap-3 border-b border-border px-4 py-2 last:border-b-0">
                      <span className="w-6 text-subheadline text-muted-foreground tabular-nums">{i + 1}</span>
                      <span className="flex-1 text-body font-semibold">{lesson.title}</span>
                      {lesson.isNew && (
                        <span className="rounded-md bg-kraft px-2 py-0.5 text-caption font-bold text-kraft-ink">Mới</span>
                      )}
                      <span className="text-subheadline text-muted-foreground tabular-nums whitespace-nowrap">
                        {lesson.words} từ · {lesson.questions} câu
                      </span>
                    </li>
                  ))}
                </ol>
              </>
            )}
            {preview.hidden.length > 0 && (
              <p className="text-subheadline text-muted-foreground">
                Sẽ ẩn {preview.hidden.length} bài không còn từ nào: {preview.hidden.join(", ")}. Tiến độ của học viên ở các bài này vẫn được giữ.
              </p>
            )}
          </div>
        )}
      </Sheet>
    </div>
  );
}
