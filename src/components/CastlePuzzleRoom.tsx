import { useState } from 'react';
import { CheckCircle2, Coins, Flame, KeyRound, Lock, RotateCcw, Scale, Sparkles, X } from 'lucide-react';

export type WallPuzzleId = 'dial' | 'lanterns' | 'banners' | 'scale' | 'tapestry' | 'knight_mini';

interface CastlePuzzleRoomProps {
  initialPuzzleId?: WallPuzzleId;
  solvedIds: string[];
  onSolve: (puzzleId: WallPuzzleId, reward: { gold: number; stone: number; food: number }, title: string) => void;
  onOpenChessTraining?: () => void;
  onClose: () => void;
}

const PUZZLE_META: { id: WallPuzzleId; title: string; kind: 'Non-Chess' | 'Mini Chess'; glyph: string; color: string }[] = [
  { id: 'dial', title: 'Brass Lock Dial', kind: 'Non-Chess', glyph: '🔐', color: '#c9a45c' },
  { id: 'lanterns', title: 'Hall Lanterns', kind: 'Non-Chess', glyph: '🕯', color: '#f59e0b' },
  { id: 'banners', title: 'Banner Echo', kind: 'Non-Chess', glyph: '🚩', color: '#38bdf8' },
  { id: 'scale', title: 'Royal Balance', kind: 'Non-Chess', glyph: '⚖', color: '#34d399' },
  { id: 'tapestry', title: 'Hidden Tapestry', kind: 'Non-Chess', glyph: '🖼', color: '#f472b6' },
  { id: 'knight_mini', title: 'Knight’s Leap', kind: 'Mini Chess', glyph: '♘', color: '#a78bfa' },
];

const DIAL_SYMBOLS = ['👑', '☀', '🗝', '🛡'];
const DIAL_TARGET = [0, 1, 2]; // Crown, Sun, Key

const BANNER_COLORS = [
  { id: 0, label: 'Emerald', bg: '#1c6b4a' },
  { id: 1, label: 'Sapphire', bg: '#2563eb' },
  { id: 2, label: 'Gold', bg: '#ca8a04' },
  { id: 3, label: 'Crimson', bg: '#dc2626' },
];
const BANNER_SEQ = [0, 2, 1, 3, 2];

const SCALE_WEIGHTS = [2, 3, 4, 5, 7];
const SCALE_TARGET = 12;

export function CastlePuzzleRoom({
  initialPuzzleId = 'dial',
  solvedIds,
  onSolve,
  onOpenChessTraining,
  onClose,
}: CastlePuzzleRoomProps) {
  const [activeId, setActiveId] = useState<WallPuzzleId>(initialPuzzleId);
  const [feedback, setFeedback] = useState<string | null>(null);

  // 1. Brass Lock Dial
  const [dials, setDials] = useState<number[]>([2, 3, 0]);

  // 2. 3x3 Hall Lanterns (cross-toggle lights out)
  const [lamps, setLamps] = useState<boolean[]>([
    true, false, true,
    false, true, false,
    true, false, true,
  ]);

  // 3. Banner Echo sequence
  const [bannerStep, setBannerStep] = useState<number>(0);
  const [bannerHintActive, setBannerHintActive] = useState<boolean>(false);

  // 4. Royal Scale Balance
  const [pickedWeights, setPickedWeights] = useState<number[]>([]);

  // 5. Hidden Tapestry
  const [tapWrong, setTapWrong] = useState<number | null>(null);

  // 6. Mini Chess: 5x5 Knight's Leap (start at row 4, col 1 -> target row 2, col 2 = Crown, skipping blocked tiles!)
  const [knightPos, setKnightPos] = useState<[number, number]>([4, 1]);
  const [knightHops, setKnightHops] = useState<number>(0);
  const knightGoal: [number, number] = [0, 3];
  const blockedTiles = new Set(['2,2', '1,1', '3,3']);

  const meta = PUZZLE_META.find((p) => p.id === activeId) || PUZZLE_META[0];
  const isSolved = solvedIds.includes(activeId);

  const switchPuzzle = (id: WallPuzzleId) => {
    setActiveId(id);
    setFeedback(null);
    setTapWrong(null);
  };

  const awardOnce = (id: WallPuzzleId, reward: { gold: number; stone: number; food: number }, msg: string) => {
    setFeedback(msg);
    onSolve(id, reward, PUZZLE_META.find((p) => p.id === id)?.title || id);
  };

  // --- Handlers ---
  const rotateDial = (idx: number) => {
    const next = [...dials];
    next[idx] = (next[idx] + 1) % DIAL_SYMBOLS.length;
    setDials(next);
    if (next[0] === DIAL_TARGET[0] && next[1] === DIAL_TARGET[1] && next[2] === DIAL_TARGET[2]) {
      awardOnce('dial', { gold: 70, stone: 30, food: 15 }, 'Click! The brass vault frame swings open! +70 Gold');
    } else {
      setFeedback(null);
    }
  };

  const toggleLamp = (idx: number) => {
    const row = Math.floor(idx / 3);
    const col = idx % 3;
    const next = [...lamps];
    const flip = (r: number, c: number) => {
      if (r >= 0 && r < 3 && c >= 0 && c < 3) next[r * 3 + c] = !next[r * 3 + c];
    };
    flip(row, col);
    flip(row - 1, col);
    flip(row + 1, col);
    flip(row, col - 1);
    flip(row, col + 1);
    setLamps(next);
    if (next.every(Boolean)) {
      awardOnce('lanterns', { gold: 80, stone: 35, food: 20 }, 'Every lantern burns bright! +80 Gold');
    } else {
      setFeedback(null);
    }
  };

  const handleBannerTap = (colorId: number) => {
    if (colorId === BANNER_SEQ[bannerStep]) {
      const nextStep = bannerStep + 1;
      if (nextStep >= BANNER_SEQ.length) {
        setBannerStep(0);
        awardOnce('banners', { gold: 75, stone: 25, food: 25 }, 'Banner code matched! +75 Gold');
      } else {
        setBannerStep(nextStep);
        setFeedback(`Nice! ${nextStep} / ${BANNER_SEQ.length} banners matched.`);
      }
    } else {
      setBannerStep(0);
      setFeedback('Wrong banner — check the order above and start from the first!');
    }
  };

  const toggleWeight = (w: number) => {
    const next = pickedWeights.includes(w)
      ? pickedWeights.filter((x) => x !== w)
      : [...pickedWeights, w];
    setPickedWeights(next);
    const sum = next.reduce((a, b) => a + b, 0);
    if (sum === SCALE_TARGET) {
      awardOnce('scale', { gold: 85, stone: 40, food: 20 }, 'Perfect balance at 12! +85 Gold');
    } else {
      setFeedback(sum > SCALE_TARGET ? `Too heavy (${sum} / 12)! Remove a weight.` : `Total: ${sum} / 12.`);
    }
  };

  const handleKnightCell = (r: number, c: number) => {
    if (blockedTiles.has(`${r},${c}`)) {
      setFeedback('That stone tile is blocked by rubble!');
      return;
    }
    const dr = Math.abs(r - knightPos[0]);
    const dc = Math.abs(c - knightPos[1]);
    if (!((dr === 2 && dc === 1) || (dr === 1 && dc === 2))) {
      setFeedback('Knights move in an L-shape: 2 steps + 1 side step!');
      return;
    }
    setKnightPos([r, c]);
    const hops = knightHops + 1;
    setKnightHops(hops);
    if (r === knightGoal[0] && c === knightGoal[1]) {
      awardOnce('knight_mini', { gold: 95, stone: 30, food: 25 }, `Brilliant jump in ${hops} moves! +95 Gold`);
    } else {
      setFeedback(`Hop ${hops}! Keep leaping toward the crown.`);
    }
  };

  const scaleTotal = pickedWeights.reduce((a, b) => a + b, 0);

  return (
    <div className="absolute inset-0 z-40 flex items-center justify-center bg-black/60 p-3 sm:p-5">
      <div className="w-full max-w-[680px] max-h-[92%] overflow-y-auto rounded-3xl bg-[#0d1218] border-2 border-[#c9a45c]/70 shadow-2xl p-4 sm:p-5 space-y-4">
        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="text-[11px] font-mono uppercase tracking-wider text-[#e6cd8d] flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Floor 2 · Wall Puzzle Gallery ({solvedIds.length}/6 Solved)</span>
            </div>
            <h2 className="font-royal text-xl font-bold text-white leading-tight mt-0.5">
              {meta.glyph} {meta.title}{' '}
              <span className="text-xs font-sans font-semibold text-[#6ee7b7] ml-1">
                ({meta.kind})
              </span>
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl bg-[#182029] hover:bg-[#24303d] text-slate-300 hover:text-white cursor-pointer"
            aria-label="Close puzzle room"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Painting Selector Strip */}
        <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
          {PUZZLE_META.map((p) => {
            const active = p.id === activeId;
            const done = solvedIds.includes(p.id);
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => switchPuzzle(p.id)}
                className={`rounded-xl border px-2 py-2 text-center cursor-pointer transition ${
                  active
                    ? 'bg-[#1c2836] border-[#e6cd8d] text-white'
                    : done
                    ? 'bg-[#12261e] border-[#34d399]/50 text-[#6ee7b7]'
                    : 'bg-[#141b24] border-[#24303d] text-slate-300 hover:border-[#c9a45c]/60'
                }`}
              >
                <div className="text-lg leading-none">{done ? '✓' : p.glyph}</div>
                <div className="text-[10px] font-semibold mt-1 truncate">{p.title.split(' ')[0]}</div>
              </button>
            );
          })}
        </div>

        {/* Framed Painting Stage */}
        <div
          className="rounded-2xl border-4 p-4 sm:p-5 bg-[#121922] space-y-4"
          style={{ borderColor: meta.color }}
        >
          {/* 1. Brass Lock Dial */}
          {activeId === 'dial' && (
            <div className="space-y-4 text-center">
              <p className="text-xs text-slate-300">
                Riddle on the frame: <span className="text-[#fde68a] font-semibold">“First rules the hall, second warms the sky, third opens the door.”</span>
              </p>
              <div className="flex items-center justify-center gap-4">
                {dials.map((val, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => rotateDial(idx)}
                    className="w-20 h-24 rounded-2xl bg-[#1a222d] hover:bg-[#24303f] border-2 border-[#c9a45c] flex flex-col items-center justify-center gap-1 cursor-pointer transition active:scale-95"
                  >
                    <span className="text-3xl">{DIAL_SYMBOLS[val]}</span>
                    <span className="text-[10px] font-mono text-slate-400">Tap #{idx + 1}</span>
                  </button>
                ))}
              </div>
              <div className="text-[11px] text-slate-400 flex items-center justify-center gap-1">
                <Lock className="w-3.5 h-3.5" />
                <span>Tap each brass wheel to rotate its symbol.</span>
              </div>
            </div>
          )}

          {/* 2. Hall Lanterns */}
          {activeId === 'lanterns' && (
            <div className="space-y-3 text-center">
              <p className="text-xs text-slate-300">
                Light <span className="text-amber-300 font-semibold">all 9 lanterns</span>. Clicking one flips it and its touching neighbors.
              </p>
              <div className="grid grid-cols-3 gap-2.5 max-w-[230px] mx-auto">
                {lamps.map((lit, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => toggleLamp(idx)}
                    className={`h-16 rounded-2xl border-2 flex items-center justify-center cursor-pointer transition active:scale-95 ${
                      lit
                        ? 'bg-amber-500/30 border-amber-300 text-amber-200'
                        : 'bg-[#0b1016] border-[#2a3645] text-slate-600'
                    }`}
                  >
                    <Flame className="w-6 h-6" />
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() =>
                  setLamps([true, false, true, false, true, false, true, false, true])
                }
                className="text-[11px] text-slate-400 hover:text-white inline-flex items-center gap-1 cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" /> Reset Lanterns
              </button>
            </div>
          )}

          {/* 3. Banner Echo */}
          {activeId === 'banners' && (
            <div className="space-y-3.5 text-center">
              <p className="text-xs text-slate-300">
                Tap the kingdom banners in the painted order:
              </p>
              <div className="flex flex-wrap items-center justify-center gap-1.5">
                {BANNER_SEQ.map((cid, i) => (
                  <span
                    key={i}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border ${
                      i < bannerStep
                        ? 'border-[#6ee7b7] text-white opacity-100'
                        : bannerHintActive || i === bannerStep
                        ? 'border-white/50 text-white'
                        : 'border-white/15 text-slate-300'
                    }`}
                    style={{ backgroundColor: BANNER_COLORS[cid].bg }}
                  >
                    {i + 1}. {BANNER_COLORS[cid].label}
                  </span>
                ))}
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 max-w-[440px] mx-auto pt-1">
                {BANNER_COLORS.map((bc) => (
                  <button
                    key={bc.id}
                    type="button"
                    onClick={() => {
                      setBannerHintActive(true);
                      handleBannerTap(bc.id);
                    }}
                    className="h-14 rounded-xl border-2 border-white/25 hover:border-white text-white font-bold text-xs cursor-pointer transition active:scale-95"
                    style={{ backgroundColor: bc.bg }}
                  >
                    {bc.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* 4. Royal Scale Balance */}
          {activeId === 'scale' && (
            <div className="space-y-4 text-center">
              <p className="text-xs text-slate-300">
                Pick brass weights to make the scale equal <span className="text-[#6ee7b7] font-bold">12</span>!
              </p>
              <div className="flex items-center justify-center gap-4 font-mono text-sm">
                <div className="px-4 py-2 rounded-xl bg-[#0b1016] border border-[#24303d] text-[#e6cd8d]">
                  Target: <strong>12</strong>
                </div>
                <Scale className="w-6 h-6 text-[#6ee7b7]" />
                <div
                  className={`px-4 py-2 rounded-xl border font-bold ${
                    scaleTotal === SCALE_TARGET
                      ? 'bg-[#12261e] border-[#34d399] text-[#6ee7b7]'
                      : scaleTotal > SCALE_TARGET
                      ? 'bg-rose-950/70 border-rose-500 text-rose-200'
                      : 'bg-[#0b1016] border-[#24303d] text-white'
                  }`}
                >
                  Your Side: {scaleTotal}
                </div>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-2">
                {SCALE_WEIGHTS.map((w) => {
                  const chosen = pickedWeights.includes(w);
                  return (
                    <button
                      key={w}
                      type="button"
                      onClick={() => toggleWeight(w)}
                      className={`w-14 h-14 rounded-2xl border-2 font-mono font-bold text-lg cursor-pointer transition active:scale-95 ${
                        chosen
                          ? 'bg-[#c9a45c] border-[#fde68a] text-[#090c0f]'
                          : 'bg-[#182029] border-[#334155] text-white hover:border-[#c9a45c]'
                      }`}
                    >
                      {w}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* 5. Hidden Tapestry */}
          {activeId === 'tapestry' && (
            <div className="space-y-3.5 text-center">
              <p className="text-xs text-slate-300">
                Tapestry clue: <span className="text-pink-200 font-semibold">“I have teeth, yet I never eat. I guard every locked castle door. Find me!”</span>
              </p>
              <div className="grid grid-cols-4 gap-2 max-w-[360px] mx-auto">
                {['🍎', '🎩', '🌙', '🔔', '⛵', '🗝', '🎲', '🎺'].map((sym, i) => (
                  <button
                    key={sym}
                    type="button"
                    onClick={() => {
                      if (sym === '🗝') {
                        setTapWrong(null);
                        awardOnce('tapestry', { gold: 70, stone: 20, food: 25 }, 'You spotted the hidden key! +70 Gold');
                      } else {
                        setTapWrong(i);
                        setFeedback('Not that painting stitch — read the clue again!');
                      }
                    }}
                    className={`h-16 rounded-2xl border-2 text-2xl flex items-center justify-center cursor-pointer transition ${
                      tapWrong === i
                        ? 'bg-rose-950/60 border-rose-400'
                        : 'bg-[#182029] border-[#2e3c4c] hover:border-pink-300'
                    }`}
                  >
                    {sym}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* 6. Mini Chess: Knight's Leap */}
          {activeId === 'knight_mini' && (
            <div className="space-y-3 text-center">
              <p className="text-xs text-slate-300">
                A tiny dash of chess! Leap <span className="text-purple-200 font-semibold">Gallant (♘)</span> in L-shapes to reach the Crown <span className="text-amber-300">👑</span>.
              </p>
              <div className="grid grid-cols-5 gap-1 max-w-[260px] mx-auto">
                {Array.from({ length: 25 }, (_, i) => {
                  const r = Math.floor(i / 5);
                  const c = i % 5;
                  const isLight = (r + c) % 2 === 0;
                  const isHere = knightPos[0] === r && knightPos[1] === c;
                  const isGoal = knightGoal[0] === r && knightGoal[1] === c;
                  const isBlocked = blockedTiles.has(`${r},${c}`);
                  const dr = Math.abs(r - knightPos[0]);
                  const dc = Math.abs(c - knightPos[1]);
                  const isLegal = !isBlocked && ((dr === 2 && dc === 1) || (dr === 1 && dc === 2));
                  return (
                    <button
                      key={i}
                      type="button"
                      onClick={() => handleKnightCell(r, c)}
                      className={`h-11 rounded-lg border text-xl flex items-center justify-center cursor-pointer transition ${
                        isBlocked
                          ? 'bg-[#1c1a1e] border-[#38323e] text-slate-600'
                          : isLegal
                          ? 'bg-[#1c6b4a]/60 border-[#6ee7b7] hover:bg-[#1c6b4a]'
                          : isLight
                          ? 'bg-[#2a3441] border-[#334155]'
                          : 'bg-[#182029] border-[#24303d]'
                      }`}
                    >
                      {isHere ? '♘' : isGoal ? '👑' : isBlocked ? '🪨' : ''}
                    </button>
                  );
                })}
              </div>
              <div className="flex items-center justify-center gap-3 text-[11px] text-slate-400">
                <span>Hops: {knightHops}</span>
                <button
                  type="button"
                  onClick={() => {
                    setKnightPos([4, 1]);
                    setKnightHops(0);
                    setFeedback(null);
                  }}
                  className="hover:text-white inline-flex items-center gap-1 cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" /> Reset
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Feedback & Footer */}
        {feedback && (
          <div
            className={`rounded-xl border px-3.5 py-2 text-xs font-medium flex items-center gap-2 ${
              isSolved
                ? 'bg-[#12261e] border-[#34d399]/50 text-emerald-100'
                : 'bg-[#182029] border-[#c9a45c]/40 text-[#fde68a]'
            }`}
          >
            {isSolved ? <CheckCircle2 className="w-4 h-4 shrink-0 text-[#6ee7b7]" /> : <KeyRound className="w-4 h-4 shrink-0 text-amber-300" />}
            <span>{feedback}</span>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-[#24303d] text-xs">
          <div className="flex items-center gap-2 text-slate-400">
            <Coins className="w-3.5 h-3.5 text-amber-300" />
            <span>{isSolved ? 'Painting already solved — replay anytime!' : 'Solve for Gold, Stone & Food!'}</span>
          </div>
          <div className="flex items-center gap-2">
            {onOpenChessTraining && (
              <button
                type="button"
                onClick={onOpenChessTraining}
                className="px-3 py-1.5 rounded-xl bg-[#182029] hover:bg-[#24303d] border border-[#c9a45c]/50 text-[#e6cd8d] font-semibold cursor-pointer"
              >
                Full Hero Chess Drills
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-1.5 rounded-xl bg-[#1c6b4a] hover:bg-[#24835b] text-white font-bold cursor-pointer"
            >
              Back to Castle
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
