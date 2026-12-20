import * as React from "react";
import { useNavigate } from "@tanstack/react-router";
import { BarChart3, Settings } from "lucide-react";
import { Button } from "~/components/ui/button";
import { useWindowManager, WindowManagerProvider } from "./useWindowManager";
import { Window } from "./Window";
import { AestheticWindow } from "./AestheticWindow";
import { DesktopIcon } from "./DesktopIcon";
import { FolderWindow } from "~/features/desktop-apps/FolderWindow";
import { LoginWindow } from "~/features/desktop-apps/LoginWindow";
import { LogoutWindow } from "~/features/desktop-apps/LogoutWindow";
import { StatsWindow } from "~/features/desktop-apps/StatsWindow";
import { getSessionUserServerFn } from "~/server/auth";
import { useQuery } from "@tanstack/react-query";
import { DisplayPropertiesWindow } from "./DisplayPropertiesWindow";
import { ShareDialog } from "~/features/recommendation/components/share-dialog";
import { ConvinceWindow } from "~/features/recommendation/components/convince-window";
import { ResultDetailWindow } from "~/features/recommendation/components/result-detail-window";

function TopBar() {
  const { openWindow, crtEnabled, setCrtEnabled, resetLayout } = useWindowManager();
  const navigate = useNavigate();

  return (
    <header className="fixed top-0 left-0 right-0 z-50 flex items-end pb-1 px-1 gap-1.5 sm:gap-2 h-[calc(28px+env(safe-area-inset-top))] pt-[env(safe-area-inset-top)] bg-vapor-pink shadow-win98-out">
      <div
        className="flex items-center gap-2 flex-1 min-w-0 h-5 px-2 select-none shadow-win98-active bg-linear-to-r from-vapor-rose-dark to-vapor-rose"
      >
        <span className="text-xs leading-none text-white" aria-hidden="true">♡</span>
        <span className="text-white leading-none truncate font-pixel text-[8px] font-bold tracking-wider">
          IDONNU.EXE
        </span>
      </div>

      <div className="flex gap-1 ml-1 font-pixel shrink-0">
        <Button
          variant="vapor"
          className="h-5 text-micro text-vapor-dark cursor-pointer px-1.5 bg-vapor-muted shadow-win98-out"
          onClick={() => navigate({ to: "/ask" })}
        >
          NEW
        </Button>
        <Button
          variant="vapor"
          className="h-5 text-micro text-vapor-dark cursor-pointer px-1.5 bg-vapor-muted shadow-win98-out"
          onClick={() =>
            openWindow({
              id: "stats-window",
              title: "STATS.EXE",
              componentType: "stats",
              x: typeof window !== "undefined" ? window.innerWidth / 2 - 260 : 180,
              y: typeof window !== "undefined" ? window.innerHeight / 2 - 210 : 100,
              width: 520,
              height: 420,
            })
          }
        >
          STATS
        </Button>
        <Button
          variant="vapor"
          aria-pressed={crtEnabled}
          className={`h-5 text-micro cursor-pointer px-1.5 shadow-win98-out ${crtEnabled ? "bg-vapor-rose text-vapor-cream" : "bg-vapor-muted text-vapor-dark"}`}
          onClick={() => setCrtEnabled(!crtEnabled)}
        >
          CRT
        </Button>
        <Button
          variant="vapor"
          className="hidden sm:inline-flex h-5 text-micro text-vapor-dark cursor-pointer px-1.5 bg-vapor-muted shadow-win98-out"
          onClick={resetLayout}
        >
          RESET
        </Button>
      </div>
    </header>
  );
}

function formatClockTime() {
  return new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

function subscribeToClock(onStoreChange: () => void) {
  const timer = setInterval(onStoreChange, 10_000);
  return () => clearInterval(timer);
}

function TaskbarClock() {
  const time = React.useSyncExternalStore(subscribeToClock, formatClockTime, () => "00:00");

  return (
    <div
      className="flex items-center justify-center px-3 h-full shrink-0 min-w-[60px] shadow-win98-in"
    >
      <span className="font-pixel text-[8px] text-vapor-dark tracking-wider">
        {time}
      </span>
    </div>
  );
}

function BottomNav() {
  const { windows, focusWindow, minimizeWindow, openWindow } = useWindowManager();
  const navigate = useNavigate();

  const { data: user } = useQuery({
    queryKey: ["session-user"],
    queryFn: () => getSessionUserServerFn(),
  });

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 flex items-center gap-1 px-1 h-[calc(44px+env(safe-area-inset-bottom))] pb-[env(safe-area-inset-bottom)] bg-vapor-pink shadow-win98-out">
      <Button
        variant="vapor"
        className="flex items-center gap-1.5 shrink-0 h-6 px-2 bg-vapor-rose"
        onClick={() => {
          openWindow({
            id: "ask-window",
            title: "QUEST.EXE",
            componentType: "ask",
            x: typeof window !== "undefined" ? Math.max(0, (window.innerWidth - 700) / 2) : 100,
            y: typeof window !== "undefined" ? Math.max(0, (window.innerHeight - 750) / 2) : 50,
            width: 700,
            height: 700,
          });
          navigate({ to: "/ask" });
        }}
      >
        <span className="text-sm leading-none text-white">♡</span>
        <span className="font-pixel text-[8px] text-vapor-cream font-bold tracking-wider">
          START
        </span>
      </Button>
      <div
        className="shrink-0 self-stretch my-1 w-[2px] shadow-[inset_1px_0_0_var(--color-vapor-rose-dark),inset_-1px_0_0_var(--color-vapor-cream)]"
      />
      <div className="flex items-center gap-1 px-1 shrink-0">
        <Button
          variant="vapor"
          onClick={() => {
            openWindow({
              id: "display-properties",
              title: "DISPLAY.EXE",
              componentType: "display",
              x: typeof window !== "undefined" ? window.innerWidth / 2 - 200 : 200,
              y: typeof window !== "undefined" ? window.innerHeight / 2 - 175 : 100,
              width: 400,
              height: 350,
            });
          }}
          className="w-6 h-6 flex items-center justify-center p-0 bg-vapor-muted"
          title="Display Properties"
        >
          <Settings size={12} className="text-vapor-dark" />
        </Button>
        <Button
          variant="vapor"
          onClick={() => {
            openWindow({
              id: "stats-window",
              title: "STATS.EXE",
              componentType: "stats",
              x: typeof window !== "undefined" ? window.innerWidth / 2 - 260 : 180,
              y: typeof window !== "undefined" ? window.innerHeight / 2 - 210 : 100,
              width: 520,
              height: 420,
            });
          }}
          className="hidden sm:flex w-6 h-6 items-center justify-center p-0 bg-vapor-muted"
          title="Recommendation Stats"
        >
          <BarChart3 size={12} className="text-vapor-dark" />
        </Button>
        {user && (
          <Button
            variant="vapor"
            onClick={() => {
              openWindow({
                id: "logout-window",
                title: "LOGOUT.EXE",
                componentType: "logout",
                x: typeof window !== "undefined" ? window.innerWidth / 2 - 175 : 200,
                y: typeof window !== "undefined" ? window.innerHeight / 2 - 150 : 200,
                width: 350,
                height: 250,
              });
            }}
            className="w-6 h-6 flex items-center justify-center p-0 bg-vapor-muted"
            title="Log Out"
          >
            <img src="/profile.png" className="w-5 h-5 [image-rendering:pixelated]" alt="User Profile" />
          </Button>
        )}
      </div>
      <div
        className="shrink-0 self-stretch my-1 w-[2px] shadow-[inset_1px_0_0_var(--color-vapor-rose-dark),inset_-1px_0_0_var(--color-vapor-cream)]"
      />
      <div className="flex items-center gap-0.5 flex-1 min-w-0 overflow-x-auto">
        {windows.filter((w) => w.componentType !== "aesthetic").map((win) => {
          const isActive = win.isFocused && !win.isMinimized;
          return (
            <Button
              key={win.id}
              variant="vapor"
              onClick={() => {
                if (isActive) {
                  minimizeWindow(win.id);
                } else {
                  focusWindow(win.id);
                }
              }}
              className={`flex items-center gap-1.5 h-[26px] px-1.5 sm:px-2 min-w-0 shrink-0 max-w-[100px] sm:max-w-[150px] ${isActive ? 'bg-vapor-rose shadow-win98-active' : 'bg-vapor-muted shadow-win98-out'}`}
            >
              <span className={`truncate font-pixel text-micro tracking-wide ${isActive ? 'text-vapor-cream' : 'text-vapor-dark'}`}>
                {win.title}
              </span>
            </Button>
          );
        })}
      </div>
      <div
        className="shrink-0 self-stretch my-1 ml-1 w-[2px] shadow-[inset_1px_0_0_var(--color-vapor-rose-dark),inset_-1px_0_0_var(--color-vapor-cream)]"
      />
      <TaskbarClock />
    </nav>
  );
}

function DesktopContent({ children }: { children: React.ReactNode }) {
  const { windows, openWindow, wallpaperSrc, bgAudioUrl, bgAudioVolume } = useWindowManager();

  return (
    <>
      <div className="dot-grid" aria-hidden="true" />
      {wallpaperSrc && (
        <img
          src={wallpaperSrc}
          alt="Desktop Wallpaper"
          className="fixed inset-0 w-full h-full object-cover object-center z-0 pointer-events-none"
        />
      )}
      <div className="crt-overlay" aria-hidden="true" />
      {bgAudioUrl && (
        <audio
          id="desktop-bg-audio"
          src={`/${bgAudioUrl}`}
          autoPlay
          loop
          ref={(el) => { if (el) el.volume = bgAudioVolume; }}
        />
      )}

      <TopBar />

      <div
        className="fixed inset-0 overflow-hidden pt-[calc(28px+env(safe-area-inset-top))] pb-[calc(44px+env(safe-area-inset-bottom))]"
      >
        <div className="scanline-beam" aria-hidden="true" />

        <DesktopIcon id="icon-faves" label="FAVES.DIR" iconSrc="/folder.png" defaultX={20} defaultY={20} onDoubleClick={() => openWindow({ id: "faves-folder", title: "FAVES.DIR", componentType: "folder", x: 100, y: 100, width: 400, height: 400, props: { folderType: "faves" } })} />
        <DesktopIcon id="icon-watchlist" label="WATCHLIST.DIR" iconSrc="/folder.png" defaultX={20} defaultY={100} onDoubleClick={() => openWindow({ id: "watchlist-folder", title: "WATCHLIST.DIR", componentType: "folder", x: 150, y: 150, width: 400, height: 400, props: { folderType: "watchlist" } })} />
        <DesktopIcon id="icon-history" label="HISTORY.DIR" iconSrc="/folder.png" defaultX={20} defaultY={180} onDoubleClick={() => openWindow({ id: "history-folder", title: "HISTORY.DIR", componentType: "folder", x: 200, y: 200, width: 400, height: 300, props: { folderType: "history" } })} />

        {windows.map((win) => (
          <Window key={win.id} window={win}>
            {win.componentType === "aesthetic" && (
              <AestheticWindow
                src={(win.props?.src as string) || (win.id === "aesthetic-1" ? "/images/retro2.jpg" : win.id === "aesthetic-2" ? "/images/retro1.png" : "")}
              />
            )}
            {win.componentType === "display" && <DisplayPropertiesWindow />}
            {win.componentType === "login" && <LoginWindow />}
            {win.componentType === "logout" && <LogoutWindow />}
            {win.componentType === "folder" && <FolderWindow id={win.id} folderType={win.props?.folderType as "history" | "faves" | "watchlist" | undefined} />}
            {win.componentType === "share" && (
              <ShareDialog
                id={win.id}
                sessionId={win.props?.sessionId as string | undefined}
                targetWindowId={win.props?.targetWindowId as string | undefined}
                title={win.props?.title as string}
                year={win.props?.year as string}
                type={win.props?.type as "movie" | "tv" | "anime"}
                poster={win.props?.poster as string | undefined}
                rationale={win.props?.rationale as string | undefined}
                imdbId={win.props?.imdbId as string | undefined}
                malId={win.props?.malId as number | undefined}
              />
            )}
            {win.componentType === "convince" && (
              <ConvinceWindow
                id={win.id}
                sessionId={win.props?.sessionId as string}
              />
            )}
            {win.componentType === "result-detail" && (
              <ResultDetailWindow
                id={win.id}
                sessionId={win.props?.sessionId as string}
              />
            )}
            {win.componentType === "stats" && <StatsWindow />}
          </Window>
        ))}

        <div className="hidden">{children}</div>
      </div>

      <BottomNav />
    </>
  );
}

export function Desktop({ children }: { children: React.ReactNode }) {
  return (
    <WindowManagerProvider>
      <DesktopContent>{children}</DesktopContent>
    </WindowManagerProvider>
  );
}
