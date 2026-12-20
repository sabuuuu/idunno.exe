import { useQuery } from "@tanstack/react-query";
import { getSessionUserServerFn } from "~/server/auth";
import { getAnalyticsServerFn } from "~/server/analytics";
import { useWindowManager } from "~/components/desktop/useWindowManager";
import { Button } from "~/components/ui/button";

export function StatsWindow() {
  const { openWindow } = useWindowManager();

  const { data: user, isLoading: isUserLoading } = useQuery({
    queryKey: ["session-user"],
    queryFn: () => getSessionUserServerFn(),
  });

  const {
    data: stats,
    isLoading: isStatsLoading,
    error,
  } = useQuery({
    queryKey: ["picks-analytics"],
    queryFn: () => getAnalyticsServerFn(),
    enabled: Boolean(user),
  });

  if (isUserLoading || (user && isStatsLoading)) {
    return (
      <div className="flex h-full items-center justify-center bg-vapor-cream p-6 font-mono text-xs text-vapor-rose-dark">
        Loading stats...
      </div>
    );
  }

  if (!user) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-4 bg-vapor-cream p-6 text-center">
        <p className="font-pixel text-xs leading-relaxed text-vapor-rose-dark">
          Please log in to view recommendation stats.
        </p>
        <Button
          variant="vapor"
          className="font-pixel text-micro tracking-wide"
          onClick={() =>
            openWindow({
              id: "login-window",
              title: "LOGIN.EXE",
              componentType: "login",
              x: typeof window !== "undefined" ? window.innerWidth / 2 - 175 : 200,
              y: typeof window !== "undefined" ? window.innerHeight / 2 - 150 : 200,
              width: 350,
              height: 300,
            })
          }
        >
          LOGIN.EXE
        </Button>
      </div>
    );
  }

  if (error || !stats) {
    return (
      <div className="flex h-full items-center justify-center bg-vapor-cream p-6 text-center font-mono text-xs text-red-700">
        {error instanceof Error ? error.message : "Could not load analytics."}
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col gap-4 overflow-auto bg-vapor-cream p-4 font-sans text-xs text-vapor-dark">
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
        <div className="border border-vapor-dark bg-white p-2 shadow-win98-in">
          <div className="font-pixel text-micro text-vapor-rose-dark">TOTAL</div>
          <div className="mt-1 font-retro text-3xl leading-none">{stats.total}</div>
        </div>
        <div className="border border-vapor-dark bg-white p-2 shadow-win98-in">
          <div className="font-pixel text-micro text-vapor-rose-dark">LIKED</div>
          <div className="mt-1 font-retro text-3xl leading-none">{stats.positiveCount}</div>
        </div>
        <div className="border border-vapor-dark bg-white p-2 shadow-win98-in">
          <div className="font-pixel text-micro text-vapor-rose-dark">DISLIKED</div>
          <div className="mt-1 font-retro text-3xl leading-none">{stats.negativeCount}</div>
        </div>
        <div className="border border-vapor-dark bg-white p-2 shadow-win98-in">
          <div className="font-pixel text-micro text-vapor-rose-dark">SEEN</div>
          <div className="mt-1 font-retro text-3xl leading-none">{stats.alreadySeenCount}</div>
        </div>
        <div className="col-span-2 sm:col-span-1 border border-vapor-dark bg-white p-2 shadow-win98-in">
          <div className="font-pixel text-micro text-vapor-rose-dark">HIT RATE</div>
          <div className="mt-1 font-retro text-3xl leading-none">{stats.positivePct}%</div>
        </div>
      </div>

      <section className="border border-vapor-dark bg-white p-3 shadow-win98-in">
        <h2 className="mb-2 font-pixel text-micro uppercase text-vapor-rose-dark">
          Top Titles
        </h2>
        {stats.topTitles.length === 0 ? (
          <p className="font-mono text-xs opacity-70">No recommendations recorded yet.</p>
        ) : (
          <ul className="flex flex-col gap-1.5 font-mono text-xs">
            {stats.topTitles.map((entry) => (
              <li key={entry.title} className="flex items-center justify-between gap-2 border-b border-dashed border-vapor-rose/30 pb-1 last:border-b-0">
                <span className="truncate">{entry.title}</span>
                <span className="shrink-0 text-vapor-rose-dark">
                  {entry.count}x · {entry.positivePct}%
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="border border-vapor-dark bg-white p-3 shadow-win98-in">
        <h2 className="mb-2 font-pixel text-micro uppercase text-vapor-rose-dark">
          Best Answer Patterns (3+ picks)
        </h2>
        {stats.topAnswerPatterns.length === 0 ? (
          <p className="font-mono text-xs opacity-70">Need at least 3 picks per answer.</p>
        ) : (
          <ul className="flex flex-col gap-1.5 font-mono text-xs">
            {stats.topAnswerPatterns.map((entry) => (
              <li key={entry.answer} className="flex items-center justify-between gap-2 border-b border-dashed border-vapor-rose/30 pb-1 last:border-b-0">
                <span className="truncate">{entry.answer}</span>
                <span className="shrink-0 text-vapor-rose-dark">
                  {entry.positivePct}% ({entry.count})
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
