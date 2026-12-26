import { useEffect, useState } from 'react';
import { ArrowLeft, CheckCircle2, RotateCcw, Timer, XCircle } from 'lucide-react';
import {
  advanceQuizQuestion,
  answerQuizQuestion,
  createQuizSession,
  type QuizCategory,
  type QuizSessionState,
} from '@multigame/game-engines';
import { Button, SurfaceCard } from '../ui/DesignSystem';

const QUIZ_CATEGORIES: readonly QuizCategory[] = [
  'All',
  'Science',
  'Technology',
  'History',
  'Geography',
  'Sports',
];

const QUESTION_SECONDS = 18;

export function QuizView({ onBack }: { onBack: () => void }) {
  const [category, setCategory] = useState<QuizCategory>('All');
  const [session, setSession] = useState<QuizSessionState>(() =>
    createQuizSession('All', 10),
  );
  const [secondsLeft, setSecondsLeft] = useState(QUESTION_SECONDS);

  useEffect(() => {
    if (session.revealed || session.finished) return;
    if (secondsLeft <= 0) {
      setSession((prev) => answerQuizQuestion(prev, null, 0));
      return;
    }
    const id = window.setInterval(() => setSecondsLeft((s) => s - 1), 1000);
    return () => window.clearInterval(id);
  }, [secondsLeft, session.revealed, session.finished]);

  const startNew = (nextCat: QuizCategory = category) => {
    setCategory(nextCat);
    setSecondsLeft(QUESTION_SECONDS);
    setSession(createQuizSession(nextCat, nextCat === 'All' ? 10 : 6));
  };

  const currentQuestion = session.questions[session.currentIndex];
  const lastAnswer = session.revealed
    ? session.answers[session.answers.length - 1]
    : null;
  const correctCount = session.answers.filter((a) => a.correct).length;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      const lower = e.key.toLowerCase();
      if (lower === 'r') {
        e.preventDefault();
        setSecondsLeft(QUESTION_SECONDS);
        setSession(createQuizSession(category, category === 'All' ? 10 : 6));
        return;
      }
      if (session.finished) return;
      if (!session.revealed) {
        const idxMap: Record<string, number> = {
          '1': 0,
          '2': 1,
          '3': 2,
          '4': 3,
          a: 0,
          b: 1,
          c: 2,
          d: 3,
        };
        const idx = idxMap[lower];
        if (idx !== undefined) {
          e.preventDefault();
          setSession((prev) => answerQuizQuestion(prev, idx, secondsLeft));
        }
      } else if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        setSecondsLeft(QUESTION_SECONDS);
        setSession((prev) => advanceQuizQuestion(prev));
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [category, secondsLeft, session.finished, session.revealed]);

  return (
    <section className="mg-page-enter mx-auto max-w-4xl space-y-4 px-6 py-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-[#101626] px-2.5 py-1.5 text-xs font-medium text-[#9AA7BC] hover:text-[#F5F7FF]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Games</span>
          </button>
          <div>
            <h1 className="font-display text-2xl font-bold leading-tight text-[#F5F7FF]">
              Quiz Battle
            </h1>
            <p className="text-xs text-[#9AA7BC]">
              <kbd className="rounded bg-white/10 px-1 font-mono text-[10px]">1–4</kbd> or <kbd className="rounded bg-white/10 px-1 font-mono text-[10px]">A–D</kbd> answer · <kbd className="rounded bg-white/10 px-1 font-mono text-[10px]">Enter</kbd> next · <kbd className="rounded bg-white/10 px-1 font-mono text-[10px]">R</kbd> restart
            </p>
          </div>
        </div>

        <Button size="sm" variant="secondary" onClick={() => startNew()}>
          <RotateCcw className="h-4 w-4" />
          <span>Restart</span>
        </Button>
      </div>

      <div className="flex flex-wrap gap-2">
        {QUIZ_CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => startNew(cat)}
            className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold ${
              category === cat
                ? 'border-[#F5B841] bg-[#F5B841]/15 text-[#F5B841]'
                : 'border-white/10 bg-[#101626] text-[#9AA7BC] hover:text-[#F5F7FF]'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {session.finished ? (
        <SurfaceCard className="space-y-6 p-8 text-center">
          <p className="font-mono text-xs tracking-widest text-[#F5B841] uppercase">
            Quiz complete
          </p>
          <h2 className="font-display text-4xl font-bold text-[#F5F7FF] tabular-nums">
            {session.score} pts
          </h2>
          <p className="text-sm text-[#9AA7BC] tabular-nums">
            {correctCount} / {session.questions.length} correct answers
          </p>
          <div className="flex justify-center">
            <Button onClick={() => startNew()}>
              <RotateCcw className="h-4 w-4" />
              <span>Play another round</span>
            </Button>
          </div>
        </SurfaceCard>
      ) : (
        <SurfaceCard className="space-y-6 p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-3 text-xs tabular-nums">
            <span className="font-mono text-[#9AA7BC]">
              Q{session.currentIndex + 1} / {session.questions.length} ·{' '}
              <span className="text-[#36D9E8]">{currentQuestion.category}</span> ·{' '}
              <span className="capitalize">{currentQuestion.difficulty}</span>
            </span>
            <div className="flex items-center gap-4">
              <span className="font-mono text-[#F5B841]">
                Score: {session.score} (Streak {session.streak})
              </span>
              <span
                className={`inline-flex items-center gap-1 font-mono font-bold ${
                  secondsLeft <= 5 ? 'text-[#FF5C72]' : 'text-[#28C98A]'
                }`}
              >
                <Timer className="h-3.5 w-3.5" />
                {secondsLeft}s
              </span>
            </div>
          </div>

          <h2 className="font-display text-xl font-semibold leading-snug text-[#F5F7FF] sm:text-2xl">
            {currentQuestion.prompt}
          </h2>

          <div className="grid gap-3 sm:grid-cols-2">
            {currentQuestion.options.map((opt, idx) => {
              const isCorrect = idx === currentQuestion.correctIndex;
              const isPicked = lastAnswer?.selectedIndex === idx;

              let style =
                'border-white/12 bg-[#101626] text-[#F5F7FF] hover:border-[#7657FF] hover:bg-[#1B263C]';
              if (session.revealed) {
                if (isCorrect) {
                  style = 'border-[#28C98A] bg-[#28C98A]/20 text-[#F5F7FF]';
                } else if (isPicked && !isCorrect) {
                  style = 'border-[#FF5C72] bg-[#FF5C72]/20 text-[#FFC2CA]';
                } else {
                  style = 'border-white/6 bg-[#0C1220] text-[#6B7A94]';
                }
              }

              return (
                <button
                  key={opt}
                  type="button"
                  disabled={session.revealed}
                  onClick={() =>
                    setSession((prev) => answerQuizQuestion(prev, idx, secondsLeft))
                  }
                  className={`flex items-center justify-between gap-3 rounded-xl border p-4 text-left text-sm font-medium transition-colors ${style}`}
                >
                  <span>
                    <span className="mr-2 font-mono text-xs text-[#9AA7BC]">
                      {String.fromCharCode(65 + idx)}.
                    </span>
                    {opt}
                  </span>
                  {session.revealed && isCorrect && (
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-[#28C98A]" />
                  )}
                  {session.revealed && isPicked && !isCorrect && (
                    <XCircle className="h-4 w-4 shrink-0 text-[#FF5C72]" />
                  )}
                </button>
              );
            })}
          </div>

          {session.revealed && lastAnswer && (
            <div className="flex flex-col gap-4 border-t border-white/8 pt-5 sm:flex-row sm:items-center sm:justify-between">
              <div className="space-y-1">
                <p
                  className={`text-sm font-semibold ${
                    lastAnswer.correct ? 'text-[#28C98A]' : 'text-[#FF5C72]'
                  }`}
                >
                  {lastAnswer.correct
                    ? `Correct! +${lastAnswer.pointsEarned} pts`
                    : lastAnswer.selectedIndex === null
                      ? 'Time up!'
                      : 'Not quite.'}
                </p>
                <p className="text-xs text-[#9AA7BC]">{currentQuestion.explanation}</p>
              </div>
              <Button
                onClick={() => {
                  setSecondsLeft(QUESTION_SECONDS);
                  setSession((prev) => advanceQuizQuestion(prev));
                }}
              >
                {session.currentIndex + 1 >= session.questions.length
                  ? 'See final score'
                  : 'Next question'}
              </Button>
            </div>
          )}
        </SurfaceCard>
      )}
    </section>
  );
}
