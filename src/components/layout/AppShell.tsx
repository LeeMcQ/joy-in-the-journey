import { lazy, Suspense, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Home, BookOpen, BookMarked, MessageCircle, MoreHorizontal, NotebookPen } from "lucide-react";
import { cn } from "@/lib/utils";
import { feedbackTap } from "@/lib/audio";
import { OfflineBanner } from "@/components/ui/OfflineBanner";
import { InstallBanner } from "@/components/ui/InstallBanner";

const GlobalAIChat = lazy(() => import("@/components/ui/GlobalAIChat").then((m) => ({ default: m.GlobalAIChat })));

const TABS = [
  { path: "/home", icon: Home, label: "Home" },
  { path: "/studies", icon: BookOpen, label: "Studies" },
  { path: "/bible", icon: BookMarked, label: "Bible" },
  { path: "/notes", icon: NotebookPen, label: "Journal" },
  { path: null, icon: MessageCircle, label: "Ask AI" },
  { path: "/more", icon: MoreHorizontal, label: "More" },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const [chatOpen, setChatOpen] = useState(false);
  const [chatLoaded, setChatLoaded] = useState(false); // stays mounted so a reply can finish while hidden
  const reading = pathname.startsWith("/study/"); // studies use the whole screen

  const select = (path: string | null) => {
    feedbackTap();
    if (path === null) {
      setChatLoaded(true);
      setChatOpen((open) => !open);
    } else {
      setChatOpen(false);
      navigate(path);
    }
  };

  return (
    <div className="flex h-dvh flex-col bg-base">
      <OfflineBanner />
      <InstallBanner />
      <main className="min-h-0 flex-1 overflow-y-auto scrollbar-hide">{children}</main>

      {!reading && (
        <nav aria-label="Main" className="shrink-0 border-t border-theme bg-base pb-[env(safe-area-inset-bottom,0px)]">
          <div className="mx-auto flex max-w-4xl">
            {TABS.map(({ path, icon: Icon, label }) => {
              const active = path === null ? chatOpen : !chatOpen && pathname.startsWith(path);
              return (
                <button
                  key={label}
                  onClick={() => select(path)}
                  aria-current={active ? "page" : undefined}
                  className={cn("flex min-h-14 min-w-0 flex-1 flex-col items-center justify-center gap-1 text-[11px] font-medium", active ? "text-gold-accessible" : "text-muted")}
                >
                  <Icon size={20} strokeWidth={active ? 2.2 : 1.7} />
                  <span className="max-w-full truncate">{label}</span>
                </button>
              );
            })}
          </div>
        </nav>
      )}

      {chatLoaded && <Suspense><GlobalAIChat open={chatOpen} onClose={() => setChatOpen(false)} /></Suspense>}
    </div>
  );
}
