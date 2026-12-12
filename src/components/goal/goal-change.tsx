"use client";

import { createContext, useContext, useState } from "react";
import { GoalSheet, type GoalSheetProps } from "@/components/goal/goal-sheet";
import { Button } from "@/components/ui/button";

/** Cách mở bảng Đổi mục tiêu: tự chỉnh, hoặc theo gợi ý khi chậm lộ trình (BR16) */
export type GoalSheetMode = "edit" | "increase" | "postpone";

type Suggestion = Pick<GoalSheetProps, "initial" | "hint">;

const GoalChangeContext = createContext<((mode: GoalSheetMode) => void) | null>(null);

// Bọc màn Lộ trình: giữ một bảng Đổi mục tiêu dùng chung cho nút "Đổi mục tiêu" ở tiêu đề
// và các nút gợi ý trong thông báo chậm lộ trình.
export function GoalChangeProvider({
  children,
  initialMode,
  suggestions,
  ...sheet
}: Omit<GoalSheetProps, "open" | "onOpenChange" | "initial" | "hint"> & {
  children: React.ReactNode;
  /** Mở sẵn bảng khi vào trang (từ trang chủ: /progress?goal=increase) */
  initialMode?: GoalSheetMode;
  suggestions: Partial<Record<GoalSheetMode, Suggestion>>;
}) {
  const [mode, setMode] = useState<GoalSheetMode | null>(initialMode ?? null);

  function onOpenChange(open: boolean) {
    if (open) return;
    setMode(null);
    // Bỏ ?goal=… khỏi địa chỉ để tải lại trang không mở bảng lần nữa
    if (initialMode && window.location.search) window.history.replaceState(null, "", window.location.pathname);
  }

  return (
    <GoalChangeContext value={setMode}>
      {children}
      <GoalSheet {...sheet} {...(mode ? suggestions[mode] : undefined)} open={mode !== null} onOpenChange={onOpenChange} />
    </GoalChangeContext>
  );
}

/** null khi không nằm trong GoalChangeProvider (ví dụ trang chủ) */
export function useOptionalOpenGoalSheet() {
  return useContext(GoalChangeContext);
}

export function useOpenGoalSheet() {
  const open = useContext(GoalChangeContext);
  if (!open) throw new Error("useOpenGoalSheet cần nằm trong GoalChangeProvider");
  return open;
}

export function ChangeGoalButton({ variant = "filled" }: { variant?: "filled" | "tinted" }) {
  const open = useOpenGoalSheet();
  return (
    <Button variant={variant} onClick={() => open("edit")}>
      Đổi mục tiêu
    </Button>
  );
}
