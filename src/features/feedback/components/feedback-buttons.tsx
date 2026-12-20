"use client";

import * as React from "react";
import { Eye, ThumbsUp, ThumbsDown } from "lucide-react";
import toast from "react-hot-toast";
import { useFeedback } from "~/features/feedback/hooks/use-feedback";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { getSessionUserServerFn } from "~/server/auth";
import { useWindowManager } from "~/components/desktop/useWindowManager";
import { Button } from "~/components/ui/button";
import type { FeedbackInput } from "~/features/feedback/types/feedback";

interface FeedbackButtonsProps {
  sessionId: string;
  initialFeedback?: number | null;
  onFeedbackSubmitted?: () => void;
}

const FEEDBACK_OPTIONS: ReadonlyArray<{
  value: FeedbackInput["value"];
  Icon: typeof ThumbsUp;
  ariaLabel: string;
  toastMessage: string;
}> = [
  { value: 1, Icon: ThumbsUp, ariaLabel: "Thumbs up", toastMessage: "Saved to faves." },
  { value: -1, Icon: ThumbsDown, ariaLabel: "Thumbs down", toastMessage: "Noted — we will avoid this." },
  { value: 0, Icon: Eye, ariaLabel: "Already seen", toastMessage: "Marked as already seen." },
];

export function FeedbackButtons({ sessionId, initialFeedback, onFeedbackSubmitted }: FeedbackButtonsProps) {
  const { mutate, isPending } = useFeedback();
  const queryClient = useQueryClient();
  const [selectedValue, setSelectedValue] = React.useState<FeedbackInput["value"] | null>(
    initialFeedback === 1 || initialFeedback === -1 || initialFeedback === 0
      ? initialFeedback
      : null,
  );

  const { data: user } = useQuery({
    queryKey: ["session-user"],
    queryFn: () => getSessionUserServerFn(),
  });
  const { openWindow } = useWindowManager();

  function handleFeedback(value: FeedbackInput["value"], toastMessage: string) {
    if (!user) {
      openWindow({
        id: "login-window",
        title: "LOGIN.EXE",
        componentType: "login",
        x: typeof window !== "undefined" ? window.innerWidth / 2 - 175 : 200,
        y: typeof window !== "undefined" ? window.innerHeight / 2 - 175 : 200,
        width: 350,
        height: 350,
      });
      return;
    }

    mutate(
      { sessionId, value },
      {
        onSuccess: () => {
          setSelectedValue(value);
          queryClient.invalidateQueries({ queryKey: ["folder-items", "faves"] });
          queryClient.invalidateQueries({ queryKey: ["picks-analytics"] });
          toast.success(toastMessage);
          onFeedbackSubmitted?.();
        },
        onError: (err) => toast.error(err.message),
      },
    );
  }

  return (
    <div className="flex items-center gap-2">
      {FEEDBACK_OPTIONS.map(({ value, Icon, ariaLabel, toastMessage }) => {
        const isActive = selectedValue === value;
        return (
          <Button
            key={value}
            variant="outline"
            aria-label={ariaLabel}
            aria-pressed={isActive}
            title={ariaLabel}
            disabled={isPending}
            onClick={() => handleFeedback(value, toastMessage)}
            className={`w-11 h-11 p-0 flex items-center justify-center border-2 border-vapor-rose transition-all duration-75 active:translate-x-0.5 active:translate-y-0.5 active:shadow-none ${
              isActive
                ? "bg-vapor-rose text-vapor-cream shadow-none hover:bg-vapor-rose-dark"
                : "bg-white text-vapor-rose-dark shadow-[3px_3px_0_0_var(--color-vapor-rose)] hover:bg-vapor-cream"
            } ${isPending ? "opacity-50" : "opacity-100"}`}
          >
            <Icon size={18} strokeWidth={1.75} />
          </Button>
        );
      })}
    </div>
  );
}
