import Link from "next/link";
import { Clock } from "lucide-react";
import { BangArt } from "@/components/brand/bang-art";
import { InkBamboo } from "@/components/brand/ink-bamboo";
import { LevelSelector } from "@/components/brand/level-selector";
import { Logo } from "@/components/brand/logo";
import { SealStamp } from "@/components/brand/seal-stamp";
import { TianZiGe } from "@/components/brand/tian-zi-ge";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

// Trang giới thiệu (công khai).
// Chuẩn đối chiếu: docs/mockups/kim-bang-design-system/kim-bang-design-system/reference/landing.html
// Họa tiết (trúc, sơn thủy, chim) chỉ ở hero và dải cuối trang, không nằm sau chữ.

const SIGNUP_HREF = "/auth?mode=signup";

const PILLARS = [
  {
    numeral: "一",
    title: "Đúng cấu trúc đề thi",
    text: "Mỗi phần luyện bám sát dạng câu hỏi trong đề HSK thật. Đề thi thử có đồng hồ đếm ngược, vẫn chạy kể cả khi bạn rời trang giữa chừng.",
  },
  {
    numeral: "二",
    title: "Viết cho người Việt",
    text: "Giải thích hoàn toàn bằng tiếng Việt, kèm âm Hán Việt để bạn nhớ chữ nhanh hơn, và chỉ ra những cặp từ người Việt hay nhầm.",
  },
  {
    numeral: "三",
    title: "Ôn đúng lúc sắp quên",
    text: "Thẻ từ được nhắc lại theo lịch lặp lại ngắt quãng, cùng chế độ ôn ngẫu nhiên để bạn gặp lại cả những câu đã làm từ lâu.",
  },
];

const SKILLS = [
  {
    hanzi: "听",
    name: "Nghe",
    pinyin: "tīng",
    text: "Nghe hội thoại ngắn và chọn đáp án đúng, có thể nghe lại từng câu khi luyện.",
  },
  {
    hanzi: "读",
    name: "Đọc",
    pinyin: "dú",
    text: "Đọc câu và đoạn văn, ghép câu, điền từ. Chạm vào chữ bất kỳ để xem nghĩa và âm Hán Việt.",
  },
  {
    hanzi: "写",
    name: "Viết",
    pinyin: "xiě",
    text: "Sắp xếp từ thành câu và viết chữ Hán còn thiếu, có ô điền tự để luyện cho đúng nét.",
  },
];

// Số từ vựng tích lũy theo danh sách HSK 2.0 (BRAND.md mục 2). Số đề luyện chưa lấy từ hệ thống nên không ghi.
const LEVELS = [
  { name: "HSK 1", words: "150 từ vựng", className: "min-h-[180px] bg-paper-sunk", textClassName: "text-ink-body" },
  { name: "HSK 2", words: "300 từ vựng", className: "min-h-[240px] bg-kraft-deep", textClassName: "text-kraft-ink" },
];

export default function LandingPage() {
  return (
    <div className="bg-paper text-[17px] leading-[1.65] text-ink">
      <Hero />
      <Pillars />
      <Skills />
      <InsideApp />
      <Roadmap />
      <CallToAction />
      <footer className="mx-auto flex max-w-[1240px] flex-wrap justify-between gap-4 px-6 py-8 text-[14px] text-ink-muted sm:px-[72px]">
        <span>© 2026 Kim Bảng · Hệ thống quản trị ôn thi HSK</span>
        <span>Đồ án tốt nghiệp</span>
      </footer>
    </div>
  );
}

function Hero() {
  return (
    <div className="relative overflow-hidden">
      {/* Họa tiết chìm: sơn thủy ở đáy, đàn chim góc phải, hai khóm trúc sát mép */}
      <div aria-hidden className="pointer-events-none absolute inset-0">
        <Illustration src="ink-landscape.svg" className="absolute inset-x-0 bottom-0 h-80 w-full" />
        <Illustration src="birds.svg" className="absolute top-[120px] right-[7%] h-[60px] w-[160px]" />
        <InkBamboo variant="lean-left" align="xMinYMax" className="absolute bottom-0 -left-[220px] h-full w-[360px] overflow-visible" />
        <InkBamboo variant="lean-right" className="absolute -right-10 bottom-0 hidden h-[92%] w-[360px] overflow-visible md:block" />
      </div>

      <header className="relative mx-auto flex max-w-[1240px] flex-wrap items-center justify-between gap-4 px-6 py-[22px] sm:px-[72px]">
        <Logo href="/" />
        <nav aria-label="Điều hướng chính" className="flex flex-wrap items-center gap-x-7 gap-y-2 text-[15px]">
          <a href="#diem-khac-biet" className="hidden min-h-11 items-center text-ink-soft hover:text-ink lg:flex">
            Điểm khác biệt
          </a>
          <a href="#ky-nang" className="hidden min-h-11 items-center text-ink-soft hover:text-ink lg:flex">
            Luyện kỹ năng
          </a>
          <a href="#lo-trinh" className="hidden min-h-11 items-center text-ink-soft hover:text-ink lg:flex">
            Lộ trình
          </a>
          <span className="flex gap-2.5">
            <Link href="/auth" className={buttonVariants({ variant: "tinted", size: "sm" })}>
              Đăng nhập
            </Link>
            <Link href={SIGNUP_HREF} className={buttonVariants({ variant: "ink", size: "sm" })}>
              Bắt đầu ôn thi
            </Link>
          </span>
        </nav>
      </header>

      <section className="relative mx-auto flex max-w-[1240px] flex-wrap items-center gap-14 px-6 pt-12 pb-24 sm:px-[72px]">
        <div className="flex min-w-0 flex-[1_1_480px] flex-col gap-[22px] lg:pl-12">
          <span className="flex items-center gap-2.5 self-start rounded-full border border-kraft-deep bg-paper-raised px-3.5 py-[5px] text-[13px] text-brown-deep">
            <span aria-hidden className="size-2 rounded-full bg-cinnabar" />
            HSK 1–3 · Đề luyện theo format HSK 3.0
          </span>
          <h1 className="text-[clamp(30px,3.6vw,46px)] leading-[1.12] font-bold tracking-[-0.01em]">
            Ôn đúng đề thi,
            <br />
            ghi tên <span className="text-cinnabar">bảng vàng</span>.
          </h1>
          <p className="max-w-[480px] text-ink-body">
            Tự ôn HSK theo đúng cấu trúc đề: luyện riêng Nghe, Đọc, Viết, giải thích bằng tiếng Việt kèm âm Hán
            Việt, và ôn lại từ vựng đúng lúc bạn sắp quên.
          </p>
          <div className="flex flex-wrap items-center gap-3.5">
            <Link href={SIGNUP_HREF} className={buttonVariants({ size: "lg", className: "px-6 text-[16px]" })}>
              Bắt đầu ôn thi
            </Link>
            <a
              href="#ky-nang"
              className="flex min-h-11 items-center rounded-xl px-[18px] text-[16px] font-medium text-ink hover:bg-paper-sunk"
            >
              Xem cách luyện →
            </a>
          </div>
          <p className="text-[14px] text-ink-muted">
            Đã có tài khoản?{" "}
            <Link href="/auth" className="font-semibold text-brown-deep underline-offset-4 hover:text-ink hover:underline">
              Đăng nhập
            </Link>
          </p>
        </div>

        <div
          role="img"
          aria-label="Thẻ bảng vàng cấp HSK 3 với chữ 榜 và dòng chữ 十年寒窗, 金榜题名"
          className="flex min-w-0 flex-[1_1_440px] flex-col items-center gap-7"
        >
          <BangCard />
          <LevelSelector value={3} showLocked />
        </div>
      </section>
    </div>
  );
}

// Thẻ bảng vàng 340×500 thu nhỏ 0.86, hai thẻ mép gợi ý carousel, vòng hào quang vàng phía sau
function BangCard() {
  return (
    <div className="relative -mb-[70px] flex h-[500px] w-full max-w-[460px] origin-top scale-[0.86] justify-center">
      <span className="absolute top-1/2 left-1/2 -mt-[290px] -ml-[290px] size-[580px] rounded-full bg-halo-gold" />
      <span className="absolute top-11 left-0 h-[412px] w-14 rounded-[20px] border border-line bg-paper-raised" />
      <span className="absolute top-11 right-0 h-[412px] w-14 rounded-[20px] border border-line bg-paper-raised" />
      <div className="relative flex h-[500px] w-[340px] flex-col rounded-[24px] bg-paper-card p-7 shadow-float">
        <div className="flex items-center justify-between text-[13px] tracking-[0.04em] text-ink-subtle">
          <span>03 / 03</span>
          <span>HSK 3</span>
        </div>
        <BangArt className="mt-[18px]" />
        <div className="mt-auto text-center text-[13px] tracking-[0.02em] text-ink-subtle">
          jīnbǎng tímíng · tên trên bảng vàng
        </div>
      </div>
    </div>
  );
}

function Pillars() {
  return (
    <section id="diem-khac-biet" className="border-y border-line bg-paper-raised">
      <SectionInner>
        <SectionHeading eyebrow="VÌ SAO CHỌN KIM BẢNG" title="Không phải học cho vui. Là ôn để thi đỗ." />
        <div className="grid grid-cols-[repeat(auto-fit,minmax(260px,1fr))] gap-6">
          {PILLARS.map((pillar) => (
            <div key={pillar.numeral} className="flex flex-col gap-3.5 rounded-2xl border border-line bg-paper p-8">
              <span lang="zh-CN" aria-hidden className="font-hanzi text-[48px] leading-none font-bold text-cinnabar">
                {pillar.numeral}
              </span>
              <h3 className="text-[22px] font-semibold">{pillar.title}</h3>
              <p className="text-ink-body">{pillar.text}</p>
            </div>
          ))}
        </div>
      </SectionInner>
    </section>
  );
}

function Skills() {
  return (
    <section id="ky-nang">
      <SectionInner>
        <div className="flex flex-wrap items-end justify-between gap-6">
          <SectionHeading eyebrow="LUYỆN THEO KỸ NĂNG" title="Luyện từng phần như khi ôn thi thật" />
          <p className="max-w-[420px] text-ink-body">Đề luyện HSK 3 theo format HSK 3.0, áp dụng từ ngày 13/12/2026.</p>
        </div>
        <div className="grid grid-cols-[repeat(auto-fit,minmax(280px,1fr))] gap-6">
          {SKILLS.map((skill) => (
            <div key={skill.hanzi} className="flex flex-col gap-5 rounded-[20px] bg-kraft p-8">
              <span
                lang="zh-CN"
                aria-hidden
                className="flex size-[88px] items-center justify-center rounded-full bg-ink font-brush text-[52px] leading-none text-on-ink"
              >
                {skill.hanzi}
              </span>
              <div className="flex flex-col gap-2">
                <h3 className="text-[26px] font-semibold">
                  {skill.name} <span className="text-[18px] font-normal text-kraft-ink-muted">{skill.pinyin}</span>
                </h3>
                <p className="text-kraft-ink">{skill.text}</p>
              </div>
            </div>
          ))}
        </div>
      </SectionInner>
    </section>
  );
}

// Ba thẻ minh họa giao diện. Số liệu chỉ là ví dụ (có ghi chú bên dưới).
function InsideApp() {
  return (
    <section className="bg-paper-sunk">
      <SectionInner>
        <SectionHeading eyebrow="BÊN TRONG ỨNG DỤNG" title="Mọi thứ bạn cần cho một kỳ thi" />
        <div className="grid grid-cols-[repeat(auto-fit,minmax(300px,1fr))] gap-6">
          <DemoCard>
            <div className="flex items-center justify-between">
              <span className="font-semibold">Thẻ từ</span>
              <span className="rounded-full bg-paper-sunk px-3 py-1 text-[13px] text-brown-deep">
                HSK 3
              </span>
            </div>
            <TianZiGe className="self-center">表情</TianZiGe>
            <div className="flex flex-col items-center gap-1.5 text-center">
              <span className="text-[18px] text-ink-body">biǎoqíng</span>
              <span className="flex items-center gap-2">
                <span className="rounded-[6px] border border-cinnabar px-2 py-0.5 text-[13px] text-cinnabar">biểu tình</span>
                <span className="font-semibold">nét mặt</span>
              </span>
            </div>
          </DemoCard>

          <DemoCard>
            <div className="flex items-center justify-between">
              <span className="font-semibold">Đề thi thử</span>
              <span className="flex items-center gap-1.5 text-[14px] font-semibold">
                <Clock className="size-4" aria-hidden />
                Còn 24:15
              </span>
            </div>
            <div className="flex flex-col gap-1.5">
              <span className="text-[14px] text-ink-muted">Phần Đọc · Câu 12</span>
              <p lang="zh-CN" className="font-hanzi text-[22px] leading-[1.6]">
                他今天的表情看起来很高兴。
              </p>
            </div>
            <div className="flex flex-col gap-2.5">
              <span className="rounded-[10px] border-[1.5px] border-ink bg-paper-sunk px-3.5 py-2.5 font-medium">
                A. Anh ấy hôm nay trông rất vui
              </span>
              <span className="rounded-[10px] border border-line-card px-3.5 py-2.5">B. Anh ấy hôm nay rất bận</span>
              <span className="rounded-[10px] border border-line-card px-3.5 py-2.5">C. Anh ấy hôm nay không đến</span>
            </div>
          </DemoCard>

          <DemoCard>
            <div className="flex items-center justify-between">
              <span className="font-semibold">Kết quả</span>
              <SealStamp />
            </div>
            <div className="flex flex-col gap-4">
              <ScoreBar label="Nghe" score="72" width="72%" />
              <ScoreBar label="Đọc" score="64" width="64%" />
              <ScoreBar label="Viết" score="48" width="48%" weak />
            </div>
            <p className="text-[15px] text-ink-body">Phần Viết còn yếu. Ôn lại các câu sắp xếp từ thành câu.</p>
          </DemoCard>
        </div>
        <p className="text-[13px] text-ink-muted">Giao diện minh họa, số liệu chỉ là ví dụ.</p>
      </SectionInner>
    </section>
  );
}

function Roadmap() {
  return (
    <section id="lo-trinh">
      <SectionInner>
        <SectionHeading eyebrow="LỘ TRÌNH" title="Từng bậc, từ HSK 1 đến HSK 3" />
        <div className="flex flex-wrap items-end gap-5">
          {LEVELS.map((level) => (
            <div
              key={level.name}
              className={cn("flex flex-[1_1_260px] flex-col justify-end gap-2.5 rounded-t-2xl p-7", level.className)}
            >
              <span className="text-[30px] font-bold">{level.name}</span>
              <span className={level.textClassName}>{level.words}</span>
            </div>
          ))}
          <div className="flex min-h-[300px] flex-[1_1_260px] flex-col justify-end gap-2.5 rounded-t-2xl bg-ink p-7 text-on-ink">
            <span lang="zh-CN" aria-hidden className="self-end font-brush text-[40px] leading-none text-gold-on-ink">
              金榜
            </span>
            <span className="text-[30px] font-bold">HSK 3</span>
            <span className="text-line">600 từ vựng · đề theo HSK 3.0</span>
          </div>
        </div>
        <p className="text-[14px] text-ink-muted">Số từ vựng là tổng tích lũy theo danh sách từ HSK 2.0.</p>
      </SectionInner>
    </section>
  );
}

function CallToAction() {
  return (
    <section className="relative overflow-hidden bg-ink text-on-ink">
      <InkBamboo
        variant="on-ink"
        className="pointer-events-none absolute right-[3%] bottom-0 hidden h-full w-[360px] overflow-visible md:block"
      />
      <div className="relative mx-auto flex max-w-[1240px] flex-wrap items-center justify-between gap-10 px-6 py-24 sm:px-[72px]">
        <div className="flex flex-[1_1_520px] flex-col gap-4">
          <h2 className="text-[clamp(32px,3.8vw,48px)] leading-[1.15] font-bold">Bảng vàng đang chờ tên bạn.</h2>
          <p className="max-w-[520px] text-[18px] text-on-ink-muted">
            Chọn cấp độ, đặt ngày thi và bắt đầu lộ trình ôn thi của riêng bạn.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-5">
          <Link href={SIGNUP_HREF} className={buttonVariants({ size: "lg", className: "px-7 py-4 text-[17px]" })}>
            Bắt đầu ôn thi
          </Link>
          <span lang="zh-CN" aria-hidden className="font-brush text-[56px] leading-none text-gold-on-ink">
            加油
          </span>
        </div>
      </div>
    </section>
  );
}

function SectionInner({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto flex max-w-[1240px] flex-col gap-12 px-6 py-24 sm:px-[72px]">{children}</div>
  );
}

// Nhãn chu sa viết hoa có gạch chân (eyebrow) + tiêu đề section
function SectionHeading({ eyebrow, title }: { eyebrow: string; title: string }) {
  return (
    <div className="flex max-w-[640px] flex-col gap-3">
      <span className="text-[14px] font-semibold tracking-[0.1em] text-cinnabar underline decoration-2 underline-offset-[6px]">
        {eyebrow}
      </span>
      <h2 className="text-[clamp(30px,3.4vw,42px)] leading-[1.2] font-bold">{title}</h2>
    </div>
  );
}

function DemoCard({ children }: { children: React.ReactNode }) {
  return (
    <div aria-hidden className="flex flex-col gap-5 rounded-[20px] border border-line-card bg-paper-raised p-7">
      {children}
    </div>
  );
}

function ScoreBar({ label, score, width, weak }: { label: string; score: string; width: string; weak?: boolean }) {
  return (
    <div className="flex flex-col gap-1.5">
      <span className="flex justify-between text-[15px]">
        <span>{label}</span>
        <span className="font-semibold">{score}</span>
      </span>
      <span className="block h-2 rounded bg-paper-sunk">
        <span className={cn("block h-2 rounded", weak ? "bg-cinnabar" : "bg-ink")} style={{ width }} />
      </span>
    </div>
  );
}

// Hình SVG trang trí trong public/illustrations (đã có sẵn màu, aria-hidden)
function Illustration({ src, className }: { src: string; className?: string }) {
  // eslint-disable-next-line @next/next/no-img-element -- hình SVG trang trí, không cần tối ưu ảnh
  return <img src={`/illustrations/${src}`} alt="" aria-hidden className={className} />;
}
