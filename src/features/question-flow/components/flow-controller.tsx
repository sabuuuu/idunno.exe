"use client";

import { useState } from "react";
import { useQuestionFlow } from "~/features/question-flow/hooks/use-question-flow";
import { QuestionCard } from "./question-card";
import { ProgressDots } from "./progress-dots";
import { LoadingScreen } from "./loading-screen";
import { Input } from "~/components/ui/input";
import type { Question } from "~/types/db";

const MAX_NOTE_LENGTH = 200;

interface FlowControllerProps {
  questions: Question[];
  onComplete: (answers: Record<string, string>) => void;
  isPending?: boolean;
}

const TV_ONLY_TIME_OPTIONS = new Set(["A few episodes (2–4)", "I'm ready to binge"]);
const MOVIE_ONLY_TIME_OPTIONS = new Set(["Under 90 minutes", "A proper 2-hour film"]);

function filterQuestionForType(question: Question, selectedType?: string): Question {
  if (question.order !== 3 || !selectedType) return question;

  if (selectedType === "A movie (live-action)") {
    const filtered = question.options.filter((opt) => !TV_ONLY_TIME_OPTIONS.has(opt));
    return filtered.length > 0 ? { ...question, options: filtered } : question;
  }

  if (selectedType === "A TV series (live-action)" || selectedType === "Anime") {
    const filtered = question.options.filter((opt) => !MOVIE_ONLY_TIME_OPTIONS.has(opt));
    return filtered.length > 0 ? { ...question, options: filtered } : question;
  }

  return question;
}

export function FlowController({
  questions,
  onComplete,
  isPending = false,
}: FlowControllerProps) {
  const { currentIndex, answers, selectAnswer, goToNext, goBack } =
    useQuestionFlow(questions);
  const [moodNote, setMoodNote] = useState("");

  function handleNext() {
    if (currentIndex === questions.length - 1) {
      const formattedAnswers: Record<string, string> = {};
      for (const [qId, options] of Object.entries(answers)) {
        formattedAnswers[qId] = options.join(", ");
      }
      const trimmedNote = moodNote.trim().slice(0, MAX_NOTE_LENGTH);
      if (trimmedNote) {
        formattedAnswers.note = trimmedNote;
      }
      onComplete(formattedAnswers);
      return;
    }
    goToNext();
  }

  if (isPending) {
    return <LoadingScreen />;
  }

  const rawQuestion = questions[currentIndex];
  if (!rawQuestion) return null;

  const isLastQuestion = currentIndex === questions.length - 1;
  const firstQuestionId = questions[0]?.id;
  const selectedType = firstQuestionId ? answers[firstQuestionId]?.[0] : undefined;
  const currentQuestion = filterQuestionForType(rawQuestion, selectedType);

  return (
    <div className="flex flex-col items-center gap-3 sm:gap-6 w-full max-w-[600px] min-w-0 z-10">

      <ProgressDots total={questions.length} current={currentIndex} />

      <QuestionCard
        question={currentQuestion}
        questionNumber={currentIndex + 1}
        totalQuestions={questions.length}
        selectedOptions={answers[currentQuestion.id] || []}
        onSelect={(option) => selectAnswer(currentQuestion.id, option, currentIndex === 0)}
        onBack={currentIndex > 0 ? goBack : null}
        onNext={handleNext}
        isLastQuestion={isLastQuestion}
      />

      {isLastQuestion && (
        <div className="w-full px-3 sm:px-6 -mt-1 flex flex-col gap-1.5">
          <label
            htmlFor="mood-note"
            className="font-pixel text-micro tracking-wider uppercase text-vapor-rose-dark"
          >
            Anything else? (optional)
          </label>
          <Input
            id="mood-note"
            type="text"
            maxLength={MAX_NOTE_LENGTH}
            value={moodNote}
            onChange={(e) => setMoodNote(e.target.value)}
            placeholder="e.g. like Severance meets Arrival"
            className="text-xs px-2 py-1.5 font-sans"
          />
        </div>
      )}

      <p className="hidden sm:block font-retro text-lg text-vapor-rose-dark">
        use arrow keys or click to select
      </p>
    </div>
  );
}
