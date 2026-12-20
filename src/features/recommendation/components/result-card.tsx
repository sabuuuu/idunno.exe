import { FeedbackButtons } from "~/features/feedback/components/feedback-buttons";
import { useNavigate } from "@tanstack/react-router";
import type { MediaResult } from "~/features/recommendation/types/recommendation";
import { Button } from "~/components/ui/button";
import { toggleWatchlist } from "~/features/feedback/server/feedback";
import toast from "react-hot-toast";
import { useMutation, useQuery } from "@tanstack/react-query";
import { getSessionUserServerFn } from "~/server/auth";
import { rerollPick } from "~/features/recommendation/server/recommend";
import { useWindowManager } from "~/components/desktop/useWindowManager";
import React from "react";

const TYPE_LABEL: Record<MediaResult["type"], string> = {
  movie: "MOVIE",
  tv: "TV SERIES",
  anime: "ANIME",
};

function StarRating({ rating }: { rating: string }) {
  const num = parseFloat(rating);
  if (isNaN(num)) return null;
  const stars = Math.round((num / 10) * 5);
  return (
    <div className="flex gap-0.5">
      {Array.from({ length: 5 }).map((_, i) => (
        <span
          key={i}
          className={`text-base ${i < stars ? "text-vapor-rose-dark" : "text-border"}`}
        >
          ★
        </span>
      ))}
    </div>
  );
}

interface ResultCardProps {
  result: MediaResult;
  sessionId: string;
  windowId?: string;
}

export function ResultCard({ result, sessionId, windowId = "result-window" }: ResultCardProps) {
  const navigate = useNavigate();
  const { openWindow } = useWindowManager();
  const { data: user } = useQuery({
    queryKey: ["session-user"],
    queryFn: () => getSessionUserServerFn(),
  });
  const { mutate: handleReroll, isPending: isRerolling } = useMutation({
    mutationFn: () => rerollPick({ data: { sessionId } }),
    onSuccess: (nextPick) => {
      if (!user) {
        try {
          const existing = JSON.parse(localStorage.getItem("idunno_history") || "[]");
          const entry = {
            id: nextPick.sessionId,
            title: nextPick.title,
            resultImdbId: nextPick.imdbId,
            resultMalId: nextPick.malId,
            type: nextPick.type,
            rationale: nextPick.rationale,
            createdAt: new Date().toISOString(),
          };
          localStorage.setItem("idunno_history", JSON.stringify([entry, ...existing]));
        } catch {
          // Ignore storage quota errors when recording local history.
        }
      }
      navigate({ to: "/result/$sessionId", params: { sessionId: nextPick.sessionId } });
    },
    onError: (err) => {
      toast.error(err.message || "Could not generate another pick.");
    },
  });
  const [isWatchlisted, setIsWatchlisted] = React.useState(result.inWatchlist ?? false);
  const hasPoster = Boolean(result.poster && result.poster !== "N/A");

  return (
    <div className="w-full relative overflow-hidden max-w-[896px] bg-vapor-cream md:h-full md:flex md:flex-col">
      <div className="scanline-beam" aria-hidden="true" />

      <div className="flex flex-col md:flex-row relative z-10 md:flex-1 md:min-h-0">
        {hasPoster && (
          <div className="w-full md:w-1/2 p-3 flex flex-col items-center justify-center gap-2 border-b-2 md:border-b-0 md:border-r-2 border-vapor-rose/20 md:h-full md:min-h-0 md:shrink-0 md:overflow-hidden">
            <div className="w-full flex-1 min-h-0 flex items-center justify-center overflow-hidden">
              <img
                src={result.poster}
                alt={`${result.title} poster`}
                className="block w-auto h-auto max-w-full max-h-[38vh] md:max-h-full object-contain border-2 border-vapor-rose p-1 bg-white shadow-[0_0_15px_rgba(183,110,121,0.2)] grayscale-20 transition-all duration-500 hover:grayscale-0"
              />
            </div>
          </div>
        )}
        <div className="flex flex-col gap-3 p-3 sm:p-4 flex-1 min-w-0 md:min-h-0 md:h-full md:overflow-y-auto bg-[rgba(252,249,248,0.5)]">
          <div className="flex flex-col gap-2">
            <div className="flex items-start justify-between gap-2 sm:gap-3">
              <h1 className="leading-none uppercase font-retro text-[24px] sm:text-[32px] text-vapor-rose-dark wrap-break-word min-w-0">
                {result.title}
              </h1>
              {result.year && result.year !== "N/A" && (
                <span className="shrink-0 flex items-center justify-center rounded-full text-vapor-rose-dark font-mono text-[10px] font-bold border-2 border-vapor-rose-dark px-2.5 h-7 min-w-[28px]">
                  {result.year}
                </span>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-4">
              <span className="inventory-tag px-2 py-1 font-retro text-base text-vapor-rose-dark">
                {TYPE_LABEL[result.type]}
              </span>
              {result.runtime && (
                <span className="font-mono text-xs text-vapor-rose-dark opacity-80">
                  {result.runtime}
                </span>
              )}
              {result.rating && result.rating !== "N/A" && (
                <StarRating rating={result.rating} />
              )}
            </div>
          </div>
          {result.rationale && (
            <div className="relative ml-4 mt-1">
              <div
                className="absolute left-[-10px] top-[20px] w-0 h-0 border-y-10 border-y-transparent border-r-10 border-r-vapor-rose"
              />
              <div
                className="absolute left-[-6px] top-[22px] w-0 h-0 border-y-8 border-y-transparent border-r-8 border-r-vapor-cream"
              />
              <blockquote className="italic leading-tight font-retro text-xl text-vapor-rose-dark bg-vapor-cream border-2 border-vapor-rose px-3 py-2">
                "{result.rationale}"
              </blockquote>
            </div>
          )}
          {result.genre && result.genre !== "N/A" && (
            <div className="flex flex-wrap gap-2">
              {result.genre.split(",").slice(0, 3).map((g) => (
                <span
                  key={g}
                  className="text-white uppercase font-mono text-[10px] font-bold tracking-widest bg-vapor-tag rounded-full px-3 py-1"
                >
                  {g.trim()}
                </span>
              ))}
            </div>
          )}
          {result.plot && result.plot !== "N/A" && (
            <p className="leading-relaxed font-sans text-sm text-vapor-dark opacity-80">
              {result.plot}
            </p>
          )}
          <div className="mt-auto pt-3 sm:pt-4 flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center justify-between gap-2.5 sm:gap-2 border-t border-dashed border-vapor-rose/30">
            <div className="flex justify-center sm:justify-start">
              <FeedbackButtons
                key={sessionId}
                sessionId={sessionId}
                initialFeedback={result.feedback}
              />
            </div>
            <div className="grid grid-cols-2 sm:flex sm:flex-wrap gap-1.5 sm:gap-2">
              <Button
                variant="vapor"
                onClick={async () => {
                  if (!user) {
                    openWindow({ id: "login-window", title: "LOGIN.EXE", componentType: "login", x: typeof window !== "undefined" ? window.innerWidth / 2 - 175 : 200, y: typeof window !== "undefined" ? window.innerHeight / 2 - 175 : 200, width: 350, height: 350 });
                    return;
                  }
                  const nextState = !isWatchlisted;
                  try {
                    await toggleWatchlist({ data: { sessionId, inWatchlist: nextState } });
                    toast.success(nextState ? "Added to watchlist" : "Removed from watchlist");
                    setIsWatchlisted(nextState);
                  } catch (e) {
                    toast.error((e as Error).message || "Failed to update watchlist");
                  }
                }}
                className={`font-pixel text-micro tracking-wide uppercase h-9 sm:h-11 px-2 sm:px-3 ${isWatchlisted ? "bg-vapor-rose text-vapor-cream" : "bg-vapor-muted"}`}
              >
                {isWatchlisted ? "✓ WATCHLIST" : "+ WATCHLIST"}
              </Button>

              <Button
                variant="vapor"
                onClick={() => {
                  openWindow({
                    id: "convince-window",
                    title: "PITCH.TXT - Notepad",
                    componentType: "convince",
                    x: typeof window !== "undefined" ? window.innerWidth / 2 - 225 : 200,
                    y: typeof window !== "undefined" ? window.innerHeight / 2 - 125 : 200,
                    width: 450,
                    height: 250,
                    props: { sessionId }
                  });
                }}
                className="font-pixel text-micro tracking-wide uppercase h-9 sm:h-11 px-2 sm:px-3 bg-vapor-muted"
              >
                CONVINCE ME
              </Button>

              <Button
                variant="vapor"
                onClick={() => {
                  openWindow({
                    id: "share-window",
                    title: "SHARE.EXE",
                    componentType: "share",
                    x: typeof window !== "undefined" ? window.innerWidth / 2 - 210 : 200,
                    y: typeof window !== "undefined" ? window.innerHeight / 2 - 190 : 200,
                    width: 420,
                    height: 380,
                    props: {
                      sessionId,
                      targetWindowId: windowId,
                      title: result.title,
                      year: result.year,
                      type: result.type,
                      poster: result.poster,
                      rationale: result.rationale,
                      imdbId: result.imdbId,
                      malId: result.malId,
                    }
                  });
                }}
                className="font-pixel text-micro tracking-wide uppercase h-9 sm:h-11 px-2 sm:px-3 bg-vapor-muted"
              >
                SHARE CARD
              </Button>

              <Button
                asChild
                variant="vapor"
                className="font-pixel text-micro tracking-wide uppercase h-9 sm:h-11 px-2 sm:px-3 bg-vapor-muted"
              >
                <a
                  href={`https://www.justwatch.com/us/search?q=${encodeURIComponent(result.title)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  WATCH?
                </a>
              </Button>

              <Button
                asChild
                variant="vapor"
                className="font-pixel text-micro tracking-wide uppercase h-9 sm:h-11 px-2 sm:px-3 bg-vapor-muted"
              >
                <a
                  href={`https://www.youtube.com/results?search_query=${encodeURIComponent(`${result.title} ${result.year && result.year !== "N/A" ? result.year : ""} official trailer`)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  TRAILER
                </a>
              </Button>

              <Button
                variant="vapor"
                disabled={isRerolling}
                onClick={() => handleReroll()}
                className="font-pixel text-micro tracking-wide uppercase h-9 sm:h-11 px-2 sm:px-3 bg-vapor-muted"
              >
                {isRerolling ? "PICKING..." : "TRY ANOTHER"}
              </Button>

              <Button
                variant="vapor"
                onClick={() => navigate({ to: "/ask" })}
                className="col-span-2 sm:col-span-1 font-pixel text-micro tracking-wide uppercase h-9 sm:h-11 px-2 sm:px-3 bg-vapor-rose text-vapor-cream"
              >
                NEW PICK
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
