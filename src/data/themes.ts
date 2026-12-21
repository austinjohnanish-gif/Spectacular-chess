import type { BoardTheme, BotLevel, BotMeta, PieceStyle } from '../types/chess';

export const BOARD_THEMES_20: BoardTheme[] = [
  { id: 'emerald-gold', name: 'Emerald & Gold', light: '#efe9da', dark: '#2c5d47', lastLight: '#e6cd8d', lastDark: '#9c7a38' },
  { id: 'obsidian-gold', name: 'Obsidian & Gold', light: '#4f5a67', dark: '#14191f', lastLight: '#d8b76e', lastDark: '#8c6d2f' },
  { id: 'sapphire', name: 'Sapphire Classic', light: '#e8eef5', dark: '#275782', lastLight: '#e6cd8d', lastDark: '#9c7a38' },
  { id: 'wood', name: 'Traditional Wood', light: '#f0d9b5', dark: '#b58863', lastLight: '#cdd26a', lastDark: '#aaa23a' },
  { id: 'tournament', name: 'Tournament Green', light: '#eeeed2', dark: '#6d9454', lastLight: '#e6cd8d', lastDark: '#a6a43e' },
  { id: 'walnut', name: 'Warm Walnut', light: '#e8cfa6', dark: '#6f4e37', lastLight: '#f0d77d', lastDark: '#b5942d' },
  { id: 'slate', name: 'Slate & Silver', light: '#e2e8f0', dark: '#334155', lastLight: '#cbd5e1', lastDark: '#526277' },
  { id: 'marble', name: 'Carrara Marble', light: '#f8fafc', dark: '#64748b', lastLight: '#bae6fd', lastDark: '#275782' },
  { id: 'forest', name: 'Deep Forest', light: '#dcebe2', dark: '#1b4736', lastLight: '#a7f3d0', lastDark: '#0d7252' },
  { id: 'midnight-blue', name: 'Midnight Blue', light: '#dde6f0', dark: '#193552', lastLight: '#93c5fd', lastDark: '#2563eb' },
  { id: 'gold-ivory', name: 'Antique Gold', light: '#f7efd8', dark: '#8d6f32', lastLight: '#fde68a', lastDark: '#6b4e16' },
  { id: 'jade', name: 'Imperial Jade', light: '#e6f2ed', dark: '#26695e', lastLight: '#99f6e4', lastDark: '#0f766e' },
  { id: 'arctic', name: 'Arctic Mist', light: '#e5f2fa', dark: '#2b6a8a', lastLight: '#bae6fd', lastDark: '#0284c7' },
  { id: 'ebony', name: 'Ebony & Ivory', light: '#f5f4f0', dark: '#22262c', lastLight: '#e6cd8d', lastDark: '#947434' },
  { id: 'olive', name: 'Olive Grove', light: '#ebe9d8', dark: '#5e6b44', lastLight: '#d9e08c', lastDark: '#7f8c3a' },
  { id: 'bronze', name: 'Brushed Bronze', light: '#f2e3ce', dark: '#7c5233', lastLight: '#f3d085', lastDark: '#a67428' },
  { id: 'steel', name: 'Steel Blue', light: '#e6ecf2', dark: '#3e546b', lastLight: '#93c5fd', lastDark: '#2a5d8a' },
  { id: 'mint', name: 'Sage Mint', light: '#ebf5ef', dark: '#3f755d', lastLight: '#a7f3d0', lastDark: '#1c6b4a' },
  { id: 'charcoal', name: 'Charcoal Stone', light: '#d6dbe0', dark: '#293038', lastLight: '#c9a45c', lastDark: '#7d6229' },
  { id: 'bw', name: 'High Contrast B&W', light: '#ffffff', dark: '#11161c', lastLight: '#e6cd8d', lastDark: '#a8843f' },
];

export const PIECE_STYLES_15: PieceStyle[] = [
  {
    id: 'pstyle-1',
    name: 'Classic Staunton',
    radius: '0px',
    font: '"Plus Jakarta Sans", sans-serif',
    wBg: 'transparent', wFg: '#ffffff', wBorder: 'none',
    bBg: 'transparent', bFg: '#11161c', bBorder: 'none',
    wShadow: '0 0 2px #000, 0 1px 3px rgba(0,0,0,0.85)',
    bShadow: '0 0 2px rgba(255,255,255,0.65), 0 1px 2px rgba(255,255,255,0.35)',
  },
  {
    id: 'pstyle-2',
    name: 'Obsidian & Gold',
    radius: '50%',
    font: 'Georgia, serif',
    wBg: 'rgba(201,164,92,0.2)', wFg: '#f5e2ad', wBorder: '1.5px solid #c9a45c',
    bBg: 'rgba(13,17,22,0.92)', bFg: '#cbd5e1', bBorder: '1.5px solid #475569',
    wShadow: '0 0 8px rgba(201,164,92,0.45)', bShadow: '0 2px 4px rgba(0,0,0,0.85)',
  },
  {
    id: 'pstyle-3',
    name: 'Emerald & Ivory',
    radius: '10px',
    font: 'Georgia, serif',
    wBg: 'rgba(239,233,218,0.92)', wFg: '#1b4736', wBorder: '1.5px solid #6ba88b',
    bBg: 'rgba(20,58,42,0.94)', bFg: '#d1fae5', bBorder: '1.5px solid #34d399',
    wShadow: 'none', bShadow: '0 2px 4px rgba(0,0,0,0.5)',
  },
  {
    id: 'pstyle-4',
    name: 'Sapphire Crest',
    radius: '10px',
    font: '"Plus Jakarta Sans", sans-serif',
    wBg: 'rgba(232,238,245,0.92)', wFg: '#1a4266', wBorder: '1.5px solid #6ca4d4',
    bBg: 'rgba(22,52,82,0.94)', bFg: '#cfe5fa', bBorder: '1.5px solid #4c8ec4',
    wShadow: 'none', bShadow: '0 2px 4px rgba(0,0,0,0.55)',
  },
  {
    id: 'pstyle-5',
    name: 'Traditional Wood',
    radius: '0px',
    font: 'Georgia, serif',
    wBg: 'transparent', wFg: '#fff8e7', wBorder: 'none',
    bBg: 'transparent', bFg: '#3a200e', bBorder: 'none',
    wShadow: '0 2px 3px rgba(40,20,5,0.75)', bShadow: '0 1px 2px rgba(255,248,231,0.35)',
  },
  {
    id: 'pstyle-6',
    name: 'Gilded Medallion',
    radius: '50%',
    font: '"Playfair Display", Georgia, serif',
    wBg: 'rgba(248,240,214,0.95)', wFg: '#6e5216', wBorder: '1.5px solid #c9a45c',
    bBg: 'rgba(22,22,20,0.94)', bFg: '#e6cd8d', bBorder: '1.5px solid #c9a45c',
    wShadow: 'none', bShadow: '0 2px 4px rgba(0,0,0,0.7)',
  },
  {
    id: 'pstyle-7',
    name: 'Silver & Graphite',
    radius: '6px',
    font: '"JetBrains Mono", monospace',
    wBg: 'rgba(241,245,249,0.9)', wFg: '#1e293b', wBorder: '1px solid #94a3b8',
    bBg: 'rgba(15,23,42,0.92)', bFg: '#e2e8f0', bBorder: '1px solid #64748b',
    wShadow: 'none', bShadow: '0 2px 4px rgba(0,0,0,0.65)',
  },
  {
    id: 'pstyle-8',
    name: 'Tournament Bold',
    radius: '0px',
    font: 'Arial Black, sans-serif',
    wBg: 'transparent', wFg: '#f8fafc', wBorder: 'none',
    bBg: 'transparent', bFg: '#0f172a', bBorder: 'none',
    wShadow: '0 0 3px #000, 0 2px 3px rgba(0,0,0,0.85)',
    bShadow: '0 0 2px rgba(255,255,255,0.75)',
  },
  {
    id: 'pstyle-9',
    name: 'Jade Disc',
    radius: '50%',
    font: '"Plus Jakarta Sans", sans-serif',
    wBg: 'rgba(209,250,229,0.9)', wFg: '#064e3b', wBorder: '1.5px solid #10b981',
    bBg: 'rgba(6,78,59,0.92)', bFg: '#a7f3d0', bBorder: '1.5px solid #34d399',
    wShadow: 'none', bShadow: '0 2px 4px rgba(0,0,0,0.55)',
  },
  {
    id: 'pstyle-10',
    name: 'Antique Brass',
    radius: '6px',
    font: 'Georgia, serif',
    wBg: 'rgba(254,243,199,0.9)', wFg: '#78350f', wBorder: '1.5px solid #d97706',
    bBg: 'rgba(54,32,12,0.94)', bFg: '#fcd34d', bBorder: '1.5px solid #b45309',
    wShadow: 'none', bShadow: '0 2px 4px rgba(0,0,0,0.65)',
  },
  {
    id: 'pstyle-11',
    name: 'Midnight Steel',
    radius: '8px',
    font: '"JetBrains Mono", monospace',
    wBg: 'rgba(203,213,225,0.88)', wFg: '#0f172a', wBorder: '1.5px solid #64748b',
    bBg: 'rgba(24,32,41,0.94)', bFg: '#93c5fd', bBorder: '1.5px solid #3b82f6',
    wShadow: 'none', bShadow: '0 2px 4px rgba(0,0,0,0.7)',
  },
  {
    id: 'pstyle-12',
    name: 'Forest & Gold',
    radius: '50%',
    font: '"Playfair Display", Georgia, serif',
    wBg: 'rgba(239,233,218,0.95)', wFg: '#164532', wBorder: '1.5px solid #c9a45c',
    bBg: 'rgba(14,38,28,0.95)', bFg: '#e6cd8d', bBorder: '1.5px solid #c9a45c',
    wShadow: 'none', bShadow: '0 2px 4px rgba(0,0,0,0.7)',
  },
  {
    id: 'pstyle-13',
    name: 'Arctic Frost',
    radius: '50%',
    font: '"Plus Jakarta Sans", sans-serif',
    wBg: 'rgba(224,242,254,0.92)', wFg: '#0c4a6e', wBorder: '1.5px solid #38bdf8',
    bBg: 'rgba(12,54,84,0.92)', bFg: '#bae6fd', bBorder: '1.5px solid #7dd3fc',
    wShadow: 'none', bShadow: '0 2px 4px rgba(0,0,0,0.55)',
  },
  {
    id: 'pstyle-14',
    name: 'Minimalist Ink',
    radius: '0px',
    font: 'Georgia, serif',
    wBg: 'transparent', wFg: '#f5f0e1', wBorder: 'none',
    bBg: 'transparent', bFg: '#1f2937', bBorder: 'none',
    wShadow: '0 0 2px #111827, 0 0 1px #111827',
    bShadow: '0 0 2px rgba(245,240,225,0.65)',
  },
  {
    id: 'pstyle-15',
    name: 'Pure Contrast',
    radius: '4px',
    font: 'Arial Black, sans-serif',
    wBg: '#ffffff', wFg: '#090c0f', wBorder: '1.5px solid #090c0f',
    bBg: '#090c0f', bFg: '#ffffff', bBorder: '1.5px solid #e6cd8d',
    wShadow: 'none', bShadow: 'none',
  },
];

export const PIECE_GLYPHS: Record<'w' | 'b', Record<string, string>> = {
  w: { k: '♚', q: '♛', r: '♜', b: '♝', n: '♞', p: '♟\uFE0E' },
  b: { k: '♚', q: '♛', r: '♜', b: '♝', n: '♞', p: '♟\uFE0E' },
};

export const AVATAR_CHOICES = ['♞', '♔', '⚡', '❄️', '🔥', '🦉', '⚔️', '👑', '🛡️', '🎯', '🌟', '♛'];

export const BOT_META: Record<BotLevel, BotMeta> = {
  easy: {
    id: 'easy',
    shortName: 'Rookie Bot',
    label: 'Rookie Bot (Easy)',
    desc: 'Easy · Friendly practice moves',
    sub: 'Easy · +12 Elo Win',
    winDelta: 12,
    drawDelta: 3,
    lossDelta: -4,
    accentClass: 'text-[#6ee7b7]',
  },
  medium: {
    id: 'medium',
    shortName: 'Casual Bot',
    label: 'Casual Bot (Medium)',
    desc: 'Medium · Spots captures & checks',
    sub: 'Medium · +22 Elo Win',
    winDelta: 22,
    drawDelta: 5,
    lossDelta: -6,
    accentClass: 'text-[#7cb8eb]',
  },
  hard: {
    id: 'hard',
    shortName: 'Club Captain',
    label: 'Club Captain (Hard)',
    desc: 'Hard · Calculates ahead & defends',
    sub: 'Hard · +36 Elo Win',
    winDelta: 36,
    drawDelta: 8,
    lossDelta: -8,
    accentClass: 'text-[#e6cd8d]',
  },
  expert: {
    id: 'expert',
    shortName: 'Grandmaster Bot',
    label: 'Grandmaster Bot (Expert)',
    desc: 'Expert · Sharp tactical calculation',
    sub: 'Expert · +55 Elo Win',
    winDelta: 55,
    drawDelta: 12,
    lossDelta: -10,
    accentClass: 'text-[#c9a45c]',
  },
};

export function getBoardTheme(themeId: string): BoardTheme {
  return BOARD_THEMES_20.find((t) => t.id === themeId) || BOARD_THEMES_20[0];
}

export function getPieceStyle(styleId: string): PieceStyle {
  return PIECE_STYLES_15.find((s) => s.id === styleId) || PIECE_STYLES_15[0];
}

export function applyBoardThemeToDocument(themeId: string): BoardTheme {
  const t = getBoardTheme(themeId);
  const root = document.documentElement.style;
  root.setProperty('--sq-light', t.light);
  root.setProperty('--sq-dark', t.dark);
  root.setProperty('--sq-last-light', t.lastLight);
  root.setProperty('--sq-last-dark', t.lastDark);
  return t;
}
