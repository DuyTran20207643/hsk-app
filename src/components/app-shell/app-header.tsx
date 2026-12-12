import { HeaderBar, Logo } from "./header-bar";
import { NavTabs, type NavTab } from "./nav-tabs";
import { UserMenuSlot } from "./user-menu-slot";

const LEARNER_TABS: NavTab[] = [
  { href: "/home", label: "Trang chủ", match: ["/home", "/onboarding"] },
  { href: "/roadmap", label: "Kiến thức", match: ["/roadmap", "/lessons"] },
  { href: "/review", label: "Ôn tập", match: ["/review", "/practice", "/flashcards", "/vocab", "/grammar"] },
  { href: "/exams", label: "Thi thử" },
  { href: "/progress", label: "Lộ trình" },
];

// Thanh trên cùng của các trang học viên (mockup 04-trang-chu.png)
export function AppHeader() {
  return (
    <HeaderBar
      logo={<Logo href="/home" />}
      center={<NavTabs tabs={LEARNER_TABS} label="Điều hướng chính" />}
      right={
        <>
          <UserMenuSlot />
        </>
      }
    />
  );
}
