"use client";

import { useEffect, useRef } from "react";
import type { Question } from "~/types/db";
import { Button } from "~/components/ui/button";

const OPTION_LABELS = ["A", "B", "C", "D", "E"];

interface QuestionCardProps {
  question: Question;
  questionNumber: number;
  totalQuestions: number;
  selectedOptions?: string[];
  onSelect: (option: string) => void;
  onBack: (() => void) | null;
  onNext: () => void;
  isLastQuestion: boolean;
}

export function QuestionCard({
  question,
  questionNumber,
  totalQuestions: _totalQuestions,
  selectedOptions,
  onSelect,
  onBack,
  onNext,
  isLastQuestion,
}: QuestionCardProps) {
  const optionsRef = useRef<HTMLDivElement>(null);
  const canProceed = Boolean(selectedOptions && selectedOptions.length > 0);

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      const target = e.target as HTMLElement | null;
      if (target && ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName)) {
        return;
      }

      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        const buttons = Array.from(
          optionsRef.current?.querySelectorAll<HTMLButtonElement>("button") ?? [],
        );
        if (buttons.length === 0) return;

        e.preventDefault();
        const activeIndex = buttons.indexOf(document.activeElement as HTMLButtonElement);
        const delta = e.key === "ArrowDown" ? 1 : -1;
        const nextIndex =
          activeIndex === -1
            ? delta === 1
              ? 0
              : buttons.length - 1
            : (activeIndex + delta + buttons.length) % buttons.length;
        buttons[nextIndex]?.focus();
      } else if (e.key === "ArrowRight" && canProceed) {
        e.preventDefault();
        onNext();
      } else if (e.key === "ArrowLeft" && onBack) {
        e.preventDefault();
        onBack();
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [canProceed, onBack, onNext]);

  return (
    <div className="w-full relative min-w-0">
      <div className="bg-background p-3 sm:p-6">
        <div className="flex justify-center mb-3 sm:mb-4">
          <span
            className="px-3 py-1 text-vapor-cream uppercase font-pixel text-[8px] tracking-wider bg-vapor-rose rounded-full border-2 border-vapor-rose"
          >
            MOOD CHECK
          </span>
        </div>
        {questionNumber > 1 && (
          <p className="text-center text-vapor-rose-dark mb-4 sm:mb-6 font-pixel text-micro tracking-widest">
            (SELECT UP TO 3)
          </p>
        )}

        <div className="mb-5 sm:mb-8 text-center px-1 sm:px-2">
          <p className="text-vapor-dark font-pixel text-[11px] sm:text-[13px] leading-[1.9] sm:leading-[2.2] wrap-break-word">
            {question.text}
          </p>
        </div>

        <div ref={optionsRef} className="flex flex-col gap-2 mb-5 sm:mb-8">
          {Array.from(new Set(question.options)).map((option, i) => {
            const isSelected = selectedOptions?.includes(option) ?? false;
            return (
              <Button
                key={option}
                onClick={() => onSelect(option)}
                aria-pressed={isSelected}
                variant="ghost"
                className={`justify-start h-auto min-w-0 flex items-start sm:items-center gap-2.5 sm:gap-4 px-3 py-2.5 sm:px-4 sm:py-3 w-full text-left whitespace-normal transition-colors border-2 border-vapor-rose cursor-pointer rounded-none hover:bg-vapor-pink ${isSelected ? 'bg-vapor-pink' : 'bg-vapor-cream'}`}
              >
                <div className={`mt-0.5 sm:mt-0 w-4 h-4 shrink-0 border-2 border-vapor-rose flex items-center justify-center ${isSelected ? 'bg-vapor-rose' : 'bg-transparent'}`}>
                  {isSelected && (
                    <div className="w-1.5 h-1.5 bg-vapor-cream" />
                  )}
                </div>

                <span className="min-w-0 flex-1 text-vapor-dark font-sans text-xs sm:text-sm font-medium leading-snug wrap-break-word">
                  <span className="mr-2 font-pixel text-[8px] text-vapor-rose">
                    {OPTION_LABELS[i] ?? String.fromCharCode(65 + i)}
                  </span>
                  {option}
                </span>
              </Button>
            );
          })}
        </div>

        <div className="flex items-center justify-between gap-2">
          <Button
            variant="vapor"
            onClick={onBack ?? undefined}
            disabled={!onBack}
            className="h-auto px-4 sm:px-6 py-2 text-vapor-dark disabled:opacity-30 disabled:cursor-not-allowed font-pixel text-xxs tracking-[0.08em] bg-vapor-muted shadow-win98-out"
          >
            ◀ BACK
          </Button>

          <Button
            variant="vapor"
            onClick={onNext}
            disabled={!selectedOptions || selectedOptions.length === 0}
            className="h-auto px-4 sm:px-6 py-2 text-vapor-cream bg-vapor-rose disabled:opacity-40 disabled:cursor-not-allowed font-pixel text-xxs tracking-[0.08em] shadow-win98-out"
          >
            {isLastQuestion ? "SUBMIT ▶" : "NEXT ▶"}
          </Button>
        </div>
      </div>
    </div>
  );
}
