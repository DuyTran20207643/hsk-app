"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useActionState, useState } from "react";
import { ChevronLeft, CircleX, Eye, EyeOff, MailCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { URL_ERROR_MESSAGES } from "@/lib/auth/messages";
import { signIn, signUp, type AuthFormState } from "./actions";

// Form đăng nhập / đăng ký (chuẩn: reference/login.html).
// Chuyển giữa hai chế độ bằng liên kết cuối form ("Tạo tài khoản" / "Đăng nhập").

type Mode = "signin" | "signup";

const COPY: Record<
  Mode,
  { title: string; subtitle: string; submit: string; pending: string; switchText: string; switchLink: string }
> = {
  signin: {
    title: "Đăng nhập",
    subtitle: "Chào mừng bạn quay lại.",
    submit: "Đăng nhập",
    pending: "Đang đăng nhập…",
    switchText: "Chưa có tài khoản?",
    switchLink: "Tạo tài khoản",
  },
  signup: {
    title: "Tạo tài khoản",
    subtitle: "Đăng ký miễn phí để bắt đầu lộ trình ôn thi của bạn.",
    submit: "Tạo tài khoản",
    pending: "Đang tạo tài khoản…",
    switchText: "Đã có tài khoản?",
    switchLink: "Đăng nhập",
  },
};

export function AuthForm() {
  const searchParams = useSearchParams();
  const next = searchParams.get("next") ?? "";
  const urlError = URL_ERROR_MESSAGES[searchParams.get("error") ?? ""];

  const [mode, setMode] = useState<Mode>(
    searchParams.get("mode") === "signup" ? "signup" : "signin",
  );
  // Giữ nội dung ô nhập khi chuyển chế độ hoặc khi gửi bị lỗi
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [signInState, signInAction, signInPending] = useActionState<AuthFormState, FormData>(signIn, {});
  const [signUpState, signUpAction, signUpPending] = useActionState<AuthFormState, FormData>(signUp, {});

  const isSignUp = mode === "signup";
  const state = isSignUp ? signUpState : signInState;
  const pending = isSignUp ? signUpPending : signInPending;
  const copy = COPY[mode];
  // Lỗi trên URL (ví dụ tài khoản bị khóa) chỉ hiện khi chưa gửi form lần nào
  const hasSubmitted = Boolean(signInState.error || signUpState.error || signUpState.success);
  const error = state.error ?? (hasSubmitted ? undefined : urlError);

  return (
    <div className="flex flex-col gap-7">
      <Link
        href="/"
        className="-ml-1 flex min-h-11 w-fit items-center gap-1.5 text-[15px] text-ink-muted hover:text-ink"
      >
        <ChevronLeft className="size-4" aria-hidden />
        Về trang giới thiệu
      </Link>

      <div className="flex flex-col gap-2">
        <h1 className="text-[36px] leading-[1.2] font-bold">{copy.title}</h1>
        <p className="text-ink-muted">{copy.subtitle}</p>
      </div>

      <form action={isSignUp ? signUpAction : signInAction} noValidate className="flex flex-col gap-7">
        <input type="hidden" name="next" value={next} />

        <div className="flex flex-col gap-5">
          {isSignUp && (
            <Field label="Họ tên" htmlFor="auth-fullName">
              <input
                id="auth-fullName"
                name="fullName"
                autoComplete="name"
                placeholder="Nguyễn Văn A"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className={INPUT_CLASS}
              />
            </Field>
          )}
          <Field label="Email" htmlFor="auth-email">
            <input
              id="auth-email"
              name="email"
              type="email"
              autoComplete="email"
              placeholder="ban@email.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className={INPUT_CLASS}
            />
          </Field>
          <Field label="Mật khẩu" htmlFor="auth-password">
            <div className="relative">
              <input
                id="auth-password"
                name="password"
                type={showPassword ? "text" : "password"}
                autoComplete={isSignUp ? "new-password" : "current-password"}
                placeholder={isSignUp ? "Ít nhất 8 ký tự" : "Nhập mật khẩu"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className={`${INPUT_CLASS} pr-14`}
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
                aria-pressed={showPassword}
                className="absolute top-1 right-1 flex size-11 items-center justify-center rounded-[10px] text-ink-muted outline-none hover:text-ink focus-visible:ring-2 focus-visible:ring-ink"
              >
                {showPassword ? <EyeOff aria-hidden /> : <Eye aria-hidden />}
              </button>
            </div>
          </Field>
        </div>

        <div aria-live="polite" className="empty:hidden">
          {error && (
            <p className="flex gap-2 rounded-xl bg-red-fill px-4 py-3 text-subheadline text-cinnabar">
              <CircleX className="mt-px size-5 shrink-0" aria-hidden />
              {error}
            </p>
          )}
          {isSignUp && signUpState.success && (
            <p className="flex gap-2 rounded-xl bg-paper-sunk px-4 py-3 text-subheadline text-ink">
              <MailCheck className="mt-px size-5 shrink-0" aria-hidden />
              {signUpState.success}
            </p>
          )}
        </div>

        <Button type="submit" disabled={pending} className="min-h-[54px] w-full rounded-xl text-[17px]">
          {pending ? copy.pending : copy.submit}
        </Button>
      </form>

      <p className="text-center text-[15px] text-ink-muted">
        {copy.switchText}{" "}
        <button
          type="button"
          onClick={() => setMode(isSignUp ? "signin" : "signup")}
          className="min-h-11 font-semibold text-brown-deep underline underline-offset-4 outline-none hover:text-ink focus-visible:ring-2 focus-visible:ring-ink"
        >
          {copy.switchLink}
        </button>
      </p>
    </div>
  );
}

const INPUT_CLASS =
  "h-[52px] w-full rounded-xl border border-line-input bg-paper-card px-4 text-[16px] text-ink";

function Field({ label, htmlFor, children }: { label: string; htmlFor: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={htmlFor} className="text-[15px] font-medium">
        {label}
      </label>
      {children}
    </div>
  );
}
