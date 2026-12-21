import type { CSSProperties } from 'react';
import { Chess, type Move } from 'chess.js';
import { getBoardTheme } from '../data/themes';
import type { LastMove, PieceColor } from '../types/chess';
import { ChessPiece } from './ChessPiece';

interface ChessBoardViewProps {
  fen: string;
  orientation?: PieceColor;
  pieceStyleId: string;
  themeOverrideId?: string;
  selectedSq?: string | null;
  legalMoves?: Move[];
  lastMove?: LastMove | null;
  premove?: LastMove | null;
  showLegalDots?: boolean;
  markedSquares?: string[];
  onSquareClick?: (square: string) => void;
  onCancelPremove?: () => void;
  interactive?: boolean;
  pieceSizeClass?: string;
  showCoords?: boolean;
  ariaLabel?: string;
}

const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];

export function ChessBoardView({
  fen,
  orientation = 'w',
  pieceStyleId,
  themeOverrideId,
  selectedSq = null,
  legalMoves = [],
  lastMove = null,
  premove = null,
  showLegalDots = true,
  markedSquares = [],
  onSquareClick,
  onCancelPremove,
  interactive = false,
  pieceSizeClass = 'text-2xl sm:text-4xl md:text-5xl',
  showCoords = true,
  ariaLabel = 'Chessboard',
}: ChessBoardViewProps) {
  let chess: Chess;
  try {
    chess = new Chess(fen);
  } catch {
    chess = new Chess();
  }
  const grid = chess.board();
  const ranks = orientation === 'w' ? [8, 7, 6, 5, 4, 3, 2, 1] : [1, 2, 3, 4, 5, 6, 7, 8];
  const dispFiles = orientation === 'w' ? FILES : [...FILES].reverse();

  const overrideTheme = themeOverrideId ? getBoardTheme(themeOverrideId) : null;
  const boardStyle: CSSProperties | undefined = overrideTheme
    ? ({
        '--sq-light': overrideTheme.light,
        '--sq-dark': overrideTheme.dark,
        '--sq-last-light': overrideTheme.lastLight,
        '--sq-last-dark': overrideTheme.lastDark,
      } as CSSProperties)
    : undefined;

  return (
    <div
      style={boardStyle}
      className="w-full h-full grid grid-cols-8 grid-rows-8 rounded-lg overflow-hidden select-none"
      role="grid"
      aria-label={ariaLabel}
      onContextMenu={(e) => {
        if (onCancelPremove) {
          e.preventDefault();
          onCancelPremove();
        }
      }}
    >
      {ranks.map((rank, rVis) =>
        dispFiles.map((file, fVis) => {
          const sq = `${file}${rank}`;
          const fIdx = FILES.indexOf(file);
          const rIdx = 8 - rank;
          const piece = grid[rIdx][fIdx];
          const isLight = (fIdx + rIdx) % 2 === 0;
          const isLast = Boolean(lastMove && (lastMove.from === sq || lastMove.to === sq));
          const isPremoveFrom = Boolean(premove && premove.from === sq);
          const isPremoveTo = Boolean(premove && premove.to === sq);
          const isSel = selectedSq === sq;
          const isMarked = markedSquares.includes(sq);
          const legalTarget = legalMoves.find((m) => m.to === sq);

          const sqBg = isLast
            ? isLight
              ? 'sq-last-light'
              : 'sq-last-dark'
            : isLight
            ? 'sq-light'
            : 'sq-dark';

          return (
            <button
              key={sq}
              type="button"
              disabled={!interactive}
              onClick={() => onSquareClick?.(sq)}
              aria-label={`${sq}${piece ? ` ${piece.color === 'w' ? 'White' : 'Black'} ${piece.type}` : ''}${
                isPremoveFrom || isPremoveTo ? ' premove' : ''
              }`}
              className={`relative flex items-center justify-center p-0 border-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#c9a45c] ${
                interactive ? 'cursor-pointer square-hover' : 'cursor-default'
              } ${sqBg} ${isPremoveFrom ? 'sq-premove' : ''} ${
                isPremoveTo ? 'sq-premove-target' : ''
              } ${isSel ? 'ring-4 ring-inset ring-[#c9a45c]' : ''} ${
                isMarked && !isSel ? 'ring-2 ring-inset ring-[#c9a45c]' : ''
              }`}
            >
              {showCoords && fVis === 0 && (
                <span
                  className={`absolute top-0.5 left-1 text-[10px] font-mono font-bold ${
                    isLight ? 'text-slate-800' : 'text-slate-100'
                  } opacity-75 pointer-events-none leading-none`}
                >
                  {rank}
                </span>
              )}
              {showCoords && rVis === 7 && (
                <span
                  className={`absolute bottom-0.5 right-1 text-[10px] font-mono font-bold ${
                    isLight ? 'text-slate-800' : 'text-slate-100'
                  } opacity-75 pointer-events-none leading-none`}
                >
                  {file}
                </span>
              )}
              {piece ? (
                <ChessPiece
                  color={piece.color}
                  type={piece.type}
                  pieceStyleId={pieceStyleId}
                  sizeClass={pieceSizeClass}
                />
              ) : isMarked ? (
                <span className="w-2.5 h-2.5 sm:w-3.5 sm:h-3.5 rounded-full bg-[#c9a45c]/85 pointer-events-none" />
              ) : null}
              {legalTarget && showLegalDots && (
                <span
                  className={`absolute ${legalTarget.captured ? 'legal-capture' : 'legal-dot'}`}
                />
              )}
            </button>
          );
        }),
      )}
    </div>
  );
}
