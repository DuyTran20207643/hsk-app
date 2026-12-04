"use client";

import { useEffect } from "react";

// Nội dung trang tải sau (trong Suspense) nên trình duyệt không tự cuộn tới #chỗ-neo.
// Đặt thành phần này cạnh nội dung đã tải: khi hiện ra thì cuộn tới phần có id trùng với #… trên địa chỉ.
export function ScrollToHash() {
  useEffect(() => {
    const id = decodeURIComponent(window.location.hash.slice(1));
    if (id) document.getElementById(id)?.scrollIntoView({ block: "start" });
  }, []);
  return null;
}
