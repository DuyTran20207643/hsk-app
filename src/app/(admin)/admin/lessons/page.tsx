import type { Metadata } from "next";
import { Suspense } from "react";
import { connection } from "next/server";
import { sortLessons } from "@/lib/lessons";
import { getLevelOptions, getTopicOptions } from "@/lib/lookups";
import { createClient } from "@/lib/supabase/server";
import { LessonsManager, type AdminLesson } from "./lessons-manager";

export const metadata: Metadata = { title: "Quản trị bài học · Kim Bảng" };

// Quản trị bài học theo lộ trình: tạo bài tự động từ chủ đề (BR20), đổi tên, sắp xếp, công khai / ẩn.
// Cùng kiểu với /admin/grammar.
export default function AdminLessonsPage({ searchParams }: PageProps<"/admin/lessons">) {
  return (
    <Suspense fallback={<LessonsSkeleton />}>
      <LessonsLoader searchParams={searchParams} />
    </Suspense>
  );
}

async function LessonsLoader({ searchParams }: Pick<PageProps<"/admin/lessons">, "searchParams">) {
  // Dữ liệu theo người đăng nhập: chỉ dựng khi có request thật
  await connection();
  const [levels, topics] = await Promise.all([getLevelOptions(), getTopicOptions()]);
  const params = await searchParams;
  const requested = Number(Array.isArray(params.level) ? params.level[0] : params.level);
  const levelId = levels.some((l) => l.id === requested) ? requested : (levels[0]?.id ?? 1);

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("lessons")
    .select("id, title, topic_id, part, sort_order, is_published, lesson_items(item_type)")
    .eq("level_id", levelId);
  if (error) console.error("[admin/lessons] Không tải được danh sách:", error);

  const topicName = new Map(topics.map((t) => [t.id, t.name]));
  const lessons: AdminLesson[] = sortLessons(
    (data ?? []).map((row) => {
      const items = (row.lesson_items ?? []) as { item_type: string }[];
      return {
        id: row.id as string,
        title: row.title as string,
        topicName: row.topic_id === null ? null : (topicName.get(row.topic_id) ?? null),
        sortOrder: row.sort_order as number | null,
        isPublished: row.is_published as boolean,
        words: items.filter((i) => i.item_type === "word").length,
        questions: items.filter((i) => i.item_type === "question").length,
      };
    }),
  );

  return <LessonsManager key={levelId} levels={levels} levelId={levelId} lessons={lessons} loadError={Boolean(error)} />;
}

function LessonsSkeleton() {
  return (
    <div className="flex flex-col gap-6" aria-busy="true" aria-label="Đang tải danh sách bài học">
      <div className="h-20 w-64 animate-pulse rounded-xl bg-card/60" />
      <div className="h-11 w-80 animate-pulse rounded-xl bg-card/60" />
      <div className="h-[28rem] animate-pulse rounded-[20px] bg-card/60" />
    </div>
  );
}
