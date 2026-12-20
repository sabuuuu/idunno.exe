import * as React from "react";
import { useCallback, useEffect, useSyncExternalStore } from "react";

export interface WindowState {
  id: string;
  title: string;
  componentType: "ask" | "result" | "aesthetic" | "generic" | "display" | "login" | "logout" | "folder" | "music" | "share" | "convince" | "result-detail" | "stats";
  props?: Record<string, unknown>;
  x: number;
  y: number;
  width: number;
  height: number;
  zIndex: number;
  isMinimized: boolean;
  isMaximized: boolean;
  isFocused: boolean;
}

export type WindowManagerAPI = {
  windows: WindowState[];
  openWindow: (windowConfig: Omit<WindowState, "id" | "zIndex" | "isFocused" | "isMinimized" | "isMaximized"> & { id?: string }) => void;
  closeWindow: (id: string) => void;
  focusWindow: (id: string) => void;
  minimizeWindow: (id: string) => void;
  toggleMaximize: (id: string) => void;
  updateWindowPosition: (id: string, x: number, y: number) => void;
  updateWindowSize: (id: string, width: number, height: number) => void;
  wallpaperSrc: string | null;
  setWallpaperSrc: (src: string | null) => void;
  theme: string;
  setTheme: (theme: string) => void;
  cursor: string;
  setCursor: (cursor: string) => void;
  bgAudioUrl: string | null;
  setBgAudioUrl: (url: string | null) => void;
  bgAudioVolume: number;
  setBgAudioVolume: (volume: number) => void;
  crtEnabled: boolean;
  setCrtEnabled: (enabled: boolean) => void;
  resetLayout: () => void;
};

interface DesktopStoreState {
  windows: WindowState[];
  topZIndex: number;
  wallpaperSrc: string | null;
  theme: string;
  cursor: string;
  bgAudioUrl: string | null;
  bgAudioVolume: number;
  crtEnabled: boolean;
}

const SERVER_DESKTOP_STATE: DesktopStoreState = {
  windows: [],
  topZIndex: 10,
  wallpaperSrc: null,
  theme: "default",
  cursor: "default",
  bgAudioUrl: "music/1.mp3",
  bgAudioVolume: 0.5,
  crtEnabled: true,
};

let clientDesktopState: DesktopStoreState | null = null;
const desktopListeners = new Set<() => void>();

const WindowManagerContext = React.createContext<WindowManagerAPI | null>(null);

export function useWindowManager() {
  const context = React.useContext(WindowManagerContext);
  if (!context) {
    throw new Error("useWindowManager must be used within a WindowManagerProvider");
  }
  return context;
}

function withDefaultAestheticWindows(existing: WindowState[]): WindowState[] {
  if (typeof window !== "undefined" && window.innerWidth < 768) {
    return existing;
  }

  const result = [...existing];
  let maxZ = result.reduce((max, w) => Math.max(max, w.zIndex), 10);

  if (!result.some((w) => w.id === "aesthetic-1")) {
    maxZ += 1;
    result.push({
      id: "aesthetic-1",
      title: "SUNSET.GIF",
      componentType: "aesthetic",
      x: 100,
      y: 40,
      width: 320,
      height: 260,
      zIndex: maxZ,
      isMinimized: false,
      isMaximized: false,
      isFocused: false,
      props: { src: "/images/retro2.jpg" },
    });
  }

  if (!result.some((w) => w.id === "aesthetic-2")) {
    result.push({
      id: "aesthetic-2",
      title: "KITTY.JPG",
      componentType: "aesthetic",
      x: Math.max(0, window.innerWidth - 340),
      y: 400,
      width: 260,
      height: 220,
      zIndex: maxZ + 1,
      isMinimized: false,
      isMaximized: false,
      isFocused: false,
      props: { src: "/images/retro1.png" },
    });
  }

  return result;
}

function readDesktopState(): DesktopStoreState {
  if (clientDesktopState) return clientDesktopState;

  try {
    const saved = localStorage.getItem("desktop_windows");
    const parsed: WindowState[] = saved ? JSON.parse(saved) : [];
    const validWindows = parsed
      .filter((w) => ["aesthetic", "display", "login", "folder", "music", "stats"].includes(w.componentType))
      .map((w) => ({
        ...w,
        y: Math.max(28, w.y ?? 28),
        isFocused: false,
      }));
    const windows = withDefaultAestheticWindows(validWindows);
    const topZIndex = windows.reduce((max, w) => Math.max(max, w.zIndex), 10);
    const savedAudio = localStorage.getItem("desktop_audio");
    const savedVolume = localStorage.getItem("desktop_audio_volume");
    const savedCrt = localStorage.getItem("desktop_crt");

    clientDesktopState = {
      windows,
      topZIndex,
      wallpaperSrc: localStorage.getItem("desktop_wallpaper"),
      theme: localStorage.getItem("desktop_theme") ?? "default",
      cursor: localStorage.getItem("desktop_cursor") ?? "default",
      bgAudioUrl: savedAudio !== null ? (savedAudio === "none" ? null : savedAudio) : "music/1.mp3",
      bgAudioVolume: savedVolume ? parseFloat(savedVolume) : 0.5,
      crtEnabled: savedCrt === null ? true : savedCrt === "true",
    };
  } catch (e) {
    console.error("Failed to load window state", e);
    clientDesktopState = { ...SERVER_DESKTOP_STATE };
  }

  return clientDesktopState;
}

function persistDesktopState(state: DesktopStoreState) {
  localStorage.setItem("desktop_windows", JSON.stringify(state.windows));
  if (state.wallpaperSrc) localStorage.setItem("desktop_wallpaper", state.wallpaperSrc);
  else localStorage.removeItem("desktop_wallpaper");

  localStorage.setItem("desktop_theme", state.theme);
  localStorage.setItem("desktop_cursor", state.cursor);

  if (state.bgAudioUrl) localStorage.setItem("desktop_audio", state.bgAudioUrl);
  else localStorage.setItem("desktop_audio", "none");

  localStorage.setItem("desktop_audio_volume", state.bgAudioVolume.toString());
  localStorage.setItem("desktop_crt", state.crtEnabled ? "true" : "false");
}

function updateDesktopState(updater: (prev: DesktopStoreState) => DesktopStoreState) {
  const prev = readDesktopState();
  const next = updater(prev);
  clientDesktopState = next;
  persistDesktopState(next);
  for (const listener of desktopListeners) listener();
}

function subscribeDesktopState(listener: () => void) {
  desktopListeners.add(listener);
  return () => {
    desktopListeners.delete(listener);
  };
}

export function WindowManagerProvider({ children }: { children: React.ReactNode }) {
  const state = useSyncExternalStore(
    subscribeDesktopState,
    readDesktopState,
    () => SERVER_DESKTOP_STATE,
  );

  useEffect(() => {
    document.body.className = `theme-${state.theme} cursor-${state.cursor}${state.crtEnabled ? "" : " crt-off"}`;
  }, [state.theme, state.cursor, state.crtEnabled]);

  const openWindow = useCallback(
    (
      windowConfig: Omit<WindowState, "id" | "zIndex" | "isFocused" | "isMinimized" | "isMaximized"> & {
        id?: string;
      }
    ) => {
      updateDesktopState((prev) => {
        const newZIndex = prev.topZIndex + 1;
        const existingIndex = prev.windows.findIndex((w) => w.id === windowConfig.id);
        if (existingIndex >= 0) {
          const next = [...prev.windows];
          next[existingIndex] = { ...next[existingIndex], isMinimized: false, isFocused: true, zIndex: newZIndex };
          return {
            ...prev,
            topZIndex: newZIndex,
            windows: next.map((w, i) => (i === existingIndex ? w : { ...w, isFocused: false })),
          };
        }

        const newId = windowConfig.id || `win-${Date.now()}`;
        const shouldAutoMaximize =
          typeof window !== "undefined" &&
          window.innerWidth < 768 &&
          ["ask", "result", "generic", "result-detail", "stats"].includes(windowConfig.componentType);
        const newWin: WindowState = {
          ...windowConfig,
          id: newId,
          zIndex: newZIndex,
          isMinimized: false,
          isMaximized: shouldAutoMaximize,
          isFocused: true,
        };
        return {
          ...prev,
          topZIndex: newZIndex,
          windows: [...prev.windows.map((w) => ({ ...w, isFocused: false })), newWin],
        };
      });
    },
    []
  );

  const closeWindow = useCallback((id: string) => {
    updateDesktopState((prev) => ({
      ...prev,
      windows: prev.windows.filter((w) => w.id !== id),
    }));
  }, []);

  const focusWindow = useCallback((id: string) => {
    updateDesktopState((prev) => {
      const newZIndex = prev.topZIndex + 1;
      return {
        ...prev,
        topZIndex: newZIndex,
        windows: prev.windows.map((w) =>
          w.id === id
            ? { ...w, isFocused: true, zIndex: newZIndex, isMinimized: false }
            : { ...w, isFocused: false },
        ),
      };
    });
  }, []);

  const minimizeWindow = useCallback((id: string) => {
    updateDesktopState((prev) => ({
      ...prev,
      windows: prev.windows.map((w) => (w.id === id ? { ...w, isMinimized: true, isFocused: false } : w)),
    }));
  }, []);

  const toggleMaximize = useCallback((id: string) => {
    updateDesktopState((prev) => ({
      ...prev,
      windows: prev.windows.map((w) => (w.id === id ? { ...w, isMaximized: !w.isMaximized } : w)),
    }));
  }, []);

  const updateWindowPosition = useCallback((id: string, x: number, y: number) => {
    updateDesktopState((prev) => ({
      ...prev,
      windows: prev.windows.map((w) => (w.id === id ? { ...w, x, y } : w)),
    }));
  }, []);

  const updateWindowSize = useCallback((id: string, width: number, height: number) => {
    updateDesktopState((prev) => ({
      ...prev,
      windows: prev.windows.map((w) => (w.id === id ? { ...w, width, height } : w)),
    }));
  }, []);

  const setWallpaperSrc = useCallback((wallpaperSrc: string | null) => {
    updateDesktopState((prev) => ({ ...prev, wallpaperSrc }));
  }, []);

  const setTheme = useCallback((theme: string) => {
    updateDesktopState((prev) => ({ ...prev, theme }));
  }, []);

  const setCursor = useCallback((cursor: string) => {
    updateDesktopState((prev) => ({ ...prev, cursor }));
  }, []);

  const setBgAudioUrl = useCallback((bgAudioUrl: string | null) => {
    updateDesktopState((prev) => ({ ...prev, bgAudioUrl }));
  }, []);

  const setBgAudioVolume = useCallback((bgAudioVolume: number) => {
    updateDesktopState((prev) => ({ ...prev, bgAudioVolume }));
  }, []);

  const setCrtEnabled = useCallback((crtEnabled: boolean) => {
    updateDesktopState((prev) => ({ ...prev, crtEnabled }));
  }, []);

  const resetLayout = useCallback(() => {
    updateDesktopState((prev) => {
      const keptRouteWindows = prev.windows.filter((w) =>
        ["ask", "result", "generic"].includes(w.componentType),
      );
      const resetWindows = withDefaultAestheticWindows(keptRouteWindows);
      return {
        ...prev,
        windows: resetWindows,
        topZIndex: resetWindows.reduce((max, w) => Math.max(max, w.zIndex), 10),
      };
    });
  }, []);

  return (
    <WindowManagerContext.Provider
      value={{
        windows: state.windows,
        openWindow,
        closeWindow,
        focusWindow,
        minimizeWindow,
        toggleMaximize,
        updateWindowPosition,
        updateWindowSize,
        wallpaperSrc: state.wallpaperSrc,
        setWallpaperSrc,
        theme: state.theme,
        setTheme,
        cursor: state.cursor,
        setCursor,
        bgAudioUrl: state.bgAudioUrl,
        setBgAudioUrl,
        bgAudioVolume: state.bgAudioVolume,
        setBgAudioVolume,
        crtEnabled: state.crtEnabled,
        setCrtEnabled,
        resetLayout,
      }}
    >
      {children}
    </WindowManagerContext.Provider>
  );
}
