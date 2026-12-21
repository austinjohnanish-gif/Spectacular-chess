import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  GraduationCap,
  HelpCircle,
  Square,
  Volume2,
  X,
} from 'lucide-react';
import {
  COACHES,
  COACH_BOARD_LESSONS,
  LEARN_QUIZ_QUESTIONS,
  THINKING_SCENARIOS,
  type CoachProfile,
} from '../data/academy';
import { ChessBoardView } from './ChessBoardView';

interface LearnViewProps {
  pieceStyleId: string;
}

const MALE_VOICE_RE =
  /\b(david|mark|george|daniel|alex|fred|arthur|oliver|james|guy|ryan|matthew|andrew|brian|eric|thomas|paul|aaron|nathan|liam|christopher|michael|google uk english male|male)\b/i;
const FEMALE_VOICE_RE =
  /\b(zira|samantha|victoria|karen|moira|tessa|serena|kate|allison|ava|susan|aria|jenny|emma|michelle|sonia|libby|hazel|fiona|maya|elena|google uk english female|google us english|female)\b/i;

function pickCoachVoice(
  voices: SpeechSynthesisVoice[],
  coach: CoachProfile,
): SpeechSynthesisVoice | null {
  if (voices.length === 0) return null;
  const english = voices.filter((v) => /^en(-|_|$)/i.test(v.lang));
  const pool = english.length > 0 ? english : voices;

  const matcher = coach.gender === 'male' ? MALE_VOICE_RE : FEMALE_VOICE_RE;
  const matched = pool.filter((v) => matcher.test(v.name));

  // Avoid assigning a clearly opposite-gender voice if possible
  const opposite = coach.gender === 'male' ? FEMALE_VOICE_RE : MALE_VOICE_RE;
  const neutralOrMatch =
    matched.length > 0
      ? matched
      : pool.filter((v) => !opposite.test(v.name));

  const candidates = neutralOrMatch.length > 0 ? neutralOrMatch : pool;
  // Use distinct voices for the two male coaches and two female coaches when multiple exist
  const coachIdx = coach.key === 'daniel' || coach.key === 'maya' ? 0 : 1;
  return candidates[coachIdx % candidates.length] || candidates[0];
}

export function LearnView({ pieceStyleId }: LearnViewProps) {
  const [speechStatus, setSpeechStatus] = useState('Ready to listen');
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [activeCoach, setActiveCoach] = useState<CoachProfile | null>(null);
  const [lessonIndex, setLessonIndex] = useState(0);

  const [quizIndex, setQuizIndex] = useState(0);
  const [quizScore, setQuizScore] = useState(0);
  const [quizChoice, setQuizChoice] = useState<number | null>(null);
  const [quizFinished, setQuizFinished] = useState(false);

  const [scenarioReplies, setScenarioReplies] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!('speechSynthesis' in window)) return;
    const loadVoices = () => setVoices(window.speechSynthesis.getVoices());
    loadVoices();
    window.speechSynthesis.addEventListener?.('voiceschanged', loadVoices);
    return () => {
      window.speechSynthesis.removeEventListener?.('voiceschanged', loadVoices);
      window.speechSynthesis.cancel();
    };
  }, []);

  const speakWithCoach = (coach: CoachProfile, message: string) => {
    if (!('speechSynthesis' in window) || !('SpeechSynthesisUtterance' in window)) {
      setSpeechStatus('Voice playback is not supported in this browser.');
      return;
    }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(message);
    const chosenVoice = pickCoachVoice(
      voices.length > 0 ? voices : window.speechSynthesis.getVoices(),
      coach,
    );
    if (chosenVoice) utterance.voice = chosenVoice;
    utterance.rate = coach.rate;
    utterance.pitch = coach.pitch;
    utterance.onstart = () => setSpeechStatus(`${coach.name} is speaking…`);
    utterance.onend = () => setSpeechStatus('Finished speaking');
    utterance.onerror = () => setSpeechStatus('Could not play voice audio');
    window.speechSynthesis.speak(utterance);
  };

  const stopSpeech = () => {
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    setSpeechStatus('Stopped');
  };

  const openGuide = (coach: CoachProfile) => {
    setActiveCoach(coach);
    setLessonIndex(0);
    window.setTimeout(() => {
      document.getElementById('coach-board-guide')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 50);
  };

  const activeLesson = COACH_BOARD_LESSONS[lessonIndex];
  const currentQ = LEARN_QUIZ_QUESTIONS[quizIndex];

  const handleQuizAnswer = (i: number) => {
    if (quizChoice !== null) return;
    setQuizChoice(i);
    if (i === currentQ.correct) setQuizScore((s) => s + 1);
  };

  const handleNextQuiz = () => {
    if (quizChoice === null) return;
    if (quizIndex < LEARN_QUIZ_QUESTIONS.length - 1) {
      setQuizIndex((idx) => idx + 1);
      setQuizChoice(null);
    } else {
      setQuizFinished(true);
    }
  };

  const handleResetQuiz = () => {
    setQuizIndex(0);
    setQuizScore(0);
    setQuizChoice(null);
    setQuizFinished(false);
  };

  const accentClasses: Record<CoachProfile['accent'], string> = {
    emerald: 'bg-[#1c6b4a]/25 border-[#1c6b4a]/70 text-[#6ee7b7]',
    sapphire: 'bg-[#275782]/25 border-[#275782]/70 text-[#7cb8eb]',
    gold: 'bg-[#c9a45c]/20 border-[#c9a45c]/60 text-[#e6cd8d]',
    mint: 'bg-teal-900/35 border-teal-500/50 text-teal-200',
  };

  return (
    <div className="space-y-6 animate-panel">
      {/* Header */}
      <div className="bg-[#11161c] border border-[#24303d] rounded-3xl p-6 flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-medium text-[#c9a45c] mb-1.5">
            <GraduationCap className="w-4 h-4" />
            <span>Chess Academy</span>
          </div>
          <h2 className="font-royal text-2xl sm:text-3xl font-bold text-white">
            Chess Academy
          </h2>
        </div>
        <button
          type="button"
          onClick={stopSpeech}
          className="px-3.5 py-2 rounded-xl bg-[#182029] hover:bg-[#24303d] border border-[#24303d] text-slate-200 text-xs font-semibold transition flex items-center gap-1.5 cursor-pointer"
        >
          <Square className="w-3.5 h-3.5 text-[#c9a45c] fill-current" />
          <span>Stop Audio</span>
        </button>
      </div>

      {/* Four Voiced Coaches (2 Male, 2 Female) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {COACHES.map((coach) => (
          <article
            key={coach.key}
            className="bg-[#11161c] border border-[#24303d] rounded-3xl p-5 flex flex-col gap-3"
          >
            <div className="flex items-center gap-3">
              <div
                className={`w-12 h-12 rounded-2xl flex items-center justify-center border font-royal text-lg font-bold ${accentClasses[coach.accent]}`}
              >
                {coach.name.replace('Coach ', '')[0]}
              </div>
              <div className="min-w-0">
                <h3 className="text-lg font-bold text-white">{coach.name}</h3>
                <p className="text-xs font-medium text-slate-400">{coach.role}</p>
              </div>
            </div>

            <p className="text-sm text-slate-300 leading-relaxed flex-1">{coach.message}</p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
              <button
                type="button"
                onClick={() => speakWithCoach(coach, `${coach.name}. ${coach.message}`)}
                className="py-2.5 px-3 rounded-xl bg-[#1c6b4a] hover:bg-[#24835b] text-white font-semibold text-xs transition flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Volume2 className="w-3.5 h-3.5" />
                <span>Listen</span>
              </button>
              <button
                type="button"
                onClick={() => openGuide(coach)}
                className="py-2.5 px-3 rounded-xl bg-[#182029] hover:bg-[#24303d] border border-[#24303d] text-[#e6cd8d] font-semibold text-xs transition flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span>Open Board Lessons</span>
              </button>
            </div>
          </article>
        ))}
      </div>

      {/* Interactive Coach Board Guide */}
      {activeCoach && activeLesson && (
        <div
          id="coach-board-guide"
          className="bg-[#11161c] border border-[#c9a45c]/40 rounded-3xl p-6 space-y-5 scroll-mt-20"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="text-xs font-semibold text-[#c9a45c]">
                Interactive Walkthrough · {activeCoach.name}
              </div>
              <h3 className="font-royal text-2xl font-bold text-white mt-0.5">
                {activeLesson.title}
              </h3>
            </div>
            <button
              type="button"
              onClick={() => setActiveCoach(null)}
              className="px-3 py-2 rounded-xl bg-[#182029] hover:bg-[#24303d] text-xs font-semibold text-slate-200 flex items-center gap-1 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
              <span>Close</span>
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
            <div className="bg-[#090c0f] border border-[#24303d] rounded-2xl p-4">
              <div className="flex items-center justify-between text-xs mb-3">
                <span className="font-mono font-semibold text-[#e6cd8d]">
                  Lesson {lessonIndex + 1} of {COACH_BOARD_LESSONS.length}
                </span>
                <span className="text-slate-400">White at bottom</span>
              </div>
              <div className="aspect-square w-full max-w-[420px] mx-auto">
                <ChessBoardView
                  fen={activeLesson.fen}
                  pieceStyleId={pieceStyleId}
                  markedSquares={activeLesson.marks}
                  showCoords={true}
                  pieceSizeClass="text-xl sm:text-3xl md:text-4xl"
                  ariaLabel={activeLesson.title}
                />
              </div>
            </div>

            <div className="space-y-4">
              <p className="text-sm sm:text-base leading-relaxed text-slate-200">
                {activeLesson.text}
              </p>
              <div className="rounded-xl bg-[#090c0f] border border-[#24303d] p-4 text-sm text-[#e6cd8d]">
                <strong className="text-white">Easy tip:</strong> {activeLesson.tip}
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setLessonIndex(
                      (i) => (i - 1 + COACH_BOARD_LESSONS.length) % COACH_BOARD_LESSONS.length,
                    )
                  }
                  className="px-4 py-2.5 rounded-xl bg-[#182029] hover:bg-[#24303d] text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Previous</span>
                </button>
                <button
                  type="button"
                  onClick={() => setLessonIndex((i) => (i + 1) % COACH_BOARD_LESSONS.length)}
                  className="px-4 py-2.5 rounded-xl bg-[#1c6b4a] hover:bg-[#24835b] text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                >
                  <span>Next Lesson</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    speakWithCoach(
                      activeCoach,
                      `${activeLesson.title}. ${activeLesson.text}. Easy tip: ${activeLesson.tip}`,
                    )
                  }
                  className="px-4 py-2.5 rounded-xl bg-[#275782] hover:bg-[#316ca0] text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                >
                  <Volume2 className="w-3.5 h-3.5" />
                  <span>Read Lesson Aloud</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Quick Cheat Sheet */}
      <div className="bg-[#11161c] border border-[#24303d] rounded-3xl p-6 space-y-4">
        <div>
          <h3 className="font-royal text-xl font-bold text-white">Quick Rules</h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <details open className="bg-[#090c0f] border border-[#24303d] rounded-2xl p-4">
            <summary className="cursor-pointer font-semibold text-white text-sm">
              01. How every piece moves
            </summary>
            <div className="mt-3 space-y-2 text-xs text-slate-300 leading-relaxed">
              <p><strong className="text-[#e6cd8d]">Pawn:</strong> Steps forward 1 square (or 2 on its first move). Captures diagonally forward.</p>
              <p><strong className="text-[#e6cd8d]">Rook:</strong> Slides straight up, down, left, or right.</p>
              <p><strong className="text-[#e6cd8d]">Knight:</strong> Hops in an L-shape (2+1) and jumps over pieces.</p>
              <p><strong className="text-[#e6cd8d]">Bishop:</strong> Slides diagonally, staying on its own color.</p>
              <p><strong className="text-[#e6cd8d]">Queen:</strong> Slides straight or diagonal in all 8 directions.</p>
              <p><strong className="text-[#e6cd8d]">King:</strong> Moves 1 square anywhere, never into check.</p>
            </div>
          </details>

          <details className="bg-[#090c0f] border border-[#24303d] rounded-2xl p-4">
            <summary className="cursor-pointer font-semibold text-white text-sm">
              02. Setting up the board in 30 seconds
            </summary>
            <div className="mt-3 space-y-2 text-xs text-slate-300 leading-relaxed">
              <p>1. Put a <strong className="text-white">light square</strong> in the bottom-right corner.</p>
              <p>2. Fill the second row with 8 pawns.</p>
              <p>3. Back row from the corners in: rook, knight, bishop.</p>
              <p>4. <strong className="text-white">Queen on her own color</strong>; king goes on the last square.</p>
            </div>
          </details>

          <details className="bg-[#090c0f] border border-[#24303d] rounded-2xl p-4">
            <summary className="cursor-pointer font-semibold text-white text-sm">
              03. Check, checkmate &amp; stalemate
            </summary>
            <div className="mt-3 space-y-2 text-xs text-slate-300 leading-relaxed">
              <p><strong className="text-white">Check:</strong> King is attacked — escape, block, or capture.</p>
              <p><strong className="text-white">Checkmate:</strong> Check with no escape — game won!</p>
              <p><strong className="text-white">Stalemate:</strong> No legal moves, NOT in check — draw.</p>
            </div>
          </details>

          <details className="bg-[#090c0f] border border-[#24303d] rounded-2xl p-4">
            <summary className="cursor-pointer font-semibold text-white text-sm">
              04. Castling &amp; pawn promotion
            </summary>
            <div className="mt-3 space-y-2 text-xs text-slate-300 leading-relaxed">
              <p><strong className="text-white">Castling:</strong> Move king 2 squares toward a rook and hop the rook beside it to keep your king safe.</p>
              <p><strong className="text-white">Promotion:</strong> When a pawn reaches the last row, trade it for a queen, rook, bishop, or knight.</p>
            </div>
          </details>
        </div>
      </div>

      {/* Mini Knowledge Quiz */}
      <div className="bg-[#11161c] border border-[#24303d] rounded-3xl p-6 space-y-4">
        <div className="flex items-center gap-3">
          <HelpCircle className="w-5 h-5 text-[#7cb8eb] shrink-0" />
          <h3 className="font-royal text-xl font-bold text-white">Quick Quiz</h3>
        </div>

        <div className="flex items-center justify-between text-xs">
          <span className="font-semibold text-[#7cb8eb]">
            {quizFinished ? 'Completed' : `Question ${quizIndex + 1} of ${LEARN_QUIZ_QUESTIONS.length}`}
          </span>
          <span className="font-mono tabular-nums font-bold text-[#e6cd8d]">
            Score: {quizScore}
          </span>
        </div>

        <div className="h-2 rounded-full bg-[#182029] overflow-hidden">
          <div
            className="h-full bg-[#1c6b4a] rounded-full transition-all"
            style={{
              width: quizFinished
                ? '100%'
                : `${((quizIndex + 1) / LEARN_QUIZ_QUESTIONS.length) * 100}%`,
            }}
          />
        </div>

        {!quizFinished ? (
          <>
            <p className="font-semibold text-white">{currentQ.q}</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {currentQ.a.map((option, i) => {
                let cls = 'bg-[#090c0f] border-[#24303d] hover:border-[#c9a45c] text-slate-200';
                if (quizChoice !== null) {
                  if (i === currentQ.correct) {
                    cls = 'bg-[#1c6b4a]/30 border-emerald-400 text-emerald-100';
                  } else if (i === quizChoice) {
                    cls = 'bg-rose-950/60 border-rose-400 text-rose-100';
                  }
                }
                return (
                  <button
                    key={option}
                    type="button"
                    disabled={quizChoice !== null}
                    onClick={() => handleQuizAnswer(i)}
                    className={`p-3 rounded-xl border text-left text-sm font-semibold transition cursor-pointer ${cls}`}
                  >
                    {option}
                  </button>
                );
              })}
            </div>
            <p className="text-xs text-slate-300" aria-live="polite">
              {quizChoice === null
                ? 'Pick an answer to see the explanation.'
                : quizChoice === currentQ.correct
                ? `Correct! ${currentQ.why}`
                : `Not quite. ${currentQ.why}`}
            </p>
          </>
        ) : (
          <div className="py-2 space-y-1">
            <p className="text-lg font-bold text-white">
              Quiz complete! You scored {quizScore} out of {LEARN_QUIZ_QUESTIONS.length}.
            </p>
            <p className="text-sm text-slate-300">
              {quizScore === LEARN_QUIZ_QUESTIONS.length
                ? 'Brilliant work! You are ready to play with confidence.'
                : 'Great practice! Try again anytime to beat your score.'}
            </p>
          </div>
        )}

        <div className="flex flex-wrap gap-2">
          {!quizFinished && (
            <button
              type="button"
              disabled={quizChoice === null}
              onClick={handleNextQuiz}
              className="px-4 py-2 rounded-xl bg-[#1c6b4a] hover:bg-[#24835b] text-white text-xs font-semibold disabled:opacity-40 cursor-pointer"
            >
              {quizIndex === LEARN_QUIZ_QUESTIONS.length - 1 ? 'See Results' : 'Next Question'}
            </button>
          )}
          <button
            type="button"
            onClick={handleResetQuiz}
            className="px-4 py-2 rounded-xl bg-[#182029] hover:bg-[#24303d] text-slate-200 text-xs font-semibold cursor-pointer"
          >
            Restart Quiz
          </button>
        </div>
      </div>

      {/* Thinking Scenarios */}
      <div className="bg-[#11161c] border border-[#24303d] rounded-3xl p-6 space-y-4">
        <h3 className="font-royal text-xl font-bold text-white">Practice Thinking</h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {THINKING_SCENARIOS.map((sc) => (
            <article
              key={sc.id}
              className="bg-[#090c0f] border border-[#24303d] rounded-2xl p-4 space-y-3"
            >
              <h4 className="font-semibold text-white text-sm">{sc.title}</h4>
              <p className="text-xs text-slate-300">{sc.prompt}</p>
              <div className="flex flex-wrap gap-2">
                {sc.options.map((opt) => (
                  <button
                    key={opt.label}
                    type="button"
                    onClick={() =>
                      setScenarioReplies((prev) => ({
                        ...prev,
                        [sc.id]: `${opt.answer}. ${opt.tip}`,
                      }))
                    }
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold text-white transition cursor-pointer ${
                      opt.primary
                        ? 'bg-[#1c6b4a] hover:bg-[#24835b]'
                        : 'bg-[#182029] hover:bg-[#24303d]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
              <p className="text-xs text-[#7cb8eb]" aria-live="polite">
                {scenarioReplies[sc.id] || 'Pick an option to see the tip.'}
              </p>
            </article>
          ))}
        </div>
      </div>

      {/* Speech status */}
      <div className="bg-[#11161c] border border-[#24303d] rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
        <span>2 male · 2 female voices</span>
        <span className="font-semibold text-[#e6cd8d]" aria-live="polite">
          {speechStatus}
        </span>
      </div>
    </div>
  );
}
