import { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Coins,
  Crown,
  Dumbbell,
  Map as MapIcon,
  RotateCcw,
  Shield,
  Sparkles,
  Swords,
  X,
} from 'lucide-react';
import {
  CASTLE_ZONES,
  TOWN_PROBLEMS,
  type CastleZoneId,
  type MiniGameId,
  type TownTierInfo,
} from '../data/kingdomWorld';
import {
  ALL_REALM_WARS,
  STORY_ASSETS,
  TOTAL_REALM_WARS,
  type HeroPieceRole,
  type RealmSaveState,
} from '../data/storyCampaign';

export interface CastleMiniGamesProps {
  activeGame: MiniGameId;
  realmState: RealmSaveState;
  townTier: TownTierInfo;
  onClose: () => void;
  onAwardResources: (delta: { gold: number; stone: number; food: number; miniGameWon?: boolean }) => void;
  onJumpZone: (zoneId: CastleZoneId) => void;
  onOpenTrain: (role: HeroPieceRole) => void;
}

// =============================================================================
// 1. COURTYARD REFLEX GAME (Click popping shields in 12s!)
// =============================================================================
function DummyReflexGame({
  onFinish,
}: {
  onFinish: (score: number, gold: number, stone: number) => void;
}) {
  const [running, setRunning] = useState(false);
  const [timeLeft, setTimeLeft] = useState(12);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [targetIdx, setTargetIdx] = useState(4);
  const [finished, setFinished] = useState(false);

  useEffect(() => {
    if (!running) return;
    const t = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(t);
          setRunning(false);
          setFinished(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(t);
  }, [running]);

  useEffect(() => {
    if (finished) {
      const gold = Math.min(80, 15 + score * 5);
      const stone = Math.min(40, 8 + score * 3);
      onFinish(score, gold, stone);
    }
  }, [finished, onFinish, score]);

  const start = () => {
    setScore(0);
    setCombo(0);
    setTimeLeft(12);
    setFinished(false);
    setTargetIdx(Math.floor(Math.random() * 9));
    setRunning(true);
  };

  const hit = (idx: number) => {
    if (!running) return;
    if (idx === targetIdx) {
      setScore((s) => s + 1);
      setCombo((c) => c + 1);
      let next = Math.floor(Math.random() * 9);
      if (next === idx) next = (next + 1) % 9;
      setTargetIdx(next);
    } else {
      setCombo(0);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between text-xs font-mono">
        <span className="text-[#e6cd8d] font-bold">Time: {timeLeft}s</span>
        <span className="text-[#6ee7b7] font-bold">Hits: {score}</span>
        <span className="text-sky-300 font-bold">Combo: ×{Math.max(1, combo)}</span>
      </div>

      <div className="grid grid-cols-3 gap-2.5">
        {Array.from({ length: 9 }).map((_, idx) => {
          const active = running && idx === targetIdx;
          return (
            <button
              key={idx}
              type="button"
              onClick={() => hit(idx)}
              className={`h-20 rounded-2xl border-2 flex items-center justify-center transition cursor-pointer ${
                active
                  ? 'bg-[#1c6b4a] border-[#e6cd8d] scale-105 shadow-lg'
                  : 'bg-[#141b24] border-[#24303d] hover:border-[#475569]'
              }`}
            >
              {active ? (
                <Shield className="w-8 h-8 text-[#e6cd8d]" />
              ) : (
                <span className="w-2.5 h-2.5 rounded-full bg-[#24303d]" />
              )}
            </button>
          );
        })}
      </div>

      {!running && (
        <div className="flex items-center justify-between gap-3 pt-1">
          <div className="text-xs text-slate-300">
            {finished
              ? `Great strike! ${score} hits earned Gold & Stone!`
              : 'Tap each glowing shield as fast as you can!'}
          </div>
          <button
            type="button"
            onClick={start}
            className="px-4 py-2 rounded-xl bg-[#1c6b4a] hover:bg-[#24835b] text-white text-xs font-bold cursor-pointer shrink-0"
          >
            {finished ? 'Play Again' : 'Start 12s Drill'}
          </button>
        </div>
      )}
    </div>
  );
}

// =============================================================================
// 2. LIBRARY MEMORY MATCH (6 Hero Emblem Pairs!)
// =============================================================================
const EMBLEMS = ['♔', '♕', '♖', '♗', '♘', '♙'];

function LibraryMemoryGame({
  onFinish,
}: {
  onFinish: (moves: number, gold: number, food: number) => void;
}) {
  const makeDeck = () => {
    const arr = [...EMBLEMS, ...EMBLEMS].map((glyph, i) => ({
      id: i,
      glyph,
      matched: false,
    }));
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  };

  const [deck, setDeck] = useState(makeDeck);
  const [flipped, setFlipped] = useState<number[]>([]);
  const [moves, setMoves] = useState(0);
  const [locked, setLocked] = useState(false);
  const [won, setWon] = useState(false);

  const flip = (idx: number) => {
    if (locked || won || deck[idx].matched || flipped.includes(idx)) return;
    const nextFlip = [...flipped, idx];
    setFlipped(nextFlip);
    if (nextFlip.length === 2) {
      setMoves((m) => m + 1);
      const [a, b] = nextFlip;
      if (deck[a].glyph === deck[b].glyph) {
        const nextDeck = deck.map((card, i) =>
          i === a || i === b ? { ...card, matched: true } : card,
        );
        setDeck(nextDeck);
        setFlipped([]);
        if (nextDeck.every((c) => c.matched)) {
          setWon(true);
          const gold = Math.max(25, 75 - moves * 2);
          onFinish(moves + 1, gold, 18);
        }
      } else {
        setLocked(true);
        setTimeout(() => {
          setFlipped([]);
          setLocked(false);
        }, 550);
      }
    }
  };

  const reset = () => {
    setDeck(makeDeck());
    setFlipped([]);
    setMoves(0);
    setLocked(false);
    setWon(false);
  };

  return (
    <div className="space-y-3.5">
      <div className="flex items-center justify-between text-xs font-mono">
        <span className="text-[#c4b5fd] font-bold">Match all 6 Royal Pairs</span>
        <span className="text-[#e6cd8d] font-bold">Moves: {moves}</span>
      </div>

      <div className="grid grid-cols-4 gap-2">
        {deck.map((card, idx) => {
          const open = card.matched || flipped.includes(idx);
          return (
            <button
              key={card.id}
              type="button"
              onClick={() => flip(idx)}
              className={`h-16 rounded-xl border-2 text-2xl flex items-center justify-center transition cursor-pointer ${
                card.matched
                  ? 'bg-[#1c6b4a]/35 border-[#6ee7b7] text-[#e6cd8d]'
                  : open
                  ? 'bg-[#2a1f3d] border-[#a78bfa] text-white'
                  : 'bg-[#141b24] border-[#24303d] hover:border-[#c9a45c] text-slate-600'
              }`}
            >
              {open ? card.glyph : '✦'}
            </button>
          );
        })}
      </div>

      {won && (
        <div className="flex items-center justify-between gap-2 pt-1">
          <span className="text-xs font-semibold text-[#6ee7b7]">
            Library cleared in {moves} moves!
          </span>
          <button
            type="button"
            onClick={reset}
            className="px-3.5 py-1.5 rounded-xl bg-[#1c6b4a] text-white text-xs font-bold flex items-center gap-1 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Replay</span>
          </button>
        </div>
      )}
    </div>
  );
}

// =============================================================================
// 3. TREASURY VAULT LOCK (Chess Piece Value Math!)
// =============================================================================
const VAULT_QUESTIONS = [
  { prompt: '♖ Rook + ♗ Bishop = ?', answer: 8, choices: [6, 8, 9, 10] },
  { prompt: '♕ Queen + ♙ Pawn = ?', answer: 10, choices: [9, 10, 11, 12] },
  { prompt: '♘ Knight + ♘ Knight + ♖ Rook = ?', answer: 11, choices: [9, 10, 11, 13] },
  { prompt: '♕ Queen − ♗ Bishop = ?', answer: 6, choices: [4, 5, 6, 7] },
  { prompt: '♖ Rook + ♖ Rook − ♘ Knight = ?', answer: 7, choices: [6, 7, 8, 9] },
];

function VaultSafeGame({
  onFinish,
}: {
  onFinish: (gold: number) => void;
}) {
  const [step, setStep] = useState(0);
  const [wrong, setWrong] = useState(false);
  const [done, setDone] = useState(false);
  const qSet = useMemo(() => VAULT_QUESTIONS.slice(0, 3), []);
  const q = qSet[step];

  const pick = (val: number) => {
    if (done || !q) return;
    if (val === q.answer) {
      setWrong(false);
      if (step >= qSet.length - 1) {
        setDone(true);
        onFinish(90);
      } else {
        setStep((s) => s + 1);
      }
    } else {
      setWrong(true);
    }
  };

  return (
    <div className="space-y-4">
      <div className="text-[11px] font-mono text-slate-400 bg-[#141b24] border border-[#24303d] rounded-xl px-3 py-2">
        Values: ♙=1 · ♘/♗=3 · ♖=5 · ♕=9
      </div>

      {!done ? (
        <>
          <div className="text-center space-y-1 py-2">
            <div className="text-xs text-[#e6cd8d] font-bold">
              Lock {step + 1} / {qSet.length}
            </div>
            <div className="font-royal text-2xl font-bold text-white">{q.prompt}</div>
            {wrong && <div className="text-xs text-rose-300">Try another number!</div>}
          </div>

          <div className="grid grid-cols-4 gap-2.5">
            {q.choices.map((val) => (
              <button
                key={val}
                type="button"
                onClick={() => pick(val)}
                className="py-3 rounded-xl bg-[#182029] hover:bg-[#c9a45c] hover:text-[#090c0f] border border-[#c9a45c]/50 text-lg font-bold text-white cursor-pointer transition"
              >
                {val}
              </button>
            ))}
          </div>
        </>
      ) : (
        <div className="text-center space-y-3 py-3">
          <Coins className="w-10 h-10 text-[#e6cd8d] mx-auto" />
          <div className="font-royal text-xl font-bold text-[#6ee7b7]">
            Vault Opened! +90 Gold!
          </div>
          <button
            type="button"
            onClick={() => {
              setStep(0);
              setDone(false);
            }}
            className="px-4 py-2 rounded-xl bg-[#1c6b4a] text-white text-xs font-bold cursor-pointer"
          >
            Crack Again
          </button>
        </div>
      )}
    </div>
  );
}

// =============================================================================
// 4. IN-CASTLE KINGDOM PROGRESS MAP
// =============================================================================
function CastleKingdomMap({
  realmState,
  townTier,
  onJumpZone,
  onOpenTrain,
}: {
  realmState: RealmSaveState;
  townTier: TownTierInfo;
  onJumpZone: (zoneId: CastleZoneId) => void;
  onOpenTrain: (role: HeroPieceRole) => void;
}) {
  const conquered = realmState.conqueredWars.length;
  const fixed = realmState.fixedTownProblems.length;
  const pct = Math.round((conquered / TOTAL_REALM_WARS) * 100);

  return (
    <div className="space-y-4">
      {/* Live Painted Realm Mini-Map */}
      <div className="relative h-44 rounded-2xl overflow-hidden border border-[#c9a45c]/50 bg-[#090c0f]">
        <img
          src={STORY_ASSETS.realmMap}
          alt="Kingdom progress mini-map"
          className="absolute inset-0 w-full h-full object-cover opacity-85"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#090c0f]/80 via-transparent to-[#090c0f]/35" />
        {ALL_REALM_WARS.map((node) => {
          const done = realmState.conqueredWars.includes(node.warNumber);
          return (
            <span
              key={node.warNumber}
              style={{ left: `${node.xPct}%`, top: `${node.yPct}%` }}
              className={`absolute -translate-x-1/2 -translate-y-1/2 rounded-full border ${
                done
                  ? 'w-2.5 h-2.5 bg-[#e6cd8d] border-white shadow'
                  : 'w-1.5 h-1.5 bg-[#0d1218]/80 border-slate-500'
              }`}
            />
          );
        })}
        <div className="absolute bottom-2.5 left-3 right-3 flex items-center justify-between text-xs">
          <span className="font-bold text-white flex items-center gap-1">
            <Crown className="w-3.5 h-3.5 text-[#e6cd8d]" />
            Tier {townTier.tier}: {townTier.name}
          </span>
          <span className="font-mono text-[#6ee7b7] font-bold">
            {conquered}/{TOTAL_REALM_WARS} Lands ({pct}%)
          </span>
        </div>
      </div>

      {/* Town Problems Progress */}
      <div className="flex items-center justify-between text-xs text-slate-300">
        <span>Town Problems Fixed</span>
        <span className="font-mono font-bold text-[#e6cd8d]">
          {fixed} / {TOWN_PROBLEMS.length}
        </span>
      </div>

      {/* Quick Jump into Castle Rooms & Big Town */}
      <div className="space-y-1.5">
        <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
          Jump to Room or Town
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
          {CASTLE_ZONES.map((z) => (
            <button
              key={z.id}
              type="button"
              onClick={() => onJumpZone(z.id)}
              className="px-2.5 py-2 rounded-xl bg-[#141b24] hover:bg-[#1c6b4a] border border-[#24303d] text-xs font-semibold text-white cursor-pointer truncate"
            >
              {z.shortLabel}
            </button>
          ))}
        </div>
      </div>

      <div className="flex items-center justify-between pt-1 border-t border-[#24303d]">
        <span className="text-xs text-slate-400">Practice a hero puzzle right inside:</span>
        <button
          type="button"
          onClick={() => onOpenTrain('n')}
          className="px-3 py-1.5 rounded-xl bg-[#275782] hover:bg-[#2f6899] text-white text-xs font-semibold flex items-center gap-1 cursor-pointer"
        >
          <Dumbbell className="w-3.5 h-3.5" />
          <span>Puzzle Desk</span>
        </button>
      </div>
    </div>
  );
}

// =============================================================================
// WRAPPER MODAL
// =============================================================================
const GAME_META: Record<MiniGameId, { title: string; icon: typeof Swords; subtitle: string }> = {
  dummy: {
    title: 'Courtyard Reflex Game',
    icon: Swords,
    subtitle: 'Win Gold & Stone for your town!',
  },
  memory: {
    title: 'Library Memory Match',
    icon: Sparkles,
    subtitle: 'Match hero pairs for Gold & Food!',
  },
  vault: {
    title: 'Treasury Vault Lock',
    icon: Coins,
    subtitle: 'Crack royal chess math for +90 Gold!',
  },
  kingdom_map: {
    title: 'Kingdom Progress Map',
    icon: MapIcon,
    subtitle: 'Rooms, lands & town prosperity',
  },
};

export function CastleMiniGames({
  activeGame,
  realmState,
  townTier,
  onClose,
  onAwardResources,
  onJumpZone,
  onOpenTrain,
}: CastleMiniGamesProps) {
  const [rewardBanner, setRewardBanner] = useState<string | null>(null);
  const meta = GAME_META[activeGame];
  const Icon = meta.icon;

  return (
    <div className="absolute inset-0 z-40 flex items-center justify-center bg-[#05080c]/75 p-4">
      <div className="w-full max-w-[500px] rounded-3xl bg-[#0d1218] border border-[#c9a45c]/60 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-[#24303d] bg-[#121922]">
          <div className="flex items-center gap-2.5">
            <Icon className="w-5 h-5 text-[#e6cd8d]" />
            <div>
              <h3 className="font-royal text-base font-bold text-white leading-tight">
                {meta.title}
              </h3>
              <p className="text-[11px] text-slate-400 leading-tight">{meta.subtitle}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-xl bg-[#182029] hover:bg-[#24303d] flex items-center justify-center text-slate-300 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-3">
          {rewardBanner && (
            <div className="rounded-xl bg-[#1c6b4a]/30 border border-[#6ee7b7]/50 px-3 py-2 text-xs font-bold text-[#6ee7b7] flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{rewardBanner}</span>
            </div>
          )}

          {activeGame === 'dummy' && (
            <DummyReflexGame
              onFinish={(_score, gold, stone) => {
                onAwardResources({ gold, stone, food: 6, miniGameWon: true });
                setRewardBanner(`Earned +${gold} Gold, +${stone} Stone, +6 Food!`);
              }}
            />
          )}

          {activeGame === 'memory' && (
            <LibraryMemoryGame
              onFinish={(_moves, gold, food) => {
                onAwardResources({ gold, stone: 8, food, miniGameWon: true });
                setRewardBanner(`Earned +${gold} Gold, +${food} Food, +8 Stone!`);
              }}
            />
          )}

          {activeGame === 'vault' && (
            <VaultSafeGame
              onFinish={(gold) => {
                onAwardResources({ gold, stone: 12, food: 0, miniGameWon: true });
                setRewardBanner(`Vault cracked! Earned +${gold} Gold & +12 Stone!`);
              }}
            />
          )}

          {activeGame === 'kingdom_map' && (
            <CastleKingdomMap
              realmState={realmState}
              townTier={townTier}
              onJumpZone={(z) => {
                onClose();
                onJumpZone(z);
              }}
              onOpenTrain={(r) => {
                onClose();
                onOpenTrain(r);
              }}
            />
          )}
        </div>
      </div>
    </div>
  );
}
