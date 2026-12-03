import type { Metadata } from "next";
import Link from "next/link";
import { PageTitle } from "@/components/app-shell/page-title";
import { buttonVariants } from "@/components/ui/button";

export const metadata: Metadata = { title: "Lộ trình · Kim Bảng" };

// Trang tạm. Khi làm thật, bám theo mockup: docs/mockups/05a-lo-trinh.png
export default function RoadmapPage() {
  return (
    <div className="flex flex-col gap-6">
      <PageTitle
        eyebrow="Đếm ngược tới ngày thi"
        title="Lộ trình"
        actions={
          <Link href="/lessons" className={buttonVariants({ variant: "filled" })}>
            Xem các bài học
          </Link>
        }
      />
    </div>
  );
}
