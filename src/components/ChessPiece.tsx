import type { CSSProperties } from 'react';
import { PIECE_GLYPHS, getPieceStyle } from '../data/themes';
import type { PieceColor } from '../types/chess';

interface ChessPieceProps {
  color: PieceColor;
  type: string;
  pieceStyleId: string;
  sizeClass?: string;
}

export function ChessPiece({
  color,
  type,
  pieceStyleId,
  sizeClass = 'text-2xl sm:text-4xl md:text-5xl',
}: ChessPieceProps) {
  const st = getPieceStyle(pieceStyleId);
  const isW = color === 'w';
  const glyph = PIECE_GLYPHS[color]?.[type] ?? '';
  const style: CSSProperties = {
    background: isW ? st.wBg : st.bBg,
    color: isW ? st.wFg : st.bFg,
    border: isW ? st.wBorder : st.bBorder,
    borderRadius: st.radius,
    fontFamily: st.font,
    textShadow: isW ? st.wShadow : st.bShadow,
  };
  return (
    <span className={`chess-piece ${sizeClass} font-bold`} style={style}>
      {glyph}
    </span>
  );
}
