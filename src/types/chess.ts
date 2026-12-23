export type TabId =
  | 'lobby'
  | 'play'
  | 'story'
  | 'learn'
  | 'arena'
  | 'puzzles'
  | 'leaderboard'
  | 'watch'
  | 'staff';

export type BotLevel = 'easy' | 'medium' | 'hard' | 'expert';
export type ArenaMode = 'bot' | 'local' | 'online';
export type PieceColor = 'w' | 'b';

export interface PlayerProfile {
  username: string;
  email: string;
  homeroom: string;
  avatar: string;
  theme: string;
  pieceStyle: string;
  legalDots: boolean;
  soundFx: boolean;
  premoves: boolean;
  loggedIn: boolean;
  isAdmin: boolean;
  elo: number;
}

export interface LocalAccount {
  username: string;
  email: string;
  password: string;
  isAdmin: boolean;
  elo: number;
}

export interface BoardTheme {
  id: string;
  name: string;
  light: string;
  dark: string;
  lastLight: string;
  lastDark: string;
}

export interface PieceStyle {
  id: string;
  name: string;
  radius: string;
  font: string;
  wBg: string;
  wFg: string;
  wBorder: string;
  bBg: string;
  bFg: string;
  bBorder: string;
  wShadow: string;
  bShadow: string;
}

export interface BotMeta {
  id: BotLevel;
  label: string;
  shortName: string;
  desc: string;
  sub: string;
  winDelta: number;
  drawDelta: number;
  lossDelta: number;
  accentClass: string;
}

export interface PuzzleItem {
  id: number;
  title: string;
  theme: string;
  fen: string;
  bestFrom: string;
  bestTo: string;
  hint: string;
  explain: string;
}

export interface LeaderboardEntry {
  name: string;
  homeroom: string;
  elo: number;
}

export type TournamentFormat = 'Round Robin' | 'Knockout' | 'Swiss Club';

export interface TournamentMatch {
  id: string;
  round: number;
  white: string;
  black: string;
  winner: string | null; // player name or 'draw'
}

export interface ClubTournament {
  id: string;
  code: string;
  name: string;
  host: string;
  format: TournamentFormat;
  startTime: string; // ISO local datetime string or readable time
  timeControlSec: number;
  players: string[];
  invited: string[];
  matches: TournamentMatch[];
  status: 'scheduled' | 'active' | 'completed';
  createdAt: number;
}

export interface StaffTournament {
  id: string;
  name: string;
  format: string;
  invited: string[];
}

export interface LastMove {
  from: string;
  to: string;
}

export interface ArenaLaunchConfig {
  mode: ArenaMode;
  botLevel: BotLevel;
  playerSide: PieceColor;
  timeSec: number;
  customFen?: string | null;
  pillText: string;
  topName: string;
  topAvatar: string;
  topSub: string;
  bottomName?: string;
  bottomAvatar?: string;
  bottomSub?: string;
  onlineMatchId?: string | null;
  onlineColor?: PieceColor | null;
  tournamentRef?: { tournamentId: string; matchId: string } | null;
}

export interface PresencePeer {
  sessionId: string;
  username: string;
  avatar: string;
  homeroom?: string;
  roomCode?: string;
  lookingForMatch?: boolean;
  inGame?: boolean;
  lastSeen?: number;
}

export interface RoomMember {
  username: string;
  avatar: string;
  joinedAt?: number;
}

export interface LiveMatchRecord {
  fen: string;
  whiteUid: string;
  blackUid: string;
  whiteName: string;
  blackName: string;
  status: string;
  roomCode?: string;
  resignedBy?: string;
  updatedBy?: string;
  lastMove?: LastMove;
  createdAt?: number;
  updatedAt?: number;
}

export interface ChatMessage {
  id: string;
  uid?: string;
  username: string;
  text: string;
  createdAt?: number;
}

export interface PendingInvite {
  inviteId: string;
  fromSessionId: string;
  fromName: string;
  fromAvatar: string;
}

export interface WatchableGame {
  id: string;
  title: string;
  whiteName: string;
  blackName: string;
  fen: string;
  status: string;
  moves: string[];
}

export interface ToastItem {
  id: string;
  message: string;
  type: 'info' | 'success' | 'error';
}
