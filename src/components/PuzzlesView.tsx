import { useEffect, useState } from 'react';
import { Chess, type Move } from 'chess.js';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Eye,
  Flame,
  Lightbulb,
  RotateCcw,
} from 'lucide-react';
import { PUZZLES_50 } from '../data/puzzles';
import type { LastMove } from '../types/chess';
import { playSoundTone } from '../utils/safety';
import { ChessBoardView } from './ChessBoardView';

interface PuzzlesViewProps {
  solvedIds: number[];
  pieceStyleId: string;
  showLegalDots: boolean;
  soundFx: boolean;
  onMarkSolved: (puzzleId: number) => void;
  onToast: (message: string, type?: 'info' | 'success' | 'error') => void;
}

export function PuzzlesView({
  solvedIds,
  pieceStyleId,
  showLegalDots,
  soundFx,
  onMarkSolved,
  onToast,
}: PuzzlesViewProps) {
  const [index, setIndex] = useState(0);
  const [streak, setStreak] = useState(0);
  const [fen, setFen] = useState(PUZZLES_50[0].fen);
  const [selectedSq, setSelectedSq] = useState<string | null>(null);
  const [legalMoves, setLegalMoves] = useState<Move[]>([]);
  const [lastMove, setLastMove] = useState<LastMove | null>(null);
  const [solvedCurrent, setSolvedCurrent] = useState(false);
  const [feedback, setFeedback] = useState<{
    text: string;
    tone: 'success' | 'error' | 'hint' | 'solution';
  } | null>(null);

  const puzzle = PUZZLES_50[index];
  const alreadyDone = solvedIds.includes(puzzle.id);

  useEffect(() => {
    const p = PUZZLES_50[index];
    setFen(p.fen);
    setSelectedSq(null);
    setLegalMoves([]);
    setLastMove(null);
    setSolvedCurrent(false);
    if (solvedIds.includes(p.id)) {
      setFeedback({ text: `Solved — ${p.explain}`, tone: 'success' });
    } else {
      setFeedback(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index]);

  const handleSquareClick = (sq: string) => {
    if (solvedCurrent) return;
    const chess = new Chess(fen);
    const chosen = legalMoves.find((m) => m.to === sq);
    if (chosen) {
      if (chosen.from === puzzle.bestFrom && chosen.to === puzzle.bestTo) {
        const move = chess.move({ from: chosen.from, to: chosen.to, promotion: 'q' });
        setFen(chess.fen());
        setLastMove({ from: move.from, to: move.to });
        setSelectedSq(null);
        setLegalMoves([]);
        setSolvedCurrent(true);
        playSoundTone(soundFx, Boolean(move.captured));
        if (!alreadyDone) {
          setStreak((s) => s + 1);
          onMarkSolved(puzzle.id);
        }
        setFeedback({ text: `Solved — ${puzzle.explain}`, tone: 'success' });
        onToast(`Puzzle #${puzzle.id} solved!`, 'success');
      } else {
        playSoundTone(soundFx, false);
        setStreak(0);
        setSelectedSq(null);
        setLegalMoves([]);
        setFeedback({
          text: `${chosen.from}${chosen.to} isn't the checkmate move. Try Hint or Retry!`,
          tone: 'error',
        });
      }
      return;
    }

    const piece = chess.get(sq as Parameters<typeof chess.get>[0]);
    if (piece && piece.color === chess.turn()) {
      setSelectedSq(sq);
      setLegalMoves(chess.moves({ square: sq as Parameters<typeof chess.moves>[0]['square'], verbose: true }));
    } else {
      setSelectedSq(null);
      setLegalMoves([]);
    }
  };

  const handleRetry = () => {
    setFen(puzzle.fen);
    setSelectedSq(null);
    setLegalMoves([]);
    setLastMove(null);
    setSolvedCurrent(false);
    setFeedback(alreadyDone ? { text: `Solved — ${puzzle.explain}`, tone: 'success' } : null);
  };

  const turnColor = (() => {
    try {
      return new Chess(fen).turn();
    } catch {
      return 'w' as const;
    }
  })();

  const feedbackStyles = {
    success: 'bg-[#1c6b4a]/25 border-[#34d399]/50 text-emerald-100',
    error: 'bg-rose-950/60 border-rose-500/40 text-rose-200',
    hint: 'bg-[#c9a45c]/15 border-[#c9a45c]/50 text-[#e6cd8d]',
    solution: 'bg-[#275782]/25 border-[#4c8ec4]/50 text-sky-100',
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start animate-panel">
      {/* Left Board Column */}
      <div className="lg:col-span-7 flex flex-col items-center">
        <div className="w-full max-w-[540px] bg-[#11161c] border border-[#24303d] rounded-t-2xl px-4 py-3 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
              <span className="font-mono font-semibold text-[#c9a45c]">
                Puzzle {puzzle.id} / {PUZZLES_50.length}
              </span>
              <span aria-hidden="true">·</span>
              <span className="text-slate-300 font-medium">{puzzle.theme}</span>
              {(alreadyDone || solvedCurrent) && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-[#6ee7b7] font-semibold inline-flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Solved
                  </span>
                </>
              )}
            </div>
            <h2 className="font-royal text-lg font-bold text-white mt-0.5 truncate">{puzzle.title}</h2>
          </div>

          <div className="text-right shrink-0">
            <div className="text-[11px] text-slate-400 font-medium">Streak</div>
            <div className="font-mono tabular-nums text-lg font-bold text-white inline-flex items-center gap-1">
              <Flame className="w-4 h-4 text-[#c9a45c]" />
              <span>{streak}</span>
            </div>
          </div>
        </div>

        <div className="w-full max-w-[540px] aspect-square bg-[#182029] p-1.5 sm:p-2 border-x border-[#24303d] shadow-2xl">
          <ChessBoardView
            fen={fen}
            orientation={turnColor}
            pieceStyleId={pieceStyleId}
            selectedSq={selectedSq}
            legalMoves={legalMoves}
            lastMove={lastMove}
            showLegalDots={showLegalDots}
            interactive={!solvedCurrent}
            onSquareClick={handleSquareClick}
            ariaLabel={`Tactical puzzle ${puzzle.id}: ${puzzle.title}`}
          />
        </div>

        <div className="w-full max-w-[540px] bg-[#11161c] border border-[#24303d] rounded-b-2xl px-4 py-3 flex items-center justify-between gap-2">
          <div className="text-sm font-semibold text-white">
            {solvedCurrent
              ? 'Best move found! Puzzle solved.'
              : alreadyDone
              ? 'Puzzle already solved'
              : turnColor === 'w'
              ? 'White to move — find mate in one'
              : 'Black to move — find mate in one'}
          </div>
          {solvedCurrent && (
            <button
              type="button"
              onClick={() => setIndex((i) => (i + 1) % PUZZLES_50.length)}
              className="px-3.5 py-1.5 rounded-xl bg-[#1c6b4a] hover:bg-[#24835b] text-white font-semibold text-xs transition flex items-center gap-1 cursor-pointer whitespace-nowrap"
            >
              <span>Next Puzzle</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Right Controls Column */}
      <div className="lg:col-span-5 space-y-4">
        <div className="bg-[#11161c] border border-[#24303d] rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-royal text-lg font-bold text-white">50 Classic Mates</h3>
            <span className="text-xs font-mono font-semibold text-[#c9a45c]">
              {solvedIds.length} / {PUZZLES_50.length} Solved
            </span>
          </div>

          {feedback && (
            <div className={`p-3 rounded-xl border text-xs leading-relaxed ${feedbackStyles[feedback.tone]}`}>
              {feedback.text}
            </div>
          )}

          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => setFeedback({ text: `Hint: ${puzzle.hint}`, tone: 'hint' })}
              className="py-2.5 px-2 rounded-xl bg-[#182029] hover:bg-[#24303d] text-xs font-semibold text-[#e6cd8d] transition flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Lightbulb className="w-3.5 h-3.5" />
              <span>Hint</span>
            </button>
            <button
              type="button"
              onClick={handleRetry}
              className="py-2.5 px-2 rounded-xl bg-[#182029] hover:bg-[#24303d] text-xs font-semibold text-slate-200 transition flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Retry</span>
            </button>
            <button
              type="button"
              onClick={() =>
                setFeedback({
                  text: `Best move: ${puzzle.bestFrom} → ${puzzle.bestTo}. ${puzzle.explain}`,
                  tone: 'solution',
                })
              }
              className="py-2.5 px-2 rounded-xl bg-[#182029] hover:bg-[#24303d] text-xs font-semibold text-[#7cb8eb] transition flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Eye className="w-3.5 h-3.5" />
              <span>Solution</span>
            </button>
          </div>

          <div className="flex items-center justify-between pt-3 border-t border-[#24303d]">
            <button
              type="button"
              onClick={() => setIndex((i) => (i - 1 + PUZZLES_50.length) % PUZZLES_50.length)}
              className="px-3.5 py-2 rounded-xl bg-[#090c0f] hover:bg-[#182029] border border-[#24303d] text-xs font-semibold text-slate-200 transition flex items-center gap-1 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Prev</span>
            </button>
            <button
              type="button"
              onClick={() => setIndex((i) => (i + 1) % PUZZLES_50.length)}
              className="px-3.5 py-2 rounded-xl bg-[#090c0f] hover:bg-[#182029] border border-[#24303d] text-xs font-semibold text-slate-200 transition flex items-center gap-1 cursor-pointer"
            >
              <span>Next</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* 1-50 Picker */}
        <div className="bg-[#11161c] border border-[#24303d] rounded-2xl p-4">
          <div className="text-xs font-semibold text-slate-400 mb-2.5">Jump to Puzzle (1–50)</div>
          <div className="grid grid-cols-10 gap-1.5 max-h-52 overflow-y-auto pr-1">
            {PUZZLES_50.map((p, idx) => {
              const current = idx === index;
              const done = solvedIds.includes(p.id);
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setIndex(idx)}
                  className={`py-1.5 rounded-lg border text-[11px] font-mono tabular-nums transition cursor-pointer ${
                    current
                      ? 'bg-[#c9a45c] border-[#e6cd8d] text-[#090c0f] font-bold'
                      : done
                      ? 'bg-[#1c6b4a]/30 border-[#34d399]/50 text-[#6ee7b7] font-bold'
                      : 'bg-[#090c0f] border-[#24303d] text-slate-300 hover:border-[#3c4d60]'
                  }`}
                >
                  {p.id}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
