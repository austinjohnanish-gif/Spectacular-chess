import { createContext, useContext, useState, type FormEvent } from 'react';
import { Chess, type Move } from 'chess.js';
import {
  ArrowLeft,
  FastForward,
  Flag,
  MessageCircle,
  Palette,
  RefreshCw,
  RotateCcw,
  Send,
  Trophy,
  X,
} from 'lucide-react';
import { PIECE_GLYPHS } from '../data/themes';
import type { ArenaLaunchConfig, ChatMessage, LastMove, PieceColor } from '../types/chess';
import { formatClock, isInappropriateText } from '../utils/safety';
import { ChessBoardView } from './ChessBoardView';

export const MoveHistoryContext = createContext<string[]>([]);

interface ArenaViewProps {
  config: ArenaLaunchConfig;
  fen: string;
  orientation: PieceColor;
  selectedSq: string | null;
  legalMoves: Move[];
  lastMove: LastMove | null;
  premove: LastMove | null;
  premovesEnabled: boolean;
  whiteTime: number;
  blackTime: number;
  unlimited: boolean;
  gameOver: { title: string; desc: string } | null;
  pendingPromo: { from: string; to: string } | null;
  pieceStyleId: string;
  showLegalDots: boolean;
  bottomName: string;
  bottomAvatar: string;
  bottomSub: string;
  chatMessages: ChatMessage[];
  onSquareClick: (sq: string) => void;
  onCancelPremove: () => void;
  onTogglePremoves: () => void;
  onFinishPromotion: (pt: 'q' | 'r' | 'b' | 'n') => void;
  onFlipBoard: () => void;
  onUndo: () => void;
  onResign: () => void;
  onRestart: () => void;
  onBack: () => void;
  onOpenProfile: () => void;
  onSendChat: (text: string) => void;
  onDeclareTournamentResult?: (result: 'white' | 'black' | 'draw') => void;
}

export function ArenaView({
  config,
  fen,
  orientation,
  selectedSq,
  legalMoves,
  lastMove,
  premove,
  premovesEnabled,
  whiteTime,
  blackTime,
  unlimited,
  gameOver,
  pendingPromo,
  pieceStyleId,
  showLegalDots,
  bottomName,
  bottomAvatar,
  bottomSub,
  chatMessages,
  onSquareClick,
  onCancelPremove,
  onTogglePremoves,
  onFinishPromotion,
  onFlipBoard,
  onUndo,
  onResign,
  onRestart,
  onBack,
  onOpenProfile,
  onSendChat,
  onDeclareTournamentResult,
}: ArenaViewProps) {
  const [chatInput, setChatInput] = useState('');

  let chess: Chess;
  try {
    chess = new Chess(fen);
  } catch {
    chess = new Chess();
  }

  const turn = chess.turn();
  const inCheck = chess.inCheck();
  const topIsBlack = orientation === 'w';
  const topClock = formatClock(topIsBlack ? blackTime : whiteTime, unlimited);
  const bottomClock = formatClock(topIsBlack ? whiteTime : blackTime, unlimited);

  const isOnline = config.mode === 'online';
  const isTournament = Boolean(config.tournamentRef);
  const supportsPremoves = config.mode === 'bot' || config.mode === 'online';
  const turnLabel = turn === 'w' ? 'White to move' : 'Black to move';

  const handleChatSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = chatInput.trim();
    if (!trimmed) return;
    onSendChat(trimmed);
    setChatInput('');
  };

  return (
    <div className="space-y-5 animate-panel">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-[#11161c] border border-[#24303d] rounded-2xl px-4 py-3">
        <div className="flex items-center gap-3 min-w-0 text-sm">
          <span className="font-mono text-xs font-semibold text-[#c9a45c] shrink-0">
            {config.pillText}
          </span>
          <span aria-hidden="true" className="text-slate-600">
            ·
          </span>
          <span className="font-semibold text-white truncate">{turnLabel}</span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {supportsPremoves && (
            <button
              type="button"
              onClick={onTogglePremoves}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition flex items-center gap-1.5 cursor-pointer border whitespace-nowrap ${
                premovesEnabled
                  ? 'bg-[#275782]/35 border-[#4c8ec4] text-[#e6cd8d]'
                  : 'bg-[#182029] border-transparent text-slate-400 hover:text-white'
              }`}
            >
              <FastForward className="w-3.5 h-3.5" />
              <span>Premoves {premovesEnabled ? 'On' : 'Off'}</span>
            </button>
          )}
          <button
            type="button"
            onClick={onOpenProfile}
            className="px-3 py-1.5 rounded-lg bg-[#182029] hover:bg-[#24303d] text-xs font-semibold text-[#e6cd8d] transition flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <Palette className="w-3.5 h-3.5" />
            <span>Themes</span>
          </button>
          <button
            type="button"
            onClick={onFlipBoard}
            className="px-3 py-1.5 rounded-lg bg-[#182029] hover:bg-[#24303d] text-xs font-semibold text-slate-200 transition flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Flip</span>
          </button>
          <button
            type="button"
            onClick={onBack}
            className="px-3 py-1.5 rounded-lg bg-[#182029] hover:bg-[#24303d] text-xs font-semibold text-white transition flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Play</span>
          </button>
        </div>
      </div>

      {/* Main Arena Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Chessboard Column */}
        <div className="lg:col-span-7 flex flex-col items-center">
          {/* Top Player */}
          <div className="w-full max-w-[540px] bg-[#11161c] border border-[#24303d] rounded-t-2xl px-4 py-2.5 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="text-xl leading-none">{config.topAvatar}</span>
              <div className="truncate">
                <div className="text-sm font-bold text-white truncate">{config.topName}</div>
                <div className="text-xs text-slate-400 truncate">{config.topSub}</div>
              </div>
            </div>
            <div className="px-3 py-1 rounded-xl bg-[#090c0f] border border-[#24303d] font-mono tabular-nums text-base font-bold text-[#c9a45c] shrink-0">
              {topClock}
            </div>
          </div>

          {/* Board Container */}
          <div className="relative w-full max-w-[540px] aspect-square bg-[#182029] p-1.5 sm:p-2 border-x border-[#24303d] shadow-2xl">
            <ChessBoardView
              fen={fen}
              orientation={orientation}
              pieceStyleId={pieceStyleId}
              selectedSq={selectedSq}
              legalMoves={legalMoves}
              lastMove={lastMove}
              premove={premove}
              showLegalDots={showLegalDots}
              interactive={!gameOver}
              onSquareClick={onSquareClick}
              onCancelPremove={onCancelPremove}
              ariaLabel="Live Chess Match Board"
            />

            {/* Promotion Overlay */}
            {pendingPromo && (
              <div className="absolute inset-0 bg-[#090c0f]/88 backdrop-blur-sm flex items-center justify-center p-4 z-30">
                <div className="bg-[#11161c] border border-[#24303d] rounded-2xl p-5 max-w-xs w-full text-center shadow-2xl">
                  <h3 className="text-base font-bold text-white mb-1">Promote Pawn</h3>
                  <p className="text-xs text-slate-400 mb-4">Choose a piece</p>
                  <div className="grid grid-cols-4 gap-2">
                    {(['q', 'r', 'b', 'n'] as const).map((pt) => (
                      <button
                        key={pt}
                        type="button"
                        onClick={() => onFinishPromotion(pt)}
                        className="py-3 rounded-xl bg-[#182029] hover:bg-[#1c6b4a] text-3xl text-white transition cursor-pointer"
                      >
                        {PIECE_GLYPHS[turn][pt]}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* Game Over Overlay */}
            {gameOver && (
              <div className="absolute inset-2 rounded-lg bg-[#090c0f]/92 backdrop-blur-sm flex flex-col items-center justify-center p-6 text-center z-20">
                <Trophy className="w-10 h-10 text-[#c9a45c] mb-3" />
                <h3 className="font-royal text-2xl font-bold text-white mb-1">{gameOver.title}</h3>
                <p className="text-sm text-slate-300 mb-5">{gameOver.desc}</p>
                <div className="flex flex-wrap items-center justify-center gap-2.5">
                  {!isTournament && (
                    <button
                      type="button"
                      onClick={onRestart}
                      className="px-5 py-2.5 rounded-xl bg-[#1c6b4a] hover:bg-[#24835b] text-white font-semibold text-sm transition cursor-pointer"
                    >
                      Play Again
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={onBack}
                    className="px-5 py-2.5 rounded-xl bg-[#182029] hover:bg-[#24303d] text-white font-semibold text-sm transition cursor-pointer"
                  >
                    {isTournament ? 'Back to Tournament' : 'Back to Play'}
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Bottom Player */}
          <div className="w-full max-w-[540px] bg-[#11161c] border border-[#24303d] rounded-b-2xl px-4 py-2.5 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="text-xl leading-none">{bottomAvatar}</span>
              <div className="truncate">
                <div className="text-sm font-bold text-white truncate">{bottomName}</div>
                <div className="text-xs text-[#e6cd8d] truncate">{bottomSub}</div>
              </div>
            </div>
            <div className="px-3 py-1 rounded-xl bg-[#090c0f] border border-[#24303d] font-mono tabular-nums text-base font-bold text-[#6ee7b7] shrink-0">
              {bottomClock}
            </div>
          </div>
        </div>

        {/* Right Side Controls & Chat */}
        <div className="lg:col-span-5 space-y-4">
          <div className="bg-[#11161c] border border-[#24303d] rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-base font-bold text-white">Match Status</h3>
              <span
                className={`text-xs font-semibold ${
                  inCheck ? 'text-rose-400' : 'text-slate-400'
                }`}
              >
                {inCheck ? 'Check' : 'In Progress'}
              </span>
            </div>

            {premove && (
              <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-[#275782]/25 border border-[#4c8ec4]/60 text-xs">
                <span className="font-mono font-semibold text-[#e6cd8d]">
                  Premove queued: {premove.from} → {premove.to}
                </span>
                <button
                  type="button"
                  onClick={onCancelPremove}
                  className="text-slate-200 hover:text-white inline-flex items-center gap-1 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                  <span>Cancel</span>
                </button>
              </div>
            )}

            <ArenaMoveLogHolder />

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={onUndo}
                className="py-2.5 px-3 rounded-xl bg-[#182029] hover:bg-[#24303d] text-xs font-semibold text-slate-200 transition flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Undo Move</span>
              </button>
              <button
                type="button"
                onClick={onResign}
                className="py-2.5 px-3 rounded-xl bg-[#182029] hover:bg-rose-950 border border-[#24303d] hover:border-rose-500/60 text-xs font-semibold text-rose-200 transition flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Flag className="w-3.5 h-3.5" />
                <span>Resign</span>
              </button>
            </div>

            {isTournament && onDeclareTournamentResult && !gameOver && (
              <div className="pt-3 border-t border-[#24303d] space-y-2">
                <div className="text-xs font-semibold text-[#c9a45c]">Record Tournament Result</div>
                <div className="grid grid-cols-3 gap-2 text-xs">
                  <button
                    type="button"
                    onClick={() => onDeclareTournamentResult('white')}
                    className="py-2 px-2 rounded-xl bg-[#182029] hover:bg-[#1c6b4a] text-white font-semibold cursor-pointer truncate"
                  >
                    White Wins
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeclareTournamentResult('draw')}
                    className="py-2 px-2 rounded-xl bg-[#182029] hover:bg-[#275782] text-white font-semibold cursor-pointer"
                  >
                    Draw
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeclareTournamentResult('black')}
                    className="py-2 px-2 rounded-xl bg-[#182029] hover:bg-[#1c6b4a] text-white font-semibold cursor-pointer truncate"
                  >
                    Black Wins
                  </button>
                </div>
              </div>
            )}
          </div>

          {isOnline && (
            <div className="bg-[#11161c] border border-[#24303d] rounded-2xl p-5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  <MessageCircle className="w-4 h-4 text-[#c9a45c]" />
                  <span>Game Chat</span>
                </h3>
                <span className="text-xs text-slate-400">Live match</span>
              </div>

              <div
                role="log"
                aria-live="polite"
                className="bg-[#090c0f] border border-[#24303d] rounded-xl p-3 h-44 overflow-y-auto space-y-2 text-sm"
              >
                {chatMessages.length === 0 ? (
                  <div className="text-slate-500 text-center py-6 text-xs">
                    Say hello to your opponent.
                  </div>
                ) : (
                  chatMessages.map((msg) => {
                    const filtered = isInappropriateText(msg.text);
                    return (
                      <div key={msg.id} className="rounded-lg bg-[#11161c] px-3 py-2">
                        <div className="text-[11px] font-bold text-[#e6cd8d] mb-0.5">
                          {msg.username}
                        </div>
                        <div
                          className={`text-xs break-words ${
                            filtered ? 'italic text-slate-400' : 'text-slate-100'
                          }`}
                        >
                          {filtered ? 'Message hidden by the chat safety filter.' : msg.text}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              <form onSubmit={handleChatSubmit} className="flex gap-2">
                <input
                  type="text"
                  maxLength={120}
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  placeholder="Write a message..."
                  className="min-w-0 flex-1 bg-[#090c0f] border border-[#24303d] rounded-xl px-3 py-2 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-[#c9a45c]"
                />
                <button
                  type="submit"
                  className="shrink-0 px-3.5 py-2 rounded-xl bg-[#1c6b4a] hover:bg-[#24835b] text-white text-sm font-semibold transition flex items-center gap-1.5 cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Send</span>
                </button>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function ArenaMoveLogHolder() {
  const history = useContext(MoveHistoryContext);
  if (history.length === 0) {
    return (
      <div className="bg-[#090c0f] border border-[#24303d] rounded-xl p-3 h-52 flex items-center justify-center text-xs text-slate-500 font-mono">
        No moves played yet.
      </div>
    );
  }
  const pairs: { n: number; w: string; b: string }[] = [];
  for (let i = 0; i < history.length; i += 2) {
    pairs.push({ n: Math.floor(i / 2) + 1, w: history[i] || '', b: history[i + 1] || '' });
  }
  return (
    <div className="bg-[#090c0f] border border-[#24303d] rounded-xl p-2.5 h-52 overflow-y-auto font-mono tabular-nums text-xs space-y-1">
      {pairs.map((row) => (
        <div key={row.n} className="grid grid-cols-12 px-2 py-1 rounded bg-[#11161c]">
          <span className="col-span-2 text-slate-500">{row.n}.</span>
          <span className="col-span-5 text-white font-bold">{row.w}</span>
          <span className="col-span-5 text-[#e6cd8d] font-bold">{row.b}</span>
        </div>
      ))}
    </div>
  );
}
