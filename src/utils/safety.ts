import { Chess, type Move } from 'chess.js';
import type { BotLevel } from '../types/chess';

const BLOCKED_TERMS = [
  'fuck', 'shit', 'bitch', 'asshole', 'bastard', 'damn', 'crap', 'dick',
  'cock', 'pussy', 'whore', 'slut', 'fag', 'nigger', 'nigga', 'retard',
  'kys', 'kill yourself', 'suicide', 'porn', 'xxx', 'sex', 'nude', 'nudes',
  'hentai', 'weed', 'drug', 'drugs', 'cocaine', 'heroin', 'meth', 'baddie',
  'thot', 'hoe', 'piss', 'twat', 'wanker', 'bollocks', 'motherfucker',
];

export function isInappropriateText(rawText: string): boolean {
  if (!rawText || !rawText.trim()) return false;
  const leetMap: Record<string, string> = {
    '0': 'o', '1': 'i', '!': 'i', '|': 'i', '3': 'e',
    '4': 'a', '@': 'a', '5': 's', '$': 's', '7': 't',
    '+': 't', '8': 'b', '9': 'g', '(': 'c', '<': 'c',
  };

  const lowered = rawText.toLowerCase().replace(/ph/g, 'f');
  let mapped = '';
  for (let i = 0; i < lowered.length; i++) {
    const ch = lowered[i];
    mapped += Object.prototype.hasOwnProperty.call(leetMap, ch) ? leetMap[ch] : ch;
  }

  const lettersOnly = mapped.replace(/[^a-z\s]/g, ' ').replace(/\s+/g, ' ').trim();
  const compact = lettersOnly.replace(/\s+/g, '');
  const words = new Set(lettersOnly.split(' '));

  for (const rawTerm of BLOCKED_TERMS) {
    const term = rawTerm.toLowerCase();
    if (term.length <= 4 && !term.includes(' ')) {
      if (words.has(term)) return true;
    } else {
      const noSpace = term.replace(/\s+/g, '');
      if (lettersOnly.includes(term) || compact.includes(noSpace)) return true;
    }
  }
  return false;
}

export function isAdminUserName(name: string): boolean {
  return name.trim().toLowerCase() === 'austin anish';
}

export function playSoundTone(enabled: boolean, isCapture = false): void {
  if (!enabled) return;
  const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return;
  try {
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = isCapture ? 'triangle' : 'sine';
    osc.frequency.value = isCapture ? 310 : 520;
    gain.gain.value = 0.04;
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.07);
    window.setTimeout(() => ctx.close(), 120);
  } catch {
    // Ignore audio context blocks
  }
}

export function formatClock(sec: number, unlimited: boolean): string {
  if (unlimited) return '∞';
  const m = Math.floor(sec / 60)
    .toString()
    .padStart(2, '0');
  const s = (sec % 60).toString().padStart(2, '0');
  return `${m}:${s}`;
}

const PIECE_SCORES: Record<string, number> = {
  p: 100,
  n: 320,
  b: 330,
  r: 500,
  q: 900,
  k: 20000,
};

function scorePosition(chess: Chess): number {
  const board = chess.board();
  let score = 0;
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const sq = board[r][c];
      if (!sq) continue;
      const val = PIECE_SCORES[sq.type] || 0;
      score += sq.color === 'w' ? val : -val;
    }
  }
  return score;
}

function alphaBeta(
  chess: Chess,
  depth: number,
  alpha: number,
  beta: number,
  maximizing: boolean,
): number {
  if (depth === 0 || chess.isGameOver()) {
    if (chess.isCheckmate()) {
      return maximizing ? -100000 - depth : 100000 + depth;
    }
    if (chess.isDraw()) return 0;
    return scorePosition(chess);
  }
  const moves = chess.moves();
  if (maximizing) {
    let best = -Infinity;
    for (let i = 0; i < moves.length; i++) {
      chess.move(moves[i]);
      const val = alphaBeta(chess, depth - 1, alpha, beta, false);
      chess.undo();
      if (val > best) best = val;
      if (val > alpha) alpha = val;
      if (beta <= alpha) break;
    }
    return best;
  } else {
    let best = Infinity;
    for (let i = 0; i < moves.length; i++) {
      chess.move(moves[i]);
      const val = alphaBeta(chess, depth - 1, alpha, beta, true);
      chess.undo();
      if (val < best) best = val;
      if (val < beta) beta = val;
      if (beta <= alpha) break;
    }
    return best;
  }
}

export function chooseBotMove(fen: string, level: BotLevel): Move | null {
  const chess = new Chess(fen);
  if (chess.isGameOver()) return null;
  const moves = chess.moves({ verbose: true });
  if (!moves.length) return null;

  let chosen = moves[Math.floor(Math.random() * moves.length)];

  if (level === 'medium') {
    const captures = moves.filter((m) => Boolean(m.captured) || m.san.includes('+'));
    if (captures.length && Math.random() < 0.75) {
      chosen = captures[Math.floor(Math.random() * captures.length)];
    }
  } else if (level === 'hard' || level === 'expert') {
    const depth = level === 'expert' ? 2 : 1;
    const botWhite = chess.turn() === 'w';
    let bestScore = botWhite ? -Infinity : Infinity;
    let bestList: Move[] = [];

    for (let i = 0; i < moves.length; i++) {
      chess.move(moves[i]);
      const s = alphaBeta(chess, depth, -Infinity, Infinity, !botWhite);
      chess.undo();
      if (botWhite) {
        if (s > bestScore) {
          bestScore = s;
          bestList = [moves[i]];
        } else if (s === bestScore) {
          bestList.push(moves[i]);
        }
      } else {
        if (s < bestScore) {
          bestScore = s;
          bestList = [moves[i]];
        } else if (s === bestScore) {
          bestList.push(moves[i]);
        }
      }
    }
    if (bestList.length) {
      chosen = bestList[Math.floor(Math.random() * bestList.length)];
    }
  }

  return chosen;
}
