"use client";

import { useQuestionFlow } from "~/features/question-flow/hooks/use-question-flow";
import { QuestionCard } from "./question-card";
import { ProgressDots } from "./progress-dots";
import { LoadingScreen } from "./loading-screen";
import type { Question } from "~/types/db";

interface FlowControllerProps {
  questions: Question[];
  onComplete: (answers: Record<string, string>) => void;
  isPending?: boolean;
}

export function FlowController({
  questions,
  onComplete,
  isPending = false,
}: FlowControllerProps) {
  const { currentIndex, answers, selectAnswer, goToNext, goBack } =
    useQuestionFlow(questions);

  function handleNext() {
    if (currentIndex === questions.length - 1) {
      const formattedAnswers: Record<string, string> = {};
      for (const [qId, options] of Object.entries(answers)) {
        formattedAnswers[qId] = options.join(", ");
      }
      onComplete(formattedAnswers);
      return;
    }
    goToNext();
  }

  if (isPending) {
    return <LoadingScreen />;
  }

  const currentQuestion = questions[currentIndex];
  if (!currentQuestion) return null;

  return (
    <div className="flex flex-col items-center gap-8 w-full max-w-[600px] z-10">

      <ProgressDots total={questions.length} current={currentIndex} />

      <QuestionCard
        question={currentQuestion}
        questionNumber={currentIndex + 1}
        totalQuestions={questions.length}
        selectedOptions={answers[currentQuestion.id] || []}
        onSelect={(option) => selectAnswer(currentQuestion.id, option, currentIndex === 0)}
        onBack={currentIndex > 0 ? goBack : null}
        onNext={handleNext}
        isLastQuestion={currentIndex === questions.length - 1}
      />

      <p className="font-retro text-lg text-vapor-rose-dark">
        use arrow keys or click to select
      </p>
    </div>
  );
}
