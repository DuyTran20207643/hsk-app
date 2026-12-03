import type { Metadata } from "next";
import { Suspense } from "react";
import { BangArt } from "@/components/brand/bang-art";
import { InkBamboo } from "@/components/brand/ink-bamboo";
import { Logo } from "@/components/brand/logo";
import { AuthForm } from "./auth-form";

export const metadata: Metadata = {
  title: "Đăng nhập · Kim Bảng",
};

// Trang đăng nhập / đăng ký, chia đôi màn hình:
// trái là khối thương hiệu trên nền giấy trầm, phải là form (rộng tối đa 440px).
// Chuẩn đối chiếu: docs/mockups/kim-bang-design-system/kim-bang-design-system/reference/login.html
export default function AuthPage() {
  return (
    <main className="flex min-h-dvh flex-1 flex-wrap bg-paper text-ink">
      <BrandPanel />
      <div className="flex min-w-0 flex-[1_1_480px] items-center justify-center px-6 py-14 sm:px-[72px]">
        <div className="w-full max-w-[440px]">
          {/* AuthForm đọc ?mode, ?next, ?error trên URL nên cần nằm trong Suspense */}
          <Suspense fallback={<div className="h-[520px]" />}>
            <AuthForm />
          </Suspense>
        </div>
      </div>
    </main>
  );
}

function BrandPanel() {
  return (
    <div className="relative flex min-w-0 flex-[1_1_520px] flex-col gap-10 overflow-hidden bg-paper-sunk px-6 pt-8 pb-14 sm:px-[72px]">
      {/* Họa tiết chìm: sơn thủy ở đáy, đàn chim, khóm trúc nghiêng vào ở mép phải */}
      <div aria-hidden className="pointer-events-none absolute inset-0">
        <Illustration src="ink-landscape.svg" className="absolute inset-x-0 bottom-0 h-[230px] w-full" />
        <Illustration src="birds.svg" className="absolute top-24 right-[18%] h-[50px] w-[130px]" />
        <InkBamboo variant="lean-left" className="absolute -right-[110px] bottom-0 hidden h-full w-[340px] overflow-visible md:block" />
      </div>

      <Logo href="/" className="relative" />

      <div className="relative flex max-w-[520px] flex-1 flex-col items-center justify-center gap-9 self-center text-center">
        <div role="img" aria-label="Chữ 榜 trước vòng tròn vàng và cuộn bảng vàng, kèm dòng chữ 十年寒窗, 金榜题名">
          <BangArt variant="brand" />
        </div>
        <div className="flex flex-col gap-2.5">
          <h2 className="text-[34px] leading-[1.2] font-bold">Ôn tiếp từ chỗ bạn dừng lại.</h2>
          <p className="text-[17px] leading-[1.6] text-ink-body">
            Thẻ từ đến hạn, đề thi thử đang làm dở và lộ trình của bạn đều được lưu lại.
          </p>
        </div>
      </div>
    </div>
  );
}

function Illustration({ src, className }: { src: string; className?: string }) {
  // eslint-disable-next-line @next/next/no-img-element -- hình SVG trang trí, không cần tối ưu ảnh
  return <img src={`/illustrations/${src}`} alt="" aria-hidden className={className} />;
}
