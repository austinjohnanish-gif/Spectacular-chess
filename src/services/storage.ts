import type {
  ClubTournament,
  LeaderboardEntry,
  LocalAccount,
  PlayerProfile,
  StaffTournament,
} from '../types/chess';
import { getBoardTheme, getPieceStyle } from '../data/themes';
import { isAdminUserName } from '../utils/safety';

export const STORAGE_KEYS = {
  accounts: 'spec_v2_4_accounts',
  session: 'spec_v2_4_session',
  prefs: 'spec_v2_4_prefs',
  puzzlesByAccount: 'spec_v2_4_puzzles_by_account',
  leaderboard: 'spec_v2_4_leaderboard',
  tournaments: 'spec_v2_4_tournaments',
  clubTournaments: 'spectacular_club_tournaments_v1',
  bannedPlayers: 'spec_v2_4_banned_players',
  storyByAccount: 'spectacular_story_progress_v1',
  storyRealm: 'spectacular_story_realm_v2',
  storyRealmByAccount: 'spectacular_story_realm_by_account_v1',
  storyRealmLegacyClaimed: 'spectacular_story_realm_legacy_claimed_v1',
  achievementMeta: 'spectacular_achievements_meta_v1',
  achievementMetaByAccount: 'spectacular_achievements_meta_by_account_v1',
  achievementMetaLegacyClaimed: 'spectacular_achievements_meta_legacy_claimed_v1',
};

export const DEFAULT_PROFILE: PlayerProfile = {
  username: 'GuestPlayer',
  email: '',
  homeroom: '',
  avatar: '♞',
  theme: 'emerald-gold',
  pieceStyle: 'pstyle-1',
  legalDots: true,
  soundFx: true,
  premoves: true,
  loggedIn: false,
  isAdmin: false,
  elo: 1200,
};

export function getAccountKey(profile: PlayerProfile): string {
  if (profile.loggedIn) {
    return (profile.email || profile.username || 'GuestPlayer').toLowerCase().trim();
  }
  return `guest_${(profile.username || 'GuestPlayer').toLowerCase().trim()}`;
}

export function sanitizeFirebaseKey(raw: string): string {
  return raw.toLowerCase().trim().replace(/[.#$[\]/]/g, '_').slice(0, 80) || 'guest';
}

export async function hashPassword(password: string): Promise<string> {
  const input = `spec_chess_v1:${password}`;
  if (typeof window !== 'undefined' && window.crypto?.subtle) {
    const data = new TextEncoder().encode(input);
    const digest = await window.crypto.subtle.digest('SHA-256', data);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  // Deterministic fallback hash only if SubtleCrypto is unavailable
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return `fb_${(h >>> 0).toString(16)}`;
}

export function hydrateProfile(): PlayerProfile {
  const profile: PlayerProfile = { ...DEFAULT_PROFILE };
  try {
    const prefs = JSON.parse(localStorage.getItem(STORAGE_KEYS.prefs) || 'null');
    if (prefs) {
      if (prefs.theme) profile.theme = getBoardTheme(prefs.theme).id;
      if (prefs.pieceStyle) profile.pieceStyle = getPieceStyle(prefs.pieceStyle).id;
      if (prefs.avatar) profile.avatar = prefs.avatar;
      if (typeof prefs.legalDots === 'boolean') profile.legalDots = prefs.legalDots;
      if (typeof prefs.soundFx === 'boolean') profile.soundFx = prefs.soundFx;
      if (typeof prefs.premoves === 'boolean') profile.premoves = prefs.premoves;
      if (typeof prefs.elo === 'number') profile.elo = prefs.elo;
    }
    const sess = JSON.parse(localStorage.getItem(STORAGE_KEYS.session) || 'null');
    if (sess && sess.username) {
      profile.username = sess.username;
      profile.email = sess.email || '';
      profile.homeroom = sess.homeroom || '';
      profile.avatar = sess.avatar || profile.avatar;
      profile.isAdmin = Boolean(sess.isAdmin);
      if (sess.theme) profile.theme = getBoardTheme(sess.theme).id;
      if (sess.pieceStyle) profile.pieceStyle = getPieceStyle(sess.pieceStyle).id;
      if (typeof sess.legalDots === 'boolean') profile.legalDots = sess.legalDots;
      if (typeof sess.soundFx === 'boolean') profile.soundFx = sess.soundFx;
      if (typeof sess.premoves === 'boolean') profile.premoves = sess.premoves;
      if (typeof sess.elo === 'number') profile.elo = sess.elo;
      profile.loggedIn = true;

      const accounts = readLocalAccounts();
      const acc = accounts.find(
        (a) =>
          (profile.email && a.email.toLowerCase() === profile.email.toLowerCase()) ||
          a.username.toLowerCase() === profile.username.toLowerCase(),
      );
      if (acc && typeof acc.elo === 'number') {
        profile.elo = Math.max(100, acc.elo);
      }
    }
  } catch {
    // ignore corrupted localStorage
  }
  return profile;
}

export function persistProfile(profile: PlayerProfile): void {
  try {
    if (profile.loggedIn) {
      localStorage.setItem(
        STORAGE_KEYS.session,
        JSON.stringify({
          username: profile.username,
          email: profile.email,
          homeroom: profile.homeroom,
          avatar: profile.avatar,
          theme: profile.theme,
          pieceStyle: profile.pieceStyle,
          legalDots: profile.legalDots,
          soundFx: profile.soundFx,
          premoves: profile.premoves,
          isAdmin: Boolean(profile.isAdmin),
          elo: Number(profile.elo) || 1200,
        }),
      );

      if (!profile.isAdmin) {
        const accounts = readLocalAccounts();
        const idx = accounts.findIndex(
          (a) =>
            (profile.email && a.email.toLowerCase() === profile.email.toLowerCase()) ||
            a.username.toLowerCase() === profile.username.toLowerCase(),
        );
        if (idx >= 0) {
          accounts[idx] = {
            ...accounts[idx],
            username: profile.username,
            elo: Number(profile.elo) || 1200,
          };
          writeLocalAccounts(accounts);
        }
      }
    } else {
      localStorage.removeItem(STORAGE_KEYS.session);
    }

    localStorage.setItem(
      STORAGE_KEYS.prefs,
      JSON.stringify({
        theme: profile.theme,
        pieceStyle: profile.pieceStyle,
        avatar: profile.avatar,
        legalDots: profile.legalDots,
        soundFx: profile.soundFx,
        premoves: profile.premoves,
        elo: profile.loggedIn ? Number(profile.elo) || 1200 : 1200,
      }),
    );
  } catch {
    // ignore storage errors
  }
}

export function loadSolvedPuzzles(profile: PlayerProfile): number[] {
  try {
    const mapObj = JSON.parse(localStorage.getItem(STORAGE_KEYS.puzzlesByAccount) || '{}');
    const key = getAccountKey(profile);
    const entry = mapObj[key];
    if (Array.isArray(entry)) {
      return [...new Set(entry.map((n: unknown) => Number(n)).filter((n) => n >= 1 && n <= 50))];
    }
    if (profile.loggedIn && profile.username) {
      const alt = mapObj[profile.username.toLowerCase().trim()];
      if (Array.isArray(alt)) {
        return [...new Set(alt.map((n: unknown) => Number(n)).filter((n) => n >= 1 && n <= 50))];
      }
    }
  } catch {
    // ignore
  }
  return [];
}

export function saveSolvedPuzzles(profile: PlayerProfile, solvedIds: number[]): void {
  try {
    const cleaned = [...new Set(solvedIds.map((n) => Number(n)).filter((n) => n >= 1 && n <= 50))];
    const mapObj = JSON.parse(localStorage.getItem(STORAGE_KEYS.puzzlesByAccount) || '{}');
    mapObj[getAccountKey(profile)] = cleaned;
    localStorage.setItem(STORAGE_KEYS.puzzlesByAccount, JSON.stringify(mapObj));
  } catch {
    // ignore
  }
}

export function loadStoryProgress(profile: PlayerProfile): number[] {
  try {
    const mapObj = JSON.parse(localStorage.getItem(STORAGE_KEYS.storyByAccount) || '{}');
    const key = getAccountKey(profile);
    const entry = mapObj[key];
    if (Array.isArray(entry)) {
      return [...new Set(entry.map((n: unknown) => Number(n)).filter((n) => n >= 1 && n <= 60))];
    }
    if (profile.loggedIn && profile.username) {
      const alt = mapObj[profile.username.toLowerCase().trim()];
      if (Array.isArray(alt)) {
        return [...new Set(alt.map((n: unknown) => Number(n)).filter((n) => n >= 1 && n <= 60))];
      }
    }
  } catch {
    // ignore
  }
  return [];
}

export function saveStoryProgress(profile: PlayerProfile, completedIds: number[]): void {
  try {
    const cleaned = [...new Set(completedIds.map((n) => Number(n)).filter((n) => n >= 1 && n <= 60))];
    const mapObj = JSON.parse(localStorage.getItem(STORAGE_KEYS.storyByAccount) || '{}');
    mapObj[getAccountKey(profile)] = cleaned;
    localStorage.setItem(STORAGE_KEYS.storyByAccount, JSON.stringify(mapObj));
  } catch {
    // ignore
  }
}

export function readLocalAccounts(): LocalAccount[] {
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEYS.accounts) || '[]');
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function writeLocalAccounts(list: LocalAccount[]): void {
  try {
    localStorage.setItem(STORAGE_KEYS.accounts, JSON.stringify(list));
  } catch {
    // ignore
  }
}

export function readLeaderboardData(): LeaderboardEntry[] {
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEYS.leaderboard) || '[]');
    const list: LeaderboardEntry[] = Array.isArray(raw) ? raw : [];
    return list.filter((item) => item && item.name && !isAdminUserName(item.name));
  } catch {
    return [];
  }
}

export function writeLeaderboardData(list: LeaderboardEntry[]): void {
  const cleaned = list.filter((item) => item && item.name && !isAdminUserName(item.name));
  try {
    localStorage.setItem(STORAGE_KEYS.leaderboard, JSON.stringify(cleaned));
  } catch {
    // ignore
  }
}

export function syncUserToLeaderboard(profile: PlayerProfile): LeaderboardEntry[] {
  const current = readLeaderboardData();
  if (isAdminUserName(profile.username) || profile.isAdmin) {
    writeLeaderboardData(current);
    return current;
  }
  const uname = profile.username || 'GuestPlayer';
  const idx = current.findIndex((p) => p.name.toLowerCase() === uname.toLowerCase());
  const entry: LeaderboardEntry = {
    name: uname,
    homeroom: profile.homeroom || 'Club Member',
    elo: Number(profile.elo) || 1200,
  };
  const next = idx >= 0 ? current.map((row, i) => (i === idx ? { ...row, ...entry } : row)) : [...current, entry];
  writeLeaderboardData(next);
  return next;
}

export function readBannedPlayers(): string[] {
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEYS.bannedPlayers) || '[]');
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function writeBannedPlayers(list: string[]): void {
  try {
    localStorage.setItem(STORAGE_KEYS.bannedPlayers, JSON.stringify(list));
  } catch {
    // ignore
  }
}

export function isPlayerBanned(name: string, bannedList?: string[]): boolean {
  const clean = name.trim().toLowerCase();
  if (!clean) return false;
  const list = bannedList ?? readBannedPlayers();
  return list.some((b) => String(b).toLowerCase() === clean);
}

export function readTournaments(): StaffTournament[] {
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEYS.tournaments) || '[]');
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function writeTournaments(list: StaffTournament[]): void {
  try {
    localStorage.setItem(STORAGE_KEYS.tournaments, JSON.stringify(list));
  } catch {
    // ignore
  }
}

export function readClubTournaments(): ClubTournament[] {
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEYS.clubTournaments) || '[]');
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function writeClubTournaments(list: ClubTournament[]): void {
  try {
    localStorage.setItem(STORAGE_KEYS.clubTournaments, JSON.stringify(list));
  } catch {
    // ignore
  }
}

export function clearAllLocalAppData(): void {
  Object.values(STORAGE_KEYS).forEach((key) => {
    try {
      localStorage.removeItem(key);
    } catch {
      // ignore
    }
  });
}
