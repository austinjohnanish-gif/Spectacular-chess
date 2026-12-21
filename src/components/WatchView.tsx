import { Chess } from 'chess.js';
import { Eye, Gamepad2, Tv } from 'lucide-react';
import type { WatchableGame } from '../types/chess';
import { ChessBoardView } from './ChessBoardView';

interface WatchViewProps {
  games: WatchableGame[];
  selectedGameId: string | null;
  pieceStyleId: string;
  onSelectGame: (id: string) => void;
  onGoToPlay: () => void;
}

export function WatchView({
  games,
  selectedGameId,
  pieceStyleId,
  onSelectGame,
  onGoToPlay,
}: WatchViewProps) {
  const current = games.find((g) => g.id === selectedGameId) || games[0] || null;

  let turnLabel = 'White to move';
  if (current) {
    try {
      turnLabel = new Chess(current.fen).turn() === 'w' ? 'White to move' : 'Black to move';
    } catch {
      turnLabel = 'White to move';
    }
  }

  return (
    <div className="space-y-6 animate-panel">
      <div className="flex flex-wrap items-center justify-between gap-3 bg-[#11161c] border border-[#24303d] rounded-2xl px-5 py-3.5">
        <div className="flex items-center gap-2.5 text-sm">
          <Eye className="w-4 h-4 text-[#c9a45c]" />
          <span className="font-bold text-white">Watch Live Games</span>
          <span aria-hidden="true" className="text-slate-600">
            ·
          </span>
          <span className="text-xs text-slate-400">
            {games.length} active {games.length === 1 ? 'broadcast' : 'broadcasts'}
          </span>
        </div>
        <button
          type="button"
          onClick={onGoToPlay}
          className="px-3.5 py-2 rounded-xl bg-[#1c6b4a] hover:bg-[#24835b] text-white text-xs font-semibold transition flex items-center gap-1.5 cursor-pointer"
        >
          <Gamepad2 className="w-3.5 h-3.5" />
          <span>Start a Game</span>
        </button>
      </div>

      {!current ? (
        <div className="bg-[#11161c] border border-[#24303d] rounded-3xl p-10 text-center space-y-3">
          <Tv className="w-10 h-10 text-slate-500 mx-auto" />
          <h3 className="font-royal text-xl font-bold text-white">No live games</h3>
          <p className="text-sm text-slate-400">
            Active matches appear here automatically.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-4 bg-[#11161c] border border-[#24303d] rounded-3xl p-4 space-y-3">
            <h3 className="text-xs font-semibold text-slate-400 px-1">Games Happening Now</h3>
            <div className="space-y-2 max-h-[500px] overflow-y-auto pr-1">
              {games.map((g) => (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => onSelectGame(g.id)}
                  className={`w-full p-3 rounded-2xl border text-left transition cursor-pointer ${
                    g.id === current.id
                      ? 'bg-[#1c6b4a]/20 border-[#c9a45c]'
                      : 'bg-[#090c0f] border-[#24303d] hover:border-[#3c4d60]'
                  }`}
                >
                  <div className="text-xs font-bold text-white truncate">{g.title}</div>
                  <div className="text-[11px] font-mono text-[#6ee7b7] mt-0.5">{g.status}</div>
                </button>
              ))}
            </div>
          </div>

          <div className="lg:col-span-8 grid grid-cols-1 md:grid-cols-12 gap-5 items-start">
            <div className="md:col-span-7 flex flex-col items-center">
              <div className="w-full max-w-[460px] bg-[#11161c] border border-[#24303d] rounded-t-2xl px-4 py-2.5 flex items-center justify-between gap-2">
                <span className="text-sm font-bold text-white truncate">♚ {current.blackName}</span>
                <span className="font-mono text-[11px] font-bold text-[#6ee7b7] shrink-0">
                  {current.status}
                </span>
              </div>
              <div className="w-full max-w-[460px] aspect-square bg-[#182029] p-1.5 border-x border-[#24303d]">
                <ChessBoardView
                  fen={current.fen}
                  pieceStyleId={pieceStyleId}
                  pieceSizeClass="text-2xl sm:text-3xl"
                  showCoords={false}
                  ariaLabel={`Watching ${current.title}`}
                />
              </div>
              <div className="w-full max-w-[460px] bg-[#11161c] border border-[#24303d] rounded-b-2xl px-4 py-2.5 flex items-center justify-between gap-2">
                <span className="text-sm font-bold text-white truncate">♔ {current.whiteName}</span>
                <span className="text-xs font-semibold text-[#e6cd8d] shrink-0">{turnLabel}</span>
              </div>
            </div>

            <div className="md:col-span-5 bg-[#11161c] border border-[#24303d] rounded-2xl p-4 space-y-3">
              <h3 className="text-sm font-bold text-white">Live Broadcast Feed</h3>
              <p className="text-xs text-slate-400">Watching {current.title}.</p>
              <div className="bg-[#090c0f] border border-[#24303d] rounded-xl p-2.5 h-64 overflow-y-auto font-mono tabular-nums text-xs space-y-1">
                {current.moves.length > 0 ? (
                  current.moves.map((m, idx) => (
                    <div key={`${m}-${idx}`} className="px-2 py-1 rounded bg-[#11161c] text-slate-200">
                      <span className="text-slate-500 mr-2">{idx + 1}.</span>
                      <span className="font-bold text-[#e6cd8d]">{m}</span>
                    </div>
                  ))
                ) : (
                  <div className="text-slate-500 text-center py-8">Board position synced live.</div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
