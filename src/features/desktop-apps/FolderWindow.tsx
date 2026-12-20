import React from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { claimGuestPicksServerFn, getFolderItemsServerFn } from "~/server/lists";
import { toggleWatchlist } from "~/features/feedback/server/feedback";
import { getSessionUserServerFn } from "~/server/auth";
import { useWindowManager } from "~/components/desktop/useWindowManager";
import { Button } from "~/components/ui/button";
import { Input } from "~/components/ui/input";

interface LocalHistoryItem {
  id: string;
  title: string;
  resultImdbId?: string | null;
  resultMalId?: number | null;
  resultType?: string | null;
  createdAt?: string;
}

interface FolderWindowProps {
  id: string;
  folderType?: "faves" | "watchlist" | "history";
}

function readLocalHistory(): LocalHistoryItem[] {
  if (typeof window === "undefined") return [];
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem("idunno_history") || "[]");
    return Array.isArray(parsed) ? (parsed as LocalHistoryItem[]) : [];
  } catch {
    return [];
  }
}

export function FolderWindow({ id: _id, folderType = "history" }: FolderWindowProps) {
  const [selectedId, setSelectedId] = React.useState<string | null>(null);
  const [searchQuery, setSearchQuery] = React.useState("");
  const [localHistory, setLocalHistory] = React.useState<LocalHistoryItem[]>(() => readLocalHistory());
  const { openWindow } = useWindowManager();
  const queryClient = useQueryClient();

  const { data: user, isLoading: isUserLoading } = useQuery({
    queryKey: ["session-user"],
    queryFn: () => getSessionUserServerFn(),
  });

  const { data: dbItems = [], isLoading: isItemsLoading } = useQuery({
    queryKey: ["folder-items", folderType],
    queryFn: () => getFolderItemsServerFn({ data: folderType }),
    enabled: !!user,
  });

  const { mutate: importGuestPicks, isPending: isImporting } = useMutation({
    mutationFn: (sessionIds: string[]) => claimGuestPicksServerFn({ data: { sessionIds } }),
    onSuccess: ({ claimedCount }) => {
      localStorage.removeItem("idunno_history");
      setLocalHistory([]);
      queryClient.invalidateQueries({ queryKey: ["folder-items"] });
      toast.success(
        claimedCount > 0 ? `Imported ${claimedCount} guest pick(s).` : "Guest history cleared.",
      );
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : "Failed to import guest picks.");
    },
  });

  const { mutate: removeFromWatchlist, isPending: isRemoving } = useMutation({
    mutationFn: (sessionId: string) => toggleWatchlist({ data: { sessionId, inWatchlist: false } }),
    onSuccess: () => {
      setSelectedId(null);
      queryClient.invalidateQueries({ queryKey: ["folder-items", "watchlist"] });
      toast.success("Removed from watchlist.");
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : "Failed to remove item.");
    },
  });

  const baseItems = user ? dbItems : folderType === "history" ? localHistory : [];
  const normalizedQuery = searchQuery.trim().toLowerCase();
  const items = normalizedQuery
    ? baseItems.filter((item) => item.title.toLowerCase().includes(normalizedQuery))
    : baseItems;

  const isLoading = isUserLoading || (user ? isItemsLoading : false);
  const needsLogin = !user && !isUserLoading && (folderType === "faves" || folderType === "watchlist");
  const canImportGuestHistory = Boolean(user) && folderType === "history" && localHistory.length > 0;
  const canClearGuestHistory = !user && folderType === "history" && localHistory.length > 0;
  const canRemoveSelected =
    Boolean(selectedId) &&
    ((folderType === "watchlist" && Boolean(user)) || (folderType === "history" && !user));

  function handleRemoveSelected() {
    if (!selectedId) return;
    if (folderType === "watchlist" && user) {
      removeFromWatchlist(selectedId);
    } else if (folderType === "history" && !user) {
      const next = localHistory.filter((item) => item.id !== selectedId);
      setLocalHistory(next);
      localStorage.setItem("idunno_history", JSON.stringify(next));
      setSelectedId(null);
      toast.success("Removed from local history.");
    }
  }

  function handleClearGuestHistory() {
    localStorage.removeItem("idunno_history");
    setLocalHistory([]);
    setSelectedId(null);
    toast.success("Local history cleared.");
  }

  return (
    <div className="flex flex-col h-full bg-white text-vapor-dark" onClick={() => setSelectedId(null)}>
      <div className="flex flex-wrap items-center gap-2 px-2 py-1.5 bg-vapor-cream border-b border-vapor-dark text-xs font-sans">
        <Input
          type="search"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          onClick={(e) => e.stopPropagation()}
          placeholder={`Search ${folderType}...`}
          aria-label={`Search ${folderType}`}
          className="h-6 flex-1 min-w-[120px] px-1.5 text-xs"
        />
        {canRemoveSelected && (
          <Button
            type="button"
            variant="vapor"
            disabled={isRemoving}
            onClick={(e) => {
              e.stopPropagation();
              handleRemoveSelected();
            }}
            className="h-6 px-2 text-micro font-pixel"
          >
            REMOVE
          </Button>
        )}
        {canClearGuestHistory && (
          <Button
            type="button"
            variant="vapor"
            onClick={(e) => {
              e.stopPropagation();
              handleClearGuestHistory();
            }}
            className="h-6 px-2 text-micro font-pixel"
          >
            CLEAR
          </Button>
        )}
      </div>

      {canImportGuestHistory && (
        <div className="flex items-center justify-between gap-2 px-3 py-1.5 bg-vapor-pink/40 border-b border-vapor-rose/40 text-xs font-sans">
          <span>{localHistory.length} guest pick(s) stored on this device.</span>
          <Button
            type="button"
            variant="vapor"
            disabled={isImporting}
            onClick={(e) => {
              e.stopPropagation();
              const ids = localHistory.map((item) => item.id).slice(0, 50);
              importGuestPicks(ids);
            }}
            className="h-6 px-2 text-micro font-pixel shrink-0"
          >
            {isImporting ? "..." : "IMPORT"}
          </Button>
        </div>
      )}

      <div className="flex-1 p-4 overflow-auto flex flex-wrap content-start gap-6">
        {isLoading ? (
          <div className="w-full text-center mt-10 text-vapor-rose-dark font-mono text-xs">
            Loading...
          </div>
        ) : needsLogin ? (
          <div className="w-full flex flex-col items-center justify-center gap-4 text-center mt-10 p-4">
            <div className="text-4xl grayscale opacity-70">🔒</div>
            <div className="font-pixel text-xs text-vapor-rose-dark leading-relaxed">
              Please log in to view your {folderType}.
            </div>
            <Button
              variant="vapor"
              className="font-pixel text-micro tracking-wide"
              onClick={() =>
                openWindow({
                  id: "login-window",
                  title: "LOGIN.EXE",
                  componentType: "login",
                  x: typeof window !== "undefined" ? window.innerWidth / 2 - 175 : 200,
                  y: typeof window !== "undefined" ? window.innerHeight / 2 - 175 : 200,
                  width: 350,
                  height: 350,
                })
              }
            >
              LOGIN.EXE
            </Button>
          </div>
        ) : items.length === 0 ? (
          <div className="w-full text-center mt-10 text-vapor-rose-dark font-mono text-xs">
            {normalizedQuery ? "No matching items." : "This folder is empty."}
          </div>
        ) : (
          items.map((item) => (
            <div
              key={item.id}
              className="flex flex-col items-center gap-1 cursor-pointer w-20"
              onClick={(e) => {
                e.stopPropagation();
                setSelectedId(item.id);
              }}
              onDoubleClick={(e) => {
                e.stopPropagation();
                openWindow({
                  id: `result-${item.id}`,
                  title: `INFO: ${item.title}`,
                  componentType: "result-detail",
                  x: typeof window !== "undefined" ? Math.max(0, (window.innerWidth - 1000) / 2) : 100,
                  y: typeof window !== "undefined" ? Math.max(20, (window.innerHeight - 700) / 2 - 40) : 50,
                  width: 1000,
                  height: 700,
                  props: { sessionId: item.id },
                });
              }}
            >
              <div className={`w-10 h-10 p-1 flex items-center justify-center [image-rendering:pixelated] ${selectedId === item.id ? "bg-win98-blue/30" : ""}`}>
                <span className="text-3xl">📄</span>
              </div>
              <span className={`text-center px-1 leading-tight wrap-break-word w-full font-mono text-[11px] ${selectedId === item.id ? "bg-win98-blue text-white dotted-focus" : ""}`}>
                {item.title}
              </span>
            </div>
          ))
        )}
      </div>

      <div className="px-2 py-0.5 bg-vapor-cream border-t border-vapor-dark flex items-center gap-4 text-xs font-sans text-vapor-dark opacity-80">
        <span>{items.length} object(s)</span>
      </div>
    </div>
  );
}
