import { useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { FlowController } from "~/features/question-flow/components/flow-controller";
import { getQuestions } from "~/features/question-flow/server/questions";
import { useRecommend } from "~/features/recommendation/hooks/use-recommend";
import { getSessionUserServerFn } from "~/server/auth";
import { WindowPortal } from "~/components/desktop/WindowPortal";

export const Route = createFileRoute("/ask")({
  loader: () => getQuestions(),
  component: AskPage,
});

function AskPage() {
  const questions = Route.useLoaderData();
  const navigate = useNavigate();
  const { mutate: submitAnswers, isPending } = useRecommend();
  const { data: user } = useQuery({
    queryKey: ["session-user"],
    queryFn: () => getSessionUserServerFn(),
  });
  // Keeps the loading screen visible while the result route's loader is running
  const [isNavigating, setIsNavigating] = useState(false);

  function handleComplete(answers: Record<string, string>) {
    submitAnswers(answers, {
      onSuccess: (result) => {
        if (!user) {
          try {
            const existing = JSON.parse(localStorage.getItem("idunno_history") || "[]");
            const newItem = {
              id: result.sessionId,
              title: result.title,
              resultImdbId: result.imdbId,
              resultMalId: result.malId,
              type: result.type,
              rationale: result.rationale,
              createdAt: new Date().toISOString()
            };
            localStorage.setItem("idunno_history", JSON.stringify([newItem, ...existing]));
          } catch (e) {
            console.error("Failed to save history to localStorage", e);
          }
        }

        setIsNavigating(true);
        navigate({ to: "/result/$sessionId", params: { sessionId: result.sessionId } });
      },
      onError: (err) => {
        setIsNavigating(false);
        toast.error(err.message);
      },
    });
  }

  return (
    <WindowPortal
      id="ask-window"
      title="QUEST.EXE"
      componentType="ask"
      x={typeof window !== "undefined" ? Math.max(0, (window.innerWidth - 700) / 2) : 100}
      y={typeof window !== "undefined" ? Math.max(0, (window.innerHeight - 750) / 2) : 50}
      width={700}
      height={700}
    >
      <main className="relative flex flex-col items-center justify-start sm:justify-center p-2 sm:p-4 min-h-full w-full overflow-x-hidden">
        <FlowController
          questions={questions}
          onComplete={handleComplete}
          isPending={isPending || isNavigating}
        />
      </main>
    </WindowPortal>
  );
}
